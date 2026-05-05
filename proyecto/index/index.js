// ===== DROPDOWN =====
function toggleDropdown() {
  const menu = document.getElementById('dropdownMenu');
  const btn  = document.getElementById('btnToggle');
  menu.classList.toggle('open');
  btn.classList.toggle('active');
}
document.addEventListener('click', (e) => {
  const wrap = document.querySelector('.login-dropdown-wrap');
  if (wrap && !wrap.contains(e.target)) {
    document.getElementById('dropdownMenu').classList.remove('open');
    document.getElementById('btnToggle').classList.remove('active');
  }
});

// ===== CARRUSEL =====
const slides = document.querySelectorAll('.slide');
const dotsEl = document.getElementById('dots');
let current = 0, timer;

slides.forEach((_, i) => {
  const d = document.createElement('div');
  d.classList.add('dot');
  if (i === 0) d.classList.add('active');
  d.onclick = () => { clearInterval(timer); irA(i); iniciarAuto(); };
  dotsEl.appendChild(d);
});

function irA(idx) {
  slides[current].classList.remove('active');
  slides[current].classList.add('exit');
  setTimeout(() => slides[current].classList.remove('exit'), 800);
  dotsEl.children[current].classList.remove('active');
  current = (idx + slides.length) % slides.length;
  slides[current].classList.add('active');
  dotsEl.children[current].classList.add('active');
}

function moverCarrusel(dir) {
  clearInterval(timer);
  irA(current + dir);
  iniciarAuto();
}

function iniciarAuto() {
  timer = setInterval(() => irA(current + 1), 4500);
}

iniciarAuto();