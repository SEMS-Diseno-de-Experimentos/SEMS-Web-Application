import { describe, expect, it, vi } from "vitest";

vi.mock("@/lib/api", () => ({
  DEMO_MODE: false,
  delay: () => Promise.resolve(),
  api: { get: vi.fn() },
}));

const { api } = await import("@/lib/api");
const { getPlans } = await import("./subscriptions.service");

describe("getPlans", () => {
  it("muestra el cupo de cada caracteristica y oculta el precio de Stripe", async () => {
    api.get.mockResolvedValue({
      data: [{
        PlanID: "p1",
        Name: "Pro",
        Price: 129.9,
        BillingPeriod: "monthly",
        PlanFeatures: [
          { FeatureCode: "SITES_LIMIT", FeatureName: "Locales incluidos", FeatureValue: "5" },
          { FeatureCode: "PDF_REPORTS", FeatureName: "Reportes en PDF", FeatureValue: "enabled" },
          { FeatureCode: "STRIPE_PRICE_ID", FeatureName: "Stripe", FeatureValue: "price_123" },
        ],
      }],
    });

    const [pro] = await getPlans();

    expect(pro).toMatchObject({ id: "p1", name: "Pro", price: 129.9, recommended: true });
    expect(pro.features).toEqual(["Locales incluidos: 5", "Reportes en PDF"]);
  });
});
