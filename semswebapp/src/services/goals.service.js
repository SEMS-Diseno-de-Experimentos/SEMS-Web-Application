import { api, DEMO_MODE, delay } from "@/lib/api";

// Meta mensual de consumo del usuario (modulo de energia del backend).
//
// Antes vivia solo en localStorage, aunque el backend ya la guardaba: se perdia
// al cambiar de navegador o de equipo, y el resto del sistema no la veia.

const demoKey = (userId) => `sems-demo-monthly-goal-${userId}`;

/** @returns {Promise<number>} kWh; 0 si el usuario aun no fijo una meta. */
export async function getMonthlyGoal(userId) {
  if (DEMO_MODE) {
    await delay(200);
    try {
      return Number(localStorage.getItem(demoKey(userId))) || 0;
    } catch {
      return 0;
    }
  }
  const { data } = await api.get(`/api/v1/users/${userId}/goals`);
  return Number(data?.monthly_goal_kwh) || 0;
}

/** @returns {Promise<number>} la meta tal como quedo guardada. */
export async function saveMonthlyGoal(userId, monthlyKwh) {
  if (DEMO_MODE) {
    await delay(200);
    try {
      localStorage.setItem(demoKey(userId), String(monthlyKwh));
    } catch {
      /* modo privado: la demo sigue sin persistir */
    }
    return monthlyKwh;
  }
  const { data } = await api.put(`/api/v1/users/${userId}/goals`, {
    monthly_goal_kwh: monthlyKwh,
  });
  return Number(data?.monthly_goal_kwh) || 0;
}
