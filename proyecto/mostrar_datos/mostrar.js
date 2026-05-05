let datos = [];

fetch('http://localhost:3000/trabajadores')
  .then(r => r.json())
  .then(data => {
    datos = data;
    renderizar(datos);
  })
  .catch(err => {
    document.getElementById('tbody').innerHTML = `
      <tr><td colspan="5" style="text-align:center; padding:2rem; color:#999;">
        Error al conectar. Asegúrate de que node server.js esté corriendo.
      </td></tr>`;
  });

function renderizar(lista) {
  const tbody = document.getElementById('tbody');
  tbody.innerHTML = '';
  if (lista.length === 0) {
    tbody.innerHTML = `<tr><td colspan="5" style="text-align:center; padding:2rem; color:#999;">Sin resultados</td></tr>`;
    return;
  }
  lista.forEach(u => {
    tbody.innerHTML += `
      <tr>
        <td>${u.ID}</td>
        <td>${u.NOMBRE}</td>
        <td>${u.GMAIL}</td>
        <td>${u.PASSWORD}</td>
        <td><span class="badge ${u.ROL}">${u.ROL}</span></td>
      </tr>`;
  });
}

function filtrar() {
  const q = document.getElementById('search').value.toLowerCase();
  const filtrados = datos.filter(u =>
    u.NOMBRES.toLowerCase().includes(q) ||
    u.CORREO.toLowerCase().includes(q) ||
    u.ROL.toLowerCase().includes(q)
  );
  renderizar(filtrados);
}