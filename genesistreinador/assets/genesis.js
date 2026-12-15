/* Gênesis Treinador: movimento extra (cascata, neon, contador, parallax). Sem dados externos. */
(function () {
  'use strict';
  var RM = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  var reduzido = RM;
  function ready(fn) { if (document.querySelector('.hero')) fn(); else addEventListener('DOMContentLoaded', function () { setTimeout(fn, 0); }); }
  function el(tag, cls, html) { var e = document.createElement(tag); if (cls) e.className = cls; if (html) e.innerHTML = html; return e; }

  ready(function () {
    var hero = document.querySelector('.hero');
    if (!hero) return;

    /* 1) título do topo: palavra por palavra em cascata */
    var h1 = hero.querySelector('h1');
    if (h1 && !h1.dataset.gen) {
      h1.dataset.gen = '1';
      h1.setAttribute('aria-label', h1.textContent);
      var n = 0;
      (function split(node) {
        Array.prototype.slice.call(node.childNodes).forEach(function (c) {
          if (c.nodeType === 3) {
            var frag = document.createDocumentFragment();
            c.textContent.split(/([ \t\n]+)/).forEach(function (p) {
              if (!p) return;
              if (/^[ \t\n]+$/.test(p)) { frag.appendChild(document.createTextNode(' ')); return; }
              var s = el('span', 'gw'); s.textContent = p; s.style.setProperty('--wi', n++); s.setAttribute('aria-hidden', 'true'); frag.appendChild(s);
            });
            node.replaceChild(frag, c);
          } else if (c.nodeType === 1) split(c);
        });
      })(h1);
    }

    /* 2) fundo animado do topo */
    var tex = hero.querySelector('.tex') || hero;
    var bg = el('div', 'gen-bg');
    bg.setAttribute('aria-hidden', 'true');
    bg.innerHTML = '<div class="gen-orb a"></div><div class="gen-orb b"></div><div class="gen-spot"></div><div class="gen-scan"></div>' +
      '<div class="gen-mark"><i></i><i></i><i></i><img src="fotos/logo.png" alt="" decoding="async"></div>';
    tex.appendChild(bg);
    tex.style.display = 'block';
    var mark = bg.querySelector('.gen-mark'), wrap = hero.querySelector('.wrap');

    /* 3) faixas correndo em sentidos opostos */
    var palavras = ['Performance esportiva', 'Reabilitação', 'Qualidade de vida', 'CFSC e DX', 'Presencial • a domicílio • online'];
    function linha(rev) {
      var s = '';
      for (var k = 0; k < 2; k++) palavras.forEach(function (p) { s += p.toUpperCase() + ' <b>✦</b> '; });
      var spans = '<span>' + s + '</span>';
      var r = el('div', 'gen-row' + (rev ? ' rev' : ''));
      r.innerHTML = spans + spans;
      return r;
    }
    var band = el('section', 'gen-band');
    band.setAttribute('aria-hidden', 'true');
    band.appendChild(linha(false)); band.appendChild(linha(true));
    hero.insertAdjacentElement('afterend', band);

    /* 4) cascata alternando os lados */
    var grupos = new Map();
    document.querySelectorAll('.rv').forEach(function (e) {
      var p = e.parentElement; if (!grupos.has(p)) grupos.set(p, []); grupos.get(p).push(e);
    });
    var mob = matchMedia('(max-width:760px)').matches, dx = mob ? 26 : 46;
    grupos.forEach(function (arr, p) {
      if (arr.length > 1) {
        arr.forEach(function (e, i) {
          e.style.setProperty('--d', (i * 90) + 'ms');
          if (!e.classList.contains('plan')) e.style.setProperty('--dx', (i % 2 ? dx : -dx) + 'px');
        });
      } else {
        var e = arr[0];
        if (e.classList.contains('dp') || e.classList.contains('kick')) e.style.setProperty('--dx', (-dx * .6) + 'px');
      }
    });

    /* 5) preços sobem contando quando o cartão aparece */
    function conta(v) {
      var alvo = v.dataset.alvo;
      if (!alvo) { alvo = v.textContent; v.dataset.alvo = alvo; }
      var num = parseFloat(alvo.replace(/\./g, '').replace(',', '.'));
      if (isNaN(num) || reduzido) return;
      var t0 = performance.now(), dur = 900;
      (function passo(t) {
        var k = Math.min(1, (t - t0) / dur), e = 1 - Math.pow(1 - k, 3);
        v.textContent = (num * e).toFixed(2).replace('.', ',');
        if (k < 1) requestAnimationFrame(passo); else v.textContent = alvo;
      })(t0);
    }
    if ('IntersectionObserver' in window && !reduzido) {
      var io = new IntersectionObserver(function (es) {
        es.forEach(function (e) {
          var v = e.target.querySelector('.price .val');
          if (v) { if (e.isIntersecting) conta(v); else if (v.dataset.alvo) v.textContent = v.dataset.alvo; }
        });
      }, { threshold: .35 });
      document.querySelectorAll('.plan').forEach(function (p) { io.observe(p); });
    }

    /* 6) parallax e luz que segue o mouse/dedo */
    if (!reduzido) {
      var ticking = false;
      function frame() {
        ticking = false;
        var y = Math.min(scrollY, innerHeight * 1.2);
        if (wrap) { wrap.style.transform = 'translateY(' + (y * .18) + 'px)'; wrap.style.opacity = String(Math.max(0, 1 - y / (innerHeight * .9))); }
        if (mark) mark.style.transform = 'translate(-50%,calc(-50% + ' + (y * .28) + 'px)) scale(' + (1 + y / 2600) + ')';
      }
      addEventListener('scroll', function () { if (!ticking) { ticking = true; requestAnimationFrame(frame); } }, { passive: true });
      frame();
      function move(e) {
        var r = hero.getBoundingClientRect(), t = e.touches ? e.touches[0] : e;
        hero.style.setProperty('--mx', (t.clientX - r.left) + 'px'); hero.style.setProperty('--my', (t.clientY - r.top) + 'px');
      }
      hero.addEventListener('pointermove', move, { passive: true });
      hero.addEventListener('touchmove', move, { passive: true });
    }
  });
})();
