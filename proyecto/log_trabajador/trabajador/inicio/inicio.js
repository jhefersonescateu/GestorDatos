document.addEventListener('DOMContentLoaded', () => {
    const trabajadorId = localStorage.getItem('trabajadorId');
    const nombre = localStorage.getItem('nombreUsuario');

    if (!trabajadorId) {
        window.location.href = '../../log.html';
        return;
    }

    document.getElementById('user-name').textContent = nombre;
    document.getElementById('saludo-nombre').textContent = nombre.split(' ')[0];
    document.getElementById('user-initial').textContent = nombre.charAt(0);

    cargarOrdenes(trabajadorId);
});

async function cargarOrdenes(id) {
    try {
        // Asumiendo que tu server.js tiene una ruta /ordenes/:id
        // Cambia esto:
        const resp = await fetch(`http://localhost:3000/mis-ordenes/${id}`);
        const ordenes = await resp.json();

        const tbody = document.querySelector('#tabla-ordenes tbody');
        let pendientes = 0, progreso = 0, completado = 0;

        tbody.innerHTML = ordenes.map(o => {
            if(o.ESTADO === 'pendiente') pendientes++;
            if(o.ESTADO === 'en progreso') progreso++;
            if(o.ESTADO === 'completado') completado++;

            return `
                <tr>
                    <td>#${o.ID}</td>
                    <td><strong>${o.EQUIPO}</strong><br><small>${o.CLIENTE}</small></td>
                    <td><span class="prio-${o.PRIORIDAD}">${o.PRIORIDAD}</span></td>
                    <td><span class="status-${o.ESTADO.replace(' ','-')}">${o.ESTADO}</span></td>
                    <td><button class="btn-accion" onclick="verDetalle(${o.ID})">Gestionar</button></td>
                </tr>
            `;
        }).join('');

        // Actualizar contadores de las figuritas
        document.getElementById('count-pendiente').textContent = pendientes;
        document.getElementById('count-progreso').textContent = progreso;
        document.getElementById('count-completado').textContent = completado;

    } catch (err) {
        console.error("Error cargando datos:", err);
    }
}

// Reloj en tiempo real (Actualización cada segundo)
function actualizarReloj() {
    const relojEl = document.getElementById('reloj');
    if (relojEl) {
        relojEl.textContent = new Date().toLocaleTimeString('es-PE', {
            hour: '2-digit',
            minute: '2-digit',
            second: '2-digit',
            hour12: true
        });
    }
}

// Iniciar el reloj y repetir cada 1000ms (1 segundo)
actualizarReloj(); 
setInterval(actualizarReloj, 1000);

function cerrarSesion() {
    localStorage.clear();
    window.location.href = '../../log.html';
}
