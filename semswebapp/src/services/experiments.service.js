import { api, DEMO_MODE, delay } from "@/lib/api";

// Experimento de alertas de demanda (capitulo VIII): inscripcion del local al
// piloto, apertura del aviso y resultados para quien analiza.

const BASE = "/api/v1/experiments/demand-alerts";

/** Si quien llama puede ver los resultados. */
export async function getExperimentAccess() {
  if (DEMO_MODE) return { analyst: false };
  try {
    const { data } = await api.get(`${BASE}/access`);
    return { analyst: Boolean(data?.analyst) };
  } catch {
    // Sin respuesta no se muestra el panel: es preferible a mostrarlo vacio.
    return { analyst: false };
  }
}

function mapEnrollment(d) {
  return {
    siteId: d.site_id,
    enrolled: Boolean(d.enrolled),
    consentedAt: d.consented_at ?? null,
    withdrawnAt: d.withdrawn_at ?? null,
  };
}

export async function getEnrollment(siteId) {
  if (DEMO_MODE) {
    await delay(150);
    return { siteId, enrolled: false, consentedAt: null, withdrawnAt: null };
  }
  const { data } = await api.get(`${BASE}/sites/${siteId}/enrollment`);
  return mapEnrollment(data);
}

/** Inscribe el local. El backend exige `consent: true`. */
export async function enrollSite(siteId) {
  if (DEMO_MODE) {
    await delay(200);
    return { siteId, enrolled: true, consentedAt: new Date().toISOString(), withdrawnAt: null };
  }
  const { data } = await api.put(`${BASE}/sites/${siteId}/enrollment`, { consent: true });
  return mapEnrollment(data);
}

export async function withdrawSite(siteId) {
  if (DEMO_MODE) {
    await delay(200);
    return;
  }
  await api.delete(`${BASE}/sites/${siteId}/enrollment`);
}

/** Marca la apertura del aviso que llego por correo. Nunca lanza. */
export async function markEpisodeOpened(episodeId, channel = "email") {
  if (DEMO_MODE || !episodeId) return;
  try {
    await api.post(`${BASE}/episodes/${episodeId}/opened`, { channel });
  } catch {
    // Si falla no se reintenta: marcar tarde falsearia la latencia.
  }
}

function mapArm(a) {
  return {
    arm: a.arm,
    episodes: a.episodes,
    recoveredOnTime: a.recovered_on_time,
    rate: a.rate,
    ciLow: a.ci_low,
    ciHigh: a.ci_high,
    medianMinutes: a.median_minutes_to_recovery,
    alertsSent: a.alerts_sent,
    alertsOpened: a.alerts_opened,
  };
}

function mapComparison(c) {
  return {
    name: c.name,
    treatment: c.treatment,
    control: c.control,
    minimumEffect: c.minimum_effect,
    requiredPerGroup: c.required_per_group,
    treatmentEpisodes: c.treatment_episodes,
    controlEpisodes: c.control_episodes,
    difference: c.difference,
    ciLow: c.ci_low,
    ciHigh: c.ci_high,
    z: c.z,
    pValueZ: c.p_value_z,
    pValueFisher: c.p_value_fisher,
    significant: c.significant,
    reachesSampleSize: c.reaches_sample_size,
    exploratory: c.exploratory,
    reading: c.reading,
  };
}

/** Resultados de E1 y E2. `from`/`to` en ISO; por defecto, los ultimos 90 dias. */
export async function getExperimentResults({ from, to } = {}) {
  const { data } = await api.get(`${BASE}/results`, { params: { from, to } });
  return {
    from: data.from,
    to: data.to,
    enrolledSites: data.enrolled_sites,
    episodesTotal: data.episodes_total,
    episodesInProgress: data.episodes_in_progress,
    episodesExcluded: data.episodes_excluded,
    arms: (data.arms ?? []).map(mapArm),
    comparisons: (data.comparisons ?? []).map(mapComparison),
    clustering: {
      sites: data.clustering?.sites ?? 0,
      meanEpisodesPerSite: data.clustering?.mean_episodes_per_site ?? 0,
      icc: data.clustering?.icc ?? null,
      designEffect: data.clustering?.design_effect ?? 1,
      requiredPerGroupAdjusted: data.clustering?.required_per_group_adjusted ?? null,
    },
  };
}

/** Descarga los episodios en CSV con la sesion actual. */
export async function downloadEpisodesCsv({ from, to } = {}) {
  const { data } = await api.get(`${BASE}/episodes.csv`, { params: { from, to }, responseType: "blob" });
  const url = URL.createObjectURL(data);
  const a = document.createElement("a");
  a.href = url;
  a.download = "demand-alert-episodes.csv";
  a.click();
  URL.revokeObjectURL(url);
}
