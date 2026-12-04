<!-- frontend/src/components/TimeInput.vue -->
<template>
  <div class="time-input-box" :class="{ 'is-small': size === 'small' }">
    <!-- Campo de Hora -->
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
    
    <!-- Campo de Minutos -->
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

    <!-- Selector AM / PM -->
    <div class="ampm-switch">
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
import { ref, watch, onMounted } from 'vue';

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

// Convertir de 24h a 12h para mostrar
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

// Emitir el valor al padre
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

// Lógica de entrada (solo números)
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

// Formateo al salir del campo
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

// ✅ Navegación con flechas izquierda/derecha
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
.time-input-box {
  display: flex;
  align-items: center;
  background: #f5faf7;
  border: 2px solid #e0ebe5;
  border-radius: 6px;
  padding: 0 8px;
  height: 42px;
  box-sizing: border-box;
  transition: all 0.2s;
}

.time-input-box:focus-within {
  border-color: #1a5c40;
  background: white;
  box-shadow: 0 0 0 3px rgba(26, 92, 64, 0.1);
}

.time-input-box.is-small {
  height: 34px;
  padding: 0 4px;
  border-width: 1px;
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

/* Selección de texto (fondo verde institucional) */
.time-field::selection {
  background: #4ade80;
  color: #0d3d2a;
}

.separator {
  font-weight: 800;
  color: #0d3d2a;
  margin: 0 2px;
  font-size: 16px;
  padding-bottom: 2px;
}

.is-small .separator {
  font-size: 13px;
}

.ampm-switch {
  display: flex;
  background: #e0ebe5;
  border-radius: 4px;
  margin-left: 6px;
  overflow: hidden;
  height: 28px;
}

.is-small .ampm-switch {
  height: 22px;
  margin-left: 4px;
}

.ampm-switch button {
  background: transparent;
  border: none;
  padding: 0 6px;
  font-size: 11px;
  font-weight: 700;
  color: #666;
  cursor: pointer;
  transition: all 0.2s;
}

.is-small .ampm-switch button {
  padding: 0 4px;
  font-size: 10px;
}

.ampm-switch button.active {
  background: #1a5c40;
  color: white;
}
</style>