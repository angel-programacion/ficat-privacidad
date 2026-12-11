/* FICAT · páginas legales. Solo detalles de lectura: barra de avance, sección actual en el índice y botón para volver arriba.
   No guarda nada (ni cookies ni almacenamiento) y la página se lee igual sin este archivo. */
(function () {
  var raiz = document.documentElement;
  var boton = document.createElement('button');
  boton.type = 'button';
  boton.className = 'arriba';
  boton.setAttribute('aria-label', 'Volver arriba');
  boton.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m18 15-6-6-6 6"/></svg>';
  boton.addEventListener('click', function () { window.scrollTo({ top: 0 }); });
  document.body.appendChild(boton);

  var pendiente = false;
  function pintar() {
    pendiente = false;
    var alto = raiz.scrollHeight - window.innerHeight;
    var avance = alto > 0 ? Math.min(1, Math.max(0, window.scrollY / alto)) : 0;
    raiz.style.setProperty('--avance', avance.toFixed(4));
    boton.classList.toggle('ver', window.scrollY > 900);
  }
  window.addEventListener('scroll', function () {
    if (!pendiente) { pendiente = true; requestAnimationFrame(pintar); }
  }, { passive: true });
  window.addEventListener('resize', pintar);
  pintar();

  /* Sección actual en el índice (solo se ve en pantallas anchas) */
  var indice = document.querySelector('.indice');
  if (!indice || !('IntersectionObserver' in window)) return;
  var ligas = {};
  indice.querySelectorAll('a[href^="#"]').forEach(function (a) { ligas[a.getAttribute('href').slice(1)] = a; });
  var titulos = Array.prototype.filter.call(document.querySelectorAll('main h2[id]'), function (h) { return ligas[h.id]; });
  if (!titulos.length) return;
  var actual = null;
  function marcar(id) {
    if (id === actual) return;
    if (actual && ligas[actual]) { ligas[actual].classList.remove('on'); ligas[actual].removeAttribute('aria-current'); }
    actual = id;
    if (id && ligas[id]) { ligas[id].classList.add('on'); ligas[id].setAttribute('aria-current', 'location'); }
  }
  function revisar() {
    var limite = window.innerHeight * 0.3, elegido = null;
    for (var i = 0; i < titulos.length; i++) {
      if (titulos[i].getBoundingClientRect().top <= limite) elegido = titulos[i].id; else break;
    }
    marcar(elegido);
  }
  var obs = new IntersectionObserver(revisar, { rootMargin: '0px 0px -70% 0px' });
  titulos.forEach(function (h) { obs.observe(h); });
  window.addEventListener('scroll', function () { requestAnimationFrame(revisar); }, { passive: true });
  revisar();
})();
