import { api, DEMO_MODE } from "@/lib/api";

// Eventos de producto del plan de seguimiento (seccion 8.2.8 del informe).
//
// Solo se mandan los que nacen en el navegador. Los que deciden el experimento
// (cruce del umbral, aviso enviado, recuperacion) los registra el servidor:
// un bloqueador o una pestana cerrada no pueden hacerlos desaparecer.

const enviados = new Set();

/**
 * Registra un evento. Nunca lanza: medir no puede romper la pantalla.
 *
 * @param {"zone_breakdown_viewed"|"bill_estimate_viewed"|"site_comparison_viewed"|"insight_viewed"} name
 * @param {{ siteId?: string, properties?: Record<string, string|number|boolean|null>, onceKey?: string }} [opts]
 *   `onceKey` evita contar dos veces la misma vista mientras dura la sesion,
 *   por ejemplo al volver a la pestana y que la consulta se refresque.
 */
export async function trackEvent(name, { siteId, properties, onceKey } = {}) {
  if (DEMO_MODE) return;
  if (onceKey) {
    if (enviados.has(onceKey)) return;
    enviados.add(onceKey);
  }
  try {
    await api.post("/api/v1/product-events", {
      name,
      site_id: siteId || null,
      properties: properties ?? {},
    });
  } catch {
    // Un evento perdido es aceptable; una vista rota por medirla, no.
  }
}

/** Solo para las pruebas. */
export function _resetTracking() {
  enviados.clear();
}
