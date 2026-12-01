import { describe, it, expect } from "vitest";
import { espanolDe, textoEn } from "./alertText";

describe("espanolDe", () => {
  it("usa la version en espanol que manda el backend", () => {
    const es = espanolDe({ title: "Act now", message: "x", title_es: "Actúa ahora", message_es: "y" });
    expect(es).toEqual({ title: "Actúa ahora", message: "y" });
  });

  it("rehace en espanol una alerta de demanda antigua con sus cifras", () => {
    const es = espanolDe({
      alert_type: "DEMAND", severity: "WARNING", title: "Demand close to the contracted limit",
      message: "The site is at 90 kW of 100 kW contracted.", measured_kw: 90, contracted_kw: 100,
    });
    expect(es.title).toBe("Demanda cerca del límite contratado");
    expect(es.message).toContain("90 kW de 100 kW contratados");
    expect(es.message).toContain("Quedan 10 kW de margen");
  });

  it("no inventa la traduccion de un aviso accionable antiguo", () => {
    const es = espanolDe({
      alert_type: "DEMAND", severity: "WARNING", title: "Act now: demand at 90% of contracted",
      measured_kw: 90, contracted_kw: 100,
    });
    expect(es).toBeNull();
  });
});

describe("textoEn", () => {
  const alerta = { title: "Demand", message: "m", es: { title: "Demanda", message: "n" } };
  it("muestra espanol con la interfaz en espanol", () => {
    expect(textoEn(alerta, "es").title).toBe("Demanda");
  });
  it("muestra ingles con la interfaz en ingles", () => {
    expect(textoEn(alerta, "en").title).toBe("Demand");
  });
  it("cae al ingles si no hay version en espanol", () => {
    expect(textoEn({ title: "T", message: "m", es: null }, "es").title).toBe("T");
  });
});
