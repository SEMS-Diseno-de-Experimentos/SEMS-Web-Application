<script setup>
// Pie con los terminos y la privacidad, visible en toda la aplicacion.
import { TERMS_URL, PRIVACY_URL } from "@/lib/legal";
import { useLangStore } from "@/stores/lang";

const { t } = useLangStore();
const year = new Date().getFullYear();
</script>

<template>
  <footer
    class="flex flex-wrap items-center justify-center gap-x-4 gap-y-1 text-xs text-slate-400 dark:text-slate-500"
    aria-label="Legal"
  >
    <span>© {{ year }} Energix</span>
    <a
      :href="TERMS_URL"
      target="_blank"
      rel="noopener"
      class="hover:text-slate-600 hover:underline dark:hover:text-slate-300"
    >{{ t("Términos y condiciones", "Terms and Conditions") }}</a>
    <a
      :href="PRIVACY_URL"
      target="_blank"
      rel="noopener"
      class="hover:text-slate-600 hover:underline dark:hover:text-slate-300"
    >{{ t("Privacidad", "Privacy") }}</a>
  </footer>
</template>
