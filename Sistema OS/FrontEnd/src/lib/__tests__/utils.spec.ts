import { describe, it, expect } from "vitest";
import { cn } from "../../lib/utils";

describe("cn", () => {
  it("deve mesclar classes tailwind", () => {
    expect(cn("px-4", "py-2")).toBe("px-4 py-2");
  });

  it("deve resolver conflitos (última vence)", () => {
    expect(cn("px-4", "px-6")).toBe("px-6");
  });

  it("deve ignorar valores falsy", () => {
    expect(cn("px-4", false, undefined, null, "py-2")).toBe("px-4 py-2");
  });

  it("deve aceitar arrays", () => {
    expect(cn(["px-4", "py-2"], "mx-1")).toBe("px-4 py-2 mx-1");
  });

  it("deve retornar string vazia sem argumentos", () => {
    expect(cn()).toBe("");
  });
});
