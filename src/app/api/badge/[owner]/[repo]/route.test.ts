import { beforeEach, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";

const { getLatestScanIdMock, getScanResultMock } = vi.hoisted(() => ({
    getLatestScanIdMock: vi.fn(),
    getScanResultMock: vi.fn(),
}));

vi.mock("@/lib/services/scan-storage", () => ({
    getLatestScanId: getLatestScanIdMock,
    getScanResult: getScanResultMock,
}));

import { GET } from "@/app/api/badge/[owner]/[repo]/route";

function callBadge(owner: string, repo: string) {
    const request = new NextRequest(`http://localhost/api/badge/${owner}/${repo}`);
    return GET(request, { params: Promise.resolve({ owner, repo }) });
}

describe("GET /api/badge/[owner]/[repo]", () => {
    beforeEach(() => {
        getLatestScanIdMock.mockReset();
        getScanResultMock.mockReset();
    });

    it("renders 'no scan' when the repo has never been scanned", async () => {
        getLatestScanIdMock.mockResolvedValue(null);

        const response = await callBadge("vercel", "next.js");
        const svg = await response.text();

        expect(response.status).toBe(200);
        expect(response.headers.get("content-type")).toBe("image/svg+xml");
        expect(svg).toContain(">no scan</text>");
        expect(svg).toContain('role="img"');
    });

    it("reports the most severe finding count", async () => {
        getLatestScanIdMock.mockResolvedValue("scan_1");
        getScanResultMock.mockResolvedValue({ summary: { critical: 2, high: 5, medium: 1 } });

        const svg = await (await callBadge("owner", "repo")).text();

        expect(svg).toContain(">2 critical</text>");
        expect(svg).toContain('fill="#e05d44"');
    });

    it("reports 'secure' when there are no medium-or-higher findings", async () => {
        getLatestScanIdMock.mockResolvedValue("scan_1");
        getScanResultMock.mockResolvedValue({ summary: { critical: 0, high: 0, medium: 0 } });

        const svg = await (await callBadge("owner", "repo")).text();

        expect(svg).toContain(">secure</text>");
    });

    it("rejects invalid owner/repo names without touching storage", async () => {
        const response = await callBadge("<script>", "repo");
        const svg = await response.text();

        expect(response.status).toBe(400);
        expect(svg).toContain("invalid repo");
        expect(svg).not.toContain("<script>");
        expect(getLatestScanIdMock).not.toHaveBeenCalled();
    });

    it("renders an error badge when storage fails", async () => {
        getLatestScanIdMock.mockRejectedValue(new Error("kv down"));
        vi.spyOn(console, "error").mockImplementation(() => {});

        const response = await callBadge("owner", "repo");

        expect(response.headers.get("cache-control")).toBe("no-cache");
        expect(await response.text()).toContain(">error</text>");
    });
});
