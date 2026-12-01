<script setup>
import { computed } from "vue";
import { useQuery } from "@tanstack/vue-query";
import { storeToRefs } from "pinia";
import { getMySubscription } from "@/services/subscriptions.service";
import { useAuthStore } from "@/stores/auth";
import { useLangStore } from "@/stores/lang";

/**
 * Aviso de la prueba gratis en todas las pantallas.
 *
 * Aparece la ultima semana de prueba y cuando ya vencio. Sin el, la cuenta se
 * enteraba de que la prueba habia terminado al intentar agregar un equipo y
 * recibir un rechazo. Comparte la consulta de la suscripcion con el resto de
 * la aplicacion, asi que no agrega peticiones.
 */
const { user } = storeToRefs(useAuthStore());
const { t } = useLangStore();

const { data: sub } = useQuery({
  queryKey: computed(() => ["subscription", user.value?.id]),
  queryFn: () => getMySubscription(user.value.id),
  enabled: computed(() => Boolean(user.value)),
});

const vencida = computed(() => sub.value?.status === "EXPIRED");
const porVencer = computed(
  () => sub.value?.status === "TRIAL" && (sub.value?.trialDaysLeft ?? 99) <= 7
);
</script>

<template>
  <div
    v-if="vencida || porVencer"
    role="status"
    :class="[
      'mb-5 flex flex-wrap items-center justify-between gap-3 rounded-lg border px-4 py-3 text-sm',
      vencida
        ? 'border-rose-200 bg-rose-50 text-rose-800 dark:border-rose-500/30 dark:bg-rose-500/10 dark:text-rose-300'
        : 'border-amber-200 bg-amber-50 text-amber-800 dark:border-amber-500/30 dark:bg-amber-500/10 dark:text-amber-300',
    ]"
  >
    <span v-if="vencida">
      {{ t(
        "Tu prueba gratis terminó. Tus datos siguen aquí, pero para agregar locales, medidores o equipos necesitas un plan.",
        "Your free trial has ended. Your data is still here, but you need a plan to add sites, meters or devices.",
      ) }}
    </span>
    <span v-else>
      {{ t(
        `Te quedan ${sub.trialDaysLeft} días de prueba gratis.`,
        `${sub.trialDaysLeft} days left in your free trial.`,
      ) }}
    </span>
    <RouterLink
      to="/subscription"
      class="font-semibold underline"
    >
      {{ t("Elegir plan", "Choose a plan") }}
    </RouterLink>
  </div>
</template>
