import { describe, expect, it } from "vitest";
import { DEVICE_LIMIT, SITE_LIMIT, hasTier, isPlanQuotaError, tierFromName } from "./plan";

describe("tierFromName", () => {
  it.each([
    ["Básico", "basico"],
    ["Pro", "pro"],
    ["Enterprise", "enterprise"],
    // Nombres del catalogo anterior: una suscripcion vieja sigue valiendo lo mismo.
    ["Plus", "pro"],
    ["Free", "basico"],
    [undefined, "basico"],
  ])("%s -> %s", (nombre, nivel) => {
    expect(tierFromName(nombre)).toBe(nivel);
  });
});

describe("hasTier", () => {
  it("un nivel alcanza a los inferiores y no a los superiores", () => {
    expect(hasTier("pro", "basico")).toBe(true);
    expect(hasTier("pro", "pro")).toBe(true);
    expect(hasTier("pro", "enterprise")).toBe(false);
  });
});

describe("cupos", () => {
  it("son los mismos que siembra el backend", () => {
    expect(SITE_LIMIT).toEqual({ basico: 1, pro: 5, enterprise: Infinity });
    expect(DEVICE_LIMIT).toEqual({ basico: 10, pro: 50, enterprise: Infinity });
  });
});

describe("isPlanQuotaError", () => {
  const respuesta = (status, message) => ({ response: { status, data: { message } } });

  it("reconoce el 409 del cupo del plan", () => {
    expect(isPlanQuotaError(respuesta(409,
      "the Básico plan includes 10 device(s) per site; change the plan to register another one")))
      .toBe(true);
  });

  it("no confunde un 409 por codigo repetido con el cupo", () => {
    expect(isPlanQuotaError(respuesta(409, "a device with that external_device_code already exists")))
      .toBe(false);
  });

  it("ignora otros estados y errores sin respuesta", () => {
    expect(isPlanQuotaError(respuesta(400, "plan includes"))).toBe(false);
    expect(isPlanQuotaError(new Error("Network Error"))).toBe(false);
    expect(isPlanQuotaError(undefined)).toBe(false);
  });
});
