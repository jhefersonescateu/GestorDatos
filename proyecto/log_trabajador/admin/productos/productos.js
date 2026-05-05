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
        const res = await fetch(`${API}/productos`);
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


// ── FILTRAR ──
function filtrar() {
    const q = document.getElementById('search').value.toLowerCase().trim();
    
    datosFiltrados = datos.filter(c => {
        // Convertimos todo a String para que .includes() no falle con números
        const id = String(c.ID || '');
        const nombre = (c.NOMBRE || '').toLowerCase();
        const categoria = (c.CATEGORIA || '').toLowerCase();
        const precio = String(c.PRECIO || '');
        const stock = String(c.STOCK || '');
        const descripcion = (c.DESCRIPCION || '').toLowerCase();

        // Retorna true si el buscador (q) está en cualquiera de estos campos
        return id.includes(q) || 
               nombre.includes(q) || 
               categoria.includes(q) || 
               precio.includes(q) || 
               stock.includes(q) || 
               descripcion.includes(q);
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
        const va = String(a[sortCol] || '').toLowerCase();
        const vb = String(b[sortCol] || '').toLowerCase();
        return sortAsc ? va.localeCompare(vb) : vb.localeCompare(va);
    });
    renderizar(sorted);
}

// ── RENDERIZAR ──
function renderizar(lista) {
    const tbody = document.getElementById('tbody');
    document.getElementById('countLabel').textContent = `Mostrando ${lista.length} de ${datos.length} productos`;

    if (lista.length === 0) {
        tbody.innerHTML = `<tr><td colspan="8" class="loading-cell">Sin resultados para tu búsqueda.</td></tr>`;
        return;
    }

    tbody.innerHTML = lista.map(c => `
        <tr>
            <td>${c.ID}</td>
            <td>${c.NOMBRE || '—'}</td>
            <td>${c.CATEGORIA || '—'}</td>
            <td>${c.PRECIO || '—'}</td>
            <td>${c.STOCK || '—'}</td>
            <td>${c.DESCRIPCION || '—'}</td>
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
    document.getElementById('modalTitle').textContent = modo === 'add' ? 'Agregar Producto' : 'Editar Producto';
    document.getElementById('btnGuardar').textContent = modo === 'add' ? 'Guardar' : 'Actualizar';

    if (modo === 'edit' && id !== null) {
        const c = datos.find(x => x.ID === id);
        if (c) {
            document.getElementById('m-nombre').value = c.NOMBRE || '';
            document.getElementById('m-categoria').value = c.CATEGORIA || '';
            document.getElementById('m-precio').value = c.PRECIO || '';
            document.getElementById('m-stock').value = c.STOCK || '';
            document.getElementById('m-descripcion').value = c.DESCRIPCION || '';
        }
    } else {
        document.getElementById('m-nombre').value = '';
        document.getElementById('m-categoria').value = '';
        document.getElementById('m-precio').value = '';
        document.getElementById('m-stock').value = '';
        document.getElementById('m-descripcion').value = '';
    }
    document.getElementById('modalOverlay').classList.add('open');
}

function cerrarModalBtn() {
    document.getElementById('modalOverlay').classList.remove('open');
}

// ── GUARDAR ──
async function guardar() {
    const nombre = document.getElementById('m-nombre').value.trim();
    const categoria = document.getElementById('m-categoria').value.trim();
    const precio = document.getElementById('m-precio').value.trim();
    const stock = document.getElementById('m-stock').value.trim();
    const descripcion = document.getElementById('m-descripcion').value;
    const errEl = document.getElementById('modalError');
    const btn = document.getElementById('btnGuardar');

    if (!nombre || !categoria || !precio || !stock || !descripcion) {
        errEl.textContent = 'Todos los campos son obligatorios.';
        return;
    }

    btn.disabled = true;
    btn.textContent = 'Guardando...';

    try {
        const url = modoModal === 'add' ? `${API}/productos` : `${API}/productos/${editId}`;
        const method = modoModal === 'add' ? 'POST' : 'PUT';

        const res = await fetch(url, {
            method,
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ nombre, categoria, precio, stock, descripcion })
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
        const res = await fetch(`${API}/productos/${deleteId}`, { method: 'DELETE' });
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

// ── FUNCIONES DE SOPORTE FALTANTES ──

function actualizarStats() {
    // Esto llena los números en las tarjetas azules de arriba
    const total = datos.length;
    const elTotal = document.getElementById('statTotal');
    const elHoy = document.getElementById('statHoy');
    
    if (elTotal) elTotal.textContent = total;
    if (elHoy) elHoy.textContent = "0"; // Puedes mejorarlo luego con fechas reales
}

// Estas funciones evitan errores al cerrar los modales haciendo clic fuera
function cerrarModal(e) {
    if (e.target.id === 'modalOverlay') cerrarModalBtn();
}

function cerrarDelete(e) {
    if (e.target.id === 'modalDelete') cerrarDeleteBtn();
}