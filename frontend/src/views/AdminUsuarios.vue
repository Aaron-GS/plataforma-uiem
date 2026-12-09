<!-- frontend/src/views/AdminUsuarios.vue -->
<template>
  <div class="page-container">
    <div class="header">
      <div>
        <h1>👥 Gestión de Usuarios</h1>
        <p class="subtitle">Administra el personal, sus roles y accesos al sistema.</p>
      </div>
      <button @click="abrirModalCrear" class="btn-primary">
        + Nuevo Usuario
      </button>
    </div>

    <div class="table-container">
      <table class="users-table">
        <thead>
          <tr>
            <th>Nombre</th>
            <th>Correo</th>
            <th>Rol</th>
            <th>Área</th>
            <th>Estado</th>
            <th>Acciones</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="user in usuarios" :key="user.id" :class="{ 'inactivo': !user.activo }">
            <td>{{ user.nombre }} {{ user.apellidos }}</td>
            <td>{{ user.email }}</td>
            <td>
              <span class="badge-rol" :class="user.rol">{{ user.rol }}</span>
            </td>
            <td>{{ user.area ? user.area.nombre : 'N/A' }}</td>
            <td>
              <span class="badge-estado" :class="user.activo ? 'activo' : 'inactivo'">
                {{ user.activo ? 'Activo' : 'Inactivo' }}
              </span>
            </td>
            <td class="actions">
              <button @click="abrirModalEditar(user)" class="btn-icon" title="Editar">✏️</button>
              <button @click="toggleEstado(user)" class="btn-icon" :title="user.activo ? 'Desactivar' : 'Activar'">
                {{ user.activo ? '🚫' : '✅' }}
              </button>
              <!-- ✅ NUEVO BOTÓN DE ELIMINAR -->
              <button @click="eliminarUsuario(user)" class="btn-icon btn-delete" title="Eliminar permanentemente">
                🗑️
              </button>
            </td>
          </tr>
        </tbody>
      </table>
    </div>

    <!-- MODAL CREAR/EDITAR -->
    <div v-if="mostrarModal" class="modal-overlay" @click.self="cerrarModal">
      <div class="modal-content">
        <h2>{{ modoEdicion ? 'Editar Usuario' : 'Nuevo Usuario' }}</h2>
        
        <div class="form-grid">
          <div class="field">
            <label>Nombre(s) *</label>
            <input v-model="formulario.nombre" type="text" />
          </div>
          <div class="field">
            <label>Apellidos *</label>
            <input v-model="formulario.apellidos" type="text" />
          </div>
          
          <div class="field full-width">
            <label>Correo Institucional *</label>
            <input v-model="formulario.email" type="email" :disabled="modoEdicion" />
          </div>

          <div class="field">
            <label>Rol *</label>
            <select v-model="formulario.rol">
              <option value="gestor">Gestor</option>
              <option value="encargado">Encargado de Área</option>
              <option value="admin_area">Admin de Área</option>
              <option value="superadmin">Superadmin (Rectoría)</option>
            </select>
          </div>

          <!-- SELECTOR DE ÁREA CON BOTÓN PARA AGREGAR -->
          <div class="field">
            <label>Área</label>
            <div class="area-input-group">
              <select v-model="formulario.area_id" :disabled="formulario.rol === 'superadmin'">
                <option :value="null">Ninguna (Global)</option>
                <option v-for="area in areas" :key="area.id" :value="area.id">
                  {{ area.nombre }}
                </option>
              </select>
              <button 
                v-if="formulario.rol !== 'superadmin'" 
                type="button" 
                class="btn-add-area" 
                @click="mostrarNuevaArea = !mostrarNuevaArea"
                title="Agregar nueva área"
              >
                +
              </button>
            </div>
            
            <!-- CAMPO RÁPIDO PARA NUEVA ÁREA -->
            <div v-if="mostrarNuevaArea" class="nueva-area-panel">
              <input 
                v-model="nuevaAreaNombre" 
                type="text" 
                placeholder="Nombre de la nueva área..." 
                @keyup.enter="crearAreaRapida"
              />
              <button type="button" @click="crearAreaRapida" class="btn-save-mini" :disabled="creandoArea">
                {{ creandoArea ? '...' : 'Guardar' }}
              </button>
            </div>
          </div>

          <div class="field full-width">
            <label>{{ modoEdicion ? 'Nueva Contraseña (dejar en blanco para no cambiar)' : 'Contraseña *' }}</label>
            <input v-model="formulario.password" type="password" />
          </div>
        </div>

        <div class="modal-actions">
          <button @click="cerrarModal" class="btn-cancel">Cancelar</button>
          <button @click="guardarUsuario" class="btn-save" :disabled="guardando">
            {{ guardando ? 'Guardando...' : 'Guardar Usuario' }}
          </button>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue';
import api from '../services/api';

const usuarios = ref([]);
const areas = ref([]);
const mostrarModal = ref(false);
const modoEdicion = ref(false);
const guardando = ref(false);
const usuarioEditandoId = ref(null);

// Variables para la nueva área rápida
const mostrarNuevaArea = ref(false);
const nuevaAreaNombre = ref('');
const creandoArea = ref(false);

const formulario = ref({
  nombre: '',
  apellidos: '',
  email: '',
  password: '',
  rol: 'gestor',
  area_id: null
});

const cargarDatos = async () => {
  try {
    const [resUsers, resAreas] = await Promise.all([
      api.get('/usuarios'),
      api.get('/areas')
    ]);
    usuarios.value = resUsers.data.data;
    areas.value = resAreas.data.data;
  } catch (error) {
    console.error('Error al cargar datos', error);
    alert('Error al cargar datos');
  }
};

const abrirModalCrear = () => {
  formulario.value = { nombre: '', apellidos: '', email: '', password: '', rol: 'gestor', area_id: null };
  modoEdicion.value = false;
  usuarioEditandoId.value = null;
  mostrarNuevaArea.value = false;
  nuevaAreaNombre.value = '';
  mostrarModal.value = true;
};

const abrirModalEditar = (user) => {
  formulario.value = {
    nombre: user.nombre,
    apellidos: user.apellidos,
    email: user.email,
    password: '', 
    rol: user.rol,
    area_id: user.area_id
  };
  modoEdicion.value = true;
  usuarioEditandoId.value = user.id;
  mostrarNuevaArea.value = false;
  nuevaAreaNombre.value = '';
  mostrarModal.value = true;
};

const cerrarModal = () => {
  mostrarModal.value = false;
};

const crearAreaRapida = async () => {
  if (!nuevaAreaNombre.value.trim()) return;

  creandoArea.value = true;
  try {
    const res = await api.post('/areas', { 
      nombre: nuevaAreaNombre.value.trim().toUpperCase(),
      categoria: 'NUEVA CATEGORÍA'
    });
    
    const resAreas = await api.get('/areas');
    areas.value = resAreas.data.data;
    
    formulario.value.area_id = res.data.data.id;
    
    nuevaAreaNombre.value = '';
    mostrarNuevaArea.value = false;
    
  } catch (error) {
    console.error('Error al crear área:', error);
    alert('Error al crear la nueva área');
  } finally {
    creandoArea.value = false;
  }
};

const guardarUsuario = async () => {
  if (!formulario.value.nombre || !formulario.value.email || (!modoEdicion.value && !formulario.value.password)) {
    alert('Por favor, llena los campos obligatorios');
    return;
  }

  guardando.value = true;
  try {
    if (modoEdicion.value) {
      await api.put(`/usuarios/${usuarioEditandoId.value}`, formulario.value);
      alert('✅ Usuario actualizado');
    } else {
      await api.post('/usuarios', formulario.value);
      alert('✅ Usuario creado');
    }
    cerrarModal();
    cargarDatos();
  } catch (error) {
    alert(error.response?.data?.message || 'Error al guardar');
  } finally {
    guardando.value = false;
  }
};

const toggleEstado = async (user) => {
  if (!confirm(`¿Estás seguro de ${user.activo ? 'desactivar' : 'activar'} a este usuario?`)) return;
  try {
    await api.patch(`/usuarios/${user.id}/toggle`);
    cargarDatos();
  } catch (error) {
    alert('Error al cambiar estado');
  }
};

// ✅ NUEVA FUNCIÓN PARA ELIMINAR USUARIO
const eliminarUsuario = async (user) => {
  const confirmacion = confirm(`⚠️ ¿Estás seguro de ELIMINAR permanentemente a ${user.nombre} ${user.apellidos}?\n\nEsta acción no se puede deshacer y borrará todo su historial.`);
  if (!confirmacion) return;

  try {
    await api.delete(`/usuarios/${user.id}`);
    alert('🗑️ Usuario eliminado correctamente');
    cargarDatos();
  } catch (error) {
    alert(error.response?.data?.message || 'Error al eliminar el usuario');
  }
};

onMounted(() => {
  cargarDatos();
});
</script>

<style scoped>
/* TUS ESTILOS SE MANTIENEN EXACTAMENTE IGUAL, SOLO AGREGO EL ESTILO DEL BOTÓN ELIMINAR */
.page-container { max-width: 1200px; margin: 0 auto; }
.header { display: flex; justify-content: space-between; align-items: center; margin-bottom: 24px; padding-bottom: 16px; border-bottom: 3px solid #1a5c40; }
h1 { color: #0d3d2a; font-size: 28px; font-weight: 800; margin: 0; }
.subtitle { color: #666; font-size: 14px; margin-top: 4px; }
.btn-primary { padding: 10px 24px; background: linear-gradient(135deg, #0d3d2a 0%, #1a5c40 100%); color: white; border: none; border-radius: 8px; font-weight: 700; cursor: pointer; }

.table-container { background: white; border-radius: 12px; box-shadow: 0 2px 8px rgba(13, 61, 42, 0.08); overflow-x: auto; border-top: 4px solid #1a5c40; }
.users-table { width: 100%; border-collapse: collapse; text-align: left; min-width: 700px;}
.users-table th { background: #f5faf7; color: #0d3d2a; padding: 14px 20px; font-size: 13px; text-transform: uppercase; font-weight: 800; border-bottom: 2px solid #e0ebe5; }
.users-table td { padding: 14px 20px; border-bottom: 1px solid #e0ebe5; font-size: 14px; color: #333; }
.users-table tr.inactivo td { opacity: 0.5; background: #fafafa; }

.badge-rol { padding: 4px 10px; border-radius: 20px; font-size: 11px; font-weight: 700; text-transform: uppercase; }
.badge-rol.superadmin { background: #ffebee; color: #b71c1c; }
.badge-rol.admin_area { background: #e3f2fd; color: #0d47a1; }
.badge-rol.encargado { background: #fff3e0; color: #e65100; }
.badge-rol.gestor { background: #e0ebe5; color: #0d3d2a; }

.badge-estado { font-size: 12px; font-weight: 700; padding: 2px 8px; border-radius: 12px; }
.badge-estado.activo { background: #e8f5e9; color: #2e7d32; }
.badge-estado.inactivo { background: #ffebee; color: #c62828; }

.actions { display: flex; gap: 8px; }
.btn-icon { background: none; border: 1px solid #e0ebe5; padding: 4px 8px; border-radius: 4px; cursor: pointer; font-size: 16px; transition: all 0.2s; }

/* ✅ ESTILO PARA EL BOTÓN DE ELIMINAR */
.btn-icon.btn-delete { color: #b71c1c; border-color: #ffcdd2; }
.btn-icon.btn-delete:hover { background: #ffebee; }
.btn-icon:hover { background: #f5faf7; }

/* Estilos del Modal */
.modal-overlay { position: fixed; top: 0; left: 0; right: 0; bottom: 0; background: rgba(0,0,0,0.5); display: flex; justify-content: center; align-items: center; z-index: 1000; }
.modal-content { background: white; padding: 24px; border-radius: 12px; width: 100%; max-width: 600px; box-shadow: 0 10px 30px rgba(0,0,0,0.2); }
.modal-content h2 { color: #0d3d2a; margin-bottom: 16px; font-weight: 800; }

.form-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 16px; margin-bottom: 20px; }
.field.full-width { grid-column: 1 / -1; }
.field label { display: block; font-weight: 700; margin-bottom: 4px; font-size: 13px; color: #0d3d2a; }
.field input, .field select { width: 100%; padding: 10px 14px; border: 2px solid #e0ebe5; border-radius: 6px; font-family: inherit; font-size: 14px; background: #f5faf7; }
.field input:focus, .field select:focus { outline: none; border-color: #1a5c40; background: white; }
.field input:disabled { background: #eee; color: #888; cursor: not-allowed; }

/* ESTILOS DEL INPUT GROUP PARA EL ÁREA */
.area-input-group { display: flex; gap: 8px; align-items: center; }
.area-input-group select { flex: 1; }
.btn-add-area { background: #e0ebe5; color: #0d3d2a; border: none; width: 40px; height: 40px; border-radius: 6px; font-size: 20px; font-weight: bold; cursor: pointer; display: flex; align-items: center; justify-content: center; transition: background 0.2s; }
.btn-add-area:hover { background: #c5e0d3; }

/* ESTILOS DEL PANEL DE NUEVA ÁREA */
.nueva-area-panel { display: flex; gap: 8px; margin-top: 8px; padding: 12px; background: #f5faf7; border: 1px dashed #1a5c40; border-radius: 6px; }
.nueva-area-panel input { flex: 1; padding: 8px 12px; font-size: 13px; }
.btn-save-mini { background: #1a5c40; color: white; border: none; padding: 0 16px; border-radius: 6px; font-weight: 700; font-size: 12px; cursor: pointer; }
.btn-save-mini:disabled { opacity: 0.5; cursor: not-allowed; }

.modal-actions { display: flex; justify-content: flex-end; gap: 12px; }
.btn-cancel { padding: 10px 20px; background: #f0f0f0; border: none; border-radius: 6px; font-weight: 600; cursor: pointer; }
.btn-save { padding: 10px 20px; background: #1a5c40; color: white; border: none; border-radius: 6px; font-weight: 600; cursor: pointer; }
.btn-save:disabled { opacity: 0.5; cursor: not-allowed; }
</style>