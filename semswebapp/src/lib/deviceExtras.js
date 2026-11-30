// Datos extra del dispositivo (ubicacion y perfil de consumo) guardados
// localmente por dispositivo. El backend aun no expone estos campos.

/**
 * @typedef {object} ConsumptionProfile
 * @property {string} id
 * @property {string} name
 * @property {string} nameEn  nombre en ingles, para la interfaz en ese idioma
 * @property {number} watts  potencia nominal de referencia
 */

/**
 * Perfiles de consumo predefinidos (RF-ANL-01): potencia nominal por modelo.
 * @type {ConsumptionProfile[]}
 */
export const CONSUMPTION_PROFILES = [
  { id: "none", name: "Sin perfil", nameEn: "No profile", watts: 0 },
  { id: "cold_room", name: "Cámara de frío", nameEn: "Cold room", watts: 3000 },
  { id: "display_fridge", name: "Exhibidor refrigerado", nameEn: "Refrigerated display", watts: 800 },
  { id: "island_freezer", name: "Congelador de isla", nameEn: "Island freezer", watts: 600 },
  { id: "hvac_package", name: "Climatización central", nameEn: "Central HVAC", watts: 7000 },
  { id: "hvac_split", name: "Split 24.000 BTU", nameEn: "24,000 BTU split", watts: 2200 },
  { id: "oven", name: "Horno eléctrico", nameEn: "Electric oven", watts: 4000 },
  { id: "compressor", name: "Compresor", nameEn: "Compressor", watts: 2500 },
  { id: "extractor", name: "Extractor / ventilación", nameEn: "Extractor / ventilation", watts: 750 },
  { id: "lighting_floor", name: "Iluminación de sala (circuito)", nameEn: "Floor lighting (circuit)", watts: 1500 },
  { id: "pos", name: "Caja / POS", nameEn: "Checkout / POS", watts: 150 },
];

/** @returns {ConsumptionProfile} */
export function profileById(id) {
  return CONSUMPTION_PROFILES.find((p) => p.id === id) ?? CONSUMPTION_PROFILES[0];
}

/**
 * @typedef {object} DeviceExtras
 * @property {string} location
 * @property {string} profileId
 */

const key = (deviceId) => `sems-devx-${deviceId}`;

/** @returns {DeviceExtras} */
export function getDeviceExtras(deviceId) {
  try {
    const raw = localStorage.getItem(key(deviceId));
    if (raw) return JSON.parse(raw);
  } catch {
    /* dato corrupto: caemos a los valores por defecto */
  }
  return { location: "", profileId: "none" };
}

export function saveDeviceExtras(deviceId, extras) {
  if (!deviceId) return;
  localStorage.setItem(key(deviceId), JSON.stringify(extras));
}
