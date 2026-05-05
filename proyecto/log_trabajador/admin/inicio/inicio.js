const API = 'http://localhost:3000';

// ===== RELOJ =====
function actualizarReloj() {
  const ahora = new Date();
  document.getElementById('reloj').textContent = ahora.toLocaleTimeString('es-PE', { hour: '2-digit', minute: '2-digit' });
  document.getElementById('fechaHoy').textContent = ahora.toLocaleDateString('es-PE', { day: '2-digit', month: '2-digit', year: 'numeric' });
}
actualizarReloj();
setInterval(actualizarReloj, 1000);

// ===== USUARIO EN SESIÓN =====
const nombreUsuario = sessionStorage.getItem('usuario') || 'Administrador';
document.getElementById('sidebarNombre').textContent = nombreUsuario;

// ===== CARGAR DATOS =====
async function cargarDashboard() {
  try {
    const res = await fetch(`${API}/dashboard-stats`);
    const data = await res.json();

    // Tarjetas
    document.getElementById('totalClientes').textContent    = data.totalClientes    ?? '—';
    document.getElementById('totalTrabajadores').textContent = data.totalTrabajadores ?? '—';
    document.getElementById('totalSolicitudes').textContent  = data.solicitudesPendientes ?? '—';
    document.getElementById('totalVentas').textContent       = data.ventasMes ? `S/. ${data.ventasMes.toFixed(2)}` : '—';

    // Badge sidebar mantenimientos
    const badge = document.getElementById('badgeMant');
    if (data.solicitudesPendientes > 0) {
      badge.textContent = data.solicitudesPendientes;
      badge.style.display = 'inline-block';
    } else {
      badge.style.display = 'none';
    }

    // Alertas
    mostrarAlertas(data);

    // Tablas
    renderSolicitudes(data.ultimasSolicitudes || []);
    renderVentas(data.ultimasVentas || []);

    // Gráficos
    renderChartVentas(data.ventasPorMes || []);
    renderChartSolicitudes(data.solicitudesPorEstado || {});

  } catch (err) {
    console.error('Error al cargar dashboard:', err);
    // Mostrar datos vacíos si el servidor no responde
    ['totalClientes','totalTrabajadores','totalSolicitudes','totalVentas'].forEach(id => {
      document.getElementById(id).textContent = '—';
    });
    renderSolicitudes([]);
    renderVentas([]);
    renderChartVentas([]);
    renderChartSolicitudes({});
  }
}

// ===== ALERTAS =====
function mostrarAlertas(data) {
  const container = document.getElementById('alertsRow');
  container.innerHTML = '';

  if (data.solicitudesAlta > 0) {
    container.innerHTML += `
      <div class="alert alert-danger">
        ⛔ Hay <strong>${data.solicitudesAlta}</strong> solicitud(es) con prioridad ALTA sin atender.
      </div>`;
  }
  if (data.stockBajo > 0) {
    container.innerHTML += `
      <div class="alert alert-warn">
        ⚠️ <strong>${data.stockBajo}</strong> producto(s) con stock bajo (menos de 5 unidades).
      </div>`;
  }
}

// ===== TABLA SOLICITUDES =====
function renderSolicitudes(lista) {
  const tbody = document.getElementById('tablaSolicitudes');
  if (lista.length === 0) {
    tbody.innerHTML = '<tr><td colspan="5" class="empty-row">Sin solicitudes recientes</td></tr>';
    return;
  }
  tbody.innerHTML = lista.map(s => `
    <tr>
      <td>#${s.ID}</td>
      <td>${s.CLIENTE || '—'}</td>
      <td>${s.TIPO_EQUIPO || '—'}</td>
      <td><span class="badge badge-${(s.PRIORIDAD||'').toLowerCase()}">${s.PRIORIDAD || '—'}</span></td>
      <td><span class="badge badge-${estadoClass(s.ESTADO)}">${s.ESTADO || '—'}</span></td>
    </tr>
  `).join('');
}

// ===== TABLA VENTAS =====
function renderVentas(lista) {
  const tbody = document.getElementById('tablaVentas');
  if (lista.length === 0) {
    tbody.innerHTML = '<tr><td colspan="5" class="empty-row">Sin ventas recientes</td></tr>';
    return;
  }
  tbody.innerHTML = lista.map(v => `
    <tr>
      <td>#${v.ID}</td>
      <td>${v.CLIENTE || '—'}</td>
      <td>S/. ${parseFloat(v.TOTAL || 0).toFixed(2)}</td>
      <td>${v.FECHA || '—'}</td>
      <td><span class="badge badge-completado">${v.ESTADO || 'completado'}</span></td>
    </tr>
  `).join('');
}

function estadoClass(estado) {
  if (!estado) return '';
  const e = estado.toLowerCase();
  if (e.includes('pend')) return 'pendiente';
  if (e.includes('prog')) return 'progreso';
  if (e.includes('comp')) return 'completado';
  return '';
}

// ===== GRÁFICO VENTAS (barras) =====
function renderChartVentas(datos) {
  const meses = ['Ene','Feb','Mar','Abr','May','Jun','Jul','Ago','Sep','Oct','Nov','Dic'];
  const labels = datos.length ? datos.map(d => meses[d.mes - 1] || d.mes) : meses.slice(0, 6);
  const values = datos.length ? datos.map(d => d.total) : [0,0,0,0,0,0];

  new Chart(document.getElementById('chartVentas'), {
    type: 'bar',
    data: {
      labels,
      datasets: [{
        label: 'Ventas (S/.)',
        data: values,
        backgroundColor: 'rgba(56,140,255,0.35)',
        borderColor: 'rgba(56,140,255,0.8)',
        borderWidth: 1,
        borderRadius: 6,
      }]
    },
    options: {
      responsive: true,
      plugins: { legend: { display: false } },
      scales: {
        x: { ticks: { color: 'rgba(140,190,255,0.6)', font: { size: 11 } }, grid: { color: 'rgba(56,140,255,0.05)' } },
        y: { ticks: { color: 'rgba(140,190,255,0.6)', font: { size: 11 } }, grid: { color: 'rgba(56,140,255,0.05)' } }
      }
    }
  });
}

// ===== GRÁFICO SOLICITUDES (dona) =====
function renderChartSolicitudes(datos) {
  const pendiente  = datos.pendiente  || 0;
  const progreso   = datos.progreso   || 0;
  const completado = datos.completado || 0;

  new Chart(document.getElementById('chartSolicitudes'), {
    type: 'doughnut',
    data: {
      labels: ['Pendiente', 'En Progreso', 'Completado'],
      datasets: [{
        data: [pendiente, progreso, completado],
        backgroundColor: ['rgba(240,160,0,0.7)', 'rgba(56,140,255,0.7)', 'rgba(0,200,100,0.7)'],
        borderColor:     ['rgba(240,160,0,0.4)', 'rgba(56,140,255,0.4)', 'rgba(0,200,100,0.4)'],
        borderWidth: 1,
      }]
    },
    options: {
      responsive: true,
      cutout: '65%',
      plugins: {
        legend: {
          position: 'bottom',
          labels: { color: 'rgba(160,200,255,0.7)', font: { size: 11 }, padding: 16 }
        }
      }
    }
  });
}

function salir() {
  sessionStorage.clear();
  window.location.href = '/proyecto/log_trabajador/log.html';
}

cargarDashboard();