import { describe, expect, it } from "vitest";
import { GET } from "@/app/api/health/route";

describe("GET /api/health", () => {
  it("returns HTTP 200 with structured service status JSON", async () => {
    const response = await GET();
    expect(response.status).toBe(200);

    const body = (await response.json()) as {
      status: string;
      service: string;
      supabaseConfigured: boolean;
      timestamp: string;
    };

    expect(body.status).toBe("ok");
    expect(body.service).toBe("moneymind");
    expect(typeof body.supabaseConfigured).toBe("boolean");
    expect(Number.isNaN(Date.parse(body.timestamp))).toBe(false);
  });
});
