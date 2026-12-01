import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@/lib/api", () => ({
  DEMO_MODE: false,
  delay: () => Promise.resolve(),
  api: { get: vi.fn(), post: vi.fn(), put: vi.fn(), delete: vi.fn() },
}));

const { api } = await import("@/lib/api");
const { getExperimentAccess, enrollSite, markEpisodeOpened, getExperimentResults } =
  await import("./experiments.service");
const { trackEvent, _resetTracking } = await import("./tracking.service");

beforeEach(() => {
  vi.clearAllMocks();
  _resetTracking();
});

describe("experimento", () => {
  it("sin respuesta del servidor no se considera analista", async () => {
    api.get.mockRejectedValueOnce(new Error("red"));
    expect(await getExperimentAccess()).toEqual({ analyst: false });
  });

  it("inscribir envia el consentimiento explicito", async () => {
    api.put.mockResolvedValueOnce({ data: { site_id: "s1", enrolled: true, consented_at: "2026-12-01T00:00:00Z" } });

    const r = await enrollSite("s1");

    expect(api.put).toHaveBeenCalledWith("/api/v1/experiments/demand-alerts/sites/s1/enrollment", { consent: true });
    expect(r).toMatchObject({ siteId: "s1", enrolled: true });
  });

  it("marcar la apertura nunca rompe la pagina", async () => {
    api.post.mockRejectedValueOnce(new Error("404"));
    await expect(markEpisodeOpened("e1")).resolves.toBeUndefined();
    expect(api.post).toHaveBeenCalledWith("/api/v1/experiments/demand-alerts/episodes/e1/opened", { channel: "email" });
  });

  it("los resultados pasan de snake_case a camelCase", async () => {
    api.get.mockResolvedValueOnce({ data: {
      enrolled_sites: 3, episodes_total: 40, episodes_in_progress: 1, episodes_excluded: 2,
      arms: [{ arm: "CONTROL", episodes: 13, recovered_on_time: 2, rate: 0.1538, ci_low: 0.04, ci_high: 0.42,
        median_minutes_to_recovery: 12, alerts_sent: 0, alerts_opened: 0 }],
      comparisons: [{ name: "E1", required_per_group: 17, p_value_fisher: 0.01, reaches_sample_size: false, exploratory: false }],
      clustering: { sites: 3, icc: null, design_effect: 1 },
    } });

    const r = await getExperimentResults();

    expect(r.arms[0]).toMatchObject({ arm: "CONTROL", recoveredOnTime: 2, medianMinutes: 12 });
    expect(r.comparisons[0]).toMatchObject({ requiredPerGroup: 17, pValueFisher: 0.01, reachesSampleSize: false });
    expect(r.clustering.icc).toBeNull();
  });
});

describe("trackEvent", () => {
  it("con la misma clave solo se envia una vez por sesion", async () => {
    api.post.mockResolvedValue({});
    await trackEvent("zone_breakdown_viewed", { siteId: "s1", onceKey: "z:s1:30" });
    await trackEvent("zone_breakdown_viewed", { siteId: "s1", onceKey: "z:s1:30" });
    expect(api.post).toHaveBeenCalledTimes(1);
    expect(api.post).toHaveBeenCalledWith("/api/v1/product-events",
      { name: "zone_breakdown_viewed", site_id: "s1", properties: {} });
  });

  it("un fallo al medir no lanza", async () => {
    api.post.mockRejectedValueOnce(new Error("500"));
    await expect(trackEvent("bill_estimate_viewed")).resolves.toBeUndefined();
  });
});
