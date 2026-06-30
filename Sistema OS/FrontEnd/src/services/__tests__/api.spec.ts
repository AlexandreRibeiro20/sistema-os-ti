import { describe, it, expect, vi, beforeEach } from "vitest";

// getBaseUrl reads import.meta.env.VITE_API_URL which vitest resolves from process.env
describe("getBaseUrl", () => {
  beforeEach(() => {
    delete process.env.VITE_API_URL;
  });

  it("URL relativa /api/v1 → base vazia", async () => {
    process.env.VITE_API_URL = "/api/v1";
    const { getBaseUrl } = await import("../../services/api");
    expect(getBaseUrl()).toBe("");
  });

  it("URL absoluta → base extraída", async () => {
    process.env.VITE_API_URL = "http://meudominio/api/v1";
    const { getBaseUrl } = await import("../../services/api");
    expect(getBaseUrl()).toBe("http://meudominio");
  });

  it("sem VITE_API_URL → default /api/v1", async () => {
    const { getBaseUrl } = await import("../../services/api");
    expect(getBaseUrl()).toBe("");
  });
});
