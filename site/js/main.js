// Modelação Modelar — foto ampliada da galeria.
(function () {
  'use strict';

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

  initLightbox();
})();
