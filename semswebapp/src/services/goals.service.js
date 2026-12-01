import { api, DEMO_MODE, delay } from "@/lib/api";

// Metas de consumo del usuario (modulo de energia del backend): la mensual y
// la de cada equipo.
//
// Antes la mensual vivia en localStorage y las de equipo siguieron ahi hasta
// que la API aprendio a guardarlas: se perdian al cambiar de navegador y nadie
// mas las veia.

/**
 * @typedef {object} Goals
 * @property {number} monthlyKwh
 * @property {Record<string, number>} perDevice  deviceId -> meta kWh
 */

const demoKey = (userId) => `sems-demo-goals-${userId}`;

/** @returns {Goals} */
export function fromApi(data) {
  const perDevice = {};
  for (const d of data?.device_goals ?? []) {
    if (d?.device_id && Number(d.monthly_goal_kwh) > 0) {
      perDevice[d.device_id] = Number(d.monthly_goal_kwh);
    }
  }
  return { monthlyKwh: Number(data?.monthly_goal_kwh) || 0, perDevice };
}

/** Cuerpo del PUT. Las metas vacias o en cero no se envian: equivalen a no tenerla. */
export function toApi({ monthlyKwh, perDevice }) {
  return {
    monthly_goal_kwh: Number(monthlyKwh) || 0,
    device_goals: Object.entries(perDevice ?? {})
      .map(([device_id, kwh]) => ({ device_id, monthly_goal_kwh: Number(kwh) || 0 }))
      .filter((d) => d.monthly_goal_kwh > 0),
  };
}

/** @returns {Promise<Goals>} */
export async function getGoals(userId) {
  if (DEMO_MODE) {
    await delay(200);
    try {
      return fromApi(JSON.parse(localStorage.getItem(demoKey(userId)) ?? "null"));
    } catch {
      return fromApi(null);
    }
  }
  const { data } = await api.get(`/api/v1/users/${userId}/goals`);
  return fromApi(data);
}

/** @returns {Promise<Goals>} las metas tal como quedaron guardadas. */
export async function saveGoals(userId, goals) {
  const body = toApi(goals);
  if (DEMO_MODE) {
    await delay(200);
    try {
      localStorage.setItem(demoKey(userId), JSON.stringify(body));
    } catch {
      /* modo privado: la demo sigue sin persistir */
    }
    return fromApi(body);
  }
  const { data } = await api.put(`/api/v1/users/${userId}/goals`, body);
  return fromApi(data);
}

/**
 * Metas por equipo que quedaron en este navegador de la version anterior.
 * Se ofrecen una vez para no perderlas y se borran al guardar en la cuenta.
 */
export function legacyDeviceGoals(userId) {
  try {
    return JSON.parse(localStorage.getItem(`sems-goals-${userId}`) ?? "null")?.perDevice ?? {};
  } catch {
    return {};
  }
}

export function forgetLegacyDeviceGoals(userId) {
  try {
    localStorage.removeItem(`sems-goals-${userId}`);
  } catch {
    /* nada que borrar */
  }
}
