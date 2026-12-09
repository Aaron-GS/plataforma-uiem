<!-- frontend/src/views/Dashboard.vue -->
<template>
  <div class="dashboard-container">
    
    <!-- HEADER -->
    <div class="dashboard-header">
      <div class="header-title">
        <img src="/src/assets/icons/icon-dashboard.png" alt="Dashboard" class="title-icon" />
        <div>
          <h1>Dashboard - RECTORÍA</h1>
          <p class="subtitle">Visión general de la gestión de pendientes</p>
        </div>
      </div>
      
      <div class="header-actions">
        <button @click="exportarExcel" class="btn-excel" :disabled="loading">
          <span v-if="!loading">📊 Descargar Excel</span>
          <span v-else>⏳ Generando...</span>
        </button>

        <button @click="cargarDatos" class="btn-refresh" :disabled="loading">
          <img v-if="!loading" src="/src/assets/icons/icon-actualizar.png" alt="Actualizar" class="btn-icon" />
          <span v-if="!loading">Actualizar</span>
          <span v-else>⏳ Cargando...</span>
        </button>
      </div>
    </div>

    <!-- FILTRO DE TIEMPO -->
    <div class="filters-bar">
      <span class="filter-label">Filtrar por tiempo:</span>
      <div class="filter-buttons">
        <button :class="{ active: filtroActual === '7d' }" @click="cambiarFiltro('7d')">Última Semana</button>
        <button :class="{ active: filtroActual === '30d' }" @click="cambiarFiltro('30d')">Último Mes</button>
        <button :class="{ active: filtroActual === '1y' }" @click="cambiarFiltro('1y')">Este Año</button>
        <button :class="{ active: filtroActual === 'all' }" @click="cambiarFiltro('all')">Histórico</button>
      </div>
    </div>

    <!-- CONTENIDO VISUAL -->
    <div class="dashboard-content">
      
      <!-- ✅ TARJETAS DE RESUMEN (Agregamos la de Por Vencer) -->
      <div class="cards-grid">
        <div class="card card-blue">
          <img src="/src/assets/icons/icon-total.png" alt="Total" class="card-icon-img" />
          <div class="card-info">
            <div class="card-value">{{ stats.totales?.total_tareas || 0 }}</div>
            <div class="card-label">Total Tareas</div>
          </div>
        </div>
        <div class="card card-orange">
          <img src="/src/assets/icons/icon-pendientes.png" alt="Pendientes" class="card-icon-img" />
          <div class="card-info">
            <div class="card-value">{{ tareasPendientes }}</div>
            <div class="card-label">Pendientes</div>
          </div>
        </div>
        <div class="card card-green">
          <img src="/src/assets/icons/icon-completadas.png" alt="Completadas" class="card-icon-img" />
          <div class="card-info">
            <div class="card-value">{{ tareasCompletadas }}</div>
            <div class="card-label">Completadas</div>
          </div>
        </div>
        <div class="card card-red">
          <img src="/src/assets/icons/icon-vencidas.png" alt="Vencidas" class="card-icon-img" />
          <div class="card-info">
            <div class="card-value">{{ stats.totales?.tareas_vencidas || 0 }}</div>
            <div class="card-label">Vencidas</div>
          </div>
        </div>
        <!-- ✅ NUEVA TARJETA: TAREAS POR VENCER -->
        <div class="card card-yellow">
          <div class="card-icon-emoji">⏳</div>
          <div class="card-info">
            <div class="card-value">{{ stats.totales?.tareas_por_vencer || 0 }}</div>
            <div class="card-label">Por Vencer (7 días)</div>
          </div>
        </div>
      </div>

      <!-- GRÁFICOS -->
      <div class="charts-grid">
        <div class="chart-card">
          <div class="chart-header"><h3>📊 Estado de Tareas</h3></div>
          <div class="chart-body"><canvas ref="estadoChart"></canvas></div>
        </div>
        <div class="chart-card">
          <div class="chart-header"><h3>⚡ Prioridad de Tareas</h3></div>
          <div class="chart-body"><canvas ref="prioridadChart"></canvas></div>
        </div>
        
        <!-- ✅ NUEVA GRÁFICA: TOP USUARIOS ACTIVOS -->
        <div class="chart-card">
          <div class="chart-header"><h3>👤 Top 5 Usuarios con Más Tareas</h3></div>
          <div class="chart-body"><canvas ref="usuariosChart"></canvas></div>
        </div>

        <!-- GRÁFICA: TOP ÁREAS -->
        <div class="chart-card">
          <div class="chart-header"><h3>🏢 Top 10 Áreas con Más Tareas</h3></div>
          <div class="chart-body"><canvas ref="areasChart"></canvas></div>
        </div>

        <!-- GRÁFICA DE ACTIVIDAD -->
        <div class="chart-card chart-full">
          <div class="chart-header"><h3>📈 Actividad Reciente</h3></div>
          <div class="chart-body"><canvas ref="actividadChart"></canvas></div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, onMounted, nextTick, onBeforeUnmount } from 'vue';
import { Chart, registerables } from 'chart.js';
import ExcelJS from 'exceljs';
import { saveAs } from 'file-saver';
import api from '../services/api';

Chart.register(...registerables);

const stats = ref({});
const loading = ref(false);
const filtroActual = ref('all');

const estadoChart = ref(null);
const prioridadChart = ref(null);
const actividadChart = ref(null);
const areasChart = ref(null);
const usuariosChart = ref(null); // ✅ Nueva referencia

let estadoChartInstance = null;
let prioridadChartInstance = null;
let actividadChartInstance = null;
let areasChartInstance = null;
let usuariosChartInstance = null; // ✅ Nueva instancia

const tareasPendientes = computed(() => {
  const estadoData = stats.value.por_estado || [];
  const pendiente = estadoData.find(e => e.estado === 'pendiente')?.count || 0;
  const enProceso = estadoData.find(e => e.estado === 'en_proceso')?.count || 0;
  return parseInt(pendiente) + parseInt(enProceso);
});

const tareasCompletadas = computed(() => {
  const estadoData = stats.value.por_estado || [];
  return parseInt(estadoData.find(e => e.estado === 'completada')?.count || 0);
});

const cambiarFiltro = (nuevoFiltro) => {
  filtroActual.value = nuevoFiltro;
  cargarDatos();
};

const cargarDatos = async () => {
  loading.value = true;
  try {
    const query = filtroActual.value !== 'all' ? `?rango=${filtroActual.value}` : '';
    const response = await api.get(`/dashboard/estadisticas${query}`);
    stats.value = response.data.data;
    await nextTick();
    renderizarGraficos();
  } catch (error) {
    console.error('Error al cargar estadísticas:', error);
  } finally {
    loading.value = false;
  }
};

// ============================================
// ✅ FUNCIÓN PARA EXPORTAR A EXCEL (Actualizada con la nueva métrica)
// ============================================
const exportarExcel = async () => {
  loading.value = true;
  try {
    const workbook = new ExcelJS.Workbook();
    workbook.creator = 'Sistema UIEM';
    workbook.created = new Date();

    const headerStyle = {
      font: { bold: true, color: { argb: 'FFFFFFFF' }, size: 12 },
      fill: { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF0D3D2A' } },
      alignment: { horizontal: 'center', vertical: 'middle' },
      border: { top: { style: 'thin' }, left: { style: 'thin' }, bottom: { style: 'thin' }, right: { style: 'thin' } }
    };
    const dataStyle = {
      alignment: { vertical: 'middle' },
      border: { top: { style: 'thin', color: { argb: 'FFE0EBE5' } }, bottom: { style: 'thin', color: { argb: 'FFE0EBE5' } } }
    };

    // HOJA 1
    const wsResumen = workbook.addWorksheet('Resumen General');
    wsResumen.mergeCells('A1:B1');
    wsResumen.getCell('A1').value = 'UNIVERSIDAD INTERCULTURAL DEL ESTADO DE MÉXICO';
    wsResumen.getCell('A1').style = { font: { bold: true, size: 16, color: { argb: 'FF0D3D2A' } }, alignment: { horizontal: 'center' } };
    wsResumen.mergeCells('A2:B2');
    wsResumen.getCell('A2').value = `Reporte de Gestión de Pendientes (Filtro: ${getRangoLabel(filtroActual.value)})`;
    wsResumen.getCell('A2').style = { font: { bold: true, size: 12 }, alignment: { horizontal: 'center' } };
    wsResumen.addRow([]); 
    
    const headerRow = wsResumen.addRow(['Métrica', 'Total']);
    headerRow.eachCell(cell => cell.style = headerStyle);

    const dataRows = [
      ['Total de Tareas', stats.value.totales?.total_tareas || 0],
      ['Tareas Pendientes', tareasPendientes.value],
      ['Tareas Completadas', tareasCompletadas.value],
      ['Tareas Vencidas', stats.value.totales?.tareas_vencidas || 0],
      ['Tareas Por Vencer (7 días)', stats.value.totales?.tareas_por_vencer || 0], // ✅ NUEVA MÉTRICA
      ['Fecha de Reporte', new Date().toLocaleString('es-MX')]
    ];

    dataRows.forEach(rowData => {
      const row = wsResumen.addRow(rowData);
      row.getCell(1).style = { ...dataStyle, alignment: { horizontal: 'left' } };
      row.getCell(2).style = { ...dataStyle, alignment: { horizontal: 'right' } };
    });

    wsResumen.getColumn(1).width = 30;
    wsResumen.getColumn(2).width = 20;

    // HOJA 2
    const wsEstado = workbook.addWorksheet('Tareas por Estado');
    const headerEstado = wsEstado.addRow(['Estado', 'Cantidad']);
    headerEstado.eachCell(cell => cell.style = headerStyle);
    (stats.value.por_estado || []).forEach(item => {
      const row = wsEstado.addRow([getEstadoLabel(item.estado), parseInt(item.count)]);
      row.getCell(1).style = { ...dataStyle, alignment: { horizontal: 'left' } };
      row.getCell(2).style = { ...dataStyle, alignment: { horizontal: 'right' } };
    });
    wsEstado.getColumn(1).width = 25;
    wsEstado.getColumn(2).width = 15;

    // HOJA 3
    const wsPrioridad = workbook.addWorksheet('Tareas por Prioridad');
    const headerPrioridad = wsPrioridad.addRow(['Prioridad', 'Cantidad']);
    headerPrioridad.eachCell(cell => cell.style = headerStyle);
    (stats.value.por_prioridad || []).forEach(item => {
      const row = wsPrioridad.addRow([getPrioridadLabel(item.prioridad), parseInt(item.count)]);
      row.getCell(1).style = { ...dataStyle, alignment: { horizontal: 'left' } };
      row.getCell(2).style = { ...dataStyle, alignment: { horizontal: 'right' } };
    });
    wsPrioridad.getColumn(1).width = 25;
    wsPrioridad.getColumn(2).width = 15;

    // HOJA 4
    const wsAreas = workbook.addWorksheet('Tareas por Área');
    const headerAreas = wsAreas.addRow(['Área', 'Cantidad de Tareas']);
    headerAreas.eachCell(cell => cell.style = headerStyle);
    (stats.value.por_area || []).forEach(item => {
      const row = wsAreas.addRow([item.area_destino?.nombre || 'N/A', parseInt(item.count)]);
      row.getCell(1).style = { ...dataStyle, alignment: { horizontal: 'left' } };
      row.getCell(2).style = { ...dataStyle, alignment: { horizontal: 'right' } };
    });
    wsAreas.getColumn(1).width = 45;
    wsAreas.getColumn(2).width = 20;

    // ✅ HOJA NUEVA: USUARIOS ACTIVOS
    const wsUsuarios = workbook.addWorksheet('Usuarios Activos');
    const headerUsuarios = wsUsuarios.addRow(['Usuario', 'Tareas Asignadas']);
    headerUsuarios.eachCell(cell => cell.style = headerStyle);
    (stats.value.usuarios_activos || []).forEach(item => {
      const row = wsUsuarios.addRow([`${item.asignado?.nombre || 'N/A'} ${item.asignado?.apellidos || ''}`, parseInt(item.count)]);
      row.getCell(1).style = { ...dataStyle, alignment: { horizontal: 'left' } };
      row.getCell(2).style = { ...dataStyle, alignment: { horizontal: 'right' } };
    });
    wsUsuarios.getColumn(1).width = 35;
    wsUsuarios.getColumn(2).width = 20;

    // HOJA 5
    const wsActividad = workbook.addWorksheet('Actividad Reciente');
    const headerActividad = wsActividad.addRow(['Fecha', 'Tareas Creadas']);
    headerActividad.eachCell(cell => cell.style = headerStyle);
    (stats.value.actividad_reciente || []).forEach(item => {
      const row = wsActividad.addRow([new Date(item.fecha).toLocaleDateString('es-MX'), parseInt(item.count)]);
      row.getCell(1).style = { ...dataStyle, alignment: { horizontal: 'left' } };
      row.getCell(2).style = { ...dataStyle, alignment: { horizontal: 'right' } };
    });
    wsActividad.getColumn(1).width = 20;
    wsActividad.getColumn(2).width = 20;

    const buffer = await workbook.xlsx.writeBuffer();
    const blob = new Blob([buffer], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
    
    saveAs(blob, `Reporte_Dashboard_UIEM_${new Date().toLocaleDateString('es-MX').replace(/\//g, '-')}.xlsx`);

  } catch (error) {
    console.error('Error al generar el Excel:', error);
    alert('Hubo un error al generar el reporte de Excel.');
  } finally {
    loading.value = false;
  }
};

// ============================================
// RENDERIZAR GRÁFICOS
// ============================================
const renderizarGraficos = () => {
  renderizarEstadoChart();
  renderizarPrioridadChart();
  renderizarActividadChart();
  renderizarAreasChart();
  renderizarUsuariosChart(); // ✅ Llamamos a la nueva gráfica
};

const renderizarEstadoChart = () => {
  if (estadoChartInstance) estadoChartInstance.destroy();
  if (!estadoChart.value) return;
  const estados = stats.value.por_estado || [];
  estadoChartInstance = new Chart(estadoChart.value, {
    type: 'doughnut',
    data: {
      labels: estados.map(e => getEstadoLabel(e.estado)),
      datasets: [{ data: estados.map(e => parseInt(e.count)), backgroundColor: estados.map(e => getEstadoColor(e.estado)), borderWidth: 3, borderColor: '#fff' }]
    },
    options: { responsive: true, maintainAspectRatio: false, plugins: { legend: { position: 'bottom' } } }
  });
};

const renderizarPrioridadChart = () => {
  if (prioridadChartInstance) prioridadChartInstance.destroy();
  if (!prioridadChart.value) return;
  const prioridades = stats.value.por_prioridad || [];
  prioridadChartInstance = new Chart(prioridadChart.value, {
    type: 'bar',
    data: {
      labels: prioridades.map(p => getPrioridadLabel(p.prioridad)),
      datasets: [{ label: 'Tareas', data: prioridades.map(p => parseInt(p.count)), backgroundColor: prioridades.map(p => getPrioridadColor(p.prioridad)), borderRadius: 8, barThickness: 50 }]
    },
    options: { responsive: true, maintainAspectRatio: false, plugins: { legend: { display: false } }, scales: { y: { beginAtZero: true, ticks: { stepSize: 1 } } } }
  });
};

// ✅ GRÁFICA: USUARIOS (Ajustada para asegurar que se dibuje)
// ✅ GRÁFICA: USUARIOS (Asegurando que no se rompa)
const renderizarUsuariosChart = () => {
  if (usuariosChartInstance) usuariosChartInstance.destroy();
  if (!usuariosChart.value) return;
  
  const usuarios = stats.value.usuarios_activos || [];
  
  // Si no hay datos, mostramos un placeholder
  const labels = usuarios.length > 0 
    ? usuarios.map(u => `${u.asignado?.nombre || 'Usuario'} ${u.asignado?.apellidos?.charAt(0) || ''}.`) 
    : ['Sin datos'];
    
  const data = usuarios.length > 0 
    ? usuarios.map(u => parseInt(u.count)) 
    : [0];

  usuariosChartInstance = new Chart(usuariosChart.value, {
    type: 'bar',
    data: {
      labels: labels,
      datasets: [{ 
        label: 'Tareas', 
        data: data, 
        backgroundColor: '#2196F3',
        borderRadius: 6, 
        barThickness: 30 
      }]
    },
    options: { 
      responsive: true, 
      maintainAspectRatio: false, 
      plugins: { 
        legend: { display: false },
        tooltip: {
          callbacks: {
            label: (context) => ` ${context.parsed.y} tareas`
          }
        }
      }, 
      scales: { 
        y: { 
          beginAtZero: true, 
          ticks: { stepSize: 1 },
          suggestedMax: 5 
        } 
      } 
    }
  });
};

// ✅ GRÁFICA DE ACTIVIDAD (Sin curvas exageradas)
const renderizarActividadChart = () => {
  if (actividadChartInstance) actividadChartInstance.destroy();
  if (!actividadChart.value) return;
  const actividad = stats.value.actividad_reciente || [];
  
  let diasAtras = 7;
  if (filtroActual.value === '30d') diasAtras = 30;
  if (filtroActual.value === '1y') diasAtras = 365;

  const dias = [];
  for (let i = diasAtras - 1; i >= 0; i--) {
    const fecha = new Date(); fecha.setDate(fecha.getDate() - i); 
    dias.push(fecha.toISOString().split('T')[0]);
  }

  let labels = [];
  let data = [];

  if (filtroActual.value === '1y') {
    labels = dias.filter((_, i) => i % 30 === 0).map(f => new Date(f + 'T00:00:00').toLocaleDateString('es-MX', { month: 'short' }));
    data = labels.map(() => 0); 
  } else {
    labels = dias.map(f => new Date(f + 'T00:00:00').toLocaleDateString('es-MX', { weekday: 'short', day: 'numeric' }));
    data = dias.map(f => { 
      const en = actividad.find(a => new Date(a.fecha).toISOString().split('T')[0] === f); 
      return en ? parseInt(en.count) : 0; 
    });
  }

  actividadChartInstance = new Chart(actividadChart.value, {
    type: 'line',
    data: {
      labels: labels,
      datasets: [{ 
        label: 'Tareas creadas', 
        data: data, 
        borderColor: '#1a5c40', 
        backgroundColor: 'rgba(26, 92, 64, 0.1)', 
        borderWidth: 3, 
        tension: 0, // ✅ LO PONEMOS EN 0 PARA QUE LAS LÍNEAS SEAN TOTALMENTE RECTAS
        fill: true, 
        pointRadius: 6 
      }]
    },
    options: { 
      responsive: true, 
      maintainAspectRatio: false, 
      plugins: { legend: { display: false } }, 
      scales: { 
        y: { beginAtZero: true, ticks: { stepSize: 1 } } 
      } 
    }
  });
};

const renderizarAreasChart = () => {
  if (areasChartInstance) areasChartInstance.destroy();
  if (!areasChart.value) return;
  const areas = stats.value.por_area || [];
  areasChartInstance = new Chart(areasChart.value, {
    type: 'bar',
    data: {
      labels: areas.map(a => a.area_destino?.nombre || 'N/A'),
      datasets: [{ label: 'Tareas', data: areas.map(a => parseInt(a.count)), backgroundColor: '#1a5c40', borderRadius: 6, barThickness: 24 }]
    },
    options: { indexAxis: 'y', responsive: true, maintainAspectRatio: false, plugins: { legend: { display: false } }, scales: { x: { beginAtZero: true, ticks: { stepSize: 1 } } } }
  });
};

const getRangoLabel = (rango) => {
  if (rango === '7d') return 'Última Semana';
  if (rango === '30d') return 'Último Mes';
  if (rango === '1y') return 'Este Año';
  return 'Histórico';
};

const getEstadoLabel = (estado) => ({ 'pendiente': 'Pendiente', 'en_proceso': 'En Proceso', 'por_validar': 'Por Validar', 'completada': 'Completada', 'rechazada': 'Rechazada' }[estado] || estado);
const getEstadoColor = (estado) => ({ 'pendiente': '#FF9800', 'en_proceso': '#2196F3', 'por_validar': '#9C27B0', 'completada': '#4CAF50', 'rechazada': '#F44336' }[estado] || '#999');
const getPrioridadLabel = (prioridad) => ({ 'baja': 'Baja', 'media': 'Media', 'alta': 'Alta' }[prioridad] || prioridad);
const getPrioridadColor = (prioridad) => ({ 'baja': '#4CAF50', 'media': '#FF9800', 'alta': '#F44336' }[prioridad] || '#999');

onMounted(() => {
  cargarDatos();
});

onBeforeUnmount(() => {
  if (estadoChartInstance) estadoChartInstance.destroy();
  if (prioridadChartInstance) prioridadChartInstance.destroy();
  if (actividadChartInstance) actividadChartInstance.destroy();
  if (areasChartInstance) areasChartInstance.destroy();
  if (usuariosChartInstance) usuariosChartInstance.destroy(); // ✅ Destruimos la nueva
});
</script>

<style scoped>
/* TUS ESTILOS SE MANTIENEN EXACTAMENTE IGUAL, SOLO AGREGO EL COLOR AMARILLO PARA LA TARJETA */
.dashboard-container { max-width: 1400px; margin: 0 auto; padding: 0; }
.dashboard-header { display: flex; justify-content: space-between; align-items: center; margin-bottom: 24px; padding-bottom: 16px; border-bottom: 3px solid #1a5c40; gap: 16px; flex-wrap: wrap; }
.header-title { display: flex; align-items: center; gap: 14px; }
.title-icon { width: 44px; height: 44px; object-fit: contain; flex-shrink: 0; }
.dashboard-header h1 { color: #0d3d2a; font-weight: 800; font-size: 28px; margin: 0 0 4px 0; }
.subtitle { color: #666; font-size: 14px; margin: 0; }
.header-actions { display: flex; gap: 12px; align-items: center; }
.btn-refresh, .btn-excel { display: inline-flex; align-items: center; gap: 8px; padding: 10px 20px; border: none; border-radius: 8px; font-size: 14px; font-weight: 700; cursor: pointer; transition: all 0.25s; }
.btn-refresh { background: linear-gradient(135deg, #0d3d2a 0%, #1a5c40 100%); color: white; box-shadow: 0 4px 12px rgba(13, 61, 42, 0.3); }
.btn-excel { background: #217346; color: white; box-shadow: 0 4px 12px rgba(33, 115, 70, 0.3); }
.btn-refresh:hover:not(:disabled) { transform: translateY(-2px); box-shadow: 0 6px 20px rgba(13, 61, 42, 0.4); }
.btn-excel:hover:not(:disabled) { background: #1a5c40; transform: translateY(-2px); }
.btn-refresh:disabled, .btn-excel:disabled { opacity: 0.6; cursor: not-allowed; }
.btn-icon { width: 18px; height: 18px; object-fit: contain; filter: brightness(0) invert(1); }

.filters-bar { display: flex; align-items: center; gap: 12px; background: white; padding: 12px 20px; border-radius: 10px; box-shadow: 0 2px 8px rgba(13, 61, 42, 0.08); margin-bottom: 24px; border-left: 4px solid #1a5c40; flex-wrap: wrap; }
.filter-label { font-size: 14px; font-weight: 700; color: #0d3d2a; margin-right: 8px; }
.filter-buttons { display: flex; gap: 8px; flex-wrap: wrap; }
.filter-buttons button { padding: 6px 16px; background: #f5faf7; border: 1px solid #e0ebe5; border-radius: 20px; font-size: 12px; font-weight: 600; color: #666; cursor: pointer; transition: all 0.2s; }
.filter-buttons button:hover { background: #e0ebe5; color: #0d3d2a; }
.filter-buttons button.active { background: #1a5c40; color: white; border-color: #1a5c40; box-shadow: 0 2px 6px rgba(26, 92, 64, 0.3); }

/* ✅ TARJETAS: Se ajusto el grid para 5 tarjetas */
.cards-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(200px, 1fr)); gap: 16px; margin-bottom: 30px; }
.card { background: white; border-radius: 14px; padding: 16px 20px; display: flex; align-items: center; gap: 16px; box-shadow: 0 2px 8px rgba(13, 61, 42, 0.08); transition: all 0.25s; border-left: 5px solid; }
.card:hover { transform: translateY(-4px); box-shadow: 0 8px 25px rgba(13, 61, 42, 0.15); }
.card-blue { border-left-color: #2196F3; }
.card-orange { border-left-color: #FF9800; }
.card-green { border-left-color: #4CAF50; }
.card-red { border-left-color: #F44336; }
.card-yellow { border-left-color: #FFC107; } /* ✅ Amarillo para Por Vencer */
.card-icon-img { width: 40px; height: 40px; object-fit: contain; flex-shrink: 0; }
.card-icon-emoji { font-size: 32px; line-height: 1; flex-shrink: 0; } /* ✅ Estilo para el emoji de reloj */
.card-info { flex: 1; }
.card-value { font-size: 28px; font-weight: 900; color: #0d3d2a; line-height: 1; margin-bottom: 4px; }
.card-label { font-size: 11px; color: #666; font-weight: 700; text-transform: uppercase; letter-spacing: 0.5px; }

/* ✅ GRÁFICAS: Se mantienen en 2 columnas */
.charts-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 20px; }
.chart-card { background: white; border-radius: 14px; padding: 20px; box-shadow: 0 2px 8px rgba(13, 61, 42, 0.08); border-top: 4px solid #1a5c40; display: flex; flex-direction: column; }
.chart-card.chart-full { grid-column: 1 / -1; }
.chart-header { display: flex; justify-content: space-between; align-items: center; margin-bottom: 16px; padding-bottom: 12px; border-bottom: 1px solid #e0ebe5; }
.chart-header h3 { margin: 0; color: #0d3d2a; font-size: 15px; font-weight: 700; }
.chart-body { position: relative; height: 280px; }
.chart-card.chart-full .chart-body { height: 300px; }

@media (max-width: 1024px) { 
  .charts-grid { grid-template-columns: 1fr; } 
  .chart-card.chart-full { grid-column: auto; } 
}

@media (max-width: 768px) {
  .dashboard-header { flex-direction: column; align-items: flex-start; }
  .header-actions { width: 100%; flex-direction: column; }
  .btn-refresh, .btn-excel { width: 100%; justify-content: center; }
  .filters-bar { flex-direction: column; align-items: flex-start; }
  .cards-grid { grid-template-columns: 1fr 1fr; gap: 12px; }
  .card { padding: 14px; gap: 10px; }
  .card-icon-img { width: 32px; height: 32px; }
  .card-icon-emoji { font-size: 24px; }
  .card-value { font-size: 24px; }
  .card-label { font-size: 10px; }
  .chart-body { height: 240px; }
}

@media (max-width: 480px) { 
  .cards-grid { grid-template-columns: 1fr; } 
  .chart-card { padding: 16px; } 
  .chart-body { height: 220px; } 
}
</style>