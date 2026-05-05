const API = 'http://localhost:3000';
let solicitudes = [], solicitudesFiltradas = [];
let ordenes = [], ordenesFiltradas = [];
let trabajadores = [], clientes = [];
let tabActual = 1;
let deleteId = null, deleteTipo = null;
let editSolId = null, editOrdId = null, asigSolId = null;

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
    const [rSol, rOrd, rTrab, rCli] = await Promise.all([
      fetch(`${API}/solicitudes-mantenimiento`),
      fetch(`${API}/ordenes-trabajo`),
      fetch(`${API}/trabajadores`),
      fetch(`${API}/clientes`)
    ]);
    solicitudes  = await rSol.json();
    ordenes      = await rOrd.json();
    trabajadores = await rTrab.json();
    clientes     = await rCli.json();

    actualizarStats();
    filtrarSolicitudes();
    filtrarOrdenes();
    poblarSelects();
  } catch (err) {
    console.error('Error al cargar datos:', err);
    document.getElementById('tbodySol').innerHTML = `<tr><td colspan="9" class="loading-cell">⚠️ No se pudo conectar al servidor.</td></tr>`;
    document.getElementById('tbodyOrd').innerHTML = `<tr><td colspan="9" class="loading-cell">⚠️ No se pudo conectar al servidor.</td></tr>`;
  }
}
init();

// ── STATS ──
function actualizarStats() {
  document.getElementById('statPendiente').textContent  = solicitudes.filter(s => s.ESTADO === 'pendiente').length;
  document.getElementById('statProgreso').textContent   = solicitudes.filter(s => s.ESTADO === 'en progreso').length;
  document.getElementById('statCompletado').textContent = solicitudes.filter(s => s.ESTADO === 'completado').length;
  document.getElementById('statAlta').textContent       = solicitudes.filter(s => s.PRIORIDAD === 'alta').length;
}

// ── POBLAR SELECTS ──
function poblarSelects() {
  // Clientes
  const selCli = document.getElementById('s-cliente');
  selCli.innerHTML = '<option value="">Selecciona cliente</option>';
  clientes.forEach(c => selCli.innerHTML += `<option value="${c.ID}">${c.NOMBRE}</option>`);

  // Trabajadores en modal solicitud
  const selTrab = document.getElementById('s-trabajador');
  selTrab.innerHTML = '<option value="">Sin asignar</option>';
  trabajadores.forEach(t => selTrab.innerHTML += `<option value="${t.ID}">${t.NOMBRE} (${t.ROL})</option>`);

  // Trabajadores en modal asignar
  const selAsig = document.getElementById('asig-trabajador');
  selAsig.innerHTML = '<option value="">Sin asignar</option>';
  trabajadores.forEach(t => selAsig.innerHTML += `<option value="${t.ID}">${t.NOMBRE} (${t.ROL})</option>`);

  // Trabajadores en modal orden
  const selOrdTrab = document.getElementById('o-trabajador');
  selOrdTrab.innerHTML = '<option value="">Selecciona trabajador</option>';
  trabajadores.forEach(t => selOrdTrab.innerHTML += `<option value="${t.ID}">${t.NOMBRE} (${t.ROL})</option>`);

  // Solicitudes en modal orden
  const selOrdSol = document.getElementById('o-solicitud');
  selOrdSol.innerHTML = '<option value="">Selecciona solicitud</option>';
  solicitudes.forEach(s => selOrdSol.innerHTML += `<option value="${s.ID}">#${s.ID} — ${s.CLIENTE || 'Cliente'} (${s.TIPO_EQUIPO})</option>`);
}

// ── PESTAÑAS ──
function cambiarTab(num) {
  tabActual = num;
  document.getElementById('tab1').classList.toggle('active', num === 1);
  document.getElementById('tab2').classList.toggle('active', num === 2);
  document.getElementById('tabContent1').style.display = num === 1 ? 'flex' : 'none';
  document.getElementById('tabContent2').style.display = num === 2 ? 'flex' : 'none';
  document.getElementById('btnAgregar').textContent = num === 1 ? '+ Nueva Solicitud' : '+ Nueva Orden';
  document.getElementById('btnAgregar').onclick = num === 1 ? abrirModalSolicitud : abrirModalOrden;
}

// ── FILTRAR SOLICITUDES ──
function filtrarSolicitudes() {
  const q    = document.getElementById('searchSol').value.toLowerCase();
  const verP = document.getElementById('fil-pendiente').checked;
  const verR = document.getElementById('fil-progreso').checked;
  const verC = document.getElementById('fil-completado').checked;

  solicitudesFiltradas = solicitudes.filter(s => {
    const texto = `${s.CLIENTE || ''} ${s.TIPO_EQUIPO || ''} ${s.DESCRIPCION || ''}`.toLowerCase();
    const coincide = texto.includes(q);
    const estadoOk =
      (s.ESTADO === 'pendiente'   && verP) ||
      (s.ESTADO === 'en progreso' && verR) ||
      (s.ESTADO === 'completado'  && verC);
    return coincide && estadoOk;
  });
  renderSolicitudes(solicitudesFiltradas);
}

function renderSolicitudes(lista) {
  document.getElementById('countSol').textContent = `Mostrando ${lista.length} de ${solicitudes.length} solicitudes`;
  const tbody = document.getElementById('tbodySol');
  if (!lista.length) { tbody.innerHTML = `<tr><td colspan="9" class="loading-cell">Sin resultados.</td></tr>`; return; }

  tbody.innerHTML = lista.map(s => `
    <tr>
      <td>#${s.ID}</td>
      <td>${s.CLIENTE || '—'}</td>
      <td>${s.TIPO_EQUIPO || '—'}</td>
      <td title="${s.DESCRIPCION || ''}">${(s.DESCRIPCION || '—').slice(0,40)}${(s.DESCRIPCION||'').length>40?'...':''}</td>
      <td><span class="badge badge-${(s.PRIORIDAD||'').toLowerCase()}">${s.PRIORIDAD || '—'}</span></td>
      <td><span class="badge badge-${estadoClass(s.ESTADO)}">${s.ESTADO || '—'}</span></td>
      <td>${s.TRABAJADOR || 'Sin asignar'}</td>
      <td>${s.FECHA_CREACION || '—'}</td>
      <td>
        <div class="acciones">
          <button class="btn-asignar" onclick="abrirModalAsignar(${s.ID}, ${s.TRABAJADOR_ASIGNADO || 'null'}, '${s.ESTADO}')">👤 Asignar</button>
          <button class="btn-orden"   onclick="abrirModalOrdenDesdeSolicitud(${s.ID})">🔧 Orden</button>
          <button class="btn-del"     onclick="abrirDelete(${s.ID}, 'solicitud', 'Solicitud #${s.ID}')">🗑</button>
        </div>
      </td>
    </tr>
  `).join('');
}

// ── FILTRAR ÓRDENES ──
function filtrarOrdenes() {
  const q    = document.getElementById('searchOrd').value.toLowerCase();
  const verP = document.getElementById('ord-pendiente').checked;
  const verR = document.getElementById('ord-progreso').checked;
  const verC = document.getElementById('ord-completado').checked;

  ordenesFiltradas = ordenes.filter(o => {
    const texto = `${o.TRABAJADOR || ''} ${o.DESCRIPCION || ''} ${o.OBSERVACIONES || ''}`.toLowerCase();
    const coincide = texto.includes(q);
    const estadoOk =
      (o.ESTADO === 'pendiente'   && verP) ||
      (o.ESTADO === 'en progreso' && verR) ||
      (o.ESTADO === 'completado'  && verC);
    return coincide && estadoOk;
  });
  renderOrdenes(ordenesFiltradas);
}

function renderOrdenes(lista) {
  document.getElementById('countOrd').textContent = `Mostrando ${lista.length} de ${ordenes.length} órdenes`;
  const tbody = document.getElementById('tbodyOrd');
  if (!lista.length) { tbody.innerHTML = `<tr><td colspan="9" class="loading-cell">Sin resultados.</td></tr>`; return; }

  tbody.innerHTML = lista.map(o => `
    <tr>
      <td>#${o.ID}</td>
      <td>#${o.SOLICITUD_ID || '—'}</td>
      <td>${o.TRABAJADOR || '—'}</td>
      <td title="${o.DESCRIPCION || ''}">${(o.DESCRIPCION || '—').slice(0,40)}${(o.DESCRIPCION||'').length>40?'...':''}</td>
      <td title="${o.OBSERVACIONES || ''}">${(o.OBSERVACIONES || '—').slice(0,30)}${(o.OBSERVACIONES||'').length>30?'...':''}</td>
      <td><span class="badge badge-${estadoClass(o.ESTADO)}">${o.ESTADO || '—'}</span></td>
      <td>${o.FECHA_INICIO || '—'}</td>
      <td>${o.FECHA_FIN || '—'}</td>
      <td>
        <div class="acciones">
          <button class="btn-edit" onclick="abrirModalOrden('edit', ${o.ID})">✏</button>
          <button class="btn-del"  onclick="abrirDelete(${o.ID}, 'orden', 'Orden #${o.ID}')">🗑</button>
        </div>
      </td>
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

// ── MODAL SOLICITUD ──
function abrirModalSolicitud(modo = 'add', id = null) {
  editSolId = id;
  document.getElementById('errorSol').textContent = '';
  document.getElementById('titleSol').textContent  = modo === 'add' ? 'Nueva Solicitud' : 'Editar Solicitud';
  document.getElementById('btnGuardarSol').textContent = modo === 'add' ? 'Guardar' : 'Actualizar';

  if (modo === 'edit' && id) {
    const s = solicitudes.find(x => x.ID === id);
    if (s) {
      document.getElementById('s-cliente').value     = s.CLIENTE_ID || '';
      document.getElementById('s-tipo').value        = s.TIPO_EQUIPO || 'PC';
      document.getElementById('s-descripcion').value = s.DESCRIPCION || '';
      document.getElementById('s-prioridad').value   = s.PRIORIDAD || 'media';
      document.getElementById('s-trabajador').value  = s.TRABAJADOR_ASIGNADO || '';
    }
  } else {
    document.getElementById('s-cliente').value     = '';
    document.getElementById('s-tipo').value        = 'PC';
    document.getElementById('s-descripcion').value = '';
    document.getElementById('s-prioridad').value   = 'media';
    document.getElementById('s-trabajador').value  = '';
  }
  document.getElementById('modalSolicitud').classList.add('open');
}
function cerrarModalSolBtn() { document.getElementById('modalSolicitud').classList.remove('open'); }
function cerrarModalSol(e) { if (e.target === document.getElementById('modalSolicitud')) cerrarModalSolBtn(); }

async function guardarSolicitud() {
  const cliente_id          = document.getElementById('s-cliente').value;
  const tipo_equipo         = document.getElementById('s-tipo').value;
  const descripcion         = document.getElementById('s-descripcion').value.trim();
  const prioridad           = document.getElementById('s-prioridad').value;
  const trabajador_asignado = document.getElementById('s-trabajador').value || null;
  const errEl = document.getElementById('errorSol');
  const btn   = document.getElementById('btnGuardarSol');

  if (!cliente_id) { errEl.textContent = 'Selecciona un cliente.'; return; }
  if (!descripcion) { errEl.textContent = 'La descripción es obligatoria.'; return; }

  btn.disabled = true; btn.textContent = 'Guardando...';
  errEl.textContent = '';

  try {
    const url    = editSolId ? `${API}/solicitudes-mantenimiento/${editSolId}` : `${API}/solicitudes-mantenimiento`;
    const method = editSolId ? 'PUT' : 'POST';
    const res    = await fetch(url, { method, headers:{'Content-Type':'application/json'}, body: JSON.stringify({ cliente_id, tipo_equipo, descripcion, prioridad, trabajador_asignado }) });
    const data   = await res.json();
    if (!data.ok) { errEl.textContent = data.mensaje; return; }
    await recargar();
    cerrarModalSolBtn();
  } catch { errEl.textContent = '⚠️ Error de conexión.'; }
  finally { btn.disabled = false; btn.textContent = editSolId ? 'Actualizar' : 'Guardar'; }
}

// ── MODAL ASIGNAR ──
function abrirModalAsignar(solId, trabajadorId, estado) {
  asigSolId = solId;
  document.getElementById('asigSolicitudId').textContent = solId;
  document.getElementById('asig-trabajador').value = trabajadorId || '';
  document.getElementById('asig-estado').value = estado || 'pendiente';
  document.getElementById('errorAsig').textContent = '';
  document.getElementById('modalAsignar').classList.add('open');
}
function cerrarModalAsigBtn() { document.getElementById('modalAsignar').classList.remove('open'); }
function cerrarModalAsig(e) { if (e.target === document.getElementById('modalAsignar')) cerrarModalAsigBtn(); }

async function guardarAsignacion() {
  const trabajador_asignado = document.getElementById('asig-trabajador').value || null;
  const estado = document.getElementById('asig-estado').value;
  const errEl  = document.getElementById('errorAsig');

  try {
    const res  = await fetch(`${API}/solicitudes-mantenimiento/${asigSolId}/asignar`, {
      method: 'PUT', headers:{'Content-Type':'application/json'},
      body: JSON.stringify({ trabajador_asignado, estado })
    });
    const data = await res.json();
    if (!data.ok) { errEl.textContent = data.mensaje; return; }
    await recargar();
    cerrarModalAsigBtn();
  } catch { errEl.textContent = '⚠️ Error de conexión.'; }
}

// ── MODAL ORDEN ──
function abrirModalOrden(modo = 'add', id = null) {
  editOrdId = id;
  document.getElementById('errorOrd').textContent = '';
  document.getElementById('titleOrd').textContent = modo === 'add' ? 'Nueva Orden de Trabajo' : 'Editar Orden';
  document.getElementById('btnGuardarOrd').textContent = modo === 'add' ? 'Guardar' : 'Actualizar';

  if (modo === 'edit' && id) {
    const o = ordenes.find(x => x.ID === id);
    if (o) {
      document.getElementById('o-solicitud').value    = o.SOLICITUD_ID || '';
      document.getElementById('o-trabajador').value   = o.TRABAJADOR_ID || '';
      document.getElementById('o-descripcion').value  = o.DESCRIPCION || '';
      document.getElementById('o-observaciones').value= o.OBSERVACIONES || '';
      document.getElementById('o-estado').value       = o.ESTADO || 'pendiente';
    }
  } else {
    document.getElementById('o-solicitud').value     = '';
    document.getElementById('o-trabajador').value    = '';
    document.getElementById('o-descripcion').value   = '';
    document.getElementById('o-observaciones').value = '';
    document.getElementById('o-estado').value        = 'pendiente';
  }
  document.getElementById('modalOrden').classList.add('open');
}

function abrirModalOrdenDesdeSolicitud(solId) {
  abrirModalOrden('add');
  document.getElementById('o-solicitud').value = solId;
}

function cerrarModalOrdBtn() { document.getElementById('modalOrden').classList.remove('open'); }
function cerrarModalOrd(e) { if (e.target === document.getElementById('modalOrden')) cerrarModalOrdBtn(); }

async function guardarOrden() {
  const solicitud_id  = document.getElementById('o-solicitud').value;
  const trabajador_id = document.getElementById('o-trabajador').value;
  const descripcion   = document.getElementById('o-descripcion').value.trim();
  const observaciones = document.getElementById('o-observaciones').value.trim();
  const estado        = document.getElementById('o-estado').value;
  const errEl = document.getElementById('errorOrd');
  const btn   = document.getElementById('btnGuardarOrd');

  if (!solicitud_id)  { errEl.textContent = 'Selecciona una solicitud.'; return; }
  if (!trabajador_id) { errEl.textContent = 'Selecciona un trabajador.'; return; }
  if (!descripcion)   { errEl.textContent = 'La descripción es obligatoria.'; return; }

  btn.disabled = true; btn.textContent = 'Guardando...';
  errEl.textContent = '';

  try {
    const url    = editOrdId ? `${API}/ordenes-trabajo/${editOrdId}` : `${API}/ordenes-trabajo`;
    const method = editOrdId ? 'PUT' : 'POST';
    const res    = await fetch(url, { method, headers:{'Content-Type':'application/json'}, body: JSON.stringify({ solicitud_id, trabajador_id, descripcion, observaciones, estado }) });
    const data   = await res.json();
    if (!data.ok) { errEl.textContent = data.mensaje; return; }
    await recargar();
    cerrarModalOrdBtn();
  } catch { errEl.textContent = '⚠️ Error de conexión.'; }
  finally { btn.disabled = false; btn.textContent = editOrdId ? 'Actualizar' : 'Guardar'; }
}

// ── BORRAR ──
function abrirDelete(id, tipo, nombre) {
  deleteId = id; deleteTipo = tipo;
  document.getElementById('deleteNombre').textContent = nombre;
  document.getElementById('modalDelete').classList.add('open');
}
function cerrarDeleteBtn() { document.getElementById('modalDelete').classList.remove('open'); }
function cerrarDelete(e) { if (e.target === document.getElementById('modalDelete')) cerrarDeleteBtn(); }

async function confirmarBorrar() {
  const btn = document.querySelector('.btn-delete');
  btn.disabled = true; btn.textContent = 'Eliminando...';
  const url = deleteTipo === 'solicitud'
    ? `${API}/solicitudes-mantenimiento/${deleteId}`
    : `${API}/ordenes-trabajo/${deleteId}`;
  try {
    const res  = await fetch(url, { method: 'DELETE' });
    const data = await res.json();
    if (!data.ok) { alert('Error: ' + data.mensaje); return; }
    await recargar();
    cerrarDeleteBtn();
  } catch { alert('⚠️ Error de conexión.'); }
  finally { btn.disabled = false; btn.textContent = 'Eliminar'; }
}

// ── RECARGAR ──
async function recargar() {
  const [rSol, rOrd] = await Promise.all([
    fetch(`${API}/solicitudes-mantenimiento`),
    fetch(`${API}/ordenes-trabajo`)
  ]);
  solicitudes = await rSol.json();
  ordenes     = await rOrd.json();
  actualizarStats();
  filtrarSolicitudes();
  filtrarOrdenes();
  poblarSelects();
}

function salir() {
  sessionStorage.clear();
  window.location.href = '/proyecto/log_trabajador/log.html';
} 