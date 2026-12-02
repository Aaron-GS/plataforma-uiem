<!-- frontend/src/views/Dashboard.vue -->
<template>
  <div class="dashboard-container">
    
    <!-- HEADER EN PANTALLA -->
    <div class="dashboard-header no-print">
      <div class="header-title">
        <img src="/src/assets/icons/icon-dashboard.png" alt="Dashboard" class="title-icon" />
        <div>
          <h1>Dashboard - RECTORÍA</h1>
          <p class="subtitle">Visión general de la gestión de pendientes</p>
        </div>
      </div>
      
      <div class="header-actions">
        <button @click="exportarPDF" class="btn-pdf" :disabled="loading">
          <span v-if="!loading">📄 Descargar Reporte PDF</span>
          <span v-else>⏳ Generando...</span>
        </button>

        <button @click="cargarDatos" class="btn-refresh" :disabled="loading">
          <img v-if="!loading" src="/src/assets/icons/icon-actualizar.png" alt="Actualizar" class="btn-icon" />
          <span v-if="!loading">Actualizar</span>
          <span v-else>⏳ Cargando...</span>
        </button>
      </div>
    </div>

    <!-- ✅ CONTENEDOR DEL PDF (Lo que se exporta) -->
    <div id="dashboard-content" class="pdf-wrapper">
      
      <!-- ✅ CABECERA EXCLUSIVA PARA EL PDF -->
      <div class="pdf-header">
        <div class="pdf-header-left">
          <img src="/src/assets/icons/logo-uiem.png" alt="UIEM" class="pdf-logo" />
          <div>
            <h2>UNIVERSIDAD INTERCULTURAL DEL ESTADO DE MÉXICO</h2>
            <h3>Reporte de Gestión de Pendientes - Rectoría</h3>
          </div>
        </div>
        <div class="pdf-header-right">
          <p><strong>Fecha de emisión:</strong></p>
          <p>{{ new Date().toLocaleString('es-MX') }}</p>
        </div>
      </div>

      <!-- TARJETAS DE RESUMEN -->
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
      </div>

      <!-- GRÁFICOS -->
      <div class="charts-grid">
        <!-- Gráfico: Estado -->
        <div class="chart-card">
          <div class="chart-header">
            <h3>📊 Estado de Tareas</h3>
            <span class="chart-total">{{ stats.totales?.total_tareas || 0 }} total</span>
          </div>
          <!-- ✅ Contenedor con altura fija para evitar cortes -->
          <div class="chart-body">
            <canvas ref="estadoChart"></canvas>
          </div>
        </div>

        <!-- Gráfico: Prioridad -->
        <div class="chart-card">
          <div class="chart-header">
            <h3>⚡ Prioridad de Tareas</h3>
          </div>
          <div class="chart-body">
            <canvas ref="prioridadChart"></canvas>
          </div>
        </div>

        <!-- Gráfico: Actividad -->
        <div class="chart-card chart-full">
          <div class="chart-header">
            <h3>📈 Actividad Reciente (Últimos 7 días)</h3>
          </div>
          <div class="chart-body">
            <canvas ref="actividadChart"></canvas>
          </div>
        </div>

        <!-- Gráfico: Top áreas -->
        <div class="chart-card chart-full">
          <div class="chart-header">
            <h3>🏢 Top 10 Áreas con Más Tareas</h3>
          </div>
          <div class="chart-body" style="height: 400px;">
            <canvas ref="areasChart"></canvas>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, onMounted, nextTick, onBeforeUnmount } from 'vue';
import { Chart, registerables } from 'chart.js';
import html2pdf from 'html2pdf.js';
import api from '../services/api';

Chart.register(...registerables);

const stats = ref({});
const loading = ref(false);

const estadoChart = ref(null);
const prioridadChart = ref(null);
const actividadChart = ref(null);
const areasChart = ref(null);

let estadoChartInstance = null;
let prioridadChartInstance = null;
let actividadChartInstance = null;
let areasChartInstance = null;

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

const cargarDatos = async () => {
  loading.value = true;
  try {
    const response = await api.get('/dashboard/estadisticas');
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
// ✅ FUNCIÓN DE EXPORTACIÓN MEJORADA
// ============================================
const exportarPDF = () => {
  const elemento = document.getElementById('dashboard-content');
  if (!elemento) return;

  const opciones = {
    margin:       [10, 10, 10, 10], 
    filename:     `Reporte_Dashboard_${new Date().toLocaleDateString('es-MX').replace(/\//g, '-')}.pdf`,
    image:        { type: 'jpeg', quality: 0.98 },
    html2canvas:  { 
      scale: 2, 
      useCORS: true, 
      logging: false,
      scrollY: 0, 
      windowWidth: 1200 // ✅ Forzamos un ancho de ventana para que no se aplaste
    },
    jsPDF:        { 
      unit: 'mm', 
      format: 'a4', 
      orientation: 'portrait' 
    },
    pagebreak:    { mode: ['avoid-all', 'css', 'legacy'] } // ✅ Evita que los gráficos se corten a la mitad
  };

  alert('Generando reporte, por favor espera...');
  
  html2pdf().set(opciones).from(elemento).save().then(() => {
    console.log('PDF generado correctamente');
  });
};

// ============================================
// RENDERIZAR GRÁFICOS
// ============================================
const renderizarGraficos = () => {
  renderizarEstadoChart();
  renderizarPrioridadChart();
  renderizarActividadChart();
  renderizarAreasChart();
};

const renderizarEstadoChart = () => {
  if (estadoChartInstance) estadoChartInstance.destroy();
  if (!estadoChart.value) return;

  const estados = stats.value.por_estado || [];
  const labels = estados.map(e => getEstadoLabel(e.estado));
  const data = estados.map(e => parseInt(e.count));
  const colores = estados.map(e => getEstadoColor(e.estado));

  estadoChartInstance = new Chart(estadoChart.value, {
    type: 'doughnut',
    data: {
      labels,
      datasets: [{
        data,
        backgroundColor: colores,
        borderWidth: 3,
        borderColor: '#fff'
      }]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      animation: { duration: 0 }, // Desactivar animación para que el PDF capture bien
      plugins: {
        legend: { position: 'bottom', labels: { padding: 15, font: { size: 12, weight: '600' }, usePointStyle: true } },
        tooltip: {
          backgroundColor: '#0d3d2a',
          padding: 12,
          titleFont: { size: 13, weight: 'bold' },
          bodyFont: { size: 12 },
          callbacks: {
            label: (context) => {
              const total = context.dataset.data.reduce((a, b) => a + b, 0);
              const porcentaje = ((context.parsed / total) * 100).toFixed(1);
              return ` ${context.label}: ${context.parsed} (${porcentaje}%)`;
            }
          }
        }
      }
    }
  });
};

const renderizarPrioridadChart = () => {
  if (prioridadChartInstance) prioridadChartInstance.destroy();
  if (!prioridadChart.value) return;

  const prioridades = stats.value.por_prioridad || [];
  const labels = prioridades.map(p => getPrioridadLabel(p.prioridad));
  const data = prioridades.map(p => parseInt(p.count));
  const colores = prioridades.map(p => getPrioridadColor(p.prioridad));

  prioridadChartInstance = new Chart(prioridadChart.value, {
    type: 'bar',
    data: {
      labels,
      datasets: [{ label: 'Tareas', data, backgroundColor: colores, borderRadius: 8, borderSkipped: false, barThickness: 50 }]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      animation: { duration: 0 },
      plugins: {
        legend: { display: false },
        tooltip: { backgroundColor: '#0d3d2a', padding: 12, callbacks: { label: (context) => ` ${context.parsed.y} tareas` } }
      },
      scales: {
        y: { beginAtZero: true, ticks: { stepSize: 1, color: '#666' }, grid: { color: '#e0ebe5' } },
        x: { ticks: { color: '#333', font: { weight: '600' } }, grid: { display: false } }
      }
    }
  });
};

const renderizarActividadChart = () => {
  if (actividadChartInstance) actividadChartInstance.destroy();
  if (!actividadChart.value) return;

  const actividad = stats.value.actividad_reciente || [];
  const ultimos7Dias = [];
  for (let i = 6; i >= 0; i--) {
    const fecha = new Date();
    fecha.setDate(fecha.getDate() - i);
    ultimos7Dias.push(fecha.toISOString().split('T')[0]);
  }

  const labels = ultimos7Dias.map(fecha => {
    const d = new Date(fecha + 'T00:00:00');
    return d.toLocaleDateString('es-MX', { weekday: 'short', day: 'numeric' });
  });

  const data = ultimos7Dias.map(fecha => {
    const encontrado = actividad.find(a => new Date(a.fecha).toISOString().split('T')[0] === fecha);
    return encontrado ? parseInt(encontrado.count) : 0;
  });

  actividadChartInstance = new Chart(actividadChart.value, {
    type: 'line',
    data: {
      labels,
      datasets: [{
        label: 'Tareas creadas',
        data,
        borderColor: '#1a5c40',
        backgroundColor: 'rgba(26, 92, 64, 0.1)',
        borderWidth: 3,
        tension: 0.4,
        fill: true,
        pointBackgroundColor: '#1a5c40',
        pointBorderColor: '#fff',
        pointBorderWidth: 2,
        pointRadius: 6,
        pointHoverRadius: 8
      }]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      animation: { duration: 0 },
      plugins: {
        legend: { display: false },
        tooltip: { backgroundColor: '#0d3d2a', padding: 12, callbacks: { label: (context) => ` ${context.parsed.y} tareas creadas` } }
      },
      scales: {
        y: { beginAtZero: true, ticks: { stepSize: 1, color: '#666' }, grid: { color: '#e0ebe5' } },
        x: { ticks: { color: '#333', font: { weight: '600' } }, grid: { display: false } }
      }
    }
  });
};

const renderizarAreasChart = () => {
  if (areasChartInstance) areasChartInstance.destroy();
  if (!areasChart.value) return;

  const areas = stats.value.por_area || [];
  const labels = areas.map(a => a.area_destino?.nombre || 'N/A');
  const data = areas.map(a => parseInt(a.count));

  areasChartInstance = new Chart(areasChart.value, {
    type: 'bar',
    data: {
      labels,
      datasets: [{
        label: 'Tareas',
        data,
        backgroundColor: labels.map((_, i) => ['#0d3d2a', '#1a5c40', '#2d7a55', '#4ade80', '#a8e6cf'][i % 5]),
        borderRadius: 6,
        barThickness: 24
      }]
    },
    options: {
      indexAxis: 'y',
      responsive: true,
      maintainAspectRatio: false,
      animation: { duration: 0 },
      plugins: {
        legend: { display: false },
        tooltip: { backgroundColor: '#0d3d2a', padding: 12, callbacks: { label: (context) => ` ${context.parsed.x} tareas` } }
      },
      scales: {
        x: { beginAtZero: true, ticks: { stepSize: 1, color: '#666' }, grid: { color: '#e0ebe5' } },
        y: { ticks: { color: '#333', font: { size: 11, weight: '600' } }, grid: { display: false } }
      }
    }
  });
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
});
</script>

<style scoped>
/* Tus estilos base se mantienen */
.dashboard-container { max-width: 1400px; margin: 0 auto; padding: 0; }

/* HEADER */
.dashboard-header { display: flex; justify-content: space-between; align-items: center; margin-bottom: 24px; padding-bottom: 16px; border-bottom: 3px solid #1a5c40; gap: 16px; flex-wrap: wrap; }
.header-title { display: flex; align-items: center; gap: 14px; }
.title-icon { width: 44px; height: 44px; object-fit: contain; flex-shrink: 0; }
.dashboard-header h1 { color: #0d3d2a; font-weight: 800; font-size: 28px; margin: 0 0 4px 0; }
.subtitle { color: #666; font-size: 14px; margin: 0; }
.header-actions { display: flex; gap: 12px; align-items: center; }

/* BOTONES */
.btn-refresh, .btn-pdf { display: inline-flex; align-items: center; gap: 8px; padding: 10px 20px; border: none; border-radius: 8px; font-size: 14px; font-weight: 700; cursor: pointer; transition: all 0.25s; }
.btn-refresh { background: linear-gradient(135deg, #0d3d2a 0%, #1a5c40 100%); color: white; box-shadow: 0 4px 12px rgba(13, 61, 42, 0.3); }
.btn-pdf { background: white; color: #1a5c40; border: 2px solid #1a5c40; }
.btn-refresh:hover:not(:disabled) { transform: translateY(-2px); box-shadow: 0 6px 20px rgba(13, 61, 42, 0.4); }
.btn-pdf:hover:not(:disabled) { background: #e0ebe5; }
.btn-refresh:disabled, .btn-pdf:disabled { opacity: 0.6; cursor: not-allowed; }
.btn-icon { width: 18px; height: 18px; object-fit: contain; filter: brightness(0) invert(1); }

/* CONTENEDOR DEL PDF */
.pdf-wrapper { background: white; padding: 20px; border-radius: 14px; }

/* ✅ CABECERA EXCLUSIVA DEL PDF (Oculta en pantalla normal) */
.pdf-header {
  display: none; /* Se oculta en la web */
  justify-content: space-between;
  align-items: flex-start;
  border-bottom: 3px solid #0d3d2a;
  padding-bottom: 15px;
  margin-bottom: 30px;
}
.pdf-header-left { display: flex; align-items: center; gap: 15px; }
.pdf-logo { width: 60px; height: 60px; object-fit: contain; }
.pdf-header-left h2 { font-size: 16px; color: #0d3d2a; margin: 0; font-weight: 800; }
.pdf-header-left h3 { font-size: 14px; color: #333; margin: 5px 0 0 0; font-weight: 600; }
.pdf-header-right { text-align: right; font-size: 12px; color: #555; }

/* TARJETAS */
.cards-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(220px, 1fr)); gap: 20px; margin-bottom: 30px; }
.card { background: white; border-radius: 14px; padding: 20px; display: flex; align-items: center; gap: 16px; box-shadow: 0 2px 8px rgba(13, 61, 42, 0.08); transition: all 0.25s; border-left: 5px solid; page-break-inside: avoid; }
.card:hover { transform: translateY(-4px); box-shadow: 0 8px 25px rgba(13, 61, 42, 0.15); }
.card-blue { border-left-color: #2196F3; }
.card-orange { border-left-color: #FF9800; }
.card-green { border-left-color: #4CAF50; }
.card-red { border-left-color: #F44336; }
.card-icon-img { width: 48px; height: 48px; object-fit: contain; flex-shrink: 0; }
.card-info { flex: 1; }
.card-value { font-size: 32px; font-weight: 900; color: #0d3d2a; line-height: 1; margin-bottom: 4px; }
.card-label { font-size: 12px; color: #666; font-weight: 700; text-transform: uppercase; letter-spacing: 0.5px; }

/* CHARTS */
.charts-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 20px; }
.chart-card { background: white; border-radius: 14px; padding: 20px; box-shadow: 0 2px 8px rgba(13, 61, 42, 0.08); border-top: 4px solid #1a5c40; display: flex; flex-direction: column; page-break-inside: avoid; }
.chart-card.chart-full { grid-column: 1 / -1; }
.chart-header { display: flex; justify-content: space-between; align-items: center; margin-bottom: 16px; padding-bottom: 12px; border-bottom: 1px solid #e0ebe5; }
.chart-header h3 { margin: 0; color: #0d3d2a; font-size: 15px; font-weight: 700; }
.chart-total { font-size: 12px; color: #1a5c40; background: #e0ebe5; padding: 3px 10px; border-radius: 12px; font-weight: 700; }
.chart-body { position: relative; height: 280px; }
.chart-card.chart-full .chart-body { height: 300px; }

/* ✅ CSS ESPECÍFICO PARA CUANDO SE GENERE EL PDF */
@media print {
  .no-print { display: none !important; }
  .pdf-wrapper { padding: 0; }
  .pdf-header { display: flex !important; } /* Mostramos la cabecera */
  body { background: white; }
}

/* RESPONSIVE */
@media (max-width: 1024px) { .charts-grid { grid-template-columns: 1fr; } .chart-card.chart-full { grid-column: auto; } }
@media (max-width: 768px) {
  .dashboard-header { flex-direction: column; align-items: flex-start; }
  .header-actions { width: 100%; flex-direction: column; }
  .btn-refresh, .btn-pdf { width: 100%; justify-content: center; }
  .cards-grid { grid-template-columns: 1fr 1fr; gap: 12px; }
  .card { padding: 14px; gap: 10px; }
  .card-icon-img { width: 36px; height: 36px; }
  .card-value { font-size: 24px; }
  .card-label { font-size: 10px; }
  .chart-body { height: 240px; }
}
@media (max-width: 480px) { .cards-grid { grid-template-columns: 1fr; } .chart-card { padding: 16px; } .chart-body { height: 220px; } }
</style>