let datos = [];
let datosFiltrados = [];
let sortCol = null;
let sortAsc = true;
let modoModal = 'add';
let editId = null;
let deleteId = null;

// ── CARGAR DATOS ──
fetch('http://localhost:3000/trabajadores')
  .then(r => r.json())
  .then(data => {
    datos = data;
    actualizarStats();
    filtrar();
  })
  .catch(() => {
    document.getElementById('tbody').innerHTML = `
      <tr><td colspan="6" class="loading-cell">
        &#9888; No se pudo conectar al servidor. Asegurate de que node server.js este corriendo.
      </td></tr>`;
  });

// ── RECARGAR DESDE BD ──
async function recargarDatos() {
  const res = await fetch('http://localhost:3000/trabajadores');
  datos = await res.json();
  actualizarStats();
  filtrar();
}
function actualizarReloj() {
    const ahora = new Date();
    document.getElementById('reloj').textContent = ahora.toLocaleTimeString('es-PE', { hour: '2-digit', minute: '2-digit' });
    document.getElementById('fechaHoy').textContent = ahora.toLocaleDateString('es-PE', { day: '2-digit', month: '2-digit', year: 'numeric' });
}
//Actualizar reloj
function actualizarReloj() {
    const ahora = new Date();
    document.getElementById('reloj').textContent = ahora.toLocaleTimeString('es-PE', { hour: '2-digit', minute: '2-digit' });
    document.getElementById('fechaHoy').textContent = ahora.toLocaleDateString('es-PE', { day: '2-digit', month: '2-digit', year: 'numeric' });
}
actualizarReloj();
setInterval(actualizarReloj, 1000);
// ── STATS ──
function actualizarStats() {
  document.getElementById('statTotal').textContent   = datos.length;
  document.getElementById('statAdmin').textContent   = datos.filter(u => u.ROL === 'admin').length;
  document.getElementById('statEditor').textContent  = datos.filter(u => u.ROL === 'editor').length;
  document.getElementById('statUsuario').textContent = datos.filter(u => u.ROL === 'usuario').length;
}

// ── FILTRAR ──
function filtrar() {
  const q        = document.getElementById('search').value.toLowerCase();
  const verAdmin   = document.getElementById('fil-admin').checked;
  const verEditor  = document.getElementById('fil-editor').checked;
  const verUsuario = document.getElementById('fil-usuario').checked;

  datosFiltrados = datos.filter(u => {
    const coincide =
      u.NOMBRE.toLowerCase().includes(q) ||
      u.GMAIL.toLowerCase().includes(q)  ||
      u.ROL.toLowerCase().includes(q);

    const rolOk =
      (u.ROL === 'admin'   && verAdmin)   ||
      (u.ROL === 'editor'  && verEditor)  ||
      (u.ROL === 'usuario' && verUsuario);

    return coincide && rolOk;
  });

  if (sortCol) aplicarOrden();
  else renderizar(datosFiltrados);
}

// ── ORDENAR ──
function ordenar(col) {
  if (sortCol === col) sortAsc = !sortAsc;
  else { sortCol = col; sortAsc = true; }
  aplicarOrden();
}

function aplicarOrden() {
  const sorted = [...datosFiltrados].sort((a, b) => {
    const va = String(a[sortCol]).toLowerCase();
    const vb = String(b[sortCol]).toLowerCase();
    return sortAsc ? va.localeCompare(vb) : vb.localeCompare(va);
  });
  renderizar(sorted);
}

// ── RENDERIZAR ──
function renderizar(lista) {
  const tbody = document.getElementById('tbody');
  document.getElementById('countLabel').textContent =
    `Mostrando ${lista.length} de ${datos.length} usuarios`;

  if (lista.length === 0) {
    tbody.innerHTML = `<tr><td colspan="6" class="loading-cell">Sin resultados.</td></tr>`;
    return;
  }

  tbody.innerHTML = lista.map(u => `
    <tr>
      <td>${u.ID}</td>
      <td class="cell-name">${u.NOMBRE}</td>
      <td>${u.GMAIL}</td>
      <td class="cell-pw">&#8226;&#8226;&#8226;&#8226;&#8226;&#8226;</td>
      <td><span class="badge ${u.ROL}">${u.ROL}</span></td>
      <td>
        <button class="btn-edit" onclick="abrirModal('edit', ${u.ID})" title="Editar">&#9998;</button>
        <button class="btn-del"  onclick="abrirDelete(${u.ID}, '${u.NOMBRE.replace(/'/g, "\\'")}')" title="Eliminar">&#10005;</button>
      </td>
    </tr>
  `).join('');
}

// ── TOGGLE FILTROS ──
function toggleConfig() {
  const panel = document.getElementById('configPanel');
  panel.style.display = panel.style.display === 'none' ? 'block' : 'none';
}

// ── MODAL AGREGAR / EDITAR ──
function abrirModal(modo, id = null) {
  modoModal = modo;
  editId    = id;

  document.getElementById('modalError').textContent = '';
  document.getElementById('modalTitle').textContent =
    modo === 'edit' ? 'Editar Trabajador' : 'Agregar Trabajador';
  document.getElementById('modalOverlay').classList.add('open');

  if (modo === 'edit' && id !== null) {
    const u = datos.find(x => x.ID === id);
    if (u) {
      document.getElementById('m-nombre').value   = u.NOMBRE;
      document.getElementById('m-gmail').value    = u.GMAIL;
      document.getElementById('m-password').value = u.PASSWORD;
      document.getElementById('m-rol').value      = u.ROL;
    }
  } else {
    document.getElementById('m-nombre').value   = '';
    document.getElementById('m-gmail').value    = '';
    document.getElementById('m-password').value = '';
    document.getElementById('m-rol').value      = 'usuario';
  }
}

function cerrarModal(e) {
  if (e.target === document.getElementById('modalOverlay')) cerrarModalBtn();
}

function cerrarModalBtn() {
  document.getElementById('modalOverlay').classList.remove('open');
}

async function guardar() {
  const nombre   = document.getElementById('m-nombre').value.trim();
  const gmail    = document.getElementById('m-gmail').value.trim();
  const password = document.getElementById('m-password').value.trim();
  const rol      = document.getElementById('m-rol').value;
  const btn      = document.getElementById('btnGuardar');

  if (!nombre || !gmail || !password) {
    document.getElementById('modalError').textContent = 'Completa todos los campos.';
    return;
  }

  btn.disabled = true;
  try {
    let url    = 'http://localhost:3000/trabajadores';
    let method = 'POST';
    if (modoModal === 'edit') {
      url    = `http://localhost:3000/trabajadores/${editId}`;
      method = 'PUT';
    }

    await fetch(url, {
      method,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ nombre, gmail, password, rol })
    });

    await recargarDatos();
    cerrarModalBtn();
  } catch (err) {
    alert('Error al guardar. Revisa la conexion con el servidor.');
  } finally {
    btn.disabled = false;
  }
}

// ── MODAL ELIMINAR ──
function abrirDelete(id, nombre) {
  deleteId = id;
  document.getElementById('deleteNombre').textContent = nombre;
  document.getElementById('modalDelete').classList.add('open');
}

function cerrarDelete(e) {
  if (e.target === document.getElementById('modalDelete')) cerrarDeleteBtn();
}

function cerrarDeleteBtn() {
  document.getElementById('modalDelete').classList.remove('open');
}

async function confirmarBorrar() {
  try {
    await fetch(`http://localhost:3000/trabajadores/${deleteId}`, { method: 'DELETE' });
    await recargarDatos();
    cerrarDeleteBtn();
  } catch (err) {
    alert('Error al eliminar. Revisa la conexion con el servidor.');
  }
}

function salir() {
  sessionStorage.clear();
  window.location.href = '/proyecto/log_trabajador/log.html';
}

