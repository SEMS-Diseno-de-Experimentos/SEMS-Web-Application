// Niveles de plan y que desbloquea cada uno.
//
// Los niveles se llaman como los planes que vende el producto —Básico, Pro y
// Enterprise— y no free/plus/pro. No es cosmetico: el nivel se deducia del
// nombre del plan buscando "plus" y "pro", de modo que un cliente de Básico o
// de Enterprise caia en el nivel mas bajo y seguia viendo el muro de "mejora tu
// plan" en Analitica y en Reportes, que es justo lo que habia pagado.

/** @typedef {"basico" | "pro" | "enterprise"} PlanTier */

const ORDER = ["basico", "pro", "enterprise"];

/** @type {Record<PlanTier, string>} */
export const TIER_LABEL = {
  basico: "Básico",
  pro: "Pro",
  enterprise: "Enterprise",
};

/**
 * Deriva el nivel a partir del nombre del plan de la suscripcion.
 *
 * Reconoce tambien los nombres antiguos (Free, Plus) para que una suscripcion
 * creada antes del cambio de catalogo siga valiendo lo mismo. "Enterprise" se
 * comprueba antes que "pro" porque el nombre antiguo "Pro" era el nivel mas
 * alto y hoy es el intermedio.
 *
 * @param {string} [name]
 * @returns {PlanTier}
 */
export function tierFromName(name) {
  const n = (name ?? "").toLowerCase();
  if (n.includes("enterprise")) return "enterprise";
  if (n.includes("pro") || n.includes("plus")) return "pro";
  return "basico";
}

/**
 * El nivel actual alcanza el requerido? (basico < pro < enterprise)
 * @param {PlanTier} current
 * @param {PlanTier} required
 */
export function hasTier(current, required) {
  return ORDER.indexOf(current) >= ORDER.indexOf(required);
}

/**
 * Locales incluidos en cada plan, igual que el cupo que aplica el backend.
 *
 * Tenerlo aqui es lo que permite avisar antes de intentar el alta, en vez de
 * dejar que el servidor responda 409 con el formulario ya rellenado.
 */
export const SITE_LIMIT = {
  basico: 1,
  pro: 5,
  enterprise: Number.POSITIVE_INFINITY,
};

/**
 * Medidores por local que concede cada plan (Enterprise = ilimitado).
 *
 * Los numeros son los del catalogo que siembra el backend
 * (PlanSeeder, DEVICES_PER_SITE_LIMIT): 10, 50 e ilimitado. Antes aqui habia
 * 3 y 10, de modo que la pantalla cortaba al cliente de Basico en 3 equipos
 * cuando su plan le daba 10, y al de Pro en 10 cuando le daba 50: le ofrecia
 * menos de lo que habia pagado.
 */
export const DEVICE_LIMIT = {
  basico: 10,
  pro: 50,
  enterprise: Number.POSITIVE_INFINITY,
};

/**
 * El error es el 409 de una prueba gratis que ya vencio?
 *
 * Al vencer la prueba el backend deja el cupo en cero, y el aviso nombra el
 * "plan" como "free trial (ended)". Se explica aparte porque la salida no es
 * retirar algo sino elegir un plan.
 *
 * @param {unknown} error
 */
export function isTrialEndedError(error) {
  const res = /** @type {any} */ (error)?.response;
  return res?.status === 409 && /free trial/i.test(res?.data?.message ?? "");
}

/**
 * El error es el 409 del backend por agotar el cupo del plan?
 *
 * El servidor tambien responde 409 por un codigo repetido, y cada caso pide una
 * salida distinta (cambiar de plan o corregir el codigo). Se distinguen por el
 * mensaje, que en el cupo siempre dice "plan includes". Incluye el de la prueba
 * vencida, que el backend expresa como un cupo de cero.
 *
 * @param {unknown} error
 */
export function isPlanQuotaError(error) {
  const res = /** @type {any} */ (error)?.response;
  return res?.status === 409 && /plan includes/i.test(res?.data?.message ?? "");
}
