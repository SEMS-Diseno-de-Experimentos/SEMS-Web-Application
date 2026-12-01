<script setup>
import { computed, ref, watch } from "vue";
import { useMutation, useQuery, useQueryClient } from "@tanstack/vue-query";
import { Target, Save, Check } from "lucide-vue-next";
import UiCard from "@/components/ui/UiCard.vue";
import UiCardTitle from "@/components/ui/UiCardTitle.vue";
import UiButton from "@/components/ui/UiButton.vue";
import UiField from "@/components/ui/UiField.vue";
import UiEmptyState from "@/components/ui/UiEmptyState.vue";
import {
  getGoals,
  saveGoals,
  legacyDeviceGoals,
  forgetLegacyDeviceGoals,
} from "@/services/goals.service";
import { useLangStore } from "@/stores/lang";
import { kwh as fmtKwh } from "@/lib/format";

/**
 * Metas de consumo: una mensual y una por equipo.
 *
 * Vive junto al monitoreo porque es ahi donde se comparan con lo medido. Antes
 * estaba en una pantalla de "perfil del establecimiento" cuyos otros campos
 * duplicaban datos del backend.
 */
const props = defineProps({
  userId: { type: String, required: true },
  consumption: { type: Array, default: () => [] },
});

const { t } = useLangStore();

const qc = useQueryClient();
const goals = ref({ monthlyKwh: 0, perDevice: {} });
const guardado = ref(false);
let timer = null;

// Todas las metas vienen de la cuenta: se ven igual en cualquier navegador.
// El monitoreo lee la misma consulta, asi que se entera del guardado al
// instante.
const { data: remotas } = useQuery({
  queryKey: computed(() => ["goals", props.userId]),
  queryFn: () => getGoals(props.userId),
  enabled: computed(() => Boolean(props.userId)),
});
watch(remotas, (g) => {
  if (!g) return;
  // Si la cuenta aun no tiene metas por equipo, se proponen las que quedaron
  // en este navegador de la version anterior; se suben al guardar.
  const perDevice = Object.keys(g.perDevice).length > 0
    ? g.perDevice
    : legacyDeviceGoals(props.userId);
  goals.value = { monthlyKwh: g.monthlyKwh, perDevice: { ...perDevice } };
}, { immediate: true });

const save = useMutation({
  mutationFn: () => saveGoals(props.userId, goals.value),
  onSuccess: (g) => {
    qc.setQueryData(["goals", props.userId], g);
    forgetLegacyDeviceGoals(props.userId);
    guardado.value = true;
    clearTimeout(timer);
    timer = setTimeout(() => (guardado.value = false), 2000);
  },
});

function onSave() {
  guardado.value = false;
  save.mutate();
}

const equipos = computed(() => props.consumption ?? []);
</script>

<template>
  <UiCard>
    <UiCardTitle>
      {{ t("Metas de consumo", "Usage goals") }}
      <template #action>
        <Target class="h-4 w-4 text-slate-300 dark:text-navy-700" />
      </template>
    </UiCardTitle>

    <form
      class="space-y-4"
      @submit.prevent="onSave"
    >
      <UiField :label="t('Meta mensual (kWh)', 'Monthly goal (kWh)')">
        <input
          v-model.number="goals.monthlyKwh"
          type="number"
          min="0"
          class="input-field"
        >
      </UiField>

      <div>
        <p class="mb-2 text-xs font-semibold uppercase tracking-wide text-slate-400">
          {{ t("Por dispositivo", "Per device") }}
        </p>
        <UiEmptyState
          v-if="equipos.length === 0"
          :message="t('Sin equipos con consumo medido.', 'No equipment with measured usage.')"
          :hint="t(
            'Las metas por equipo aparecen cuando hay consumo que comparar.',
            'Per-device goals show up once there is usage to compare against.',
          )"
        />
        <ul
          v-else
          class="space-y-2"
        >
          <li
            v-for="d in equipos"
            :key="d.deviceId"
            class="flex items-center justify-between gap-3"
          >
            <span class="min-w-0 flex-1 truncate text-sm text-slate-700 dark:text-slate-200">
              {{ d.deviceName }}
              <span class="text-xs text-slate-400">{{ fmtKwh(d.kwh) }}</span>
            </span>
            <!-- El ancho va en un contenedor: .input-field fija width: 100% y
                 un w-28 en el propio campo perdia, asi que la caja se comia la
                 fila y el nombre del equipo quedaba en cero. -->
            <div class="w-28 shrink-0">
              <input
                v-model.number="goals.perDevice[d.deviceId]"
                type="number"
                min="0"
                class="input-field"
                :aria-label="t(`Meta de ${d.deviceName} en kWh`, `${d.deviceName} goal in kWh`)"
                :placeholder="t('kWh', 'kWh')"
              >
            </div>
          </li>
        </ul>
      </div>

      <div class="flex items-center gap-3">
        <UiButton
          type="submit"
          :disabled="save.isPending.value"
        >
          <Save class="h-4 w-4" /> {{ t("Guardar metas", "Save goals") }}
        </UiButton>
        <span
          v-if="guardado"
          class="inline-flex items-center gap-1 text-sm font-semibold text-emerald-600 dark:text-emerald-400"
        >
          <Check class="h-4 w-4" /> {{ t("Guardado", "Saved") }}
        </span>
        <span
          v-if="save.isError.value"
          role="alert"
          class="text-sm font-semibold text-red-600 dark:text-red-400"
        >
          {{ t("No se pudieron guardar las metas.", "Couldn't save the goals.") }}
        </span>
      </div>
      <p class="text-xs text-slate-400">
        {{ t(
          "Las metas se guardan en tu cuenta.",
          "Goals are saved to your account.",
        ) }}
      </p>
    </form>
  </UiCard>
</template>
