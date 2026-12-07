<!-- frontend/src/views/Tareas.vue -->
<template>
  <div class="page-container">
    <div v-if="!authStore.puedeCrearTareas" class="acceso-denegado">
      <div class="denegado-card">
        <span class="icono">🔒</span>
        <h1>Acceso Restringido</h1>
        <p>Solo los administradores pueden crear y asignar tareas.</p>
        <button @click="volver" class="btn-primary">← Volver a Mis Tareas</button>
      </div>
    </div>

    <div v-else>
      <h1>
        <img src="/src/assets/icons/icon-crear.png" alt="" class="title-icon" />
        Gestión de Tareas
      </h1>
      <p class="subtitle">Crear y administrar tareas para las áreas de la universidad</p>

      <div class="form-container">
        <h2>Crear Nueva Tarea</h2>
        
        <!-- Datos Generales -->
        <div class="form-grid">
          <div class="field full-width">
            <label>Título *</label>
            <input v-model="nuevaTarea.titulo" type="text" required placeholder="Ej: Revisión de expedientes" />
          </div>

          <div class="field full-width">
            <label>Descripción</label>
            <textarea v-model="nuevaTarea.descripcion" rows="2" placeholder="Describe el objetivo..."></textarea>
          </div>

          <div class="field">
            <label>Prioridad</label>
            <select v-model="nuevaTarea.prioridad">
              <option value="baja">Baja</option>
              <option value="media">Media</option>
              <option value="alta">Alta</option>
            </select>
          </div>

          <!-- ✅ CONTENEDOR DE FECHA Y HORA -->
          <div class="date-time-wrapper">
            <div class="sub-field">
              <label>Fecha Límite General</label>
              <input 
                v-model="nuevaTarea.fecha_limite" 
                type="date" 
                class="input-date" 
              />
            </div>
            <div class="sub-field">
              <label>Hora Límite</label>
              <input 
                v-model="nuevaTarea.hora_limite" 
                type="time" 
                class="input-time disable-picker" 
              />
            </div>
          </div>

          <!-- ✅ NUEVO RECUADRO INFORMATIVO -->
          <div class="field info-panel">
            <div class="info-content">
              <span class="info-icon">💡</span>
              <div>
                <strong>Asignación de Áreas</strong>
                <p>Puedes personalizar la fecha y hora para cada área específica en la sección inferior.</p>
              </div>
            </div>
          </div>
        </div>

        <!-- Selector de áreas dinámico -->
        <div class="areas-section">
          <div class="areas-header">
            <h3>
              <img src="/src/assets/icons/icon-area.png" alt="" class="section-icon-white" />
              Áreas Destino ({{ areasSeleccionadas.length }} seleccionadas)
            </h3>
            <div class="areas-actions">
              <button type="button" @click="seleccionarTodas" class="btn-mini">Todas</button>
              <button type="button" @click="limpiarSeleccion" class="btn-mini">Limpiar</button>
            </div>
          </div>

          <div class="areas-lista">
            <div v-for="cat in areasAgrupadas" :key="cat.categoria" class="categoria-grupo">
              <div class="categoria-titulo">{{ cat.categoria }}</div>
              
              <div class="categoria-areas">
                <div 
                  v-for="area in cat.areas" 
                  :key="area.id" 
                  class="area-item"
                  :class="{ seleccionada: areasSeleccionadas.includes(area.id) }"
                >
                  <div class="area-row">
                    <label class="area-checkbox">
                      <input 
                        type="checkbox" 
                        :value="area.id" 
                        v-model="areasSeleccionadas"
                      />
                      <span class="area-nombre">{{ area.nombre }}</span>
                    </label>

                    <!-- Botón para expandir y asignar usuario específico -->
                    <button 
                      v-if="areasSeleccionadas.includes(area.id)"
                      type="button"
                      class="btn-expand"
                      @click="toggleExpandir(area.id)"
                    >
                      {{ areasExpandidas.includes(area.id) ? 'Ocultar' : 'Asignar a...' }}
                    </button>
                  </div>

                  <!-- Panel desplegable para asignar usuario y fecha específica -->
                  <div v-if="areasExpandidas.includes(area.id)" class="area-usuario-panel">
                    <div class="area-panel-content">
                      <select v-model="areasUsuarios[area.id]" class="select-usuario">
                        <option :value="null">Sin asignar (toda el área)</option>
                        <option 
                          v-for="user in getUsuariosDeArea(area.id)" 
                          :key="user.id" 
                          :value="user.id"
                        >
                          {{ user.nombre }} {{ user.apellidos }}
                        </option>
                      </select>
                      <div class="date-input-group-small">
                        <input 
                          v-model="areasFechas[area.id]" 
                          type="date" 
                          class="input-date-small" 
                        />
                        <input 
                          v-model="areasHoras[area.id]" 
                          type="time" 
                          class="input-time-small disable-picker" 
                        />
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        <button type="submit" @click="crearTarea" class="btn-primary" :disabled="areasSeleccionadas.length === 0">
          <img src="/src/assets/icons/icon-crear.png" alt="" class="btn-icon" />
          Crear Tarea ({{ areasSeleccionadas.length }} área{{ areasSeleccionadas.length !== 1 ? 's' : '' }})
        </button>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted, computed } from 'vue';
import { useRouter } from 'vue-router';
import { useAuthStore } from '../store/auth';
import api from '../services/api';

const router = useRouter();
const authStore = useAuthStore();

const areas = ref([]);
const usuarios = ref([]);
const areasSeleccionadas = ref([]);
const areasExpandidas = ref([]);
const areasUsuarios = ref({});
const areasFechas = ref({});
const areasHoras = ref({});

const areasAgrupadas = computed(() => {
  const grupos = {};
  areas.value.forEach(area => {
    if (!grupos[area.categoria]) {
      grupos[area.categoria] = { categoria: area.categoria, areas: [] };
    }
    grupos[area.categoria].areas.push(area);
  });
  return Object.values(grupos);
});

const nuevaTarea = ref({
  titulo: '',
  descripcion: '',
  prioridad: 'media',
  fecha_limite: '',
  hora_limite: ''
});

const volver = () => router.push('/mis-tareas');

const getUsuariosDeArea = (areaId) => {
  return usuarios.value.filter(u => u.area_id === areaId);
};

const toggleExpandir = (areaId) => {
  const index = areasExpandidas.value.indexOf(areaId);
  if (index > -1) {
    areasExpandidas.value.splice(index, 1);
  } else {
    areasExpandidas.value.push(areaId);
  }
};

const seleccionarTodas = () => {
  areasSeleccionadas.value = areas.value.map(a => a.id);
};

const limpiarSeleccion = () => {
  areasSeleccionadas.value = [];
  areasUsuarios.value = {};
  areasFechas.value = {};
  areasHoras.value = {};
  areasExpandidas.value = [];
};

const cargarAreas = async () => {
  try {
    const response = await api.get('/areas');
    areas.value = response.data.data || [];
  } catch (error) {
    console.error('Error al cargar áreas:', error);
  }
};

const cargarUsuarios = async () => {
  try {
    const response = await api.get('/usuarios');
    usuarios.value = response.data.data || [];
  } catch (error) {
    console.error('Error al cargar usuarios:', error);
  }
};

const crearTarea = async () => {
  if (areasSeleccionadas.value.length === 0) {
    alert('⚠️ Debes seleccionar al menos un área destino');
    return;
  }

  if (!nuevaTarea.value.titulo || !nuevaTarea.value.titulo.trim()) {
    alert('⚠️ El título es obligatorio');
    return;
  }

  try {
    let fechaGeneralCompleta = null;
    if (nuevaTarea.value.fecha_limite) {
      const hora = nuevaTarea.value.hora_limite || '23:59';
      fechaGeneralCompleta = `${nuevaTarea.value.fecha_limite}T${hora}:00`;
    }

    const areasAsignadas = areasSeleccionadas.value.map(areaId => {
      let fechaAreaCompleta = null;
      if (areasFechas.value[areaId]) {
        const horaArea = areasHoras.value[areaId] || '23:59';
        fechaAreaCompleta = `${areasFechas.value[areaId]}T${horaArea}:00`;
      }

      return {
        area_id: areaId,
        asignada_a: areasUsuarios.value[areaId] || null,
        fecha_limite: fechaAreaCompleta || fechaGeneralCompleta
      };
    });

    const datosTarea = {
      titulo: nuevaTarea.value.titulo?.trim(),
      descripcion: nuevaTarea.value.descripcion?.trim() || null,
      prioridad: nuevaTarea.value.prioridad || 'media',
      fecha_limite: fechaGeneralCompleta,
      areas_asignadas: areasAsignadas
    };

    const response = await api.post('/tareas', datosTarea);
    
    alert(`✅ ${response.data.message}`);
    
    nuevaTarea.value = { titulo: '', descripcion: '', prioridad: 'media', fecha_limite: '', hora_limite: '' };
    areasSeleccionadas.value = [];
    areasUsuarios.value = {};
    areasFechas.value = {};
    areasHoras.value = {};
    areasExpandidas.value = [];
    
  } catch (error) {
    console.error('❌ Error al crear tarea:', error);
    alert(`❌ Error: ${error.response?.data?.message || error.message}`);
  }
};

onMounted(() => {
  if (!authStore.puedeCrearTareas) {
    router.push('/mis-tareas');
    return;
  }
  cargarAreas();
  cargarUsuarios();
});
</script>

<style scoped>
.page-container { max-width: 1000px; margin: 0 auto; }
h1 { color: #0d3d2a; font-size: 28px; font-weight: 800; display: flex; align-items: center; gap: 10px; margin: 0 0 4px 0; }
.title-icon { width: 32px; height: 32px; object-fit: contain; }
.subtitle { color: #666; margin-bottom: 30px; }

.form-container { background: white; padding: 24px; border-radius: 12px; box-shadow: 0 2px 8px rgba(13, 61, 42, 0.08); border-top: 4px solid #1a5c40; }
.form-container h2 { margin-bottom: 16px; color: #0d3d2a; font-weight: 800; }
.form-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 16px; }
.field.full-width { grid-column: 1 / -1; }
.field label, .sub-field label { display: block; font-weight: 700; margin-bottom: 4px; font-size: 13px; color: #0d3d2a; }
.field input, .field select, .field textarea { width: 100%; padding: 10px 14px; border: 2px solid #e0ebe5; border-radius: 6px; font-size: 14px; font-family: inherit; transition: all 0.2s; background: #f5faf7; box-sizing: border-box; }
.field input:focus, .field select:focus, .field textarea:focus { outline: none; border-color: #1a5c40; background: white; box-shadow: 0 0 0 3px rgba(26, 92, 64, 0.1); }

/* ✅ NUEVO DISEÑO: Fecha y Hora en la misma columna */
.date-time-wrapper {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.date-time-wrapper .sub-field {
  display: flex;
  flex-direction: column;
}

.input-date, .input-time {
  padding: 10px 14px;
  border: 2px solid #e0ebe5;
  border-radius: 6px;
  font-size: 14px;
  background: #f5faf7;
  font-family: inherit;
  transition: all 0.2s;
  box-sizing: border-box;
  width: 100%;
}

.input-date:focus, .input-time:focus {
  outline: none;
  border-color: #1a5c40;
  background: white;
  box-shadow: 0 0 0 3px rgba(26, 92, 64, 0.1);
}

.input-time { cursor: pointer; }

/* ✅ ESTILOS DEL RECUADRO INFORMATIVO */
.info-panel {
  background: #f5faf7;
  border: 2px dashed #e0ebe5;
  border-radius: 8px;
  padding: 16px;
  display: flex;
  align-items: center;
  justify-content: center;
  height: 100%;
}

.info-content {
  display: flex;
  align-items: flex-start;
  gap: 12px;
  max-width: 300px;
}

.info-icon {
  font-size: 24px;
  line-height: 1;
}

.info-content strong {
  display: block;
  color: #0d3d2a;
  font-size: 14px;
  margin-bottom: 4px;
}

.info-content p {
  color: #666;
  font-size: 12px;
  line-height: 1.4;
  margin: 0;
}

/* Estilos para inputs de fecha por área */
.date-input-group-small {
  display: flex;
  gap: 4px;
  flex: 1;
}

.input-date-small, .input-time-small {
  padding: 6px 8px;
  border: 1px solid #e0ebe5;
  border-radius: 4px;
  font-size: 12px;
  background: white;
  font-family: inherit;
}

.input-date-small { flex: 1.5; }
.input-time-small { flex: 1; cursor: pointer; }

.input-date-small:focus, .input-time-small:focus {
  outline: none;
  border-color: #1a5c40;
}

/* ✅ EL TRUCO MÁGICO: Deshabilita el desplegable del reloj */
.disable-picker::-webkit-calendar-picker-indicator {
  pointer-events: none;
  opacity: 1; 
}

/* =========================================
   SELECTOR DE ÁREAS
   ========================================= */
.areas-section { margin-top: 24px; border: 2px solid #e0ebe5; border-radius: 10px; overflow: hidden; background: #f5faf7; }
.areas-header { display: flex; justify-content: space-between; align-items: center; padding: 12px 20px; background: linear-gradient(135deg, #0d3d2a 0%, #1a5c40 100%); color: white; }
.areas-header h3 { font-size: 14px; margin: 0; color: white; font-weight: 700; display: flex; align-items: center; gap: 8px; }

.section-icon-white {
  width: 18px !important;
  height: 18px !important;
  object-fit: contain;
  filter: brightness(0) invert(1);
}

.areas-actions { display: flex; gap: 8px; }
.btn-mini { background: rgba(255, 255, 255, 0.2); border: 1px solid rgba(255, 255, 255, 0.3); padding: 4px 10px; border-radius: 4px; font-size: 11px; cursor: pointer; color: white; font-weight: 600; transition: all 0.2s; }
.btn-mini:hover { background: rgba(255, 255, 255, 0.3); }

.areas-lista { padding: 12px; max-height: 400px; overflow-y: auto; }
.categoria-grupo { margin-bottom: 16px; }
.categoria-titulo {
  font-size: 14px;
  font-weight: 800;
  color: #1a5c40;
  margin-bottom: 12px;
  margin-top: 16px;
  padding-bottom: 6px;
  border-bottom: 2px solid #e0ebe5;
  text-transform: uppercase;
  letter-spacing: 0.5px;
}
.categoria-grupo:first-child .categoria-titulo { margin-top: 0; }
.categoria-areas { display: flex; flex-direction: column; gap: 6px; }

.area-item { padding: 8px 12px; border-radius: 8px; border: 1px solid transparent; transition: all 0.2s; background: white; }
.area-item.seleccionada { border-color: #1a5c40; box-shadow: 0 2px 6px rgba(26, 92, 64, 0.1); }
.area-row { display: flex; justify-content: space-between; align-items: center; }
.area-checkbox { display: flex; align-items: center; cursor: pointer; font-size: 13px; user-select: none; flex: 1; }
.area-checkbox input { margin-right: 10px; width: 16px; height: 16px; cursor: pointer; accent-color: #1a5c40; }
.area-nombre { font-weight: 600; color: #333; }

.btn-expand { background: none; border: 1px solid #e0ebe5; padding: 4px 10px; border-radius: 20px; font-size: 11px; color: #1a5c40; font-weight: 700; cursor: pointer; transition: all 0.2s; white-space: nowrap; }
.btn-expand:hover { background: #e0ebe5; }

.area-usuario-panel { margin-top: 10px; padding-top: 10px; border-top: 1px dashed #e0ebe5; }
.area-panel-content { display: flex; gap: 8px; align-items: center; }
.select-usuario { flex: 2; padding: 8px 12px; border: 1px solid #1a5c40; border-radius: 6px; font-size: 12px; background: white; font-family: inherit; outline: none; }

.btn-primary { display: inline-flex; align-items: center; gap: 6px; margin-top: 24px; padding: 14px 28px; background: linear-gradient(135deg, #0d3d2a 0%, #1a5c40 100%); color: white; border: none; border-radius: 8px; font-size: 15px; font-weight: 700; cursor: pointer; transition: all 0.25s; box-shadow: 0 4px 12px rgba(13, 61, 42, 0.3); width: 100%; justify-content: center; }
.btn-primary:hover:not(:disabled) { background: linear-gradient(135deg, #1a5c40 0%, #2d7a55 100%); transform: translateY(-2px); }
.btn-primary:disabled { opacity: 0.5; cursor: not-allowed; }
.btn-icon { width: 18px; height: 18px; object-fit: contain; filter: brightness(0) invert(1); }

.acceso-denegado { display: flex; justify-content: center; align-items: center; min-height: 60vh; }
.denegado-card { background: white; padding: 48px; border-radius: 16px; box-shadow: 0 8px 30px rgba(13, 61, 42, 0.15); text-align: center; max-width: 500px; border-top: 4px solid #1a5c40; }
.denegado-card .icono { font-size: 64px; display: block; margin-bottom: 16px; }
.denegado-card h1 { justify-content: center; }
.denegado-card p { color: #666; margin-bottom: 24px; }
</style>