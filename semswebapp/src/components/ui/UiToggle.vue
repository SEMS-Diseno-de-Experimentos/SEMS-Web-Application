<script setup>
import { useId } from "vue";

// Interruptor de dos estados.
//
// Acepta su etiqueta como contenido. Antes no tenia slot: el local, su perfil y
// el alta de zona le pasaban el texto ("Los domingos no cuentan como hora
// punta", "Opera fuera del horario") y Vue lo descartaba, asi que el
// interruptor aparecia sin decir que activaba.
defineProps({ modelValue: { type: Boolean, required: true } });
defineEmits(["update:modelValue"]);
const id = useId();
</script>

<template>
  <span class="inline-flex items-center gap-3">
    <button
      :id="id"
      type="button"
      role="switch"
      :aria-checked="modelValue"
      :aria-pressed="modelValue"
      :class="[
        'relative h-6 w-11 shrink-0 rounded-full transition-colors',
        modelValue ? 'bg-blue-600' : 'bg-slate-300 dark:bg-navy-700',
      ]"
      @click="$emit('update:modelValue', !modelValue)"
    >
      <span
        :class="[
          'absolute left-0.5 top-0.5 h-5 w-5 rounded-full bg-white shadow transition-transform',
          modelValue ? 'translate-x-5' : 'translate-x-0',
        ]"
      />
    </button>
    <label
      v-if="$slots.default"
      :for="id"
      class="cursor-pointer text-sm font-medium text-slate-700 dark:text-slate-200"
    >
      <slot />
    </label>
  </span>
</template>
