// ===== RELOJ Y FECHA EN TIEMPO REAL =====
function actualizarHora() {
  const ahora = new Date();
  const hora  = ahora.toLocaleTimeString('es-PE', { hour: '2-digit', minute: '2-digit' });
  const fecha = ahora.toLocaleDateString('es-PE', { day: '2-digit', month: '2-digit' });

  const horaEl  = document.getElementById('hora');
  const fechaEl = document.getElementById('fecha');
  if (horaEl)  horaEl.textContent  = hora;
  if (fechaEl) fechaEl.textContent = fecha;
}
actualizarHora();
setInterval(actualizarHora, 1000);

// ===== FRASES MOTIVACIONALES =====
const frases = [
  { texto: "El éxito es la suma de pequeños esfuerzos repetidos día tras día.", autor: "Robert Collier" },
  { texto: "La tecnología es mejor cuando une a las personas.", autor: "Matt Mullenweg" },
  { texto: "No pares cuando estés cansado. Para cuando hayas terminado.", autor: "Anónimo" },
  { texto: "La excelencia no es un acto, es un hábito.", autor: "Aristóteles" },
  { texto: "Cada problema tiene una solución. Solo hay que encontrarla.", autor: "Anónimo" },
  { texto: "El trabajo en equipo hace que el sueño funcione.", autor: "John Maxwell" },
  { texto: "Un experto es alguien que ha cometido todos los errores posibles en un campo.", autor: "Niels Bohr" },
];

const frase = frases[Math.floor(Math.random() * frases.length)];
const qText   = document.getElementById('quoteText');
const qAuthor = document.getElementById('quoteAuthor');
if (qText)   qText.textContent   = frase.texto;
if (qAuthor) qAuthor.textContent = `— ${frase.autor}`;

// ===== MOSTRAR / OCULTAR CONTRASEÑA =====
function togglePass() {
  const input = document.getElementById('password');
  input.type = input.type === 'password' ? 'text' : 'password';
}

// ===== REDIRECCIÓN SEGÚN ÁREA =====
const mapaRedireccion = {
  trabajador:    './trabajador/inicio/inicio.html',
  administrador: './admin/inicio/inicio.html',
  editor:        '../log_trabajador/editor/edit.html'
};

// ===== VALIDACIÓN Y LOGIN =====
async function validar() {
  let ok = true;

  // Limpiar errores anteriores
  ['usuario', 'password', 'area'].forEach(id => {
    const input = document.getElementById(id);
    const err   = document.getElementById('err-' + id);
    if (input) input.classList.remove('error', 'ok');
    if (err)   err.textContent = '';
  });

  const gmail    = document.getElementById('usuario').value.trim();
  const password = document.getElementById('password').value.trim();
  const area     = document.getElementById('area').value;

  // ── Validaciones de formato ──
  if (!gmail) {
    setError('usuario', 'err-usuario', 'El gmail es obligatorio.');
    ok = false;
  } else if (!gmail.includes('@')) {
    setError('usuario', 'err-usuario', 'Ingresa un gmail válido.');
    ok = false;
  } else {
    setOk('usuario');
  }

  if (!password) {
    setError('password', 'err-password', 'La contraseña es obligatoria.');
    ok = false;
  } else if (password.length < 6) {
    setError('password', 'err-password', 'La contraseña debe tener al menos 6 caracteres.');
    ok = false;
  } else {
    setOk('password');
  }

  if (!area) {
    setError('area', 'err-area', 'Selecciona tu área de trabajo.');
    ok = false;
  } else {
    setOk('area');
  }

  if (!ok) return; // si hay error de formato, no consultar al servidor

  // ── Consultar al servidor ──
  const btn = document.querySelector('.btn-ingresar');
  btn.textContent = 'Verificando...';
  btn.disabled = true;

  try {
    const respuesta = await fetch('http://localhost:3000/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ gmail, password, area })
    });

    const datos = await respuesta.json();

    if (!datos.ok) {
      // Error del servidor: mostrar mensaje debajo del campo más relevante
      if (respuesta.status === 401) {
        // Gmail o contraseña incorrectos
        setError('usuario',  'err-usuario',  datos.mensaje);
        setError('password', 'err-password', datos.mensaje);
      } else if (respuesta.status === 403) {
        // Rol no coincide
        setError('area', 'err-area', datos.mensaje);
      } else {
        setError('area', 'err-area', datos.mensaje);
      }
  // Dentro de tu funcion validar() en log.js, cuando el login es exitoso:
} else {
    // ESTO ES LO QUE FALTA:
    localStorage.setItem('trabajadorId', datos.usuario.ID); 
    localStorage.setItem('nombreUsuario', datos.usuario.NOMBRES);

    // Luego haces la redirección
    const destino = mapaRedireccion[area];
    window.location.href = destino;
}
  } catch (error) {
    // El servidor no está corriendo o hay error de red
    setError('area', 'err-area', '⚠️ No se pudo conectar al servidor. ¿Está corriendo server.js?');
    console.error('Error de conexión:', error);
  } finally {
    btn.textContent = 'Ingresar al Sistema';
    btn.disabled = false;
  }
}

// ── Helpers ──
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