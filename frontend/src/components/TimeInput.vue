<!-- frontend/src/components/TimeInput.vue -->
<template>
  <div class="time-native-box" :class="{ 'is-small': size === 'small' }">
    <!-- Zona de texto (Hora:Minutos) -->
    <div class="time-text-zone">
      <input 
        type="text" 
        v-model="horaStr" 
        @input="onHoraInput"
        @blur="onHoraBlur"
        @keydown.left.prevent="focusPrev"
        @keydown.right.prevent="focusNext"
        @focus="$event.target.select()"
        maxlength="2"
        placeholder="HH"
        class="time-field"
        ref="horaRef"
      />
      <span class="separator">:</span>
      <input 
        type="text" 
        v-model="minStr" 
        @input="onMinInput"
        @blur="onMinBlur"
        @keydown.left.prevent="focusPrev"
        @keydown.right.prevent="focusNext"
        @focus="$event.target.select()"
        maxlength="2"
        placeholder="MM"
        class="time-field"
        ref="minRef"
      />
    </div>

    <!-- Botones AM/PM en lugar del icono del reloj -->
    <div class="ampm-segment">
      <button 
        type="button" 
        :class="{ active: ampm === 'a. m.' }" 
        @click="setAmPm('a. m.')"
      >
        a. m.
      </button>
      <button 
        type="button" 
        :class="{ active: ampm === 'p. m.' }" 
        @click="setAmPm('p. m.')"
      >
        p. m.
      </button>
    </div>
  </div>
</template>

<script setup>
import { ref, watch } from 'vue';

const props = defineProps({
  modelValue: { type: String, default: '' },
  size: { type: String, default: 'normal' }
});

const emit = defineEmits(['update:modelValue']);

const horaRef = ref(null);
const minRef = ref(null);

const horaStr = ref('');
const minStr = ref('');
const ampm = ref('a. m.');

const parsearTiempo = (valor24) => {
  if (!valor24) {
    horaStr.value = '';
    minStr.value = '';
    ampm.value = 'a. m.';
    return;
  }
  const [h24, m] = valor24.split(':');
  let h = parseInt(h24, 10);
  
  if (h >= 12) {
    ampm.value = 'p. m.';
    if (h > 12) h -= 12;
  } else {
    ampm.value = 'a. m.';
    if (h === 0) h = 12;
  }
  
  horaStr.value = String(h).padStart(2, '0');
  minStr.value = m || '00';
};

const emitirTiempo = () => {
  if (horaStr.value === '' || minStr.value === '') return;

  let h = parseInt(horaStr.value, 10);
  let m = parseInt(minStr.value, 10);

  if (isNaN(h)) h = 12;
  if (isNaN(m)) m = 0;

  if (h === 12) h = 0;
  if (ampm.value === 'p. m.') h += 12;

  const valor24 = `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
  emit('update:modelValue', valor24);
};

watch(() => props.modelValue, (nuevo) => {
  parsearTiempo(nuevo);
}, { immediate: true });

const onHoraInput = (e) => {
  let val = e.target.value.replace(/\D/g, '');
  horaStr.value = val;
  if (val.length === 2) {
    minRef.value?.focus();
    minRef.value?.select();
  }
  emitirTiempo();
};

const onMinInput = (e) => {
  let val = e.target.value.replace(/\D/g, '');
  minStr.value = val;
  if (val.length === 2) {
    e.target.blur();
  }
  emitirTiempo();
};

const onHoraBlur = () => {
  let val = parseInt(horaStr.value, 10);
  if (isNaN(val) || val < 1) val = 12;
  if (val > 12) val = 12;
  horaStr.value = String(val).padStart(2, '0');
  emitirTiempo();
};

const onMinBlur = () => {
  let val = parseInt(minStr.value, 10);
  if (isNaN(val) || val < 0) val = 0;
  if (val > 59) val = 59;
  minStr.value = String(val).padStart(2, '0');
  emitirTiempo();
};

const focusPrev = (e) => {
  if (e.target === minRef.value) {
    horaRef.value?.focus();
    horaRef.value?.select();
  }
};

const focusNext = (e) => {
  if (e.target === horaRef.value) {
    minRef.value?.focus();
    minRef.value?.select();
  }
};

const setAmPm = (valor) => {
  ampm.value = valor;
  emitirTiempo();
};
</script>

<style scoped>
/* ✅ DISEÑO IDÉNTICO AL INPUT NATIVO */
.time-native-box {
  display: flex;
  align-items: stretch;
  background: #f5faf7;
  border: 2px solid #e0ebe5;
  border-radius: 6px;
  height: 42px;
  box-sizing: border-box;
  transition: all 0.2s;
  overflow: hidden; /* Para que el segmento AM/PM respete el borde redondeado */
}

.time-native-box:focus-within {
  border-color: #1a5c40;
  background: white;
  box-shadow: 0 0 0 3px rgba(26, 92, 64, 0.1);
}

.time-native-box.is-small {
  height: 34px;
  border-width: 1px;
}

/* Zona de texto a la izquierda */
.time-text-zone {
  display: flex;
  align-items: center;
  padding: 0 8px;
  flex: 1;
}

.time-field {
  width: 32px;
  border: none;
  background: transparent;
  text-align: center;
  font-size: 16px;
  font-weight: 700;
  color: #0d3d2a;
  outline: none;
  font-family: inherit;
  padding: 0;
}

.is-small .time-field {
  width: 24px;
  font-size: 13px;
}

/* Selección de texto */
.time-field::selection {
  background: #4ade80;
  color: #0d3d2a;
}

.separator {
  font-weight: 800;
  color: #0d3d2a;
  margin: 0 2px;
  font-size: 16px;
}

.is-small .separator {
  font-size: 13px;
}

/* ✅ Segmento AM/PM a la derecha (donde iba el reloj) */
.ampm-segment {
  display: flex;
  align-items: center;
  border-left: 1px solid #e0ebe5; /* Línea divisoria */
  padding: 2px;
}

.time-native-box.is-small .ampm-segment {
  padding: 1px;
}

.ampm-segment button {
  background: transparent;
  border: none;
  height: 100%;
  padding: 0 8px;
  font-size: 11px;
  font-weight: 700;
  color: #888;
  cursor: pointer;
  border-radius: 4px;
  transition: all 0.2s;
}

.is-small .ampm-segment button {
  padding: 0 4px;
  font-size: 9px;
}

.ampm-segment button:hover {
  color: #1a5c40;
}

/* Botón activo (Verde institucional) */
.ampm-segment button.active {
  background: #1a5c40;
  color: white;
}
</style>