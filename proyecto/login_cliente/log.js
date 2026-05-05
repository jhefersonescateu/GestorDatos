// ===== CALCULAR EDAD desde fecha de nacimiento =====
document.getElementById('fechaNac').addEventListener('change', function () {
  const fecha = new Date(this.value);
  if (isNaN(fecha)) return;

  const hoy = new Date();
  let edad = hoy.getFullYear() - fecha.getFullYear();
  const m = hoy.getMonth() - fecha.getMonth();
  if (m < 0 || (m === 0 && hoy.getDate() < fecha.getDate())) edad--;

  // Auto-rellenar campo edad
  const edadInput = document.getElementById('edad');
  edadInput.value = edad > 0 ? edad : '';

  // Mostrar alerta de edad en tiempo real
  mostrarAlertaEdad(edad);
});

document.getElementById('edad').addEventListener('input', function () {
  const edad = parseInt(this.value);
  if (!isNaN(edad) && edad > 0) mostrarAlertaEdad(edad);
  else ocultarAlertas();
});

function mostrarAlertaEdad(edad) {
  const alert = document.getElementById('ageAlert');
  const ok    = document.getElementById('ageOk');

  if (edad < 18) {
    alert.style.display = 'flex';
    document.getElementById('ageMsg').textContent =
      `Tienes ${edad} año${edad === 1 ? '' : 's'}. Debes ser mayor de 18 años para acceder al portal.`;
    ok.style.display = 'none';
  } else {
    ok.style.display = 'flex';
    document.getElementById('ageOkMsg').textContent =
      `Edad verificada: ${edad} años. Puedes continuar.`;
    alert.style.display = 'none';
  }
}

function ocultarAlertas() {
  document.getElementById('ageAlert').style.display = 'none';
  document.getElementById('ageOk').style.display    = 'none';
}

// ===== VALIDACIÓN PRINCIPAL =====
function validar() {
  let ok = true;

  // Limpiar errores
  ['nombre','dni','telefono','edad','fecha'].forEach(id => {
    const el = document.getElementById('err-' + id);
    if (el) el.textContent = '';
  });
  ['nombre','dni','telefono','edad','fechaNac'].forEach(id => {
    const el = document.getElementById(id);
    if (el) { el.classList.remove('error','ok'); }
  });

  const nombre    = document.getElementById('nombre').value.trim();
  const dni       = document.getElementById('dni').value.trim();
  const telefono  = document.getElementById('telefono').value.trim();
  const edadVal   = document.getElementById('edad').value.trim();
  const fecha     = document.getElementById('fechaNac').value;

  // Nombre
  if (!nombre) {
    setError('nombre', 'err-nombre', 'El nombre es obligatorio.');
    ok = false;
  } else if (nombre.length < 3) {
    setError('nombre', 'err-nombre', 'El nombre debe tener al menos 3 caracteres.');
    ok = false;
  } else {
    setOk('nombre');
  }

  // DNI
  if (!dni) {
    setError('dni', 'err-dni', 'El DNI es obligatorio.');
    ok = false;
  } else if (!/^\d{8}$/.test(dni)) {
    setError('dni', 'err-dni', 'El DNI debe tener exactamente 8 dígitos.');
    ok = false;
  } else {
    setOk('dni');
  }

  // Teléfono
  if (!telefono) {
    setError('telefono', 'err-telefono', 'El número de teléfono es obligatorio.');
    ok = false;
  } else if (!/^[0-9+\s]{7,12}$/.test(telefono)) {
    setError('telefono', 'err-telefono', 'Ingresa un número de teléfono válido.');
    ok = false;
  } else {
    setOk('telefono');
  }

  // Fecha de nacimiento
  if (!fecha) {
    setError('fechaNac', 'err-fecha', 'La fecha de nacimiento es obligatoria.');
    ok = false;
  }

  // Edad
  const edad = parseInt(edadVal);
  if (!edadVal || isNaN(edad)) {
    setError('edad', 'err-edad', 'Ingresa tu edad.');
    ok = false;
  } else if (edad < 18) {
    setError('edad', 'err-edad', `Debes tener 18 años o más. Tienes ${edad}.`);
    document.getElementById('ageAlert').style.display = 'flex';
    document.getElementById('ageMsg').textContent =
      `Acceso denegado. Tienes ${edad} año${edad===1?'':'s'} y debes ser mayor de edad.`;
    document.getElementById('ageOk').style.display = 'none';
    ok = false;
  } else {
    setOk('edad');
  }

  // Si todo ok → redirigir
  if (ok) {
    const nombre = document.getElementById('nombre').value.trim();
    alert(`✅ Bienvenido, ${nombre}!\nAcceso concedido al portal de clientes.`);
    // window.location.href = 'portal-cliente.html'; // descomenta para redirigir
  }
}

function setError(inputId, errId, msg) {
  const input = document.getElementById(inputId);
  const err   = document.getElementById(errId);
  if (input) { input.classList.add('error'); input.classList.remove('ok'); }
  if (err)   err.textContent = msg;
}

function setOk(inputId) {
  const input = document.getElementById(inputId);
  if (input) { input.classList.add('ok'); input.classList.remove('error'); }
}

// Enter para enviar
document.addEventListener('keydown', e => { if (e.key === 'Enter') validar(); });