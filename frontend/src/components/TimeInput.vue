<!-- frontend/src/components/TimeInput.vue -->
<template>
  <div class="time-input-container" :class="{ 'is-small': size === 'small' }">
    <!-- Campo de Hora -->
    <input 
      type="text" 
      v-model="hora" 
      @input="validarHora"
      maxlength="2"
      placeholder="HH"
      class="time-box"
      ref="horaRef"
    />
    <span class="time-separator">:</span>
    
    <!-- Campo de Minutos -->
    <input 
      type="text" 
      v-model="minutos" 
      @input="validarMinutos"
      maxlength="2"
      placeholder="MM"
      class="time-box"
      ref="minutoRef"
    />

    <!-- Selector AM / PM -->
    <div class="ampm-toggle">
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
  modelValue: {
    type: String,
    default: '' // Espera recibir "HH:mm" en formato 24h (ej. "14:30")
  },
  size: {
    type: String,
    default: 'normal' // 'normal' o 'small'
  }
});

const emit = defineEmits(['update:modelValue']);

const horaRef = ref(null);
const minutoRef = ref(null);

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

  hora.value = String(h).padStart(2, '0');
  minutos.value = m || '00';
};

// Convertir de 12h (02:30 p.m.) a 24h (14:30)
const emitirTiempo = () => {
  if (hora.value === '' || minutos.value === '') return;

  let h = parseInt(hora.value, 10);
  let m = parseInt(minutos.value, 10);

  if (h === 12) h = 0;
  if (ampm.value === 'p. m.') h += 12;

  const valor24 = `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
  emit('update:modelValue', valor24);
};

watch(() => props.modelValue, (nuevoValor) => {
  parsearTiempo(nuevoValor);
}, { immediate: true });

const validarHora = (e) => {
  let val = e.target.value.replace(/\D/g, ''); // Solo números
  if (val.length === 2) {
    if (parseInt(val) > 12) val = '12';
    if (parseInt(val) === 0) val = '01';
    minutoRef.value?.focus(); // Salta a minutos automáticamente
  }
  hora.value = val;
  emitirTiempo();
};

const validarMinutos = (e) => {
  let val = e.target.value.replace(/\D/g, ''); // Solo números
  if (val.length === 2) {
    if (parseInt(val) > 59) val = '59';
    minutoRef.value?.blur(); // Quita el foco al terminar
  }
  minutos.value = val;
  emitirTiempo();
};

const setAmPm = (valor) => {
  ampm.value = valor;
  emitirTiempo();
};

const formatearAlSalir = () => {
  if (hora.value.length === 1) hora.value = '0' + hora.value;
  if (minutos.value.length === 1) minutos.value = '0' + minutos.value;
  emitirTiempo();
};

onMounted(() => {
  horaRef.value?.addEventListener('blur', formatearAlSalir);
  minutoRef.value?.addEventListener('blur', formatearAlSalir);
});
</script>

<style scoped>
.time-input-container {
  display: flex;
  align-items: center;
  background: #f5faf7;
  border: 2px solid #e0ebe5;
  border-radius: 6px;
  padding: 4px 8px;
  transition: border-color 0.2s;
  box-sizing: border-box;
}

.time-input-container:focus-within {
  border-color: #1a5c40;
  background: white;
  box-shadow: 0 0 0 3px rgba(26, 92, 64, 0.1);
}

/* Variante pequeña para las áreas */
.time-input-container.is-small {
  padding: 2px 4px;
  border-width: 1px;
}

.time-box {
  width: 32px;
  text-align: center;
  border: none;
  background: transparent;
  font-size: 14px;
  font-weight: 700;
  color: #0d3d2a;
  outline: none;
  font-family: inherit;
}

.is-small .time-box {
  width: 24px;
  font-size: 12px;
}

.time-box::placeholder {
  color: #a0b0a8;
  font-weight: 400;
}

.time-separator {
  font-weight: 700;
  color: #0d3d2a;
  margin: 0 2px;
}

.ampm-toggle {
  display: flex;
  background: #e0ebe5;
  border-radius: 4px;
  margin-left: 8px;
  overflow: hidden;
}

.is-small .ampm-toggle {
  margin-left: 4px;
}

.ampm-toggle button {
  background: transparent;
  border: none;
  padding: 4px 8px;
  font-size: 11px;
  font-weight: 700;
  color: #666;
  cursor: pointer;
  transition: all 0.2s;
}

.is-small .ampm-toggle button {
  padding: 2px 4px;
  font-size: 10px;
}

.ampm-toggle button.active {
  background: #1a5c40;
  color: white;
}
</style>