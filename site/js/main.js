// Modelação Modelar — carrossel de trabalhos e foto ampliada.
(function () {
  'use strict';

  function initCarousel(root) {
    var track = root.querySelector('.trilho');
    var prev = root.querySelector('.seta-anterior');
    var next = root.querySelector('.seta-proxima');
    if (!track || !prev || !next) return;

    function step() {
      var item = track.querySelector('button');
      return item ? item.getBoundingClientRect().width + 16 : track.clientWidth;
    }
    function update() {
      var max = track.scrollWidth - track.clientWidth - 2;
      prev.disabled = track.scrollLeft <= 2;
      next.disabled = track.scrollLeft >= max;
    }
    prev.addEventListener('click', function () { track.scrollBy({ left: -step(), behavior: 'smooth' }); });
    next.addEventListener('click', function () { track.scrollBy({ left: step(), behavior: 'smooth' }); });
    track.addEventListener('scroll', update, { passive: true });
    window.addEventListener('resize', update);
    update();
  }

  function initLightbox() {
    var dialog = document.querySelector('dialog.ampliada');
    if (!dialog || typeof dialog.showModal !== 'function') return;
    var big = dialog.querySelector('img');

    document.querySelectorAll('[data-carrossel] .trilho button').forEach(function (btn) {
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

  document.querySelectorAll('[data-carrossel]').forEach(initCarousel);
  initLightbox();
})();
