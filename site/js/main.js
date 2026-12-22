// Modelação Modelar — carrossel de trabalhos (automático) e foto ampliada.
(function () {
  'use strict';

  var SEGUNDOS_POR_FOTO = 4; // velocidade do carrossel

  // Carrossel que passa sozinho, sem parar: duplica as fotos para a volta ser contínua.
  function initCarrossel() {
    var trilho = document.querySelector('.carrossel .galeria');
    if (!trilho) return;
    var slides = Array.prototype.slice.call(trilho.querySelectorAll('.slide'));
    slides.forEach(function (s) {
      var c = s.cloneNode(true);
      c.setAttribute('aria-hidden', 'true');
      c.querySelector('button').tabIndex = -1;
      c.querySelector('img').loading = 'lazy';
      trilho.appendChild(c);
    });
    trilho.style.setProperty('--duracao', (slides.length * SEGUNDOS_POR_FOTO) + 's');
    trilho.closest('.carrossel').dataset.pronto = '1';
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

  // Ícone flutuante do WhatsApp: abre a escolha entre os dois números.
  function initWhatsapp() {
    var botao = document.querySelector('.whatsapp-flutuante');
    var menu = document.getElementById('wa-menu');
    if (!botao || !menu) return;
    function fechar() { menu.hidden = true; botao.setAttribute('aria-expanded', 'false'); }
    botao.addEventListener('click', function (e) {
      e.preventDefault();
      var abrir = menu.hidden;
      menu.hidden = !abrir;
      botao.setAttribute('aria-expanded', String(abrir));
      if (abrir) menu.querySelector('a').focus();
    });
    document.addEventListener('click', function (e) { if (!menu.hidden && !e.target.closest('.wa-flutuante')) fechar(); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && !menu.hidden) { fechar(); botao.focus(); } });
  }

  initCarrossel();
  initLightbox();
  initWhatsapp();
})();
