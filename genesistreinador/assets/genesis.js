/* Gênesis Treinador: movimento sóbrio, cartões que abrem, "como funciona" e rodapé. Sem dados externos. */
(function () {
  'use strict';
  var RM = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  var nav = navigator, fraco = RM || (nav.connection && nav.connection.saveData) || (nav.deviceMemory && nav.deviceMemory <= 2) || (nav.hardwareConcurrency && nav.hardwareConcurrency <= 4);
  if (fraco) document.documentElement.classList.add('lite');
  var C = window.SITE || {};
  function el(tag, cls, txt) { var e = document.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; }
  function ready(fn) { if (document.querySelector('.hero')) fn(); else addEventListener('DOMContentLoaded', function () { setTimeout(fn, 0); }); }

  ready(function () {
    var hero = document.querySelector('.hero');
    if (!hero) return;

    /* 1) título do topo: palavra por palavra */
    var h1 = hero.querySelector('h1');
    if (h1 && !h1.dataset.gen) {
      h1.dataset.gen = '1'; h1.setAttribute('aria-label', h1.textContent);
      var n = 0;
      (function split(node) {
        Array.prototype.slice.call(node.childNodes).forEach(function (c) {
          if (c.nodeType === 3) {
            var f = document.createDocumentFragment();
            c.textContent.split(/([ \t\n]+)/).forEach(function (p) {
              if (!p) return;
              if (/^[ \t\n]+$/.test(p)) { f.appendChild(document.createTextNode(' ')); return; }
              var s = el('span', 'gw', p); s.style.setProperty('--wi', n++); s.setAttribute('aria-hidden', 'true'); f.appendChild(s);
            });
            node.replaceChild(f, c);
          } else if (c.nodeType === 1) split(c);
        });
      })(h1);
    }

    /* 2) fundo discreto do topo */
    var tex = hero.querySelector('.tex') || hero;
    var bg = el('div', 'gen-bg'); bg.setAttribute('aria-hidden', 'true');
    ['gen-orb a', 'gen-orb b', 'gen-spot'].forEach(function (c) { bg.appendChild(el('div', c)); });
    var mk = el('div', 'gen-mark'), im = document.createElement('img'); im.src = 'fotos/logo.png'; im.alt = ''; im.decoding = 'async'; mk.appendChild(im); bg.appendChild(mk);
    tex.appendChild(bg); tex.style.display = 'block';
    var wrap = hero.querySelector('.wrap');
    /* foto do topo solta, em tela cheia (fora do .wrap, que tem parallax) */
    var hf = hero.querySelector('.hero-f');
    if (hf) { hero.insertBefore(hf, hero.firstChild); hero.classList.add('hero--full'); }

    /* credencial logo abaixo do topo (só o que o cliente informou) */
    if (!document.querySelector('.cred-bar')) {
      var cr = el('section', 'cred-bar'); cr.setAttribute('aria-label', 'Credenciais'); var ul = el('ul');
      ['CREF 021631-G/PE', 'Certificação CFSC e DX', 'Presencial, a domicílio e online', 'Caruaru • PE'].forEach(function (t) { ul.appendChild(el('li', null, t)); });
      cr.appendChild(ul); hero.insertAdjacentElement('afterend', cr);
    }

    /* 3) seção "Como funciona" (tirada do termo de comprometimento) */
    var planos = document.getElementById('planos');
    if (planos) {
      var sec = el('section', 'sec como'); sec.id = 'como'; sec.setAttribute('aria-labelledby', 'como-t');
      var w = el('div', 'wrap'), sh = el('div', 'sh'), rv = el('div', 'rv');
      rv.appendChild(el('span', 'kick', 'Passo a passo'));
      var h2 = el('h2', 'dp'); h2.id = 'como-t'; h2.appendChild(document.createTextNode('Como ')); var em = el('em', 'ac', 'funciona'); h2.appendChild(em); rv.appendChild(h2);
      sh.appendChild(rv); w.appendChild(sh);
      var passos = el('ol', 'tl rv');
      [['01', 'Avaliação e plano', 'Um planejamento individual, feito de acordo com as suas necessidades, limitações e objetivos.'],
       ['02', 'Treino', 'Sessões presenciais, a domicílio ou online, com acompanhamento de perto.'],
       ['03', 'Aplicativo', 'Você acompanha os treinos e consulta as orientações prescritas direto no aplicativo.'],
       ['04', 'Evolução', 'Avaliação a cada três meses pra acompanhar o resultado e ajustar o treinamento.']].forEach(function (p, i) {
        var d = el('li', 'tl-i'); d.style.setProperty('--k', i);
        d.appendChild(el('span', 'tl-n', p[0])); var bx = el('div', 'tl-b'); bx.appendChild(el('h3', 'dp', p[1])); bx.appendChild(el('p', null, p[2])); d.appendChild(bx);
        passos.appendChild(d);
      });
      w.appendChild(passos); sec.appendChild(w);
      planos.insertAdjacentElement('afterend', sec);
      document.querySelectorAll('.nav a[href="#planos"], #mnav a[href="#planos"]').forEach(function (a) { var l = a.cloneNode(false); l.href = '#como'; l.textContent = 'Como funciona'; a.insertAdjacentElement('afterend', l); });
    }

    /* 4) cascata alternando os lados */
    var mob = matchMedia('(max-width:760px)').matches, dx = mob ? 22 : 40, grupos = new Map();
    document.querySelectorAll('.rv').forEach(function (e) { var p = e.parentElement; if (!grupos.has(p)) grupos.set(p, []); grupos.get(p).push(e); });
    grupos.forEach(function (arr) {
      if (arr.length > 1) arr.forEach(function (e, i) {
        e.style.setProperty('--d', (i * 90) + 'ms');
        if (!e.classList.contains('plan') && !e.closest('.plans')) e.style.setProperty('--dx', (i % 2 ? dx : -dx) + 'px');
      });
      else if (arr[0].querySelector('h2.dp')) arr[0].style.setProperty('--dx', (-dx * .6) + 'px');
    });
    /* observador próprio pros elementos que eu criei */
    if ('IntersectionObserver' in window && !RM) {
      var io = new IntersectionObserver(function (es) { es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }); }, { rootMargin: '-4% 0px -8% 0px' });
      document.querySelectorAll('.como .rv').forEach(function (e) { io.observe(e); });
    } else document.querySelectorAll('.como .rv').forEach(function (e) { e.classList.add('in'); });

    /* 4a) consultoria (aba Online): texto de abertura, fechamento, relatório postural e app de treinos */
    (function () {
      var tab = Array.prototype.slice.call(document.querySelectorAll('.tabs [role=tab]')).filter(function (b) { return /online/i.test(b.textContent); })[0];
      var grp = tab && document.getElementById(tab.getAttribute('aria-controls')); if (!grp || grp.querySelector('.cons-intro')) return;
      var pl = grp.querySelector('.plans'); if (!pl) return;
      var intro = el('div', 'cons-intro rv');
      intro.appendChild(el('p', null, 'Um acompanhamento para quem quer evoluir de verdade na performance, seja no treino, no esporte ou no dia a dia, e já cansou de fazer o básico sem ter resultados reais. Aqui o foco é te entregar mais qualidade de vida, melhor desempenho e reduzir o risco de lesões com um treino estruturado e estratégico.'));
      grp.insertBefore(intro, grp.firstChild);
      var fim = el('div', 'cons-fim rv');
      fim.appendChild(el('p', null, 'As 3 fases do treino são pensadas para a sua evolução e acontecem, em média, de 3 a 4 semanas, com ajuste conforme o seu progresso.'));
      grp.appendChild(fim);
      var media = el('div', 'cons-media'); grp.appendChild(media);

      /* relatório postural: uma imagem, o toque troca; miniaturas ao lado */
      var vistas = [['vista-anterior', 'Vista anterior'], ['vista-lateral', 'Vista lateral'], ['vista-posterior', 'Vista posterior']], cur = 0;
      var gal = el('figure', 'cons-gal rv');
      var cap = el('figcaption', 'cons-cap'); cap.appendChild(el('strong', null, 'Relatório postural')); cap.appendChild(el('span', null, 'Avaliação por fotos, com as três vistas do corpo.'));
      var stage = el('button', 'gal-stage'); stage.type = 'button'; stage.setAttribute('aria-label', 'Próxima vista do relatório');
      var th = el('div', 'gal-th'), nome = el('p', 'gal-n', vistas[0][1] + ' • 1 de 3'); 
      var imgs = [], ths = [];
      vistas.forEach(function (v, i) {
        var im = document.createElement('img'); im.src = 'img/relatorio/' + v[0] + '.webp'; im.width = 1000; im.height = 1250; im.decoding = 'async';
        im.alt = 'Relatório postural, ' + v[1].toLowerCase() + ' (nome e rosto ocultos)'; if (i === 0) im.className = 'on'; stage.appendChild(im); imgs.push(im);
        var tb = el('button', i === 0 ? 'on' : ''); tb.type = 'button'; tb.setAttribute('aria-label', v[1]); tb.setAttribute('aria-pressed', i === 0 ? 'true' : 'false');
        var ti = document.createElement('img'); ti.src = im.src; ti.alt = ''; ti.loading = 'lazy'; ti.decoding = 'async'; tb.appendChild(ti); th.appendChild(tb); ths.push(tb);
        tb.addEventListener('click', function () { ir(i); });
      });
      function ir(i) {
        cur = i; imgs.forEach(function (m, j) { m.classList.toggle('on', j === i); });
        ths.forEach(function (t, j) { t.classList.toggle('on', j === i); t.setAttribute('aria-pressed', j === i ? 'true' : 'false'); });
        nome.textContent = vistas[i][1] + ' • ' + (i + 1) + ' de ' + vistas.length;
      }
      /* troca sozinha (crossfade longo): só com a galeria na tela, pausa no toque/mouse, parada com "reduzir movimento" */
      var tm = null, vg = false, seg = false;
      function liga() { if (tm || RM || !vg || seg) return; tm = setInterval(function () { ir((cur + 1) % vistas.length); }, 4800); }
      function desliga() { if (tm) { clearInterval(tm); tm = null; } }
      var retoma = null;
      function pausa(ms) { seg = true; desliga(); clearTimeout(retoma); if (ms) retoma = setTimeout(function () { seg = false; liga(); }, ms); }
      stage.addEventListener('click', function () { ir((cur + 1) % vistas.length); pausa(7000); });
      th.addEventListener('click', function () { pausa(7000); });
      gal.addEventListener('mouseenter', function () { pausa(0); });
      gal.addEventListener('mouseleave', function () { seg = false; liga(); });
      gal.addEventListener('touchstart', function () { pausa(7000); }, { passive: true });
      if ('IntersectionObserver' in window && !RM) {
        new IntersectionObserver(function (es) { vg = es[0].isIntersecting; if (vg) liga(); else desliga(); }, { threshold: 0.4 }).observe(gal);
      }
      gal.appendChild(cap); gal.appendChild(stage); gal.appendChild(th); gal.appendChild(nome); media.appendChild(gal);

      /* aplicativo de treinos: vídeo curto em loop, sem som, pausa fora da tela e respeita "reduzir movimento" */
      var app = el('figure', 'cons-app rv');
      var cap2 = el('figcaption', 'cons-cap'); cap2.appendChild(el('strong', null, 'Aplicativo de treinos')); cap2.appendChild(el('span', null, 'Seus treinos e os vídeos de cada exercício, direto no celular.'));
      var fr = el('div', 'app-fr');
      var vd = document.createElement('video'); vd.muted = true; vd.loop = true; vd.playsInline = true; vd.setAttribute('playsinline', ''); vd.setAttribute('muted', ''); vd.preload = 'none';
      vd.poster = 'img/app/app-treino-poster.webp'; vd.setAttribute('aria-label', 'Gravação do aplicativo de treinos: lista de exercícios e vídeo de um exercício'); vd.disablePictureInPicture = true; vd.width = 300; vd.height = 626;
      [['img/app/app-treino.webm', 'video/webm'], ['img/app/app-treino.mp4', 'video/mp4']].forEach(function (f) { var so = document.createElement('source'); so.src = f[0]; so.type = f[1]; vd.appendChild(so); });
      var pp = el('button', 'app-pp'); pp.type = 'button';
      var parado = RM || (nav.connection && nav.connection.saveData) || false, vis = false;
      function rot() { pp.textContent = parado ? 'Reproduzir' : 'Pausar'; pp.setAttribute('aria-label', parado ? 'Reproduzir o vídeo do aplicativo' : 'Pausar o vídeo do aplicativo'); }
      function toca() { if (vis && !parado) { var r = vd.play(); if (r && r.catch) r.catch(function () { }); } else vd.pause(); }
      pp.addEventListener('click', function () { parado = !parado; rot(); toca(); });
      rot(); fr.appendChild(vd); fr.appendChild(pp); app.appendChild(cap2); app.appendChild(fr); media.appendChild(app);
      if ('IntersectionObserver' in window) new IntersectionObserver(function (es) { es.forEach(function (e) { vis = e.isIntersecting; toca(); }); }, { threshold: .35 }).observe(vd);
      [intro, fim, gal, app].forEach(function (e, i) { e.style.setProperty('--d', (i * 90) + 'ms'); e.classList.add('in'); });
    })();

    /* 4b) valores: toque/clique marca o plano escolhido (um por grupo), bem suave */
    document.querySelectorAll('.plans').forEach(function (pl) {
      var ps = Array.prototype.slice.call(pl.querySelectorAll('.plan'));
      ps.forEach(function (c) {
        c.addEventListener('click', function (e) {
          if (e.target.closest('a')) return;
          var on = !c.classList.contains('sel');
          ps.forEach(function (x) { x.classList.remove('sel'); });
          pl.classList.toggle('has-sel', on); if (on) c.classList.add('sel');
        });
      });
    });

    /* 5) cartões das áreas: no celular, toque abre um e fecha os outros */
    var cards = Array.prototype.slice.call(document.querySelectorAll('.svc .card'));
    if (cards.length) {
      var mq = matchMedia('(max-width:900px)');
      function aria() { cards.forEach(function (x) { x.setAttribute('aria-expanded', x.classList.contains('open') ? 'true' : 'false'); }); }
      if (mq.matches) cards[0].classList.add('open');
      cards.forEach(function (c) {
        var pp = c.querySelector('.svc-b p'); if (pp && !pp.firstElementChild) { var sp = el('span', null, pp.textContent); pp.textContent = ''; pp.appendChild(sp); }
        c.setAttribute('tabindex', '0'); c.setAttribute('role', 'button');
        c.addEventListener('click', function () { if (!mq.matches) return; var abre = !c.classList.contains('open'); cards.forEach(function (x) { x.classList.remove('open'); }); if (abre) c.classList.add('open'); aria(); });
        c.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); c.click(); } });
      });
      aria();
    }

    /* 6) botão pro termo na seção "Mais que uma aula" */
    var sobreTxt = document.querySelector('#sobre .difs');
    if (sobreTxt && !document.querySelector('.btn-termo')) {
      var b = el('button', 'btn b-gh btn-termo', 'Ler termo de comprometimento'); b.type = 'button'; b.setAttribute('data-reg', '1');
      sobreTxt.insertAdjacentElement('afterend', b);
    }

    /* 7) rodapé organizado */
    var ft = document.querySelector('footer.ft');
    if (ft) {
      var ig = String(C.instagram || '').replace(/^@/, ''), fone = String(C.whatsapp || '').replace(/\D/g, '');
      var svgIg = (ft.querySelector('.soc a[aria-label="Instagram"] svg') || {}).outerHTML, svgWa = (ft.querySelector('.soc a[aria-label="WhatsApp"] svg') || {}).outerHTML;
      var wr = el('div', 'wrap');
      var logo = document.createElement('img'); logo.src = 'fotos/logo.png'; logo.alt = ''; logo.className = 'g-logo'; wr.appendChild(logo);
      wr.appendChild(el('p', 'g-nome', C.nome)); wr.appendChild(el('p', 'g-loc', C.rodape));
      var bt = el('div', 'g-btns');
      if (ig) { var a = el('a', 'btn b-ac'); a.href = 'https://instagram.com/' + encodeURIComponent(ig); a.target = '_blank'; a.rel = 'noopener'; if (svgIg) a.insertAdjacentHTML('beforeend', svgIg); a.appendChild(el('span', null, '@' + ig)); bt.appendChild(a); }
      if (fone) { var a2 = el('a', 'btn b-gh'); a2.href = 'https://wa.me/' + fone + '?text=' + encodeURIComponent('Oi, Gênesis! Estou vendo o seu site e queria tirar uma dúvida.'); a2.target = '_blank'; a2.rel = 'noopener'; if (svgWa) a2.insertAdjacentHTML('beforeend', svgWa); a2.appendChild(el('span', null, 'Chamar no WhatsApp')); bt.appendChild(a2); }
      wr.appendChild(bt);
      var lk = el('div', 'g-links');
      [['#servicos', 'Áreas'], ['#planos', 'Valores'], ['#como', 'Como funciona'], ['#sobre', 'Sobre'], ['#formulario', 'Contato']].forEach(function (l) { if (document.querySelector(l[0])) { var x = el('a', null, l[1]); x.href = l[0]; lk.appendChild(x); } });
      var t = el('button', null, 'Termo de comprometimento'); t.type = 'button'; t.setAttribute('data-reg', '1'); lk.appendChild(t);
      wr.appendChild(lk);
      var sg = el('div', 'g-sig'); sg.appendChild(el('span', null, '© ' + new Date().getFullYear() + ' ' + (C.nome || '')));
      var sp = el('p', 'sig'); sp.appendChild(el('span', 'sig-t', 'Desenvolvido por'));
      var sa = el('a', 'sig-l'); sa.href = 'https://www.shtlab.com.br'; sa.target = '_blank'; sa.rel = 'noopener'; sa.setAttribute('aria-label', 'Desenvolvido por shtlab');
      var sm = el('span', 'sig-m'); sm.setAttribute('aria-hidden', 'true'); sa.appendChild(sm); sa.appendChild(el('span', 'sig-w', 'shtlab')); sp.appendChild(sa); sg.appendChild(sp);
      wr.appendChild(sg);
      ft.className = 'ft gft'; ft.replaceChildren(wr);
    }

    /* botão verde some quando o formulário ou o rodapé estão na tela (não cobre os botões) */
    var fab = document.querySelector('.fab');
    if (fab && 'IntersectionObserver' in window) {
      var vis = new Set();
      var fo = new IntersectionObserver(function (es) { es.forEach(function (e) { if (e.isIntersecting) vis.add(e.target); else vis.delete(e.target); }); fab.classList.toggle('fab-hide', vis.size > 0); });
      ['#formulario .form-w', 'footer.ft'].forEach(function (q) { var t = document.querySelector(q); if (t) fo.observe(t); });
    }

    /* animações contínuas param quando a seção sai da tela */
    if ('IntersectionObserver' in window) {
      var po = new IntersectionObserver(function (es) { es.forEach(function (e) { e.target.classList.toggle('pz', !e.isIntersecting); }); }, { rootMargin: '80px' });
      po.observe(hero); var sv = document.querySelector('.svc'); if (sv) po.observe(sv);
    }

    /* 8) luz que segue o mouse/dedo (o parallax da rolagem foi removido) */
    if (!fraco) {
      hero.addEventListener('pointermove', function (e) { var r = hero.getBoundingClientRect(); hero.style.setProperty('--mx', (e.clientX - r.left) + 'px'); hero.style.setProperty('--my', (e.clientY - r.top) + 'px'); }, { passive: true });
    }
  });
})();
