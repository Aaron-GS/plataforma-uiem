<!-- frontend/src/views/AdminHistorial.vue -->
<template>
  <div class="page-container">
    <div class="header">
      <div>
        <h1>📜 Historial de Actividad</h1>
        <p class="subtitle">Registro de todas las acciones realizadas en el sistema.</p>
      </div>
      <button @click="cargarHistorial" class="btn-primary" :disabled="loading">
        {{ loading ? 'Cargando...' : '🔄 Actualizar' }}
      </button>
    </div>

    <div class="timeline-container">
      <div v-if="loading" class="loading-state">Cargando historial...</div>
      <div v-else-if="historial.length === 0" class="empty-state">
        No hay actividad registrada aún.
      </div>
      
      <div v-else class="timeline">
        <div v-for="item in historial" :key="item.id" class="timeline-item">
          <div class="timeline-icon" :class="getAccionClass(item.accion)">
            {{ getAccionIcon(item.accion) }}
          </div>
          <div class="timeline-content">
            <div class="timeline-header">
              <strong>{{ item.usuario?.nombre }} {{ item.usuario?.apellidos }}</strong>
              <span class="badge-rol" :class="item.usuario?.rol">{{ item.usuario?.rol }}</span>
              <span class="timeline-date">{{ formatDate(item.fecha) }}</span>
            </div>
            <p class="timeline-desc">{{ item.descripcion }}</p>
            <div v-if="item.tarea" class="timeline-tarea">
              📋 Tarea: <strong>{{ item.tarea.titulo }}</strong>
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue';
import api from '../services/api';

const historial = ref([]);
const loading = ref(false);

const cargarHistorial = async () => {
  loading.value = true;
  try {
    const res = await api.get('/reportes/historial');
    historial.value = res.data.data;
  } catch (error) {
    console.error('Error al cargar historial', error);
    alert('Error al cargar el historial. Revisa la consola del servidor.');
  } finally {
    loading.value = false;
  }
};

const formatDate = (dateString) => {
  if (!dateString) return 'Fecha desconocida';
  const d = new Date(dateString);
  if (isNaN(d.getTime())) return 'Fecha inválida';
  
  return d.toLocaleString('es-MX', { 
    day: '2-digit', month: 'short', year: 'numeric', 
    hour: '2-digit', minute: '2-digit' 
  });
};

const getAccionIcon = (accion) => {
  const iconos = { 'creada': '➕', 'editada': '✏️', 'completada': '✅', 'rechazada': '❌', 'reasignada': '🔄' };
  return iconos[accion] || '📝';
};

const getAccionClass = (accion) => {
  const clases = { 'creada': 'icon-blue', 'editada': 'icon-orange', 'completada': 'icon-green', 'rechazada': 'icon-red', 'reasignada': 'icon-purple' };
  return clases[accion] || 'icon-gray';
};

onMounted(() => {
  cargarHistorial();
});
</script>

<style scoped>
/* TUS ESTILOS SE MANTIENEN EXACTAMENTE IGUAL */
.page-container { max-width: 1000px; margin: 0 auto; }
.header { display: flex; justify-content: space-between; align-items: center; margin-bottom: 24px; padding-bottom: 16px; border-bottom: 3px solid #1a5c40; }
h1 { color: #0d3d2a; font-size: 28px; font-weight: 800; margin: 0; }
.subtitle { color: #666; font-size: 14px; margin-top: 4px; }
.btn-primary { padding: 10px 24px; background: linear-gradient(135deg, #0d3d2a 0%, #1a5c40 100%); color: white; border: none; border-radius: 8px; font-weight: 700; cursor: pointer; }

.timeline-container { background: white; border-radius: 12px; box-shadow: 0 2px 8px rgba(13, 61, 42, 0.08); padding: 24px; border-top: 4px solid #1a5c40; }
.loading-state, .empty-state { text-align: center; padding: 40px; color: #666; font-size: 15px; }

.timeline { position: relative; padding-left: 30px; border-left: 2px solid #e0ebe5; margin-left: 10px; }
.timeline-item { position: relative; margin-bottom: 24px; }
.timeline-item:last-child { margin-bottom: 0; }

.timeline-icon { position: absolute; left: -46px; top: 0; width: 32px; height: 32px; border-radius: 50%; display: flex; align-items: center; justify-content: center; font-size: 14px; background: #f5faf7; border: 2px solid white; box-shadow: 0 2px 4px rgba(0,0,0,0.1); }
.icon-blue { background: #e3f2fd; color: #0d47a1; border-color: #bbdefb; }
.icon-orange { background: #fff3e0; color: #e65100; border-color: #ffe0b2; }
.icon-green { background: #e8f5e9; color: #2e7d32; border-color: #c8e6c9; }
.icon-red { background: #ffebee; color: #c62828; border-color: #ffcdd2; }
.icon-purple { background: #f3e5f5; color: #6a1b9a; border-color: #e1bee7; }

.timeline-content { background: #fafafa; border: 1px solid #e0ebe5; border-radius: 8px; padding: 12px 16px; transition: background 0.2s; }
.timeline-content:hover { background: #f5faf7; }

.timeline-header { display: flex; align-items: center; gap: 10px; margin-bottom: 6px; flex-wrap: wrap; }
.timeline-header strong { color: #0d3d2a; font-size: 14px; }
.badge-rol { font-size: 10px; font-weight: 700; padding: 2px 6px; border-radius: 4px; text-transform: uppercase; }
.badge-rol.superadmin { background: #ffebee; color: #b71c1c; }
.badge-rol.admin_area { background: #e3f2fd; color: #0d47a1; }
.badge-rol.gestor { background: #e0ebe5; color: #0d3d2a; }
.badge-rol.encargado { background: #fff3e0; color: #e65100; }
.timeline-date { font-size: 12px; color: #888; margin-left: auto; }

.timeline-desc { font-size: 13px; color: #333; margin: 0 0 6px 0; }
.timeline-tarea { font-size: 12px; color: #666; background: #fff; padding: 4px 8px; border-radius: 4px; display: inline-block; border: 1px solid #e0ebe5; }
.timeline-tarea strong { color: #1a5c40; }
</style>