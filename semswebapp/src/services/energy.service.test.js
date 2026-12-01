import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@/lib/api", () => ({ DEMO_MODE: false, delay: () => Promise.resolve(), api: {} }));

const { aggregateByDay } = await import("./energy.service");

describe("aggregateByDay", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-11-30T15:00:00Z"));
  });
  afterEach(() => vi.useRealTimers());

  it("agrupa por dia de Lima y no por dia UTC", () => {
    // Las 22:00 del 29 en Lima son las 03:00 del 30 en UTC: es consumo del 29.
    const dias = aggregateByDay([
      { timestamp: "2026-11-30T03:00:00Z", energy_kwh: 2, estimated_cost: 1.5 },
      { timestamp: "2026-11-29T15:00:00Z", energy_kwh: 3, estimated_cost: 2 },
      { timestamp: "2026-11-30T14:00:00Z", energy_kwh: 1, estimated_cost: 0.5 },
    ]);

    expect(dias).toEqual([
      { date: "2026-11-29", kwh: 5, cost: 3.5 },
      { date: "2026-11-30", kwh: 1, cost: 0.5 },
    ]);
  });

  it("deja fuera lo anterior a la ventana y las fechas invalidas", () => {
    const dias = aggregateByDay([
      { timestamp: "2026-11-01T12:00:00Z", energy_kwh: 50 },
      { timestamp: "no es fecha", energy_kwh: 50 },
      { timestamp: "2026-11-28T12:00:00Z", energy_kwh: 4 },
    ], 14);

    expect(dias).toEqual([{ date: "2026-11-28", kwh: 4, cost: 0 }]);
  });
});

describe("getReadingsRaw", () => {
  it("pide la ventana de dias por rango y devuelve la lectura mas reciente primero", async () => {
    const { api } = await import("@/lib/api");
    const { getReadingsRaw } = await import("./energy.service");
    api.get = vi.fn().mockResolvedValue({ data: [
      { timestamp: "2026-11-01T10:00:00Z" },
      { timestamp: "2026-11-30T10:00:00Z" },
    ] });
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-11-30T15:00:00Z"));

    const lecturas = await getReadingsRaw("u1", 62);

    expect(api.get).toHaveBeenCalledWith("/api/v1/energy-readings/range", {
      params: { userId: "u1", from: "2026-09-29T15:00:00.000Z", to: "2026-11-30T15:00:00.000Z" },
    });
    expect(lecturas[0].timestamp).toBe("2026-11-30T10:00:00Z");
    vi.useRealTimers();
  });
});
