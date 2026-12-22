// Modelação Modelar — carrossel de trabalhos e foto ampliada.
(function () {
  'use strict';

  var INTERVALO = 4000; // ms entre uma foto e outra

  function initCarrossel() {
    var raiz = document.querySelector('.carrossel');
    if (!raiz) return;
    var trilho = raiz.querySelector('.galeria');
    var slides = Array.prototype.slice.call(trilho.querySelectorAll('.slide'));
    var pontos = raiz.querySelector('.car-pontos');
    var quieto = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    var timer = null;
    var pausado = false;

    function passo() { return slides[1] ? slides[1].offsetLeft - slides[0].offsetLeft : trilho.clientWidth; }
    function atual() { return Math.round(trilho.scrollLeft / passo()); }
    function fim() { return trilho.scrollLeft + trilho.clientWidth >= trilho.scrollWidth - 4; }
    function ir(i) {
      var max = slides.length - 1;
      if (i < 0) i = max;
      if (i > max) i = 0;
      trilho.scrollTo({ left: slides[i].offsetLeft - slides[0].offsetLeft, behavior: quieto ? 'auto' : 'smooth' });
    }
    function proxima() { if (fim()) ir(0); else ir(atual() + 1); }
    function anterior() { if (trilho.scrollLeft <= 4) ir(slides.length - 1); else ir(atual() - 1); }

    slides.forEach(function (_, i) {
      var b = document.createElement('button');
      b.type = 'button';
      b.tabIndex = -1;
      b.addEventListener('click', function () { ir(i); reiniciar(); });
      pontos.appendChild(b);
    });
    var bolinhas = pontos.querySelectorAll('button');
    function marcar() {
      var a = fim() ? slides.length - 1 : atual();
      bolinhas.forEach(function (b, i) { b.classList.toggle('ativo', i === a); });
    }
    trilho.addEventListener('scroll', function () { window.requestAnimationFrame(marcar); }, { passive: true });
    marcar();

    function parar() { clearInterval(timer); timer = null; }
    function iniciar() { if (!quieto && !pausado && !timer) timer = setInterval(proxima, INTERVALO); }
    function reiniciar() { parar(); iniciar(); }

    raiz.querySelector('.car-prox').addEventListener('click', function () { proxima(); reiniciar(); });
    raiz.querySelector('.car-ant').addEventListener('click', function () { anterior(); reiniciar(); });
    trilho.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowRight') { e.preventDefault(); proxima(); reiniciar(); }
      if (e.key === 'ArrowLeft') { e.preventDefault(); anterior(); reiniciar(); }
    });

    // Pausa enquanto a pessoa está olhando ou mexendo.
    raiz.addEventListener('mouseenter', function () { pausado = true; parar(); });
    raiz.addEventListener('mouseleave', function () { pausado = false; iniciar(); });
    raiz.addEventListener('focusin', function () { pausado = true; parar(); });
    raiz.addEventListener('focusout', function () { pausado = false; iniciar(); });
    trilho.addEventListener('touchstart', function () { reiniciar(); }, { passive: true });
    document.addEventListener('visibilitychange', function () { if (document.hidden) parar(); else iniciar(); });

    // Só começa a rodar quando a galeria aparece na tela.
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(function (ents) {
        if (ents[0].isIntersecting) iniciar(); else parar();
      }, { threshold: 0.3 }).observe(raiz);
    } else {
      iniciar();
    }
    raiz.dataset.pronto = '1';
  }

  function initLightbox() {
    var dialog = document.querySelector('dialog.ampliada');
    if (!dialog || typeof dialog.showModal !== 'function') return;
    var big = dialog.querySelector('img');

    document.querySelectorAll('.galeria button').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var img = btn.querySelector('img');
        big.src = img.getAttribute('src');
        big.alt = img.alt;
        dialog.showModal();
      });
    });
    dialog.querySelector('.fechar').addEventListener('click', function () { dialog.close(); });
    // Clicar fora da foto fecha.
    dialog.addEventListener('click', function (e) { if (e.target === dialog) dialog.close(); });
  }

  initCarrossel();
  initLightbox();
})();
