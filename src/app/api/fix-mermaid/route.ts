import { NextRequest, NextResponse } from 'next/server';
import { fixMermaidSyntax } from '@/lib/gemini';
import {
    MAX_MERMAID_CODE_CHARS,
    PayloadTooLargeError,
    boundedOptionalString,
    readJsonObject,
    requestErrorResponse,
} from '@/lib/request-limits';
import {
    RATE_LIMITS,
    checkRateLimit,
    getRateLimitIdentifier,
    rateLimitExceededResponse,
} from '@/lib/rate-limit';

export async function POST(req: NextRequest) {
    try {
        // Public endpoint with a model call per request: limit bursts per IP.
        const rateLimit = await checkRateLimit(RATE_LIMITS.fixMermaid, getRateLimitIdentifier(req.headers));
        if (!rateLimit.allowed) {
            return rateLimitExceededResponse(rateLimit);
        }

        const payload = await readJsonObject(req);
        const code = typeof payload.code === "string" ? payload.code : "";

        if (!code.trim()) {
            return NextResponse.json(
                { error: 'Missing code parameter' },
                { status: 400 }
            );
        }

        // This endpoint is public and every call is a model request: bound the prompt size.
        if (code.length > MAX_MERMAID_CODE_CHARS) {
            throw new PayloadTooLargeError(
                `Diagram source is too large to auto-fix (limit ${MAX_MERMAID_CODE_CHARS.toLocaleString("en-US")} characters).`
            );
        }

        const fixed = await fixMermaidSyntax(code, {
            syntaxError: boundedOptionalString(payload.syntaxError),
            diagramType: boundedOptionalString(payload.diagramType, 64),
        });

        if (!fixed) {
            return NextResponse.json(
                { error: 'Failed to fix Mermaid syntax' },
                { status: 500 }
            );
        }

        return NextResponse.json({ fixed });
    } catch (error: unknown) {
        const clientError = requestErrorResponse(error);
        if (clientError) return clientError;

        console.error('Error fixing Mermaid syntax:', error);
        // Do not echo provider/internal error details back to the client.
        return NextResponse.json(
            { error: 'Internal server error' },
            { status: 500 }
        );
    }
}
