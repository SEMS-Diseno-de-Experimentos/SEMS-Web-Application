<script setup>
// Resultados del experimento de alertas de demanda (secciones 8.2 y 8.4).
//
// Muestra lo mismo que se va a presentar: proporcion de recuperacion a tiempo
// por brazo con su intervalo, la diferencia con su intervalo y el p de Fisher,
// y si ya se alcanzo el tamano de muestra planificado. Mientras no se alcance,
// el panel lo dice en lugar de dejar que una diferencia temprana parezca un
// resultado.
import { computed, ref } from "vue";
import { useQuery } from "@tanstack/vue-query";
import { FlaskConical, Download } from "lucide-vue-next";
import UiCard from "@/components/ui/UiCard.vue";
import UiCardTitle from "@/components/ui/UiCardTitle.vue";
import UiBadge from "@/components/ui/UiBadge.vue";
import UiButton from "@/components/ui/UiButton.vue";
import UiLoading from "@/components/ui/UiLoading.vue";
import UiErrorState from "@/components/ui/UiErrorState.vue";
import { getExperimentAccess, getExperimentResults, downloadEpisodesCsv } from "@/services/experiments.service";
import { useLangStore } from "@/stores/lang";

const { t } = useLangStore();

const hace90 = new Date(Date.now() - 90 * 86400000).toISOString().slice(0, 10);
const desde = ref(hace90);
const hasta = ref("");
// Fin inclusivo: se pide hasta el comienzo del dia siguiente.
const rango = computed(() => ({
  from: desde.value ? `${desde.value}T00:00:00Z` : undefined,
  to: hasta.value ? new Date(Date.parse(`${hasta.value}T00:00:00Z`) + 86400000).toISOString() : undefined,
}));

const { data: acceso, isLoading: cargandoAcceso } = useQuery({
  queryKey: ["experiment-access"],
  queryFn: getExperimentAccess,
});

const { data: r, isLoading, isError } = useQuery({
  queryKey: computed(() => ["experiment-results", desde.value, hasta.value]),
  queryFn: () => getExperimentResults(rango.value),
  enabled: computed(() => Boolean(acceso.value?.analyst)),
});

const NOMBRE_BRAZO = {
  CONTROL: ["Control (sin aviso)", "Control (no alert)"],
  A: ["A: valor medido", "A: measured value"],
  B: ["B: texto accionable", "B: actionable text"],
  "A+B": ["Con aviso (A+B)", "With alert (A+B)"],
};

const pct = (x) => (x == null ? "—" : `${(x * 100).toFixed(1)}%`);
const pp = (x) => (x == null ? "—" : `${x >= 0 ? "+" : ""}${(x * 100).toFixed(1)} pp`);
const p = (x) => (x == null ? "—" : x < 0.001 ? "< 0.001" : x.toFixed(3));

const descargando = ref(false);
async function descargar() {
  descargando.value = true;
  try {
    await downloadEpisodesCsv(rango.value);
  } finally {
    descargando.value = false;
  }
}
</script>

<template>
  <div class="space-y-6">
    <div>
      <h2 class="font-display text-2xl font-extrabold text-slate-900 dark:text-white">
        {{ t("Experimento: alertas de demanda", "Experiment: demand alerts") }}
      </h2>
      <p class="text-sm text-slate-500 dark:text-slate-400">
        {{ t(
          "E1 mide si el aviso provoca la bajada; E2, si el texto accionable funciona mejor que el número.",
          "E1 measures whether the alert causes the drop; E2, whether the actionable text works better than the number.",
        ) }}
      </p>
    </div>

    <UiLoading v-if="cargandoAcceso" />

    <UiCard v-else-if="!acceso?.analyst">
      <p class="text-sm text-slate-600 dark:text-slate-300">
        {{ t(
          "Solo el equipo que analiza el experimento puede ver estos resultados.",
          "Only the team analysing the experiment can see these results.",
        ) }}
      </p>
    </UiCard>

    <template v-else>
      <div class="flex flex-wrap items-end gap-3">
        <label class="text-sm text-slate-600 dark:text-slate-300">
          <span class="mb-1 block font-medium">{{ t("Desde", "From") }}</span>
          <input
            v-model="desde"
            type="date"
            class="input-field"
          >
        </label>
        <label class="text-sm text-slate-600 dark:text-slate-300">
          <span class="mb-1 block font-medium">{{ t("Hasta", "To") }}</span>
          <input
            v-model="hasta"
            type="date"
            class="input-field"
          >
        </label>
        <UiButton
          variant="outline"
          :disabled="descargando"
          @click="descargar"
        >
          <Download class="h-4 w-4" />
          {{ t("Descargar episodios (CSV)", "Download episodes (CSV)") }}
        </UiButton>
      </div>

      <UiLoading v-if="isLoading" />
      <UiErrorState v-else-if="isError" />

      <template v-else-if="r">
        <div class="grid gap-4 sm:grid-cols-4">
          <UiCard>
            <p class="text-xs text-slate-500">
              {{ t("Locales en el piloto", "Sites in the pilot") }}
            </p>
            <p class="text-2xl font-bold">
              {{ r.enrolledSites }}
            </p>
          </UiCard>
          <UiCard>
            <p class="text-xs text-slate-500">
              {{ t("Episodios", "Episodes") }}
            </p>
            <p class="text-2xl font-bold">
              {{ r.episodesTotal }}
            </p>
          </UiCard>
          <UiCard>
            <p class="text-xs text-slate-500">
              {{ t("En curso", "In progress") }}
            </p>
            <p class="text-2xl font-bold">
              {{ r.episodesInProgress }}
            </p>
          </UiCard>
          <UiCard>
            <p class="text-xs text-slate-500">
              {{ t("Excluidos (corte de seguridad)", "Excluded (safety cutoff)") }}
            </p>
            <p class="text-2xl font-bold">
              {{ r.episodesExcluded }}
            </p>
          </UiCard>
        </div>

        <UiCard>
          <UiCardTitle>
            {{ t("Recuperación a tiempo por brazo", "On-time recovery by arm") }}
            <template #action>
              <FlaskConical class="h-4 w-4 text-slate-400" />
            </template>
          </UiCardTitle>
          <div class="overflow-x-auto">
            <table class="w-full text-left text-sm">
              <thead class="text-xs uppercase text-slate-500">
                <tr>
                  <th class="py-2 pr-4">
                    {{ t("Brazo", "Arm") }}
                  </th>
                  <th class="py-2 pr-4">
                    {{ t("Episodios", "Episodes") }}
                  </th>
                  <th class="py-2 pr-4">
                    {{ t("Bajan en 30 min", "Drop within 30 min") }}
                  </th>
                  <th class="py-2 pr-4">
                    {{ t("IC 95 %", "95% CI") }}
                  </th>
                  <th class="py-2 pr-4">
                    {{ t("Mediana (min)", "Median (min)") }}
                  </th>
                  <th class="py-2">
                    {{ t("Avisos abiertos", "Alerts opened") }}
                  </th>
                </tr>
              </thead>
              <tbody>
                <tr
                  v-for="a in r.arms"
                  :key="a.arm"
                  class="border-t border-slate-100 dark:border-navy-800"
                >
                  <td class="py-2 pr-4 font-medium">
                    {{ t(...(NOMBRE_BRAZO[a.arm] ?? [a.arm, a.arm])) }}
                  </td>
                  <td class="py-2 pr-4">
                    {{ a.episodes }}
                  </td>
                  <td class="py-2 pr-4">
                    {{ a.recoveredOnTime }} ({{ pct(a.rate) }})
                  </td>
                  <td class="py-2 pr-4">
                    {{ pct(a.ciLow) }} – {{ pct(a.ciHigh) }}
                  </td>
                  <td class="py-2 pr-4">
                    {{ a.medianMinutes ?? "—" }}
                  </td>
                  <td class="py-2">
                    {{ a.arm === "CONTROL" ? "—" : `${a.alertsOpened} / ${a.alertsSent}` }}
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </UiCard>

        <div class="grid gap-6 lg:grid-cols-2">
          <UiCard
            v-for="c in r.comparisons"
            :key="c.name"
          >
            <UiCardTitle>
              {{ c.name }}
              <template #action>
                <UiBadge
                  v-if="c.exploratory"
                  color="amber"
                >
                  {{ t("Exploratorio", "Exploratory") }}
                </UiBadge>
                <UiBadge
                  v-else-if="!c.reachesSampleSize"
                  color="slate"
                >
                  {{ t("Muestra incompleta", "Sample incomplete") }}
                </UiBadge>
                <UiBadge
                  v-else
                  :color="c.significant ? 'green' : 'rose'"
                >
                  {{ c.significant ? t("Significativo", "Significant") : t("No significativo", "Not significant") }}
                </UiBadge>
              </template>
            </UiCardTitle>
            <dl class="grid grid-cols-2 gap-x-4 gap-y-2 text-sm">
              <dt class="text-slate-500">
                {{ t("Diferencia", "Difference") }}
              </dt>
              <dd class="font-semibold">
                {{ pp(c.difference) }}
              </dd>
              <dt class="text-slate-500">
                {{ t("IC 95 % (Newcombe)", "95% CI (Newcombe)") }}
              </dt>
              <dd>{{ pp(c.ciLow) }} {{ t("a", "to") }} {{ pp(c.ciHigh) }}</dd>
              <dt class="text-slate-500">
                p (Fisher)
              </dt>
              <dd>{{ p(c.pValueFisher) }}</dd>
              <dt class="text-slate-500">
                p (z)
              </dt>
              <dd>{{ p(c.pValueZ) }}</dd>
              <dt class="text-slate-500">
                {{ t("Efecto mínimo", "Minimum effect") }}
              </dt>
              <dd>{{ pp(c.minimumEffect) }}</dd>
              <dt class="text-slate-500">
                {{ t("Muestra", "Sample") }}
              </dt>
              <dd>
                {{ c.treatmentEpisodes }} / {{ c.controlEpisodes }}
                {{ t("de", "of") }} {{ c.requiredPerGroup }} {{ t("por grupo", "per group") }}
              </dd>
            </dl>
            <p class="mt-3 text-sm text-slate-600 dark:text-slate-300">
              {{ c.reading }}
            </p>
          </UiCard>
        </div>

        <UiCard>
          <UiCardTitle>{{ t("Agrupamiento por local", "Clustering by site") }}</UiCardTitle>
          <p class="text-sm text-slate-600 dark:text-slate-300">
            {{ t(
              "Los episodios de un mismo local se parecen entre sí; contarlos como independientes inflaría la significancia (sección 8.2.3).",
              "Episodes from the same site resemble each other; counting them as independent would inflate significance (section 8.2.3).",
            ) }}
          </p>
          <dl class="mt-3 grid grid-cols-2 gap-x-4 gap-y-2 text-sm sm:grid-cols-4">
            <dt class="text-slate-500">
              {{ t("Locales con episodios", "Sites with episodes") }}
            </dt>
            <dd>{{ r.clustering.sites }}</dd>
            <dt class="text-slate-500">
              {{ t("Episodios por local", "Episodes per site") }}
            </dt>
            <dd>{{ r.clustering.meanEpisodesPerSite }}</dd>
            <dt class="text-slate-500">
              ICC
            </dt>
            <dd>{{ r.clustering.icc ?? t("aún no estimable", "not estimable yet") }}</dd>
            <dt class="text-slate-500">
              {{ t("Efecto de diseño", "Design effect") }}
            </dt>
            <dd>{{ r.clustering.designEffect }}</dd>
          </dl>
        </UiCard>
      </template>
    </template>
  </div>
</template>
