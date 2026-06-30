import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";

// Polyfill localStorage for jsdom
beforeEach(() => {
  const store: Record<string, string> = {};
  vi.stubGlobal("localStorage", {
    getItem: vi.fn((key: string) => store[key] ?? null),
    setItem: vi.fn((key: string, value: string) => {
      store[key] = String(value);
    }),
    removeItem: vi.fn((key: string) => {
      delete store[key];
    }),
    clear: vi.fn(() => {
      Object.keys(store).forEach((k) => delete store[k]);
    }),
    get length() {
      return Object.keys(store).length;
    },
    key: vi.fn((i: number) => Object.keys(store)[i] ?? null),
  });
});

afterEach(() => {
  vi.unstubAllGlobals();
});

import {
  addLog,
  getClientLogs,
  clearClientLogs,
  startFlush,
  stopFlush,
} from "../../lib/error-capture";

describe("error-capture", () => {
  beforeEach(() => {
    (globalThis.localStorage as any).clear();
  });

  describe("addLog / getClientLogs", () => {
    it("deve adicionar log e recuperar", () => {
      addLog({ level: "error", message: "Test error", source: "test" });

      const logs = getClientLogs();
      expect(logs).toHaveLength(1);
      expect(logs[0].level).toBe("error");
      expect(logs[0].message).toBe("Test error");
      expect(logs[0].timestamp).toBeDefined();
    });

    it("deve adicionar múltiplos logs", () => {
      addLog({ level: "info", message: "Info 1" });
      addLog({ level: "warn", message: "Warn 1" });

      expect(getClientLogs()).toHaveLength(2);
    });

    it("não deve ultrapassar 100 logs", () => {
      for (let i = 0; i < 150; i++) {
        addLog({ level: "info", message: `Log ${i}` });
      }
      expect(getClientLogs().length).toBeLessThanOrEqual(100);
    });
  });

  describe("clearClientLogs", () => {
    it("deve limpar todos os logs", () => {
      addLog({ level: "error", message: "Test" });
      clearClientLogs();
      expect(getClientLogs()).toHaveLength(0);
    });
  });

  describe("startFlush / stopFlush", () => {
    beforeEach(() => {
      vi.useFakeTimers();
    });

    afterEach(() => {
      stopFlush();
      vi.useRealTimers();
    });

    it("deve limpar logs após flush bem-sucedido", async () => {
      globalThis.fetch = vi.fn().mockResolvedValue({ ok: true });

      addLog({ level: "error", message: "Flush me" });
      startFlush("/api/v1/logs/client");

      await vi.advanceTimersByTimeAsync(30000);

      expect(globalThis.fetch).toHaveBeenCalledTimes(1);
      expect(getClientLogs()).toHaveLength(0);
    });

    it("não deve limpar logs se fetch falhar", async () => {
      globalThis.fetch = vi.fn().mockRejectedValue(new Error("Network error"));

      addLog({ level: "error", message: "Keep me" });
      startFlush("/api/v1/logs/client");

      await vi.advanceTimersByTimeAsync(30000);

      expect(getClientLogs()).toHaveLength(1);
    });
  });
});
