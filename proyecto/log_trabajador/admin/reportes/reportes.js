const API = 'http://localhost:3000';
const MESES = ['Ene','Feb','Mar','Abr','May','Jun','Jul','Ago','Sep','Oct','Nov','Dic'];

// ── RELOJ ──
function actualizarReloj() {
  const ahora = new Date();
  document.getElementById('reloj').textContent = ahora.toLocaleTimeString('es-PE', { hour:'2-digit', minute:'2-digit' });
  document.getElementById('fechaHoy').textContent = ahora.toLocaleDateString('es-PE', { day:'2-digit', month:'2-digit', year:'numeric' });
}
actualizarReloj();
setInterval(actualizarReloj, 1000);
document.getElementById('sidebarNombre').textContent = sessionStorage.getItem('usuario') || 'Administrador';

// Colores base
const COLORS = {
  blue:   { bg: 'rgba(56,140,255,0.5)',   border: 'rgba(56,140,255,0.9)' },
  green:  { bg: 'rgba(0,200,100,0.5)',    border: 'rgba(0,200,100,0.9)' },
  yellow: { bg: 'rgba(240,160,0,0.5)',    border: 'rgba(240,160,0,0.9)' },
  red:    { bg: 'rgba(220,50,50,0.5)',    border: 'rgba(220,50,50,0.9)' },
  purple: { bg: 'rgba(160,80,255,0.5)',   border: 'rgba(160,80,255,0.9)' },
  teal:   { bg: 'rgba(0,200,160,0.5)',    border: 'rgba(0,200,160,0.9)' },
};

const chartDefaults = {
  plugins: { legend: { labels: { color: 'rgba(160,200,255,0.7)', font:{ size:11 } } } },
  scales: {
    x: { ticks:{ color:'rgba(140,190,255,0.6)', font:{size:11} }, grid:{ color:'rgba(56,140,255,0.05)' } },
    y: { ticks:{ color:'rgba(140,190,255,0.6)', font:{size:11} }, grid:{ color:'rgba(56,140,255,0.05)' } }
  }
};

// ── INIT ──
async function init() {
  try {
    const res  = await fetch(`${API}/reportes-stats`);
    const data = await res.json();

    // Stats
    document.getElementById('rStatVentas').textContent   = `S/. ${(data.ventasMes || 0).toFixed(2)}`;
    document.getElementById('rStatAtendidas').textContent = data.solicitudesCompletadas || 0;
    document.getElementById('rStatStock').textContent    = data.stockBajo || 0;
    document.getElementById('rStatClientes').textContent = data.clientesNuevosMes || 0;

    // Gráficos
    renderVentasMes(data.ventasPorMes || []);
    renderSolicitudesEstado(data.solicitudesPorEstado || {});
    renderTopProductos(data.topProductos || []);
    renderMantMes(data.mantPorMes || []);
    renderVentasTrabajador(data.ventasPorTrabajador || []);
    renderTiposEquipo(data.tiposEquipo || []);

  } catch (err) {
    console.error('Error al cargar reportes:', err);
  }
}
init();

// ── GRÁFICO 1: Ventas por mes (barras) ──
function renderVentasMes(datos) {
  const labels = datos.map(d => MESES[(d.mes || 1) - 1]);
  const values = datos.map(d => d.total || 0);
  new Chart(document.getElementById('chartVentasMes'), {
    type: 'bar',
    data: {
      labels: labels.length ? labels : MESES.slice(0,6),
      datasets: [{ label:'Ventas (S/.)', data: values.length ? values : [0,0,0,0,0,0],
        backgroundColor: COLORS.purple.bg, borderColor: COLORS.purple.border, borderWidth:1, borderRadius:6 }]
    },
    options: { responsive:true, plugins:{ legend:{display:false} }, scales: chartDefaults.scales }
  });
}

// ── GRÁFICO 2: Solicitudes por estado (dona) ──
function renderSolicitudesEstado(datos) {
  new Chart(document.getElementById('chartSolicitudesEstado'), {
    type: 'doughnut',
    data: {
      labels: ['Pendiente','En Progreso','Completado'],
      datasets: [{
        data: [datos.pendiente||0, datos.progreso||0, datos.completado||0],
        backgroundColor: [COLORS.yellow.bg, COLORS.blue.bg, COLORS.green.bg],
        borderColor:     [COLORS.yellow.border, COLORS.blue.border, COLORS.green.border],
        borderWidth: 1
      }]
    },
    options: {
      responsive:true, cutout:'62%',
      plugins:{ legend:{ position:'bottom', labels:{ color:'rgba(160,200,255,0.7)', font:{size:11}, padding:14 } } }
    }
  });
}

// ── GRÁFICO 3: Top 5 productos vendidos (barras horizontal) ──
function renderTopProductos(datos) {
  new Chart(document.getElementById('chartTopProductos'), {
    type: 'bar',
    data: {
      labels: datos.map(d => d.PRODUCTO || 'Desconocido'),
      datasets: [{ label:'Unidades vendidas', data: datos.map(d => d.TOTAL_CANTIDAD || 0),
        backgroundColor: COLORS.teal.bg, borderColor: COLORS.teal.border, borderWidth:1, borderRadius:6 }]
    },
    options: {
      indexAxis: 'y', responsive:true,
      plugins:{ legend:{display:false} },
      scales: {
        x: { ticks:{ color:'rgba(140,190,255,0.6)', font:{size:11} }, grid:{ color:'rgba(56,140,255,0.05)' } },
        y: { ticks:{ color:'rgba(140,190,255,0.6)', font:{size:11} }, grid:{ color:'rgba(56,140,255,0.05)' } }
      }
    }
  });
}

// ── GRÁFICO 4: Mantenimientos por mes (línea) ──
function renderMantMes(datos) {
  const labels = datos.map(d => MESES[(d.mes || 1) - 1]);
  const values = datos.map(d => d.total || 0);
  new Chart(document.getElementById('chartMantMes'), {
    type: 'line',
    data: {
      labels: labels.length ? labels : MESES.slice(0,6),
      datasets: [{
        label:'Mantenimientos completados',
        data: values.length ? values : [0,0,0,0,0,0],
        borderColor: COLORS.green.border,
        backgroundColor: 'rgba(0,200,100,0.1)',
        borderWidth: 2, tension: 0.4, fill: true,
        pointBackgroundColor: COLORS.green.border, pointRadius: 4
      }]
    },
    options: { responsive:true, plugins:{ legend:{display:false} }, scales: chartDefaults.scales }
  });
}

// ── GRÁFICO 5: Ventas por trabajador (barras) ──
function renderVentasTrabajador(datos) {
  new Chart(document.getElementById('chartVentasTrabajador'), {
    type: 'bar',
    data: {
      labels: datos.map(d => d.TRABAJADOR || 'Sin nombre'),
      datasets: [{ label:'Total vendido (S/.)', data: datos.map(d => d.TOTAL || 0),
        backgroundColor: COLORS.blue.bg, borderColor: COLORS.blue.border, borderWidth:1, borderRadius:6 }]
    },
    options: { responsive:true, plugins:{ legend:{display:false} }, scales: chartDefaults.scales }
  });
}

// ── GRÁFICO 6: Tipos de equipo solicitados (dona) ──
function renderTiposEquipo(datos) {
  const colores = [COLORS.blue.bg, COLORS.green.bg, COLORS.yellow.bg, COLORS.red.bg, COLORS.purple.bg, COLORS.teal.bg];
  new Chart(document.getElementById('chartTiposEquipo'), {
    type: 'doughnut',
    data: {
      labels: datos.map(d => d.TIPO_EQUIPO || 'Otro'),
      datasets: [{
        data: datos.map(d => d.TOTAL || 0),
        backgroundColor: colores.slice(0, datos.length),
        borderColor: colores.slice(0, datos.length).map(c => c.replace('0.5','0.9')),
        borderWidth: 1
      }]
    },
    options: {
      responsive:true, cutout:'62%',
      plugins:{ legend:{ position:'bottom', labels:{ color:'rgba(160,200,255,0.7)', font:{size:11}, padding:12 } } }
    }
  });
}

function salir() {
  sessionStorage.clear();
  window.location.href = '../../proyecto/log_trabajador/log.html';
}