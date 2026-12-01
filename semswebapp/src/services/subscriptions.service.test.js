import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@/lib/api", () => ({
  DEMO_MODE: false,
  delay: () => Promise.resolve(),
  api: { get: vi.fn(), post: vi.fn() },
}));

const { api } = await import("@/lib/api");
const { createCheckoutSession, getMySubscription, getPlans, normSubStatus, trialDaysLeft } =
  await import("./subscriptions.service");

const plan = (id, name, price, features = []) => ({
  PlanID: id, Name: name, Price: price, BillingPeriod: "monthly", PlanFeatures: features,
});

describe("getPlans", () => {
  it("muestra el cupo de cada caracteristica y oculta el precio de Stripe", async () => {
    api.get.mockResolvedValueOnce({ data: [plan("p1", "Pro", 129.9, [
      { FeatureCode: "SITES_LIMIT", FeatureName: "Locales incluidos", FeatureValue: "5" },
      { FeatureCode: "PDF_REPORTS", FeatureName: "Reportes en PDF", FeatureValue: "enabled" },
      { FeatureCode: "STRIPE_PRICE_ID", FeatureName: "Stripe", FeatureValue: "price_123" },
    ])] });

    const [pro] = await getPlans();

    expect(pro).toMatchObject({ id: "p1", name: "Pro", price: 129.9, recommended: true });
    expect(pro.features).toEqual(["Locales incluidos: 5", "Reportes en PDF"]);
  });
});

describe("prueba gratis", () => {
  beforeEach(() => vi.clearAllMocks());

  it("cuenta los dias que quedan redondeando hacia arriba", () => {
    const ahora = Date.parse("2026-12-01T12:00:00Z");
    expect(trialDaysLeft("2026-12-31T00:00:00Z", ahora)).toBe(30);
    expect(trialDaysLeft("2026-12-01T18:00:00Z", ahora)).toBe(1);
    expect(trialDaysLeft("2026-11-30T00:00:00Z", ahora)).toBe(0);
    expect(trialDaysLeft(null, ahora)).toBeNull();
  });

  it("reconoce la prueba y la prueba vencida", () => {
    expect(normSubStatus("TRIAL")).toBe("TRIAL");
    expect(normSubStatus("EXPIRED")).toBe("EXPIRED");
    expect(normSubStatus("CANCELLED")).toBe("CANCELED");
  });

  it("una cuenta en prueba muestra su fin y no una renovacion", async () => {
    api.get.mockImplementation((url) => Promise.resolve(url.includes("/subscriptions/users/")
      ? { data: [{ SubscriptionID: "s1", PlanID: "b", Status: "TRIAL",
        StartDate: "2026-12-01T00:00:00Z", EndDate: "2099-12-31T00:00:00Z" }] }
      : { data: [plan("b", "Básico", 29.9)] }));

    const sub = await getMySubscription("u1");

    expect(sub).toMatchObject({ status: "TRIAL", trialEndsOn: "2099-12-31", renewalDate: null });
    expect(sub.trialDaysLeft).toBeGreaterThan(0);
  });
});

describe("createCheckoutSession", () => {
  it("al pagar un plan manda el plan y no el monto: el precio lo pone el servidor", async () => {
    vi.stubGlobal("window", { location: { origin: "https://app" } });
    api.post.mockResolvedValue({ data: { url: "https://checkout" } });

    await createCheckoutSession({ userId: "u1", planId: "pro", amount: 1, planName: "Pro" });

    const [, body] = api.post.mock.calls.at(-1);
    expect(body).toMatchObject({ plan_id: "pro", amount: undefined });
    vi.unstubAllGlobals();
  });
});
