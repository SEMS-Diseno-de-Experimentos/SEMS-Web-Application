import { describe, expect, it, vi } from "vitest";

vi.mock("@/lib/api", () => ({ DEMO_MODE: false, delay: () => Promise.resolve(), api: {} }));

const { summarize } = await import("./dashboard.service");

describe("summarize", () => {
  it("cuenta solo los equipos activos", () => {
    const r = summarize({
      devices: [{ status: "ACTIVE" }, { status: "INACTIVE" }, { status: "ACTIVE" }],
    });
    expect(r.activeDevices).toBe(2);
  });

  it("sin equipos, el gasto sale de las lecturas del medidor", () => {
    const r = summarize({ readings: [{ kwh: 10, cost: 7.25 }, { kwh: 5, cost: 3 }] });
    expect(r.currentMonthCost).toBe(10.25);
    expect(r.totalKwh).toBe(15);
  });

  it("una cuenta vacia no inventa un ahorro", () => {
    const r = summarize();
    expect(r.currentMonthCost).toBe(0);
    expect(r.unreadAlerts).toBe(0);
  });
});
