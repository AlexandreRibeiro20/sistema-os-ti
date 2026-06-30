import { describe, it, expect, vi, beforeEach } from "vitest";
import { renderHook } from "@testing-library/react";

vi.mock("@/hooks/useAuth", () => ({
  useAuth: vi.fn(),
}));

import { useAuth } from "../../hooks/useAuth";
import { usePermission } from "../usePermission";

describe("usePermission", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("isAdmin=true para administrador", () => {
    (useAuth as ReturnType<typeof vi.fn>).mockReturnValue({
      user: { role: { slug: "administrador" }, permissions: [] },
    });
    const { result } = renderHook(() => usePermission());
    expect(result.current.isAdmin()).toBe(true);
    expect(result.current.isUsuario()).toBe(false);
    expect(result.current.canManageUsers()).toBe(true);
  });

  it("isGestor=true para gestor", () => {
    (useAuth as ReturnType<typeof vi.fn>).mockReturnValue({
      user: { role: { slug: "gestor" }, permissions: ["dashboard:read", "relatorios:read"] },
    });
    const { result } = renderHook(() => usePermission());
    expect(result.current.isGestor()).toBe(true);
    expect(result.current.canViewDashboard()).toBe(true);
    expect(result.current.canViewRelatorios()).toBe(true);
    expect(result.current.canManageUsers()).toBe(false);
  });

  it("isTecnico=true para tecnico", () => {
    (useAuth as ReturnType<typeof vi.fn>).mockReturnValue({
      user: { role: { slug: "tecnico" }, permissions: ["chamados:read"] },
    });
    const { result } = renderHook(() => usePermission());
    expect(result.current.isTecnico()).toBe(true);
    expect(result.current.canViewTecnicos()).toBe(true);
  });

  it("isUsuario=true para usuario", () => {
    (useAuth as ReturnType<typeof vi.fn>).mockReturnValue({
      user: { role: { slug: "usuario" }, permissions: ["chamados:read"] },
    });
    const { result } = renderHook(() => usePermission());
    expect(result.current.isUsuario()).toBe(true);
    expect(result.current.canViewTecnicos()).toBe(false);
  });

  it("hasPermission verifica slugs", () => {
    (useAuth as ReturnType<typeof vi.fn>).mockReturnValue({
      user: { role: { slug: "tecnico" }, permissions: ["chamados:read", "chamados:update"] },
    });
    const { result } = renderHook(() => usePermission());
    expect(result.current.hasPermission("chamados:read")).toBe(true);
    expect(result.current.hasPermission("users:manage")).toBe(false);
  });

  it("hasRole verifica slugs", () => {
    (useAuth as ReturnType<typeof vi.fn>).mockReturnValue({
      user: { role: { slug: "tecnico" }, permissions: [] },
    });
    const { result } = renderHook(() => usePermission());
    expect(result.current.hasRole("tecnico")).toBe(true);
    expect(result.current.hasRole("administrador", "gestor")).toBe(false);
  });

  it("can() permite admin bypass", () => {
    (useAuth as ReturnType<typeof vi.fn>).mockReturnValue({
      user: { role: { slug: "administrador" }, permissions: [] },
    });
    const { result } = renderHook(() => usePermission());
    expect(result.current.can("anything")).toBe(true);
  });

  it("funciona sem usuário logado", () => {
    (useAuth as ReturnType<typeof vi.fn>).mockReturnValue({ user: null });
    const { result } = renderHook(() => usePermission());
    expect(result.current.isAdmin()).toBe(false);
    expect(result.current.hasPermission("anything")).toBe(false);
  });
});
