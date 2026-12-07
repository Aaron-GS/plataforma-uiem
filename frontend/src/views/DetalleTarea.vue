<!-- frontend/src/views/DetalleTarea.vue -->
<template>
  <div class="page-container">
    <button @click="volver" class="btn-back">← Volver</button>
    
    <div v-if="loading" class="loading">Cargando detalles...</div>
    
    <div v-else-if="tarea" class="detalle-container">
      <!-- HEADER -->
      <div class="detalle-header">
        <div class="header-title-area">
          <h1>{{ tarea.titulo }}</h1>
          <span class="estado" :class="tarea.estado">{{ getEstadoLabel(tarea.estado) }}</span>
        </div>
        
        <!-- ✅ NUEVO BOTÓN DE PDF -->
        <button @click="descargarPDF" class="btn-pdf" :disabled="generandoPDF">
          <span v-if="!generandoPDF">📄 Descargar Reporte PDF</span>
          <span v-else>⏳ Generando...</span>
        </button>
      </div>

      <div class="detalle-body">
        <!-- DESCRIPCIÓN -->
        <div class="info-section">
          <h3>
            <img src="/src/assets/icons/icon-descripcion.png" alt="" class="section-icon" />
            Descripción
          </h3>
          <p>{{ tarea.descripcion || 'Sin descripción' }}</p>
        </div>

        <!-- INFORMACIÓN GENERAL -->
        <div class="info-grid">
          <div class="info-item">
            <span class="label">Prioridad</span>
            <span class="value prioridad" :class="tarea.prioridad">{{ tarea.prioridad.toUpperCase() }}</span>
          </div>
          <div class="info-item">
            <span class="label">Fecha Límite</span>
            <span class="value">{{ formatDateOnly(tarea.fecha_limite) }}</span>
          </div>
          <div class="info-item">
            <span class="label">Hora Límite</span>
            <span class="value">{{ formatTimeOnly(tarea.fecha_limite) }}</span>
          </div>
          <div class="info-item">
            <span class="label">Creado por</span>
            <span class="value">{{ tarea.creador?.nombre }} {{ tarea.creador?.apellidos }}</span>
          </div>
          <div class="info-item">
            <span class="label">Fecha de creación</span>
            <span class="value">{{ formatDateOnly(tarea.creada_en) }}</span>
          </div>
          <div class="info-item">
            <span class="label">Áreas asignadas</span>
            <span class="value">
              <span v-for="ta in tarea.areas_asignadas" :key="ta.id" class="area-chip">{{ ta.area?.nombre }}</span>
            </span>
          </div>
        </div>

        <!-- ACCIONES GENERALES (Solo para Admin) -->
        <div v-if="esAdmin" class="acciones-panel" style="background: white;">
          <h3><img src="/src/assets/icons/icon-acciones.png" alt="" class="section-icon" /> Confirmación Final de la Tarea</h3>
          
          <div v-if="tarea.estado === 'completada'" class="status-completed">
            🎉 Esta tarea ha sido validada y completada en su totalidad.
          </div>
          
          <div v-else class="acciones-buttons">
            <button 
              @click="confirmarTareaGeneral" 
              class="btn-action success"
              :disabled="!todasAreasCompletadas"
              :title="!todasAreasCompletadas ? 'Debes completar todas las áreas primero' : 'Cerrar la tarea general'"
            >
              ✔ Confirmar Tareas Completadas
            </button>
            <span v-if="!todasAreasCompletadas" class="status-info">
              (El botón se habilitará cuando todas las áreas estén en estado "Completada")
            </span>
          </div>
        </div>

        <!-- LISTADO DE ÁREAS -->
        <div class="areas-panel">
          <h4 style="color: #0d3d2a; font-size: 16px; margin-bottom: 12px;">
            {{ esAdmin ? 'Avance por Área:' : 'Avance de tu Área:' }}
          </h4>
          
          <div class="areas-lista-detalle">
            <div v-for="ta in areasAMostrar" :key="ta.id" class="area-detalle-card">
              
              <div class="area-detalle-header">
                <div class="area-info-principal">
                  <span class="area-nombre">{{ ta.area?.nombre || 'N/A' }}</span>
                  <span class="area-categoria">{{ ta.area?.categoria || '' }}</span>
                </div>
                <span class="estado" :class="ta.estado">{{ getEstadoLabel(ta.estado) }}</span>
              </div>
              
              <div class="area-detalle-info">
                <div class="info-row">
                  <span class="info-label">👤 Asignado:</span>
                  <span class="info-value">{{ ta.asignado ? `${ta.asignado.nombre} ${ta.asignado.apellidos}` : 'Sin asignar' }}</span>
                </div>
              </div>

              <!-- EVIDENCIAS DEL ÁREA -->
              <div class="area-evidencias">
                <h5>📎 Evidencias de esta área</h5>
                <div v-if="!getEvidenciasArea(ta.area_id).length" class="sin-evidencias-area">No hay evidencias para esta área.</div>
                <div v-else class="evidencias-lista-area">
                  <div v-for="ev in getEvidenciasArea(ta.area_id)" :key="ev.id" class="evidencia-item-mini">
                    <span class="truncate">📄 {{ ev.nombre_archivo }}</span>
                    <button @click="descargarEvidencia(ev.id)" class="btn-descargar-mini">⬇</button>
                  </div>
                </div>
                <div v-if="ta.estado === 'en_proceso' && !esAdmin">
                  <SubirEvidencia :tareaId="tarea.id" :areaId="ta.area_id" @archivo-subido="cargarEvidencias" />
                </div>
              </div>

              <!-- BOTONES DE ACCIÓN POR ÁREA -->
              <div class="area-detalle-acciones">
                <template v-if="!esAdmin">
                  <button v-if="ta.estado === 'pendiente'" @click="cambiarEstadoArea(ta.area_id, 'en_proceso')" class="btn-estado primary">▶ Iniciar Tarea</button>
                  <button v-if="ta.estado === 'en_proceso'" @click="cambiarEstadoArea(ta.area_id, 'por_validar')" class="btn-estado warning" :disabled="getEvidenciasArea(ta.area_id).length === 0">📤 Enviar a Validación</button>
                  <div v-if="ta.estado === 'por_validar'" class="status-info">⏳ Esperando validación del administrador.</div>
                  <div v-if="ta.estado === 'completada'" class="status-completed">✔ Tarea completada y validada.</div>
                </template>

                <template v-else>
                  <div v-if="ta.estado === 'por_validar'" class="admin-actions">
                    <button @click="cambiarEstadoArea(ta.area_id, 'completada')" class="btn-estado success">✔ Validar y Completar Área</button>
                    <button @click="cambiarEstadoArea(ta.area_id, 'en_proceso')" class="btn-estado danger">✖ Rechazar (Regresar a Proceso)</button>
                  </div>
                  <div v-else-if="ta.estado === 'completada'" class="status-completed">✔ Área completada y validada.</div>
                  <div v-else class="status-info">En espera de que el gestor complete el proceso.</div>
                </template>
              </div>

              <!-- COMENTARIOS ESPECÍFICOS DEL ÁREA -->
              <Comentarios :tareaId="tarea.id" :areaId="ta.area_id" />

            </div>
          </div>
        </div>

      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted, computed } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { useAuthStore } from '../store/auth';
import api from '../services/api';
import SubirEvidencia from '../components/SubirEvidencia.vue';
import Comentarios from '../components/Comentarios.vue';

// ✅ IMPORTAMOS LAS LIBRERÍAS PARA EL PDF
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';

// ✅ IMPORTAMOS EL LOGO (ESTO SOLUCIONA EL ERROR)
import logoUIEM from '../assets/icons/logo-UIEMM.png';

const route = useRoute();
const router = useRouter();
const authStore = useAuthStore();

const tarea = ref(null);
const evidencias = ref([]);
const loading = ref(true);
const generandoPDF = ref(false);

const esAdmin = computed(() => authStore.isSuperAdmin);

const areasAMostrar = computed(() => {
  if (!tarea.value || !tarea.value.areas_asignadas) return [];
  if (esAdmin.value) return tarea.value.areas_asignadas;
  const miAreaId = authStore.usuario?.area_id;
  return tarea.value.areas_asignadas.filter(ta => ta.area_id === miAreaId);
});

const todasAreasCompletadas = computed(() => {
  if (!tarea.value || !tarea.value.areas_asignadas) return false;
  return tarea.value.areas_asignadas.every(ta => ta.estado === 'completada');
});

const cargarTarea = async () => {
  loading.value = true;
  try {
    const response = await api.get(`/tareas/${route.params.id}`);
    tarea.value = response.data.data;
  } catch (error) {
    alert('Error al cargar los detalles de la tarea');
  } finally {
    loading.value = false;
  }
};

const cargarEvidencias = async () => {
  try {
    const response = await api.get(`/tareas/${route.params.id}/evidencias`);
    evidencias.value = response.data.data || [];
  } catch (error) {
    console.error('Error evidencias', error);
  }
};

const getEvidenciasArea = (areaId) => {
  return evidencias.value.filter(e => e.area_id === areaId);
};

// ✅ FUNCIÓN PARA GENERAR EL PDF CON LOGO MÁS GRANDE
const descargarPDF = async () => {
  generandoPDF.value = true;
  try {
    // 1. Cargar la imagen del logo
    const img = new Image();
    img.src = logoUIEM; 
    
    await new Promise((resolve, reject) => {
      img.onload = resolve;
      img.onerror = reject;
    });

    const canvas = document.createElement('canvas');
    canvas.width = img.width;
    canvas.height = img.height;
    const ctx = canvas.getContext('2d');
    ctx.drawImage(img, 0, 0);
    const imgData = canvas.toDataURL('image/png');

    // 2. Configurar el documento PDF
    const doc = new jsPDF();
    const primaryColor = [13, 61, 42]; 

    // --- ENCABEZADO CON LOGO MÁS GRANDE ---
    // Aumentamos el tamaño del logo a 40x40 mm
    const logoWidth = 40; 
    const logoHeight = 40;
    const pageWidth = doc.internal.pageSize.getWidth();
    
    // Recalculamos la posición X para que siga centrado
    const xPos = (pageWidth / 2) - (logoWidth / 2);

    // Insertamos el logo
    doc.addImage(imgData, 'PNG', xPos, 10, logoWidth, logoHeight);

    // Textos del encabezado (bajamos un poco la Y para dar espacio al logo grande)
    doc.setFontSize(16);
    doc.setTextColor(...primaryColor);
    doc.text('UNIVERSIDAD INTERCULTURAL DEL ESTADO DE MÉXICO', 105, 58, { align: 'center' });
    
    doc.setFontSize(12);
    doc.setTextColor(100, 100, 100);
    doc.text('Reporte de Tarea', 105, 65, { align: 'center' });
    
    // Línea divisoria
    doc.setDrawColor(...primaryColor);
    doc.setLineWidth(1);
    doc.line(15, 72, 195, 72); 

    // 3. Información General de la Tarea (Bajamos todas las Y un poco)
    doc.setFontSize(12);
    doc.setTextColor(0, 0, 0);
    doc.text(`Título: ${tarea.value.titulo}`, 15, 82);
    doc.text(`Prioridad: ${tarea.value.prioridad.toUpperCase()}`, 15, 89);
    
    doc.text(`Fecha Límite: ${formatDateOnly(tarea.value.fecha_limite)}`, 15, 96);
    doc.text(`Hora Límite: ${formatTimeOnly(tarea.value.fecha_limite)}`, 15, 103);
    
    doc.text(`Creado por: ${tarea.value.creador?.nombre} ${tarea.value.creador?.apellidos}`, 15, 110);
    
    // Descripción
    doc.text('Descripción:', 15, 122);
    doc.setFontSize(10);
    const splitDesc = doc.splitTextToSize(tarea.value.descripcion || 'Sin descripción', 180);
    doc.text(splitDesc, 15, 129);

    // 4. Tabla de Áreas y Estados (Bajamos la tabla)
    const tableData = tarea.value.areas_asignadas.map(ta => [
      ta.area?.nombre || 'N/A',
      ta.asignado ? `${ta.asignado.nombre} ${ta.asignado.apellidos}` : 'Sin asignar',
      getEstadoLabel(ta.estado)
    ]);

    autoTable(doc, {
      startY: 140, // La tabla inicia más abajo
      head: [['Área', 'Asignado a', 'Estado']],
      body: tableData,
      theme: 'grid',
      headStyles: { fillColor: primaryColor, textColor: [255, 255, 255] },
      styles: { fontSize: 10 },
      alternateRowStyles: { fillColor: [245, 250, 247] }
    });

    // 5. Pie de página
    const pageCount = doc.internal.getNumberOfPages();
    for(let i = 1; i <= pageCount; i++) {
      doc.setPage(i);
      doc.setFontSize(8);
      doc.setTextColor(150, 150, 150);
      doc.text(
        `Generado el ${new Date().toLocaleString('es-MX')} - Página ${i} de ${pageCount}`,
        105, 
        doc.internal.pageSize.height - 10, 
        { align: 'center' }
      );
    }

    // Guardar el archivo
    doc.save(`Reporte_Tarea_${tarea.value.id}_${new Date().toISOString().split('T')[0]}.pdf`);

  } catch (error) {
    console.error('Error al generar PDF:', error);
    alert('Hubo un error al generar el PDF.');
  } finally {
    generandoPDF.value = false;
  }
};

const confirmarTareaGeneral = async () => {
  if (!confirm('¿Estás seguro de cerrar esta tarea como COMPLETADA en su totalidad?')) return;
  try {
    await api.put(`/tareas/${tarea.value.id}`, { estado: 'completada' });
    await cargarTarea();
  } catch (error) {
    console.error(error);
    alert('Error al confirmar la tarea general');
  }
};

const cambiarEstadoArea = async (areaId, nuevoEstado) => {
  if (!confirm(`¿Cambiar el estado de esta área a "${getEstadoLabel(nuevoEstado)}"?`)) {
    cargarTarea();
    return;
  }
  try {
    await api.put(`/tareas/${tarea.value.id}/areas/${areaId}`, { estado: nuevoEstado });
    await cargarTarea();
  } catch (error) {
    alert(error.response?.data?.message || 'Error al cambiar estado del área');
    cargarTarea();
  }
};

const descargarEvidencia = async (evidenciaId) => {
  try {
    const token = localStorage.getItem('token');
    const API_URL = import.meta.env.VITE_API_URL || 'http://172.16.100.30:3001/api';
    const response = await fetch(`${API_URL}/evidencias/${evidenciaId}/descargar`, { headers: { 'Authorization': `Bearer ${token}` } });
    const blob = await response.blob();
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'evidencia';
    a.click();
  } catch (error) {
    alert('Error al descargar');
  }
};

const volver = () => router.push('/mis-tareas');
const getEstadoLabel = (estado) => {
  const map = { 'pendiente': 'Pendiente', 'en_proceso': 'En Proceso', 'por_validar': 'Por Validar', 'completada': 'Completada', 'rechazada': 'Rechazada' };
  return map[estado] || estado;
};

const formatDateOnly = (d) => {
  if (!d) return 'Sin fecha';
  return new Date(d).toLocaleDateString('es-MX', { day: '2-digit', month: '2-digit', year: 'numeric' });
};

const formatTimeOnly = (d) => {
  if (!d) return 'Sin hora';
  const date = new Date(d);
  return date.toLocaleTimeString('es-MX', { hour: '2-digit', minute: '2-digit', hour12: true });
};

onMounted(() => {
  cargarTarea();
  cargarEvidencias();
});
</script>

<style scoped>
/* TUS ESTILOS SE MANTIENEN EXACTAMENTE IGUAL */
.page-container { max-width: 1000px; margin: 0 auto; }
.btn-back { background: none; border: none; color: #1a5c40; font-size: 15px; cursor: pointer; padding: 8px 0; margin-bottom: 20px; font-weight: 700; }
.detalle-container { background: white; border-radius: 14px; padding: 24px; box-shadow: 0 2px 8px rgba(13, 61, 42, 0.08); border-top: 4px solid #1a5c40; }

.detalle-header { display: flex; justify-content: space-between; align-items: flex-start; margin-bottom: 24px; padding-bottom: 16px; border-bottom: 2px solid #e0ebe5; gap: 16px; flex-wrap: wrap; }
.header-title-area { display: flex; flex-direction: column; gap: 8px; }
.detalle-header h1 { font-size: 24px; color: #0d3d2a; margin: 0; font-weight: 800; }

.btn-pdf {
  background: #ffebee;
  color: #b71c1c;
  border: 1px solid #ffcdd2;
  padding: 8px 16px;
  border-radius: 6px;
  font-weight: 700;
  font-size: 13px;
  cursor: pointer;
  transition: all 0.2s;
  display: flex;
  align-items: center;
  gap: 6px;
}
.btn-pdf:hover:not(:disabled) { background: #f44336; color: white; }
.btn-pdf:disabled { opacity: 0.5; cursor: not-allowed; }

.estado { font-size: 13px; font-weight: 700; padding: 6px 16px; border-radius: 20px; text-transform: uppercase; white-space: nowrap; width: fit-content; }
.estado.pendiente { background: #fff3e0; color: #e65100; }
.estado.en_proceso { background: #e3f2fd; color: #0d47a1; }
.estado.por_validar { background: #f3e5f5; color: #6a1b9a; }
.estado.completada { background: #e0ebe5; color: #0d3d2a; }
.section-icon { width: 20px; height: 20px; object-fit: contain; vertical-align: middle; margin-right: 8px; }
.info-section h3, .acciones-panel h3 { display: flex; align-items: center; color: #0d3d2a; margin-bottom: 12px; font-size: 16px; font-weight: 700; }
.info-section p { color: #555; line-height: 1.6; }
.info-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 16px; margin-bottom: 24px; padding: 16px; background: #f5faf7; border-radius: 10px; border: 1px solid #e0ebe5; }
.info-item .label { font-size: 11px; color: #888; text-transform: uppercase; font-weight: 700; display: block; margin-bottom: 4px;}
.info-item .value { font-size: 15px; color: #333; font-weight: 600; }
.area-chip { display: inline-block; background: #e0ebe5; color: #0d3d2a; padding: 2px 8px; border-radius: 12px; font-size: 12px; font-weight: 600; margin: 2px; }
.acciones-panel { background: #f8f9fa; border: 2px solid #e0ebe5; padding: 20px; border-radius: 10px; margin-bottom: 24px; }
.acciones-buttons { display: flex; gap: 12px; align-items: center; flex-wrap: wrap; }
.btn-action { padding: 10px 20px; border: none; border-radius: 8px; font-size: 14px; font-weight: 700; cursor: pointer; }
.btn-action.primary { background: #2196f3; color: white; }
.btn-action.success { background: #1a5c40; color: white; }
.btn-action.success:disabled { background: #ccc; cursor: not-allowed; opacity: 0.7; }
.btn-action.danger { background: #ffebee; color: #b71c1c; }
.status-completed { background: #e0ebe5; color: #0d3d2a; padding: 12px 20px; border-radius: 8px; font-weight: 700; width: 100%; text-align: center;}
.status-info { color: #666; font-style: italic; font-size: 13px; }
.areas-panel { margin-bottom: 24px; }
.areas-lista-detalle { display: flex; flex-direction: column; gap: 10px; }
.area-detalle-card { background: white; border: 1px solid #e0ebe5; border-radius: 8px; padding: 12px 16px; box-shadow: 0 2px 4px rgba(0,0,0,0.02); }
.area-detalle-header { display: flex; justify-content: space-between; align-items: center; margin-bottom: 8px; border-bottom: 1px dashed #e0ebe5; padding-bottom: 8px;}
.area-nombre { font-size: 14px; font-weight: 800; color: #0d3d2a; display: block;}
.area-categoria { font-size: 10px; color: #888; text-transform: uppercase; font-weight: 700; }
.area-detalle-info { font-size: 12px; color: #555; margin-bottom: 8px; }
.area-detalle-acciones { display: flex; gap: 8px; margin-bottom: 12px; padding-bottom: 12px; border-bottom: 1px dashed #e0ebe5; align-items: center; }
.admin-actions { display: flex; gap: 8px; width: 100%; }
.btn-estado { flex: 1; padding: 8px; border: none; border-radius: 6px; font-size: 12px; font-weight: 700; cursor: pointer; transition: all 0.2s; }
.btn-estado.primary { background: #e3f2fd; color: #0d47a1; }
.btn-estado.warning { background: #f3e5f5; color: #6a1b9a; }
.btn-estado.success { background: #1a5c40; color: white; }
.btn-estado.danger { background: #ffebee; color: #b71c1c; }
.btn-estado:hover:not(:disabled) { opacity: 0.8; transform: translateY(-1px); }
.btn-estado:disabled { opacity: 0.4; cursor: not-allowed; }
.area-evidencias { margin-top: 12px; background: #f8f9fa; padding: 12px; border-radius: 8px; }
.area-evidencias h5 { font-size: 11px; color: #666; text-transform: uppercase; margin-bottom: 8px; }
.evidencias-lista-area { display: flex; flex-direction: column; gap: 4px; margin-bottom: 8px; }
.evidencia-item-mini { display: flex; justify-content: space-between; align-items: center; background: white; padding: 6px 10px; border-radius: 4px; border: 1px solid #e0ebe5; font-size: 12px; }
.truncate { white-space: nowrap; overflow: hidden; text-overflow: ellipsis; max-width: 80%; }
.btn-descargar-mini { background: none; border: none; color: #1a5c40; cursor: pointer; font-size: 14px; }
.sin-evidencias-area { font-size: 12px; color: #999; font-style: italic; }
@media (max-width: 768px) { .info-grid { grid-template-columns: 1fr; } }
</style>