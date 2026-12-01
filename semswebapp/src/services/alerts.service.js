import { api, DEMO_MODE, delay } from "@/lib/api";
import { demoAlerts, demoThresholds, demoPreferences } from "@/lib/demoExtra";
import { listDevices } from "./devices.service";
import { espanolDe } from "@/lib/alertText";

// Modulo de alertas del backend.
const BASE = "/api/v1";

// --- Normalizacion: el backend usa snake_case y minusculas ---
function str(...vals) {
  for (const v of vals) if (typeof v === "string" && v) return v;
  return "";
}
// Las alertas de demanda llegan como WARNING (cerca del limite contratado) y
// CRITICAL (ya por encima). Antes ambas caian en MEDIUM, de modo que el aviso
// mas caro del producto —el que dispara el cargo por potencia de todo el mes—
// se veia igual que un umbral cualquiera.
function normSeverity(s) {
  const u = String(s ?? "").toUpperCase();
  if (u === "CRITICAL") return "HIGH";
  if (u === "WARNING") return "MEDIUM";
  return u === "HIGH" || u === "MEDIUM" || u === "LOW" ? u : "MEDIUM";
}
function normStatus(s) {
  switch (String(s ?? "").toLowerCase()) {
    case "resolved":
    case "closed":
    case "dismissed":
      return "RESOLVED";
    case "acknowledged":
      return "ACKNOWLEDGED";
    default:
      return "ACTIVE"; // open / pending / active
  }
}
function normType(t) {
  const s = String(t ?? "").toLowerCase();
  if (s.includes("anomaly")) return "ANOMALY";
  if (s.includes("inactiv")) return "INACTIVITY";
  if (s.includes("demand")) return "DEMAND";
  return "THRESHOLD";
}

const channelLabel = {
  EMAIL: "Correo electrónico",
  SMS: "SMS",
  PUSH: "Notificación push",
};

/** @returns {Promise<import("../types/alerts").Alert[]>} */
export async function getAlerts(userId, cargado = {}) {
  if (DEMO_MODE) {
    await delay();
    return demoAlerts;
  }
  // Los equipos solo sirven para poner nombre donde el backend manda un
  // identificador; si quien llama ya los tiene, se los pasa.
  const [{ data }, devices] = await Promise.all([
    api.get(`${BASE}/users/${userId}/alerts`),
    cargado.devices ?? listDevices(userId).catch(() => []),
  ]);
  const nameById = new Map(devices.map((d) => [d.deviceId, d.deviceName]));
  return (data ?? []).map((a) => {
    const id = str(a.device_id);
    return {
      id: str(a.alert_id),
      type: normType(a.alert_type),
      title: str(a.title, a.message, "Alerta"),
      deviceName: nameById.get(id) || (id ? `Dispositivo ${id.slice(0, 6)}` : ""),
      message: str(a.message),
      es: espanolDe(a),
      severity: normSeverity(a.severity),
      status: normStatus(a.status),
      createdAt: str(a.triggered_at).slice(0, 16).replace("T", " "),
    };
  });
}

/**
 * Cuenta de alertas sin resolver (para el KPI del dashboard).
 *
 * Si falla devuelve 0 en vez de propagar: un contador es lo ultimo que deberia
 * tumbar el panel entero.
 *
 * @returns {Promise<number>}
 */
export async function getUnreadAlertCount(userId) {
  if (DEMO_MODE) return demoAlerts.filter((a) => a.status !== "RESOLVED").length;
  try {
    const { data } = await api.get(`${BASE}/users/${userId}/alerts`);
    return (data ?? []).filter((a) => normStatus(a.status) !== "RESOLVED").length;
  } catch {
    return 0;
  }
}

export async function updateAlertStatus(id, status) {
  if (DEMO_MODE) {
    await delay(200);
    return;
  }
  // El backend espera el estado en minusculas; al resolver enviamos resolved_at.
  const backendStatus = status === "RESOLVED" ? "resolved" : status === "ACKNOWLEDGED" ? "acknowledged" : "open";
  const body = { status: backendStatus };
  if (status === "RESOLVED") body.resolved_at = new Date().toISOString();
  await api.patch(`${BASE}/alerts/${id}/status`, body);
}

/** @returns {Promise<import("../types/alerts").Threshold[]>} */
export async function getThresholds(userId, cargado = {}) {
  if (DEMO_MODE) {
    await delay();
    return demoThresholds;
  }
  const [{ data }, devices] = await Promise.all([
    api.get(`${BASE}/users/${userId}/thresholds`),
    cargado.devices ?? listDevices(userId).catch(() => []),
  ]);
  const nameById = new Map(devices.map((d) => [d.deviceId, d.deviceName]));
  return (data ?? []).map((t) => {
    const id = str(t.device_id);
    return {
      id: str(t.threshold_id),
      deviceName: nameById.get(id) || str(t.threshold_name) || (id ? `Dispositivo ${id.slice(0, 6)}` : "Umbral"),
      maxKwhPerDay: t.threshold_value ?? 0,
      enabled: Boolean(t.active),
    };
  });
}

/**
 * Crea un umbral de consumo para un dispositivo del usuario.
 * @param {{userId: string, deviceId: string, thresholdName: string, thresholdValue: number, metric?: string, operator?: string}} payload
 */
export async function createThreshold(payload) {
  if (DEMO_MODE) {
    await delay(300);
    return;
  }
  await api.post(`${BASE}/thresholds`, {
    user_id: payload.userId,
    device_id: payload.deviceId,
    threshold_name: payload.thresholdName,
    threshold_value: payload.thresholdValue,
    metric: payload.metric ?? "consumption_kwh",
    operator: payload.operator ?? ">",
    active: true,
  });
}

/** @returns {Promise<import("../types/alerts").NotificationPreference[]>} */
export async function getNotificationPreferences(userId) {
  if (DEMO_MODE) {
    await delay(250);
    return demoPreferences;
  }
  const { data } = await api.get(`${BASE}/users/${userId}/notification-preferences`);
  return (data ?? []).map((p) => {
    const channel = String(p.channel ?? "email").toUpperCase();
    return {
      channel,
      label: channelLabel[channel] ?? channel,
      enabled: Boolean(p.enabled),
    };
  });
}

export async function updateNotificationPreference(userId, channel, enabled) {
  if (DEMO_MODE) {
    await delay(150);
    return;
  }
  await api.post(`${BASE}/notification-preferences`, {
    user_id: userId,
    channel: channel.toLowerCase(),
    enabled,
    min_severity: "medium",
  });
}
