<script setup>
import { ref, computed } from "vue";
import { storeToRefs } from "pinia";
import { User as UserIcon, Mail, Shield, Save, Check, Sun, Moon, Languages, Users, Trash2, KeyRound } from "lucide-vue-next";
import UiCard from "@/components/ui/UiCard.vue";
import UiCardTitle from "@/components/ui/UiCardTitle.vue";
import UiBadge from "@/components/ui/UiBadge.vue";
import UiButton from "@/components/ui/UiButton.vue";
import UiField from "@/components/ui/UiField.vue";
import { useAuthStore } from "@/stores/auth";
import { useThemeStore } from "@/stores/theme";
import { useLangStore } from "@/stores/lang";

const authStore = useAuthStore();
const { user } = storeToRefs(authStore);

const themeStore = useThemeStore();
const { theme } = storeToRefs(themeStore);

const langStore = useLangStore();
const { lang } = storeToRefs(langStore);
const { t } = langStore;

// Segmento de partida cuando el usuario todavia no eligio ninguno. Es el
// primero de los dos segmentos objetivo del proyecto.
const DEFAULT_SEGMENT = "RETAIL_CHAIN";

// Datos editables del perfil. updateProfile los guarda en el backend, asi que
// el cambio se ve tambien al entrar desde otro equipo.
const fullName = ref(user.value?.fullName ?? "");
const segment = ref(user.value?.segment ?? DEFAULT_SEGMENT);
const saved = ref(false);
const saving = ref(false);
const error = ref("");

const dirty = computed(
  () =>
    fullName.value.trim() !== (user.value?.fullName ?? "") ||
    segment.value !== (user.value?.segment ?? DEFAULT_SEGMENT)
);

let savedTimer = null;
async function onSave() {
  const name = fullName.value.trim();
  if (!name) return;
  saving.value = true;
  error.value = "";
  try {
    await authStore.updateProfile({ fullName: name, segment: segment.value });
    saved.value = true;
    clearTimeout(savedTimer);
    savedTimer = setTimeout(() => (saved.value = false), 2000);
  } catch {
    // Antes el guardado no podia fallar porque no salia del navegador. Ahora
    // si, y callarlo dejaria al usuario creyendo que guardo.
    error.value = t(
      "No se pudo guardar. Revisa tu conexión e inténtalo de nuevo.",
      "Could not save. Check your connection and try again."
    );
  } finally {
    saving.value = false;
  }
}

// Cambio de contrasena. Se pide la actual aunque haya sesion: una computadora
// que alguien dejo abierta no debe bastar para quedarse con la cuenta.
const claveActual = ref("");
const claveNueva = ref("");
const claveRepetida = ref("");
const cambiandoClave = ref(false);
const claveCambiada = ref(false);
const errorClave = ref("");

const errorLocalClave = computed(() => {
  if (claveNueva.value && claveNueva.value.length < 8)
    return t("La nueva contraseña debe tener al menos 8 caracteres.", "The new password must be at least 8 characters.");
  if (claveRepetida.value && claveRepetida.value !== claveNueva.value)
    return t("Las contraseñas nuevas no coinciden.", "The new passwords don't match.");
  return "";
});
const puedeCambiarClave = computed(
  () =>
    claveActual.value &&
    claveNueva.value.length >= 8 &&
    claveNueva.value === claveRepetida.value &&
    !cambiandoClave.value
);

async function onChangePassword() {
  if (!puedeCambiarClave.value) return;
  cambiandoClave.value = true;
  errorClave.value = "";
  claveCambiada.value = false;
  try {
    await authStore.changePassword(claveActual.value, claveNueva.value);
    claveActual.value = claveNueva.value = claveRepetida.value = "";
    claveCambiada.value = true;
  } catch (e) {
    const mensaje = String(e?.response?.data?.message ?? "");
    errorClave.value = /current password/i.test(mensaje)
      ? t(
          "La contraseña actual no es correcta. Si entraste con Google, usa «¿Olvidaste tu contraseña?» en el inicio de sesión para crear una.",
          "The current password is wrong. If you signed in with Google, use “Forgot password?” on the sign-in page to create one."
        )
      : /different/i.test(mensaje)
        ? t("La nueva contraseña debe ser distinta de la actual.", "The new password must be different from the current one.")
        : t("No se pudo cambiar la contraseña. Inténtalo de nuevo.", "Couldn't change the password. Please try again.");
  } finally {
    cambiandoClave.value = false;
  }
}

// Baja de cuenta. Se confirma escribiendo el correo y no con un dialogo del
// navegador: un clic de mas no puede borrar una cuenta, y escribirlo obliga a
// leer lo que se esta haciendo.
const confirmando = ref(false);
const correoConfirmado = ref("");
const borrando = ref(false);
const errorBaja = ref("");
const puedeBorrar = computed(
  () => correoConfirmado.value.trim().toLowerCase() === (user.value?.email ?? "").toLowerCase()
);

async function onDelete() {
  if (!puedeBorrar.value) return;
  borrando.value = true;
  errorBaja.value = "";
  try {
    await authStore.deleteAccount();
  } catch {
    errorBaja.value = t(
      "No se pudo borrar la cuenta. Inténtalo de nuevo.",
      "Couldn't delete the account. Please try again."
    );
    borrando.value = false;
  }
}

const roleLabel = computed(
  () =>
    ({
      ADMIN: t("Administrador", "Administrator"),
      STAFF: t("Personal del establecimiento", "Establishment staff"),
    }[user.value?.role ?? "STAFF"] ?? user.value?.role)
);

const segments = computed(() => [
  {
    value: "RETAIL_CHAIN",
    label: t("Cadena de retail", "Retail chain"),
    desc: t(
      "Responsable de operaciones o mantenimiento de varios locales.",
      "Runs operations or maintenance across several stores."
    ),
  },
  {
    value: "INDEPENDENT",
    label: t("Establecimiento independiente", "Independent establishment"),
    desc: t(
      "Propietario o administrador de un único local.",
      "Owns or manages a single store."
    ),
  },
]);
</script>

<template>
  <div class="space-y-6">
    <div>
      <h2 class="font-display text-2xl font-extrabold text-slate-900 dark:text-white">
        {{ t("Configuración", "Settings") }}
      </h2>
      <p class="text-sm text-slate-500 dark:text-slate-400">
        {{ t("Administra tu cuenta y preferencias.", "Manage your account and preferences.") }}
      </p>
    </div>

    <div class="grid gap-6 lg:grid-cols-2">
      <div class="space-y-6">
        <!-- Datos de la cuenta -->
        <UiCard>
          <UiCardTitle>
            {{ t("Datos de la cuenta", "Account details") }}
            <template #action>
              <UserIcon class="h-4 w-4 text-slate-400" />
            </template>
          </UiCardTitle>

          <form
            class="space-y-4"
            @submit.prevent="onSave"
          >
            <UiField :label="t('Nombre para mostrar', 'Display name')">
              <input
                v-model="fullName"
                :placeholder="t('Tu nombre', 'Your name')"
                class="input-field"
              >
            </UiField>

            <UiField :label="t('Correo electrónico', 'Email')">
              <div
                class="flex items-center gap-2 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm text-slate-500 dark:border-navy-800 dark:bg-navy-950/60 dark:text-slate-400"
              >
                <Mail class="h-4 w-4 shrink-0" />
                <span class="truncate">{{ user?.email }}</span>
              </div>
              <p class="mt-1 text-xs text-slate-400">
                {{ t("El correo no se puede cambiar aquí.", "Email can't be changed here.") }}
              </p>
            </UiField>

            <UiField :label="t('Rol', 'Role')">
              <div class="flex items-center gap-2">
                <span
                  class="flex h-9 w-9 items-center justify-center rounded-lg bg-blue-50 text-blue-600 dark:bg-blue-500/15 dark:text-blue-300"
                >
                  <Shield class="h-4 w-4" />
                </span>
                <UiBadge color="blue">
                  {{ roleLabel }}
                </UiBadge>
              </div>
            </UiField>

            <div class="flex items-center gap-3 pt-1">
              <UiButton
                type="submit"
                :disabled="!dirty || saving"
              >
                <Save class="h-4 w-4" />
                {{ saving ? t("Guardando...", "Saving...") : t("Guardar cambios", "Save changes") }}
              </UiButton>
              <span
                v-if="saved"
                class="inline-flex items-center gap-1 text-sm font-semibold text-emerald-600 dark:text-emerald-400"
              >
                <Check class="h-4 w-4" /> {{ t("Guardado", "Saved") }}
              </span>
              <span
                v-else-if="error"
                class="text-sm font-medium text-rose-600 dark:text-rose-400"
              >{{ error }}</span>
            </div>
          </form>
        </UiCard>

        <!-- Contrasena -->
        <UiCard>
          <UiCardTitle>
            {{ t("Contraseña", "Password") }}
            <template #action>
              <KeyRound class="h-4 w-4 text-slate-400" />
            </template>
          </UiCardTitle>

          <form
            class="space-y-4"
            @submit.prevent="onChangePassword"
          >
            <UiField :label="t('Contraseña actual', 'Current password')">
              <input
                v-model="claveActual"
                type="password"
                autocomplete="current-password"
                class="input-field"
              >
            </UiField>
            <UiField :label="t('Nueva contraseña', 'New password')">
              <input
                v-model="claveNueva"
                type="password"
                autocomplete="new-password"
                class="input-field"
              >
            </UiField>
            <UiField :label="t('Repite la nueva contraseña', 'Repeat the new password')">
              <input
                v-model="claveRepetida"
                type="password"
                autocomplete="new-password"
                class="input-field"
              >
            </UiField>

            <p
              v-if="errorLocalClave || errorClave"
              role="alert"
              class="text-sm font-medium text-rose-600 dark:text-rose-400"
            >
              {{ errorLocalClave || errorClave }}
            </p>
            <p class="text-xs text-slate-400">
              {{ t("Al cambiarla se cierran tus sesiones en otros equipos.", "Changing it signs you out on other devices.") }}
            </p>

            <div class="flex items-center gap-3">
              <UiButton
                type="submit"
                :disabled="!puedeCambiarClave"
              >
                <KeyRound class="h-4 w-4" />
                {{ cambiandoClave ? t("Cambiando...", "Changing...") : t("Cambiar contraseña", "Change password") }}
              </UiButton>
              <span
                v-if="claveCambiada"
                class="inline-flex items-center gap-1 text-sm font-semibold text-emerald-600 dark:text-emerald-400"
              >
                <Check class="h-4 w-4" /> {{ t("Contraseña actualizada", "Password updated") }}
              </span>
            </div>
          </form>
        </UiCard>
      </div>

      <div class="space-y-6">
        <!-- Segmento -->
        <UiCard>
          <UiCardTitle>
            {{ t("Segmento", "Segment") }}
            <template #action>
              <Users class="h-4 w-4 text-slate-400" />
            </template>
          </UiCardTitle>

          <p class="mb-3 text-xs text-slate-400">
            {{ t("Personaliza las recomendaciones según tu perfil.", "Tailors recommendations to your profile.") }}
          </p>

          <div class="space-y-2.5">
            <button
              v-for="s in segments"
              :key="s.value"
              type="button"
              :class="[
                'flex w-full items-start gap-3 rounded-xl border p-3 text-left transition-colors',
                segment === s.value
                  ? 'border-blue-500 bg-blue-50/60 dark:border-blue-500/60 dark:bg-blue-500/10'
                  : 'border-slate-200 hover:border-slate-300 dark:border-navy-800 dark:hover:border-navy-700',
              ]"
              @click="segment = s.value"
            >
              <span
                :class="[
                  'mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded-full border',
                  segment === s.value
                    ? 'border-blue-600 bg-blue-600'
                    : 'border-slate-300 dark:border-navy-600',
                ]"
              >
                <span
                  v-if="segment === s.value"
                  class="h-1.5 w-1.5 rounded-full bg-white"
                />
              </span>
              <span>
                <span class="block text-sm font-semibold text-slate-900 dark:text-white">{{ s.label }}</span>
                <span class="block text-xs text-slate-500 dark:text-slate-400">{{ s.desc }}</span>
              </span>
            </button>
          </div>

          <p class="mt-3 text-xs text-slate-400">
            {{ t("Recuerda guardar los cambios arriba.", "Remember to save changes above.") }}
          </p>
        </UiCard>

        <!-- Preferencias -->
        <UiCard>
          <UiCardTitle>
            {{ t("Preferencias", "Preferences") }}
            <template #action>
              <Languages class="h-4 w-4 text-slate-400" />
            </template>
          </UiCardTitle>

          <div class="space-y-4">
            <div class="flex items-center justify-between gap-3">
              <div>
                <p class="text-sm font-semibold text-slate-900 dark:text-white">
                  {{ t("Idioma", "Language") }}
                </p>
                <p class="text-xs text-slate-400">
                  {{ t("Español o inglés.", "Spanish or English.") }}
                </p>
              </div>
              <div class="inline-flex rounded-lg border border-slate-200 p-0.5 dark:border-navy-800">
                <button
                  v-for="l in ['es', 'en']"
                  :key="l"
                  type="button"
                  :class="[
                    'rounded-md px-3 py-1.5 text-xs font-bold transition-colors',
                    lang === l
                      ? 'bg-blue-600 text-white'
                      : 'text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white',
                  ]"
                  @click="langStore.setLang(l)"
                >
                  {{ l.toUpperCase() }}
                </button>
              </div>
            </div>

            <div class="flex items-center justify-between gap-3 border-t border-slate-100 pt-4 dark:border-navy-800">
              <div>
                <p class="text-sm font-semibold text-slate-900 dark:text-white">
                  {{ t("Tema", "Theme") }}
                </p>
                <p class="text-xs text-slate-400">
                  {{ t("Claro u oscuro.", "Light or dark.") }}
                </p>
              </div>
              <button
                type="button"
                class="inline-flex items-center gap-2 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-600 transition-colors hover:border-blue-400 hover:text-blue-600 dark:border-navy-800 dark:text-slate-300 dark:hover:text-blue-400"
                @click="themeStore.toggle()"
              >
                <Sun
                  v-if="theme === 'dark'"
                  class="h-4 w-4"
                />
                <Moon
                  v-else
                  class="h-4 w-4"
                />
                {{ theme === "dark" ? t("Oscuro", "Dark") : t("Claro", "Light") }}
              </button>
            </div>
          </div>
        </UiCard>

        <!-- Baja de cuenta -->
        <UiCard>
          <UiCardTitle>
            {{ t("Eliminar cuenta", "Delete account") }}
            <template #action>
              <Trash2 class="h-4 w-4 text-red-400" />
            </template>
          </UiCardTitle>

          <p class="text-sm text-slate-500 dark:text-slate-400">
            {{ t(
              "Se borran tu usuario, tus metas y tus preferencias, y se cancela tu suscripción. Los locales y sus datos se quedan en la organización para el resto de miembros. No se puede deshacer.",
              "Your user, goals and preferences are deleted and your subscription is cancelled. Sites and their data stay with the organization for the other members. This cannot be undone.",
            ) }}
          </p>

          <UiButton
            v-if="!confirmando"
            variant="outline"
            class="mt-4"
            @click="confirmando = true"
          >
            {{ t("Eliminar mi cuenta", "Delete my account") }}
          </UiButton>

          <form
            v-else
            class="mt-4 space-y-3"
            @submit.prevent="onDelete"
          >
            <UiField :label="t(`Escribe ${user?.email} para confirmar`, `Type ${user?.email} to confirm`)">
              <input
                v-model="correoConfirmado"
                type="email"
                autocomplete="off"
                class="input-field"
              >
            </UiField>
            <p
              v-if="errorBaja"
              role="alert"
              class="text-sm font-semibold text-red-600 dark:text-red-400"
            >
              {{ errorBaja }}
            </p>
            <div class="flex gap-2">
              <UiButton
                variant="outline"
                type="button"
                @click="confirmando = false; correoConfirmado = ''"
              >
                {{ t("Cancelar", "Cancel") }}
              </UiButton>
              <button
                type="submit"
                :disabled="!puedeBorrar || borrando"
                class="rounded-lg bg-red-600 px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-red-700 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {{ t("Eliminar definitivamente", "Delete permanently") }}
              </button>
            </div>
          </form>
        </UiCard>
      </div>
    </div>
  </div>
</template>
