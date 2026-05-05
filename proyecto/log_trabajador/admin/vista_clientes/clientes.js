const API = 'http://localhost:3000';

let datos = [];
let datosFiltrados = [];
let sortCol = null;
let sortAsc = true;
let modoModal = 'add';
let editId = null;
let deleteId = null;

// ── CARGA INICIAL ──
recargarDatos();

// ── RECARGAR DESDE BD ──
async function recargarDatos() {
    try {
        const res = await fetch(`${API}/clientes`);
        if (!res.ok) throw new Error('Error en la respuesta');
        datos = await res.json();
        actualizarStats();
        filtrar();
    } catch (err) {
        console.error("Error al cargar datos:", err);
        document.getElementById('tbody').innerHTML = `
            <tr><td colspan="8" class="loading-cell">
                ⚠️ No se pudo conectar al servidor. Asegúrate de que node server.js esté corriendo.
            </td></tr>`;
    }
}

// ── RELOJ ──
function actualizarReloj() {
    const ahora = new Date();
    document.getElementById('reloj').textContent = ahora.toLocaleTimeString('es-PE', { hour: '2-digit', minute: '2-digit' });
    document.getElementById('fechaHoy').textContent = ahora.toLocaleDateString('es-PE', { day: '2-digit', month: '2-digit', year: 'numeric' });
}
actualizarReloj();
setInterval(actualizarReloj, 1000);

// ── USUARIO SESIÓN ──
document.getElementById('sidebarNombre').textContent = sessionStorage.getItem('usuario') || 'Administrador';

// ── STATS ──
function actualizarStats() {
    document.getElementById('statTotal').textContent = datos.length;
    const hoy = new Date().toISOString().slice(0, 10);
    const hoyCount = datos.filter(c => c.FECHA_REGISTRO && c.FECHA_REGISTRO.startsWith(hoy)).length;
    document.getElementById('statHoy').textContent = hoyCount;
}

// ── FILTRAR ──
function filtrar() {
    const q = document.getElementById('search').value.toLowerCase();
    datosFiltrados = datos.filter(c =>
        (c.NOMBRE     || '').toLowerCase().includes(q) ||
        (c.DNI        || '').toLowerCase().includes(q) ||
        (c.CORREO     || '').toLowerCase().includes(q) ||
        (c.TELEFONO   || '').toLowerCase().includes(q)  
    );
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
        const va = String(a[sortCol] || '').toLowerCase();
        const vb = String(b[sortCol] || '').toLowerCase();
        return sortAsc ? va.localeCompare(vb) : vb.localeCompare(va);
    });
    renderizar(sorted);
}

// ── RENDERIZAR ──
function renderizar(lista) {
    const tbody = document.getElementById('tbody');
    document.getElementById('countLabel').textContent = `Mostrando ${lista.length} de ${datos.length} clientes`;

    if (lista.length === 0) {
        tbody.innerHTML = `<tr><td colspan="8" class="loading-cell">Sin resultados para tu búsqueda.</td></tr>`;
        return;
    }

    tbody.innerHTML = lista.map(c => `
        <tr>
            <td>${c.ID}</td>
            <td>${c.NOMBRE || '—'}</td>
            <td>${c.DNI || '—'}</td>
            <td>${c.TELEFONO || '—'}</td>
            <td>${c.CORREO || '—'}</td>
            <td>${c.FECHA_NACIMIENTO || '—'}</td>
            <td>${c.FECHA_REGISTRO || '—'}</td>
            <td>
                <div class="acciones">
                    <button class="btn-edit" onclick="abrirModal('edit', ${c.ID})">✏ Editar</button>
                    <button class="btn-del" onclick="abrirDelete(${c.ID}, '${(c.NOMBRE || '').replace(/'/g, "\\'")}')">🗑 Borrar</button>
                </div>
            </td>
        </tr>
    `).join('');
}

// ── MODAL AGREGAR / EDITAR ──
function abrirModal(modo, id = null) {
    modoModal = modo;
    editId = id;
    document.getElementById('modalError').textContent = '';
    document.getElementById('modalTitle').textContent = modo === 'add' ? 'Agregar Cliente' : 'Editar Cliente';
    document.getElementById('btnGuardar').textContent = modo === 'add' ? 'Guardar' : 'Actualizar';

    if (modo === 'edit' && id !== null) {
        const c = datos.find(x => x.ID === id);
        if (c) {
            document.getElementById('m-nombre').value = c.NOMBRE || '';
            document.getElementById('m-dni').value = c.DNI || '';
            document.getElementById('m-telefono').value = c.TELEFONO || '';
            document.getElementById('m-correo').value = c.CORREO || '';
            document.getElementById('m-f-nacimiento').value = c.FECHA_NACIMIENTO || '';
        }
    } else {
        document.getElementById('m-nombre').value = '';
        document.getElementById('m-dni').value = '';
        document.getElementById('m-telefono').value = '';
        document.getElementById('m-correo').value = '';
        document.getElementById('m-f-nacimiento').value = '';
    }
    document.getElementById('modalOverlay').classList.add('open');
}

function cerrarModalBtn() {
    document.getElementById('modalOverlay').classList.remove('open');
}

// ── GUARDAR ──
async function guardar() {
    const nombre = document.getElementById('m-nombre').value.trim();
    const dni = document.getElementById('m-dni').value.trim();
    const telefono = document.getElementById('m-telefono').value.trim();
    const correo = document.getElementById('m-correo').value.trim();
    const fnacimiento = document.getElementById('m-f-nacimiento').value;
    const errEl = document.getElementById('modalError');
    const btn = document.getElementById('btnGuardar');

    if (!nombre || !dni || !telefono || !correo || !fnacimiento) {
        errEl.textContent = 'Todos los campos son obligatorios.';
        return;
    }

    if (!/^\d{8}$/.test(dni)) {
        errEl.textContent = 'El DNI debe tener 8 dígitos.';
        return;
    }

    btn.disabled = true;
    btn.textContent = 'Guardando...';

    try {
        const url = modoModal === 'add' ? `${API}/clientes` : `${API}/clientes/${editId}`;
        const method = modoModal === 'add' ? 'POST' : 'PUT';

        const res = await fetch(url, {
            method,
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ nombre, dni, telefono, correo, fecha_nacimiento: fnacimiento })
        });

        const data = await res.json();
        if (!data.ok) {
            errEl.textContent = data.mensaje;
            return;
        }

        await recargarDatos();
        cerrarModalBtn();
    } catch (err) {
        errEl.textContent = '⚠️ Error de conexión con el servidor.';
    } finally {
        btn.disabled = false;
        btn.textContent = modoModal === 'add' ? 'Guardar' : 'Actualizar';
    }
}

// ── MODAL BORRAR ──
function abrirDelete(id, nombre) {
    deleteId = id;
    document.getElementById('deleteNombre').textContent = nombre;
    document.getElementById('modalDelete').classList.add('open');
}

function cerrarDeleteBtn() {
    document.getElementById('modalDelete').classList.remove('open');
}

async function confirmarBorrar() {
    const btn = document.querySelector('.btn-delete');
    btn.disabled = true;
    try {
        const res = await fetch(`${API}/clientes/${deleteId}`, { method: 'DELETE' });
        const data = await res.json();
        if (!data.ok) throw new Error(data.mensaje);
        await recargarDatos();
        cerrarDeleteBtn();
    } catch (err) {
        alert('⚠️ ' + err.message);
    } finally {
        btn.disabled = false;
    }
}

function salir() {
    sessionStorage.clear();
    window.location.href = '/proyecto/log_trabajador/log.html';
}