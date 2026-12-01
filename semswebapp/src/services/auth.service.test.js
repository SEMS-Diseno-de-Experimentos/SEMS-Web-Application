import { describe, expect, it, vi } from "vitest";

vi.mock("@/lib/api", () => ({
  DEMO_MODE: false,
  delay: () => Promise.resolve(),
  api: { put: vi.fn() },
  tokenStore: { get: vi.fn(), set: vi.fn(), clear: vi.fn() },
}));

const { api } = await import("@/lib/api");
const { changePassword } = await import("./auth.service");

describe("changePassword", () => {
  it("envia la clave actual y la nueva, y devuelve la sesion nueva", async () => {
    api.put.mockResolvedValueOnce({ data: {
      token: "nuevo", refreshToken: "r", userId: "u1", emailAddress: "ana@energix.test",
      roles: ["STAFF"], fullName: "Ana", segment: "INDEPENDENT",
    } });

    const res = await changePassword("Actual-2026", "Nueva-2026");

    expect(api.put).toHaveBeenCalledWith("/api/v1/users/me/password",
      { currentPassword: "Actual-2026", newPassword: "Nueva-2026" });
    expect(res.token).toBe("nuevo");
    expect(res.user).toMatchObject({ id: "u1", email: "ana@energix.test", fullName: "Ana", segment: "INDEPENDENT" });
  });
});
