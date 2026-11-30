<script setup>
import { computed, ref, watch } from "vue";
import { useMutation, useQuery, useQueryClient } from "@tanstack/vue-query";
import { Target, Save, Check } from "lucide-vue-next";
import UiCard from "@/components/ui/UiCard.vue";
import UiCardTitle from "@/components/ui/UiCardTitle.vue";
import UiButton from "@/components/ui/UiButton.vue";
import UiField from "@/components/ui/UiField.vue";
import UiEmptyState from "@/components/ui/UiEmptyState.vue";
import { getDeviceGoals, saveDeviceGoals } from "@/lib/goalsStore";
import { getMonthlyGoal, saveMonthlyGoal } from "@/services/goals.service";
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
const goals = ref({ monthlyKwh: 0, perDevice: getDeviceGoals(props.userId) });
const guardado = ref(false);
let timer = null;

// La mensual viene de la cuenta: se ve igual en cualquier navegador.
const { data: monthly } = useQuery({
  queryKey: computed(() => ["goals", props.userId]),
  queryFn: () => getMonthlyGoal(props.userId),
  enabled: computed(() => Boolean(props.userId)),
});
watch(monthly, (kwh) => {
  if (kwh != null) goals.value.monthlyKwh = kwh;
}, { immediate: true });

const save = useMutation({
  mutationFn: () => saveMonthlyGoal(props.userId, Number(goals.value.monthlyKwh) || 0),
  onSuccess: (kwh) => {
    qc.setQueryData(["goals", props.userId], kwh);
    saveDeviceGoals(props.userId, goals.value.perDevice);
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
            <input
              v-model.number="goals.perDevice[d.deviceId]"
              type="number"
              min="0"
              class="input-field w-28"
              :placeholder="t('kWh', 'kWh')"
            >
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
          "La meta mensual se guarda en tu cuenta; las metas por equipo, en este navegador.",
          "The monthly goal is saved to your account; per-device goals, in this browser.",
        ) }}
      </p>
    </form>
  </UiCard>
</template>
