import { describe, expect, it } from "vitest";
import { kwh, pct, soles } from "./format";

describe("formato", () => {
  it("soles con dos decimales y separador peruano", () => {
    // Intl separa el simbolo con un espacio no separable (U+00A0).
    expect(soles(1234.5)).toBe("S/\u00a01,234.50");
  });

  it("energia con un decimal como maximo", () => {
    expect(kwh(1234.56)).toBe("1,234.6 kWh");
    expect(kwh(10)).toBe("10 kWh");
  });

  it("porcentaje redondeado", () => {
    expect(pct(12.6)).toBe("13%");
  });
});
