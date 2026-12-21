import { type ClassValue, clsx } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
    return twMerge(clsx(inputs));
}

function stripGitSuffix(segment: string): string {
    return segment.replace(/\.git$/i, "");
}

function isGitHubHostname(hostname: string): boolean {
    const normalized = hostname.toLowerCase();
    return normalized === "github.com" || normalized === "www.github.com";
}

/**
 * Normalizes an input that might be a GitHub HTTPS/SSH URL, a username, or an owner/repo string.
 * @example
 * - "https://github.com/403errors" -> "403errors"
 * - "https://github.com/403errors/echotasks.git" -> "403errors/echotasks"
 * - "git@github.com:403errors/echotasks.git" -> "403errors/echotasks"
 * - "github.com/403errors/echotasks/" -> "403errors/echotasks"
 * - "403errors/echotasks" -> "403errors/echotasks"
 * - "403errors" -> "403errors"
 */
export function normalizeGitHubInput(input: string): string {
    const trimmed = input.trim();
    if (!trimmed) return "";

    // Support SSH clone URLs like git@github.com:owner/repo.git
    const sshMatch = trimmed.match(/^git@github\.com:([^/]+)\/([^/?#]+?)(?:\.git)?\/?$/i);
    if (sshMatch) {
        return `${sshMatch[1]}/${sshMatch[2]}`;
    }

    // Parse full or schemeless GitHub URLs strictly
    try {
        let urlText = trimmed;
        if (!/^https?:\/\//i.test(urlText)) {
            if (/^(?:www\.)?github\.com\//i.test(urlText)) {
                urlText = `https://${urlText}`;
            } else {
                // Handle owner/repo shorthand (strip trailing slash, query, hash, or .git)
                const cleaned = trimmed.split(/[?#]/, 1)[0].replace(/^\/+|\/+$/g, "");
                const parts = cleaned.split("/").filter(Boolean);
                if (parts.length === 2) {
                    return `${parts[0]}/${stripGitSuffix(parts[1])}`;
                }
                return trimmed;
            }
        }

        const url = new URL(urlText);
        if (isGitHubHostname(url.hostname)) {
            const pathname = url.pathname.replace(/^\/+|\/+$/g, "");
            const parts = pathname.split("/").filter(Boolean);

            if (parts.length >= 2 && parts[0] && parts[1]) {
                return `${parts[0]}/${stripGitSuffix(parts[1])}`;
            } else if (parts.length === 1 && parts[0]) {
                return parts[0];
            }
        }
    } catch {
        // Not a valid URL, proceed to default return
    }

    return trimmed;
}
