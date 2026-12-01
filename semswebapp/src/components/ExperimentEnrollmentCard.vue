<script setup>
// Inscripcion del local al piloto de alertas de demanda (capitulo VIII).
//
// El consentimiento es un requisito etico del diseno: en el grupo de control se
// retiene el aviso, y eso solo es aceptable si el responsable lo acepto sabiendo
// lo que implica. Por eso la casilla no viene marcada y el texto dice sin
// rodeos que parte de los avisos no le llegara.
import { computed, ref, watch } from "vue";
import { useQuery, useMutation, useQueryClient } from "@tanstack/vue-query";
import { FlaskConical } from "lucide-vue-next";
import UiCard from "@/components/ui/UiCard.vue";
import UiCardTitle from "@/components/ui/UiCardTitle.vue";
import UiBadge from "@/components/ui/UiBadge.vue";
import UiButton from "@/components/ui/UiButton.vue";
import { getEnrollment, enrollSite, withdrawSite } from "@/services/experiments.service";
import { storeToRefs } from "pinia";
import { useLangStore } from "@/stores/lang";

const props = defineProps({ siteId: { type: String, required: true } });

const langStore = useLangStore();
const { t } = langStore;
const { lang } = storeToRefs(langStore);
const qc = useQueryClient();
const acepto = ref(false);
const error = ref("");

const clave = computed(() => ["experiment-enrollment", props.siteId]);
const { data: inscripcion, isLoading } = useQuery({
  queryKey: clave,
  queryFn: () => getEnrollment(props.siteId),
});

const fecha = (iso) =>
  iso ? new Date(iso).toLocaleDateString(lang.value === "es" ? "es-PE" : "en-US") : "";

watch(() => props.siteId, () => {
  acepto.value = false;
  error.value = "";
});

const inscribir = useMutation({
  mutationFn: () => enrollSite(props.siteId),
  onSuccess: (d) => {
    qc.setQueryData(clave.value, d);
    acepto.value = false;
  },
  onError: () => (error.value = t("No se pudo inscribir el local.", "Couldn't enroll the site.")),
});

const retirar = useMutation({
  mutationFn: () => withdrawSite(props.siteId),
  onSuccess: () => qc.invalidateQueries({ queryKey: clave.value }),
  onError: () => (error.value = t("No se pudo retirar el local.", "Couldn't withdraw the site.")),
});
</script>

<template>
  <UiCard>
    <UiCardTitle>
      {{ t("Piloto de alertas de demanda", "Demand alert pilot") }}
      <template #action>
        <UiBadge
          v-if="inscripcion?.enrolled"
          color="green"
        >
          {{ t("Inscrito", "Enrolled") }}
        </UiBadge>
        <FlaskConical
          v-else
          class="h-4 w-4 text-slate-400"
        />
      </template>
    </UiCardTitle>

    <p class="text-sm text-slate-600 dark:text-slate-300">
      {{ t(
        "Estamos midiendo si el aviso al 85 % de la potencia contratada ayuda de verdad a evitar picos. Durante el piloto, cada vez que la demanda cruce el umbral el sistema decide al azar si te avisa, y con qué texto.",
        "We are measuring whether the warning at 85% of contracted power really helps avoid peaks. During the pilot, every time demand crosses the threshold the system randomly decides whether to alert you, and with which wording.",
      ) }}
    </p>
    <ul class="mt-3 list-disc space-y-1 pl-5 text-sm text-slate-600 dark:text-slate-300">
      <li>{{ t("Alrededor de un tercio de los avisos no se enviará: es el grupo de comparación.", "About one in three alerts will not be sent: that is the comparison group.") }}</li>
      <li>{{ t("Si la demanda supera el 100 % de lo contratado, siempre se te avisa.", "If demand goes above 100% of contracted power, you are always alerted.") }}</li>
      <li>{{ t("Solo se usan identificadores del local y lecturas; nunca tu nombre ni tu correo.", "Only site identifiers and readings are used; never your name or email.") }}</li>
      <li>{{ t("Puedes salir cuando quieras y vuelves a recibir todos los avisos.", "You can leave at any time and you get every alert again.") }}</li>
    </ul>

    <p
      v-if="isLoading"
      class="mt-4 text-sm text-slate-400"
    >
      {{ t("Cargando...", "Loading...") }}
    </p>

    <template v-else-if="inscripcion?.enrolled">
      <p class="mt-4 text-sm text-slate-500 dark:text-slate-400">
        {{ t("Consentimiento dado el", "Consent given on") }} {{ fecha(inscripcion.consentedAt) }}.
      </p>
      <UiButton
        variant="outline"
        class="mt-3"
        :disabled="retirar.isPending.value"
        @click="retirar.mutate()"
      >
        {{ t("Salir del piloto", "Leave the pilot") }}
      </UiButton>
    </template>

    <form
      v-else
      class="mt-4 space-y-3"
      @submit.prevent="inscribir.mutate()"
    >
      <label class="flex items-start gap-2 text-sm text-slate-700 dark:text-slate-200">
        <input
          v-model="acepto"
          type="checkbox"
          class="mt-0.5 h-4 w-4 rounded border-slate-300"
        >
        <span>{{ t(
          "Entiendo que durante el piloto parte de los avisos de este local se retendrán, y acepto participar.",
          "I understand that during the pilot some alerts for this site will be withheld, and I agree to take part.",
        ) }}</span>
      </label>
      <UiButton
        type="submit"
        :disabled="!acepto || inscribir.isPending.value"
      >
        {{ t("Inscribir el local", "Enroll the site") }}
      </UiButton>
    </form>

    <p
      v-if="error"
      role="alert"
      class="mt-3 text-sm font-medium text-rose-600 dark:text-rose-400"
    >
      {{ error }}
    </p>
  </UiCard>
</template>
