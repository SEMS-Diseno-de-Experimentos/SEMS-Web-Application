import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@/lib/api", () => ({
  DEMO_MODE: false,
  delay: () => Promise.resolve(),
  api: { get: vi.fn(), put: vi.fn() },
}));

const { api } = await import("@/lib/api");
const { fromApi, getGoals, saveGoals, toApi } = await import("./goals.service");

describe("contrato de metas con la API", () => {
  beforeEach(() => vi.clearAllMocks());

  it("lee la meta mensual y la de cada equipo", () => {
    expect(fromApi({
      monthly_goal_kwh: 1200,
      device_goals: [
        { device_id: "camara", monthly_goal_kwh: 400 },
        { device_id: "horno", monthly_goal_kwh: 0 },
      ],
    })).toEqual({ monthlyKwh: 1200, perDevice: { camara: 400 } });
  });

  it("una cuenta sin metas da metas vacias, no un error", () => {
    expect(fromApi(null)).toEqual({ monthlyKwh: 0, perDevice: {} });
  });

  it("no envia las metas de equipo vacias o en cero", () => {
    expect(toApi({ monthlyKwh: "900", perDevice: { camara: 400, horno: "", caja: 0 } }))
      .toEqual({
        monthly_goal_kwh: 900,
        device_goals: [{ device_id: "camara", monthly_goal_kwh: 400 }],
      });
  });

  it("pide y guarda las metas en la cuenta del usuario", async () => {
    api.get.mockResolvedValue({ data: { monthly_goal_kwh: 500, device_goals: [] } });
    api.put.mockResolvedValue({
      data: { monthly_goal_kwh: 600, device_goals: [{ device_id: "camara", monthly_goal_kwh: 300 }] },
    });

    expect(await getGoals("u1")).toEqual({ monthlyKwh: 500, perDevice: {} });
    expect(api.get).toHaveBeenCalledWith("/api/v1/users/u1/goals");

    const guardadas = await saveGoals("u1", { monthlyKwh: 600, perDevice: { camara: 300 } });
    expect(api.put).toHaveBeenCalledWith("/api/v1/users/u1/goals", {
      monthly_goal_kwh: 600,
      device_goals: [{ device_id: "camara", monthly_goal_kwh: 300 }],
    });
    expect(guardadas.perDevice).toEqual({ camara: 300 });
  });
});
