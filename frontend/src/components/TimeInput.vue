<!-- frontend/src/components/TimeInput.vue -->
<template>
  <div class="time-input-wrapper" :class="{ 'is-small': size === 'small' }">
    <!-- Hora -->
    <input 
      type="number" 
      v-model.number="hora"
      @input="validarHora"
      @focus="$event.target.select()"
      min="1" max="12"
      placeholder="HH"
      class="time-spin"
    />
    
    <span class="separator">:</span>
    
    <!-- Minutos -->
    <input 
      type="number" 
      v-model.number="minutos"
      @input="validarMinutos"
      @focus="$event.target.select()"
      min="0" max="59"
      placeholder="MM"
      class="time-spin"
    />

    <!-- AM / PM -->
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
import { ref, watch } from 'vue';

const props = defineProps({
  modelValue: { type: String, default: '' },
  size: { type: String, default: 'normal' } // 'normal' o 'small'
});

const emit = defineEmits(['update:modelValue']);

const hora = ref('');
const minutos = ref('');
const ampm = ref('a. m.');

// Convertir de 24h (14:30) a 12h (02:30 p.m.)
const parsearTiempo = (valor24) => {
  if (!valor24) {
    hora.value = '';
    minutos.value = '';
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
  hora.value = h;
  minutos.value = m;
};

// Convertir de 12h (02:30 p.m.) a 24h (14:30)
const emitirTiempo = () => {
  if (hora.value === '' || minutos.value === '') return;
  let h = parseInt(hora.value, 10);
  let m = parseInt(minutos.value, 10);

  if (h === 12) h = 0;
  if (ampm.value === 'p. m.') h += 12;

  emit('update:modelValue', `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`);
};

watch(() => props.modelValue, (nuevo) => {
  parsearTiempo(nuevo);
}, { immediate: true });

const validarHora = () => {
  let val = parseInt(hora.value, 10);
  if (isNaN(val) || val < 1) val = 1;
  if (val > 12) val = 12;
  hora.value = val;
  emitirTiempo();
};

const validarMinutos = () => {
  let val = parseInt(minutos.value, 10);
  if (isNaN(val) || val < 0) val = 0;
  if (val > 59) val = 59;
  minutos.value = val;
  emitirTiempo();
};

const setAmPm = (valor) => {
  ampm.value = valor;
  emitirTiempo();
};
</script>

<style scoped>
/* ✅ Contenedor con el MISMO ESTILO que tus inputs de fecha */
.time-input-wrapper {
  display: flex;
  align-items: center;
  background: #f5faf7;
  border: 2px solid #e0ebe5;
  border-radius: 6px;
  padding: 0 10px;
  height: 42px; /* Misma altura que el input de fecha */
  box-sizing: border-box;
  transition: all 0.2s;
}

.time-input-wrapper:focus-within {
  border-color: #1a5c40;
  background: white;
  box-shadow: 0 0 0 3px rgba(26, 92, 64, 0.1);
}

/* Variante pequeña para el panel de áreas */
.time-input-wrapper.is-small {
  height: 34px;
  padding: 0 6px;
  border-width: 1px;
}

/* Inputs internos tipo "number" */
.time-spin {
  width: 35px;
  border: none;
  background: transparent;
  font-size: 15px;
  font-weight: 700;
  color: #0d3d2a;
  text-align: center;
  outline: none;
  font-family: inherit;
  padding: 0;
  /* Firefox: ocultar flechas por defecto para personalizar */
  -moz-appearance: textfield;
}

/* Chrome/Safari: ocultar flechas para que no estorben */
.time-spin::-webkit-outer-spin-button,
.time-spin::-webkit-inner-spin-button {
  -webkit-appearance: none;
  margin: 0;
}

/* ✅ EL TRUCO: Flechas personalizadas al estilo Windows */
.time-spin:hover {
  /* En navegadores modernos, type="number" permite scroll con el mouse para cambiar el valor */
  cursor: ns-resize; 
}

.is-small .time-spin {
  width: 28px;
  font-size: 13px;
}

.separator {
  font-weight: 700;
  color: #0d3d2a;
  margin: 0 2px;
  font-size: 16px;
}

/* Botones AM / PM idénticos a tu captura */
.ampm-switch {
  display: flex;
  background: #e0ebe5;
  border-radius: 4px;
  margin-left: 8px;
  overflow: hidden;
  height: 26px;
}

.is-small .ampm-switch {
  height: 22px;
  margin-left: 4px;
}

.ampm-switch button {
  background: transparent;
  border: none;
  padding: 0 8px;
  font-size: 12px;
  font-weight: 700;
  color: #666;
  cursor: pointer;
  transition: all 0.2s;
}

.is-small .ampm-switch button {
  padding: 0 6px;
  font-size: 10px;
}

.ampm-switch button.active {
  background: #1a5c40;
  color: white;
}
</style>