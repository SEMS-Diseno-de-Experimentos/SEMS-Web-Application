// Metas de consumo por dispositivo.
//
// La meta mensual ya no vive aqui: se guarda en el backend (goals.service.js).
// Las metas por equipo siguen en el navegador porque la API solo admite una
// meta mensual por usuario. El resto del perfil que vivia aqui —tipo de
// establecimiento, numero de zonas, ubicacion— se retiro antes: eran copias
// locales de datos que ya existen en la organizacion y en el local.

import { ref } from "vue";

/**
 * Cambia cada vez que se guardan metas. Quien lee las metas fuera de GoalsCard
 * (el monitoreo marca a quien se pasa) depende de esto para enterarse del
 * guardado sin recargar: localStorage por si solo no es reactivo.
 */
export const goalsVersion = ref(0);

const goalsKey = (userId) => `sems-goals-${userId}`;

/** @returns {Record<string, number>} deviceId -> meta kWh */
export function getDeviceGoals(userId) {
  try {
    const raw = localStorage.getItem(goalsKey(userId));
    if (raw) return JSON.parse(raw).perDevice ?? {};
  } catch {
    /* dato corrupto: caemos a metas vacias */
  }
  return {};
}

export function saveDeviceGoals(userId, perDevice) {
  try {
    localStorage.setItem(goalsKey(userId), JSON.stringify({ perDevice }));
  } catch {
    // En modo privado localStorage puede lanzar; la meta por equipo es una
    // comodidad, no un dato critico, asi que fallar en silencio es preferible
    // a romper la pantalla.
  }
  goalsVersion.value += 1;
}
