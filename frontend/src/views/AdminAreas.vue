<!-- frontend/src/views/AdminAreas.vue -->
<template>
  <div class="page-container">
    <div class="header">
      <div>
        <h1>🗂️ Gestión de Áreas y Categorías</h1>
        <p class="subtitle">Organiza las áreas de la universidad por categorías.</p>
      </div>
      <button @click="abrirModalCrear" class="btn-primary">
        + Nueva Área
      </button>
    </div>

    <!-- Agrupamos por categoría -->
    <div class="categorias-container">
      <div v-for="(areasGrupo, categoria) in areasAgrupadas" :key="categoria" class="categoria-card">
        <div class="categoria-header">
          <h2>{{ categoria }}</h2>
          <span class="badge-count">{{ areasGrupo.length }} áreas</span>
        </div>
        
        <ul class="areas-lista">
          <li v-for="area in areasGrupo" :key="area.id" class="area-item">
            <span>{{ area.nombre }}</span>
            <div class="acciones">
              <button @click="abrirModalEditar(area)" class="btn-icon" title="Editar">✏️</button>
              <button @click="eliminarArea(area)" class="btn-icon btn-delete" title="Eliminar">🗑️</button>
            </div>
          </li>
        </ul>
      </div>
      
      <div v-if="Object.keys(areasAgrupadas).length === 0" class="empty-state">
        No hay áreas registradas. Crea la primera.
      </div>
    </div>

    <!-- MODAL CREAR/EDITAR -->
    <div v-if="mostrarModal" class="modal-overlay" @click.self="cerrarModal">
      <div class="modal-content">
        <h2>{{ modoEdicion ? 'Editar Área' : 'Nueva Área' }}</h2>
        
        <div class="field">
          <label>Nombre del Área *</label>
          <input v-model="formulario.nombre" type="text" placeholder="Ej: RECTORÍA" />
        </div>

        <div class="field">
          <label>Categoría *</label>
          <input v-model="formulario.categoria" type="text" list="categorias-existentes" placeholder="Ej: ALTA DIRECCIÓN" />
          <!-- Sugerimos las categorías que ya existen para evitar errores de tipeo -->
          <datalist id="categorias-existentes">
            <option v-for="cat in categoriasExistentes" :key="cat" :value="cat" />
          </datalist>
        </div>

        <div class="modal-actions">
          <button @click="cerrarModal" class="btn-cancel">Cancelar</button>
          <button @click="guardarArea" class="btn-save" :disabled="guardando">
            {{ guardando ? 'Guardando...' : 'Guardar Área' }}
          </button>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted, computed } from 'vue';
import api from '../services/api';

const areas = ref([]);
const mostrarModal = ref(false);
const modoEdicion = ref(false);
const guardando = ref(false);
const areaEditandoId = ref(null);

const formulario = ref({
  nombre: '',
  categoria: ''
});

// Agrupamos las áreas por su categoría para mostrarlas en bloques
const areasAgrupadas = computed(() => {
  const grupos = {};
  areas.value.forEach(area => {
    if (!grupos[area.categoria]) grupos[area.categoria] = [];
    grupos[area.categoria].push(area);
  });
  return grupos;
});

// Obtenemos una lista única de categorías para el datalist (autocompletado)
const categoriasExistentes = computed(() => {
  return [...new Set(areas.value.map(a => a.categoria))];
});

const cargarAreas = async () => {
  try {
    const res = await api.get('/areas');
    areas.value = res.data.data;
  } catch (error) {
    console.error('Error al cargar áreas', error);
  }
};

const abrirModalCrear = () => {
  formulario.value = { nombre: '', categoria: '' };
  modoEdicion.value = false;
  areaEditandoId.value = null;
  mostrarModal.value = true;
};

const abrirModalEditar = (area) => {
  formulario.value = { nombre: area.nombre, categoria: area.categoria };
  modoEdicion.value = true;
  areaEditandoId.value = area.id;
  mostrarModal.value = true;
};

const cerrarModal = () => {
  mostrarModal.value = false;
};

const guardarArea = async () => {
  if (!formulario.value.nombre.trim() || !formulario.value.categoria.trim()) {
    alert('Llena todos los campos obligatorios');
    return;
  }

  guardando.value = true;
  try {
    if (modoEdicion.value) {
      await api.put(`/areas/${areaEditandoId.value}`, formulario.value);
    } else {
      await api.post('/areas', formulario.value);
    }
    cerrarModal();
    cargarAreas();
  } catch (error) {
    alert(error.response?.data?.message || 'Error al guardar');
  } finally {
    guardando.value = false;
  }
};

const eliminarArea = async (area) => {
  if (!confirm(`⚠️ ¿Estás seguro de eliminar el área "${area.nombre}"?\n\nSi hay tareas asignadas a esta área, no se podrá eliminar.`)) return;

  try {
    await api.delete(`/areas/${area.id}`);
    cargarAreas();
  } catch (error) {
    alert(error.response?.data?.message || 'Error al eliminar el área');
  }
};

onMounted(() => {
  cargarAreas();
});
</script>

<style scoped>
/* TUS ESTILOS SE MANTIENEN EXACTAMENTE IGUAL */
.page-container { max-width: 1000px; margin: 0 auto; }
.header { display: flex; justify-content: space-between; align-items: center; margin-bottom: 24px; padding-bottom: 16px; border-bottom: 3px solid #1a5c40; }
h1 { color: #0d3d2a; font-size: 28px; font-weight: 800; margin: 0; }
.subtitle { color: #666; font-size: 14px; margin-top: 4px; }
.btn-primary { padding: 10px 24px; background: linear-gradient(135deg, #0d3d2a 0%, #1a5c40 100%); color: white; border: none; border-radius: 8px; font-weight: 700; cursor: pointer; }

.categorias-container { display: flex; flex-direction: column; gap: 20px; }
.categoria-card { background: white; border-radius: 12px; box-shadow: 0 2px 8px rgba(13, 61, 42, 0.08); border-left: 5px solid #1a5c40; overflow: hidden; }
.categoria-header { display: flex; justify-content: space-between; align-items: center; padding: 16px 20px; background: #f5faf7; border-bottom: 1px solid #e0ebe5; }
.categoria-header h2 { font-size: 16px; color: #0d3d2a; margin: 0; font-weight: 800; }
.badge-count { font-size: 12px; background: #e0ebe5; color: #0d3d2a; padding: 2px 8px; border-radius: 12px; font-weight: 700; }

.areas-lista { list-style: none; padding: 0; margin: 0; }
.area-item { display: flex; justify-content: space-between; align-items: center; padding: 12px 20px; border-bottom: 1px solid #eee; transition: background 0.2s; }
.area-item:last-child { border-bottom: none; }
.area-item:hover { background: #fdfdfd; }
.area-item span { font-weight: 600; color: #333; font-size: 14px; }

.acciones { display: flex; gap: 8px; }
.btn-icon { background: none; border: 1px solid #e0ebe5; padding: 4px 8px; border-radius: 4px; cursor: pointer; font-size: 14px; transition: all 0.2s; }
.btn-icon:hover { background: #f5faf7; }
.btn-icon.btn-delete { color: #b71c1c; border-color: #ffcdd2; }
.btn-icon.btn-delete:hover { background: #ffebee; }

.empty-state { text-align: center; padding: 40px; color: #666; background: white; border-radius: 12px; border: 2px dashed #ccc; }

/* Modal */
.modal-overlay { position: fixed; top: 0; left: 0; right: 0; bottom: 0; background: rgba(0,0,0,0.5); display: flex; justify-content: center; align-items: center; z-index: 1000; }
.modal-content { background: white; padding: 24px; border-radius: 12px; width: 100%; max-width: 500px; box-shadow: 0 10px 30px rgba(0,0,0,0.2); }
.modal-content h2 { color: #0d3d2a; margin-bottom: 16px; font-weight: 800; }
.field { margin-bottom: 16px; }
.field label { display: block; font-weight: 700; margin-bottom: 4px; font-size: 13px; color: #0d3d2a; }
.field input { width: 100%; padding: 10px 14px; border: 2px solid #e0ebe5; border-radius: 6px; font-family: inherit; font-size: 14px; background: #f5faf7; }
.field input:focus { outline: none; border-color: #1a5c40; background: white; }

.modal-actions { display: flex; justify-content: flex-end; gap: 12px; margin-top: 20px; }
.btn-cancel { padding: 10px 20px; background: #f0f0f0; border: none; border-radius: 6px; font-weight: 600; cursor: pointer; }
.btn-save { padding: 10px 20px; background: #1a5c40; color: white; border: none; border-radius: 6px; font-weight: 600; cursor: pointer; }
.btn-save:disabled { opacity: 0.5; cursor: not-allowed; }
</style>