<!-- frontend/src/views/AdminConfiguracion.vue -->
<template>
  <div class="page-container">
    <div class="header">
      <div>
        <h1>⚙️ Configuración del Sistema</h1>
        <p class="subtitle">Ajusta los parámetros generales de la plataforma.</p>
      </div>
      <button @click="guardarConfig" class="btn-primary" :disabled="loading">
        {{ loading ? 'Guardando...' : '💾 Guardar Cambios' }}
      </button>
    </div>

    <div class="settings-container">
      
      <!-- Sección 1: Datos de la Institución -->
      <div class="setting-card">
        <h2>🏛️ Datos de la Institución</h2>
        <div class="form-grid">
          <div class="field full-width">
            <label>Nombre de la Universidad</label>
            <input v-model="config.nombre_universidad" type="text" />
          </div>
          <div class="field full-width">
            <label>Subtítulo del Sistema</label>
            <input v-model="config.subtitulo_sistema" type="text" />
          </div>
        </div>
      </div>

      <!-- Sección 2: Parámetros de Tareas -->
      <div class="setting-card">
        <h2>📋 Parámetros de Tareas</h2>
        <div class="form-grid">
          <div class="field">
            <label>Días para considerar "Por Vencer"</label>
            <input v-model.number="config.dias_por_vencer" type="number" min="1" max="30" />
            <small>Actualmente en el Dashboard se usa "7" por defecto.</small>
          </div>
        </div>
      </div>

      <!-- Sección 3: Respaldos -->
      <div class="setting-card">
        <h2>🗄️ Respaldos de Información</h2>
        <p class="help-text">Descarga un archivo con toda la información de tareas, usuarios y áreas por seguridad.</p>
        <button @click="descargarRespaldo" class="btn-secondary">
          ⬇️ Descargar Respaldo (.json)
        </button>
      </div>

    </div>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue';
import api from '../services/api';

const loading = ref(false);
const config = ref({
  nombre_universidad: 'UNIVERSIDAD INTERCULTURAL DEL ESTADO DE MÉXICO',
  subtitulo_sistema: 'SISTEMA DE CONTROL DE PENDIENTES INSTITUCIONALES',
  dias_por_vencer: 7
});

const cargarConfig = async () => {
  try {
    const res = await api.get('/configuracion');
    // Mezclamos lo que viene de la BD con los valores por defecto
    config.value = { ...config.value, ...res.data.data };
  } catch (error) {
    console.error('Error al cargar configuración:', error);
  }
};

const guardarConfig = async () => {
  loading.value = true;
  try {
    await api.put('/configuracion', config.value);
    alert('✅ Configuración guardada correctamente');
  } catch (error) {
    alert('❌ Error al guardar la configuración');
  } finally {
    loading.value = false;
  }
};

const descargarRespaldo = async () => {
  try {
    // Esta función asume que tienes un endpoint de respaldo
    // Si no lo tienes, podemos simularlo temporalmente
    const res = await api.get('/configuracion/respaldo'); 
    const blob = new Blob([JSON.stringify(res.data, null, 2)], { type: 'application/json' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `respaldo_sistema_${new Date().toISOString().split('T')[0]}.json`;
    a.click();
  } catch (error) {
    alert('Función de respaldo en construcción. (Necesita endpoint en backend)');
  }
};

onMounted(() => {
  cargarConfig();
});
</script>

<style scoped>
/* TUS ESTILOS SE MANTIENEN EXACTAMENTE IGUAL */
.page-container { max-width: 1000px; margin: 0 auto; }
.header { display: flex; justify-content: space-between; align-items: center; margin-bottom: 24px; padding-bottom: 16px; border-bottom: 3px solid #1a5c40; }
h1 { color: #0d3d2a; font-size: 28px; font-weight: 800; margin: 0; }
.subtitle { color: #666; font-size: 14px; margin-top: 4px; }
.btn-primary { padding: 10px 24px; background: linear-gradient(135deg, #0d3d2a 0%, #1a5c40 100%); color: white; border: none; border-radius: 8px; font-weight: 700; cursor: pointer; }

.settings-container { display: flex; flex-direction: column; gap: 20px; }
.setting-card { background: white; border-radius: 12px; box-shadow: 0 2px 8px rgba(13, 61, 42, 0.08); border-left: 5px solid #1a5c40; padding: 20px; }
.setting-card h2 { color: #0d3d2a; font-size: 18px; margin-bottom: 16px; font-weight: 800; }

.form-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 16px; }
.field.full-width { grid-column: 1 / -1; }
.field label { display: block; font-weight: 700; margin-bottom: 4px; font-size: 13px; color: #0d3d2a; }
.field input { width: 100%; padding: 10px 14px; border: 2px solid #e0ebe5; border-radius: 6px; font-family: inherit; font-size: 14px; background: #f5faf7; }
.field input:focus { outline: none; border-color: #1a5c40; background: white; }
.field small { color: #888; font-size: 11px; display: block; margin-top: 4px; }

.help-text { font-size: 13px; color: #666; margin-bottom: 12px; }
.btn-secondary { padding: 10px 20px; background: white; color: #0d3d2a; border: 2px solid #e0ebe5; border-radius: 6px; font-weight: 700; cursor: pointer; transition: all 0.2s; }
.btn-secondary:hover { background: #f5faf7; border-color: #1a5c40; }

@media (max-width: 768px) { .form-grid { grid-template-columns: 1fr; } }
</style>