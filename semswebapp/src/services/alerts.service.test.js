import { describe, expect, it, vi } from "vitest";

vi.mock("@/lib/api", () => ({
  DEMO_MODE: false,
  delay: () => Promise.resolve(),
  api: { get: vi.fn() },
}));
vi.mock("./devices.service", () => ({ listDevices: vi.fn().mockResolvedValue([]) }));

const { api } = await import("@/lib/api");
const { getAlerts } = await import("./alerts.service");

const alerta = (campos) => ({
  alert_id: "a1", status: "active", triggered_at: "2026-11-30T19:10:00Z", ...campos,
});

describe("getAlerts", () => {
  it("una alerta de demanda critica es de severidad alta y tipo demanda", async () => {
    api.get.mockResolvedValue({ data: [
      alerta({ alert_type: "DEMAND", severity: "CRITICAL", title: "Demand above the contracted limit" }),
      alerta({ alert_id: "a2", alert_type: "DEMAND", severity: "WARNING" }),
    ] });

    const [critica, aviso] = await getAlerts("u1", { devices: [] });

    expect(critica).toMatchObject({ type: "DEMAND", severity: "HIGH" });
    expect(aviso).toMatchObject({ type: "DEMAND", severity: "MEDIUM" });
  });

  it("un umbral superado sigue siendo un umbral", async () => {
    api.get.mockResolvedValue({ data: [alerta({ alert_type: "threshold_exceeded", severity: "high" })] });

    const [umbral] = await getAlerts("u1", { devices: [] });

    expect(umbral).toMatchObject({ type: "THRESHOLD", severity: "HIGH" });
  });
});
