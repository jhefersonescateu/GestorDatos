const API = 'http://localhost:3000';
let solicitudes = [], solicitudesFiltradas = [];
let ventas = [], ventasFiltradas = [];
let confirmCallback = null;

// ── RELOJ ──
function actualizarReloj() {
  const ahora = new Date();
  document.getElementById('reloj').textContent = ahora.toLocaleTimeString('es-PE', { hour:'2-digit', minute:'2-digit' });
  document.getElementById('fechaHoy').textContent = ahora.toLocaleDateString('es-PE', { day:'2-digit', month:'2-digit', year:'numeric' });
}
actualizarReloj();
setInterval(actualizarReloj, 1000);
document.getElementById('sidebarNombre').textContent = sessionStorage.getItem('usuario') || 'Administrador';

// ── INIT ──
async function init() {
  try {
    const [rSol, rVen] = await Promise.all([
      fetch(`${API}/solicitudes-compra`),
      fetch(`${API}/ventas`)
    ]);
    solicitudes = await rSol.json();
    ventas      = await rVen.json();
    actualizarStats();
    filtrarSolicitudes();
    filtrarVentas();
  } catch (err) {
    console.error('Error:', err);
    document.getElementById('tbodySol').innerHTML = `<tr><td colspan="8" class="loading-cell">⚠️ No se pudo conectar al servidor.</td></tr>`;
    document.getElementById('tbodyVen').innerHTML = `<tr><td colspan="7" class="loading-cell">⚠️ No se pudo conectar al servidor.</td></tr>`;
  }
}
init();

// ── STATS ──
function actualizarStats() {
  const mes = new Date().toISOString().slice(0, 7);
  const ventasMes = ventas.filter(v => v.FECHA && v.FECHA.startsWith(mes) && v.ESTADO === 'completado').reduce((a, v) => a + (v.TOTAL || 0), 0);
  document.getElementById('statMes').textContent         = `S/. ${ventasMes.toFixed(2)}`;
  document.getElementById('statCompletadas').textContent = ventas.filter(v => v.ESTADO === 'completado').length;
  document.getElementById('statPendientes').textContent  = solicitudes.filter(s => s.ESTADO === 'pendiente').length;
  document.getElementById('statAnuladas').textContent    = ventas.filter(v => v.ESTADO === 'anulado').length;
}

// ── TABS ──
function cambiarTab(num) {
  document.getElementById('tab1').classList.toggle('active', num === 1);
  document.getElementById('tab2').classList.toggle('active', num === 2);
  document.getElementById('tabContent1').style.display = num === 1 ? 'flex' : 'none';
  document.getElementById('tabContent2').style.display = num === 2 ? 'flex' : 'none';
}

// ── FILTRAR SOLICITUDES ──
function filtrarSolicitudes() {
  const q   = document.getElementById('searchSol').value.toLowerCase();
  const verP = document.getElementById('fil-pendiente').checked;
  const verA = document.getElementById('fil-aprobado').checked;
  const verR = document.getElementById('fil-rechazado').checked;

  solicitudesFiltradas = solicitudes.filter(s => {
    const texto = `${s.CLIENTE||''} ${s.PRODUCTO||''}`.toLowerCase();
    const estadoOk =
      (s.ESTADO === 'pendiente'  && verP) ||
      (s.ESTADO === 'aprobado'   && verA) ||
      (s.ESTADO === 'rechazado'  && verR);
    return texto.includes(q) && estadoOk;
  });
  renderSolicitudes(solicitudesFiltradas);
}

function renderSolicitudes(lista) {
  document.getElementById('countSol').textContent = `Mostrando ${lista.length} de ${solicitudes.length} solicitudes`;
  const tbody = document.getElementById('tbodySol');
  if (!lista.length) { tbody.innerHTML = `<tr><td colspan="8" class="loading-cell">Sin resultados.</td></tr>`; return; }

  tbody.innerHTML = lista.map(s => `
    <tr>
      <td>#${s.ID}</td>
      <td>${s.CLIENTE || '—'}</td>
      <td>${s.PRODUCTO || '—'}</td>
      <td>${s.CANTIDAD || 0}</td>
      <td>S/. ${parseFloat(s.TOTAL || 0).toFixed(2)}</td>
      <td><span class="badge ${badgeEstado(s.ESTADO)}">${s.ESTADO || '—'}</span></td>
      <td>${s.FECHA || '—'}</td>
      <td>
        <div class="acciones">
          ${s.ESTADO === 'pendiente' ? `
            <button class="btn-aprobar"  onclick="aprobarSolicitud(${s.ID})">✅ Aprobar</button>
            <button class="btn-rechazar" onclick="rechazarSolicitud(${s.ID})">❌ Rechazar</button>
          ` : `<span style="font-size:11px;color:rgba(100,160,255,0.4)">${s.ESTADO}</span>`}
        </div>
      </td>
    </tr>
  `).join('');
}

// ── APROBAR SOLICITUD ──
function aprobarSolicitud(id) {
  const s = solicitudes.find(x => x.ID === id);
  confirmar(
    '✅ Aprobar y Registrar Venta',
    `¿Aprobar la solicitud #${id} de <strong>${s?.CLIENTE}</strong>? Se registrará la venta y se descontará el stock.`,
    'verde',
    async () => {
      try {
        const res  = await fetch(`${API}/solicitudes-compra/${id}/aprobar`, { method: 'PUT', headers:{'Content-Type':'application/json'} });
        const data = await res.json();
        if (!data.ok) { alert('Error: ' + data.mensaje); return; }
        await recargar();
        cerrarConfirmBtn();
      } catch { alert('⚠️ Error de conexión.'); }
    }
  );
}

// ── RECHAZAR SOLICITUD ──
function rechazarSolicitud(id) {
  const s = solicitudes.find(x => x.ID === id);
  confirmar(
    '❌ Rechazar Solicitud',
    `¿Rechazar la solicitud #${id} de <strong>${s?.CLIENTE}</strong>? No se generará ninguna venta.`,
    'rojo',
    async () => {
      try {
        const res  = await fetch(`${API}/solicitudes-compra/${id}/rechazar`, { method: 'PUT', headers:{'Content-Type':'application/json'} });
        const data = await res.json();
        if (!data.ok) { alert('Error: ' + data.mensaje); return; }
        await recargar();
        cerrarConfirmBtn();
      } catch { alert('⚠️ Error de conexión.'); }
    }
  );
}

// ── FILTRAR VENTAS ──
function filtrarVentas() {
  const q    = document.getElementById('searchVen').value.toLowerCase();
  const verC = document.getElementById('ven-completado').checked;
  const verA = document.getElementById('ven-anulado').checked;

  ventasFiltradas = ventas.filter(v => {
    const texto = `${v.CLIENTE||''} ${v.TRABAJADOR||''}`.toLowerCase();
    const estadoOk = (v.ESTADO === 'completado' && verC) || (v.ESTADO === 'anulado' && verA);
    return texto.includes(q) && estadoOk;
  });
  renderVentas(ventasFiltradas);
}

function renderVentas(lista) {
  document.getElementById('countVen').textContent = `Mostrando ${lista.length} de ${ventas.length} ventas`;
  const tbody = document.getElementById('tbodyVen');
  if (!lista.length) { tbody.innerHTML = `<tr><td colspan="7" class="loading-cell">Sin resultados.</td></tr>`; return; }

  tbody.innerHTML = lista.map(v => `
    <tr>
      <td>#${v.ID}</td>
      <td>${v.CLIENTE || '—'}</td>
      <td>${v.TRABAJADOR || '—'}</td>
      <td>S/. ${parseFloat(v.TOTAL || 0).toFixed(2)}</td>
      <td><span class="badge ${badgeEstado(v.ESTADO)}">${v.ESTADO || '—'}</span></td>
      <td>${v.FECHA || '—'}</td>
      <td>
        <div class="acciones">
          <button class="btn-detalle" onclick="verDetalle(${v.ID})">🔍 Detalle</button>
          ${v.ESTADO === 'completado' ? `<button class="btn-anular" onclick="anularVenta(${v.ID})">🚫 Anular</button>` : ''}
        </div>
      </td>
    </tr>
  `).join('');
}

// ── VER DETALLE VENTA ──
async function verDetalle(id) {
  try {
    const res  = await fetch(`${API}/ventas/${id}/detalle`);
    const data = await res.json();
    const v    = data.venta;
    const items = data.items || [];

    document.getElementById('detalleId').textContent = `#${id}`;
    document.getElementById('detalleInfo').innerHTML = `
      <div class="detalle-item"><label>Cliente</label><span>${v.CLIENTE || '—'}</span></div>
      <div class="detalle-item"><label>Trabajador</label><span>${v.TRABAJADOR || '—'}</span></div>
      <div class="detalle-item"><label>Fecha</label><span>${v.FECHA || '—'}</span></div>
      <div class="detalle-item"><label>Total</label><span>S/. ${parseFloat(v.TOTAL || 0).toFixed(2)}</span></div>
      <div class="detalle-item"><label>Estado</label><span>${v.ESTADO || '—'}</span></div>
    `;
    document.getElementById('detalleItems').innerHTML = items.map(i => `
      <tr>
        <td>${i.PRODUCTO || '—'}</td>
        <td>${i.CANTIDAD}</td>
        <td>S/. ${parseFloat(i.PRECIO_UNITARIO || 0).toFixed(2)}</td>
        <td>S/. ${(i.CANTIDAD * i.PRECIO_UNITARIO).toFixed(2)}</td>
      </tr>
    `).join('') || `<tr><td colspan="4" class="loading-cell">Sin productos</td></tr>`;

    document.getElementById('modalDetalle').classList.add('open');
  } catch { alert('⚠️ Error al cargar detalle.'); }
}
function cerrarDetalleBtn() { document.getElementById('modalDetalle').classList.remove('open'); }
function cerrarDetalle(e) { if (e.target === document.getElementById('modalDetalle')) cerrarDetalleBtn(); }

// ── ANULAR VENTA ──
function anularVenta(id) {
  confirmar('🚫 Anular Venta', `¿Anular la venta #${id}? El stock de los productos será restaurado.`, 'rojo', async () => {
    try {
      const res  = await fetch(`${API}/ventas/${id}/anular`, { method: 'PUT', headers:{'Content-Type':'application/json'} });
      const data = await res.json();
      if (!data.ok) { alert('Error: ' + data.mensaje); return; }
      await recargar();
      cerrarConfirmBtn();
    } catch { alert('⚠️ Error de conexión.'); }
  });
}

// ── MODAL CONFIRMAR ──
function confirmar(titulo, msg, tipo, callback) {
  confirmCallback = callback;
  document.getElementById('confirmTitle').textContent = titulo;
  document.getElementById('confirmMsg').innerHTML = msg;
  const btn = document.getElementById('btnConfirmar');
  btn.className = tipo === 'rojo' ? 'btn-confirmar danger' : 'btn-confirmar';
  btn.onclick = callback;
  document.getElementById('modalConfirm').classList.add('open');
}
function cerrarConfirmBtn() { document.getElementById('modalConfirm').classList.remove('open'); }
function cerrarConfirm(e) { if (e.target === document.getElementById('modalConfirm')) cerrarConfirmBtn(); }

// ── HELPERS ──
function badgeEstado(estado) {
  if (!estado) return '';
  const e = estado.toLowerCase();
  if (e === 'pendiente')  return 'badge-pendiente';
  if (e === 'aprobado' || e === 'completado') return 'badge-completado';
  if (e === 'rechazado' || e === 'anulado')   return 'badge-alta';
  return '';
}

async function recargar() {
  const [rSol, rVen] = await Promise.all([
    fetch(`${API}/solicitudes-compra`),
    fetch(`${API}/ventas`)
  ]);
  solicitudes = await rSol.json();
  ventas      = await rVen.json();
  actualizarStats();
  filtrarSolicitudes();
  filtrarVentas();
}

function salir() {
  sessionStorage.clear();
  window.location.href = '../../proyecto/log_trabajador/log.html';
}