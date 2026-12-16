/* =====================================================================
   shtlab • site modelo • motor.js
   Monta o site inteiro a partir do bloco SITE (topo do index.html).
   Não precisa mexer aqui pra montar cliente novo.
   Segurança: nenhum texto do bloco vira HTML (tudo entra como texto).
   ===================================================================== */
(function () {
  'use strict';
  var C = window.SITE;
  var root = document.documentElement;
  if (!C) return;
  root.classList.add('js');

  var RM = matchMedia('(prefers-reduced-motion: reduce)').matches;
  var FINE = matchMedia('(hover: hover) and (pointer: fine)').matches;
  var problemas = [];

  /* ---------- utilitários ---------- */
  function $(s, c) { return (c || document).querySelector(s); }
  function $$(s, c) { return Array.prototype.slice.call((c || document).querySelectorAll(s)); }
  function vazio(v) { return v == null || (typeof v === 'string' && !v.trim()) || (Array.isArray(v) && !v.length); }
  function arr(v) { return Array.isArray(v) ? v : []; }
  /* h('div.classe', {atributos}, filhos...) — filhos string entram como TEXTO */
  function h(tag, at) {
    var p = tag.split('.'), el = document.createElement(p[0] || 'div');
    if (p.length > 1) el.className = p.slice(1).join(' ');
    if (at) for (var k in at) {
      if (at[k] == null || at[k] === false) continue;
      if (k === 'text') el.textContent = at[k];
      else if (k === 'on') for (var ev in at.on) el.addEventListener(ev, at.on[ev]);
      else el.setAttribute(k, at[k] === true ? '' : at[k]);
    }
    for (var i = 2; i < arguments.length; i++) add(el, arguments[i]);
    return el;
  }
  function add(el, c) {
    if (c == null || c === false) return;
    if (Array.isArray(c)) { c.forEach(function (x) { add(el, x); }); return; }
    el.appendChild(typeof c === 'string' || typeof c === 'number' ? document.createTextNode(String(c)) : c);
  }
  /* *palavra* = destaque na cor do cliente (seguro: só texto) */
  function rico(t) {
    var f = document.createDocumentFragment();
    String(t || '').split(/(\*[^*]+\*)/).forEach(function (s) {
      if (/^\*[^*]+\*$/.test(s)) f.appendChild(h('em.ac', { text: s.slice(1, -1) }));
      else if (s) f.appendChild(document.createTextNode(s));
    });
    return f;
  }
  function paras(t, cls) { return String(t || '').split(/\n+/).filter(function (x) { return x.trim(); }).map(function (x) { return h('p' + (cls ? '.' + cls : ''), null, rico(x)); }); }
  var ICO = {
    ar: '<path d="M4 12h15M13 6l6 6-6 6"/>', bk: '<path d="M20 12H5M11 6l-6 6 6 6"/>', ck: '<path d="M20 6 9 17l-5-5"/>',
    x: '<path d="M6 6l12 12M18 6 6 18"/>', pl: '<path d="M12 5v14M5 12h14"/>',
    ig: '<rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4"/><circle cx="17.5" cy="6.5" r="1" fill="currentColor" stroke="none"/>',
    pin: '<path d="M12 21s-7-6.2-7-11.5a7 7 0 0 1 14 0C19 14.8 12 21 12 21z"/><circle cx="12" cy="9.5" r="2.5"/>',
    wa: null
  };
  var WA_PATH = 'M12.04 2a9.9 9.9 0 0 0-8.5 14.98L2 22l5.17-1.5A9.93 9.93 0 1 0 12.04 2zm0 18.13c-1.5 0-2.97-.4-4.25-1.17l-.3-.18-3.07.89.9-2.99-.2-.31a8.2 8.2 0 1 1 6.92 3.76zm4.5-6.14c-.25-.12-1.46-.72-1.69-.8-.23-.08-.39-.12-.55.12-.17.25-.64.8-.78.96-.14.17-.29.19-.54.06-.25-.12-1.04-.38-1.98-1.22-.73-.65-1.22-1.46-1.37-1.7-.14-.25-.01-.38.11-.5.11-.11.25-.29.37-.43.12-.15.16-.25.25-.41.08-.17.04-.31-.02-.44-.06-.12-.55-1.33-.76-1.82-.2-.48-.4-.41-.55-.42h-.47c-.17 0-.43.06-.66.31-.23.25-.86.85-.86 2.06 0 1.22.89 2.4 1.01 2.56.12.17 1.75 2.67 4.24 3.74.59.26 1.05.41 1.41.52.6.19 1.14.16 1.56.1.48-.07 1.46-.6 1.67-1.18.2-.58.2-1.08.14-1.18-.06-.1-.22-.17-.47-.29z';
  function ico(n, cls) {
    var s = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    s.setAttribute('viewBox', '0 0 24 24'); s.setAttribute('aria-hidden', 'true');
    if (cls) s.setAttribute('class', cls);
    if (n === 'wa') { s.setAttribute('fill', 'currentColor'); var p = document.createElementNS(s.namespaceURI, 'path'); p.setAttribute('d', WA_PATH); s.appendChild(p); }
    else { s.setAttribute('fill', 'none'); s.setAttribute('stroke', 'currentColor'); s.setAttribute('stroke-width', '2.2'); s.setAttribute('stroke-linecap', 'round'); s.setAttribute('stroke-linejoin', 'round'); s.innerHTML = ICO[n]; }
    return s;
  }
  function foto(src, alt, extra) {
    if (vazio(src)) return null;
    var i = h('img', Object.assign({ src: src, alt: alt || '', loading: 'lazy', decoding: 'async' }, extra || {}));
    /* versões menores das fotos de IA (nome-540 / nome-800): o aparelho baixa só o tamanho que precisa */
    if (/^img\/ia\/[^?#]+\.webp$/.test(src) && !/-(540|800)\.webp$/.test(src)) {
      i.setAttribute('srcset', src.replace(/\.webp$/, '-540.webp') + ' 540w, ' + src.replace(/\.webp$/, '-800.webp') + ' 800w, ' + src + ' 1080w');
      if (!i.getAttribute('sizes')) i.setAttribute('sizes', '(max-width:900px) 100vw, 45vw');
    }
    i.addEventListener('error', function () {
      var box = i.parentElement;
      if (/^img\/ia\//.test(src)) { /* espaço reservado pras imagens de IA que ainda vão chegar */
        var ph = h('div.ph', { 'aria-hidden': 'true' }, h('span.ph-t', { text: alt || 'Imagem' }), h('span.ph-s', { text: 'imagem em breve' }), h('code', { text: src }));
        i.replaceWith(ph); return;
      }
      problemas.push('Foto não encontrada: <code>' + esc(src) + '</code> (confere o nome e a pasta fotos/)');
      i.remove(); if (box && !box.children.length) box.classList.add('sem'); mostraRascunho();
    });
    return i;
  }
  function esc(s) { return String(s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }

  /* ---------- WhatsApp ---------- */
  var FONE = String(C.whatsapp || '').replace(/\D/g, '');
  function wa(msg) { return 'https://wa.me/' + FONE + '?text=' + encodeURIComponent(msg || C.mensagemWhatsApp || ''); }
  function waBtn(cls, txt, msg) { return h('a.' + cls, { href: wa(msg), target: '_blank', rel: 'noopener' }, ico('wa'), txt ? h('span', { text: txt }) : null); }

  /* =====================================================================
     1) IDENTIDADE: estilo, cores, cantos, contraste automático
     ===================================================================== */
  var ESTILOS = {
    impacto:   { tema: 'escuro', cantos: 'suaves',   hero: 'lado' },
    editorial: { tema: 'claro',  cantos: 'redondos', hero: 'centro', fundo: '#f5efe6' },
    tecnico:   { tema: 'escuro', cantos: 'retos',    hero: 'lado' },
    classico:  { tema: 'claro',  cantos: 'suaves',   hero: 'fundo', fundo: '#fbfaf7' }
  };
  var V = C.visual || {};
  var est = ESTILOS[V.estilo] ? V.estilo : 'impacto';
  var base = ESTILOS[est];
  var tema = V.tema === 'claro' || V.tema === 'escuro' ? V.tema : base.tema;
  var cantos = /^(retos|suaves|redondos)$/.test(V.cantos) ? V.cantos : base.cantos;
  root.classList.add('est-' + est, 'cant-' + cantos, 'tema-' + tema);

  function hex(c) {
    c = String(c || '').trim().replace('#', '');
    if (c.length === 3) c = c.replace(/./g, '$&$&');
    return /^[0-9a-f]{6}$/i.test(c) ? [parseInt(c.slice(0, 2), 16), parseInt(c.slice(2, 4), 16), parseInt(c.slice(4, 6), 16)] : null;
  }
  function toHex(r) { return '#' + r.map(function (x) { return ('0' + Math.round(Math.max(0, Math.min(255, x))).toString(16)).slice(-2); }).join(''); }
  function lum(r) { var a = r.map(function (v) { v /= 255; return v <= .03928 ? v / 12.92 : Math.pow((v + .055) / 1.055, 2.4); }); return .2126 * a[0] + .7152 * a[1] + .0722 * a[2]; }
  function contraste(a, b) { var x = lum(a), y = lum(b); return (Math.max(x, y) + .05) / (Math.min(x, y) + .05); }
  function mix(a, b, t) { return [0, 1, 2].map(function (i) { return a[i] + (b[i] - a[i]) * t; }); }

  var acc = hex(V.corDestaque);
  if (!acc) { acc = [163, 230, 53]; problemas.push('Falta a <code>corDestaque</code> do cliente (ex: "#E11D48"). Usando lima provisório.'); }
  var bg = hex(V.corFundo) || hex(base.fundo) || (tema === 'escuro' ? [11, 11, 13] : [255, 255, 255]);
  var escuro = lum(bg) < .2;
  var tx = escuro ? [244, 244, 245] : [23, 23, 26];
  var s1 = escuro ? mix(bg, [255, 255, 255], .05) : mix(bg, [255, 255, 255], .65);
  var s2 = escuro ? mix(bg, [255, 255, 255], .09) : mix(bg, [0, 0, 0], .045);
  if (!escuro && lum(bg) > .9) s1 = mix(bg, [0, 0, 0], .025);
  /* texto em cima da cor: preto ou branco, o que ler melhor */
  var acInk = contraste(acc, [17, 17, 17]) >= contraste(acc, [255, 255, 255]) ? '#111111' : '#ffffff';
  /* cor usada como texto no fundo: escurece/clareia até ficar legível (4.5:1) */
  var acTx = acc.slice(), alvo = escuro ? [255, 255, 255] : [0, 0, 0], n = 0;
  while (contraste(acTx, bg) < 4.5 && n++ < 20) acTx = mix(acTx, alvo, .08);
  var rs = root.style;
  rs.setProperty('--bg', toHex(bg)); rs.setProperty('--s1', toHex(s1)); rs.setProperty('--s2', toHex(s2));
  rs.setProperty('--tx', toHex(tx)); rs.setProperty('--mu', escuro ? '#a1a1aa' : '#5b5b66');
  rs.setProperty('--ln', escuro ? 'rgba(255,255,255,.09)' : 'rgba(0,0,0,.09)');
  rs.setProperty('--ln2', escuro ? 'rgba(255,255,255,.18)' : 'rgba(0,0,0,.17)');
  rs.setProperty('--ac', toHex(acc)); rs.setProperty('--ac-ink', acInk); rs.setProperty('--ac-tx', toHex(acTx));
  var acH = acc.slice(); n = 0; while (contraste(acH, [30, 30, 30]) < 4.5 && n++ < 20) acH = mix(acH, [255, 255, 255], .08);
  rs.setProperty('--ac-hero', toHex(acH));
  rs.setProperty('--ac-soft', 'rgba(' + acc.join(',') + ',' + (escuro ? .13 : .12) + ')');
  rs.setProperty('--sh', escuro ? '0 30px 60px -34px rgba(0,0,0,.75)' : '0 30px 60px -34px rgba(20,20,30,.28)');
  root.style.colorScheme = escuro ? 'dark' : 'light';
  var tc = $('meta[name="theme-color"]'); if (tc) tc.setAttribute('content', toHex(bg));

  /* =====================================================================
     2) HORÁRIO: "Aberto agora" no fuso do cliente
     ===================================================================== */
  var DIAS = ['dom', 'seg', 'ter', 'qua', 'qui', 'sex', 'sab'];
  var NOMES = { dom: 'Domingo', seg: 'Segunda', ter: 'Terça', qua: 'Quarta', qui: 'Quinta', sex: 'Sexta', sab: 'Sábado' };
  var HOR = C.horarios || {};
  function faixas(d) {
    return String(HOR[d] || '').split(',').map(function (f) {
      var m = f.trim().match(/^(\d{1,2})[:h](\d{2})\s*[-–a]+\s*(\d{1,2})[:h](\d{2})$/);
      return m ? [m[1] * 60 + +m[2], m[3] * 60 + +m[4]] : null;
    }).filter(Boolean);
  }
  var temHorario = DIAS.some(function (d) { return faixas(d).length; });
  function agora() {
    try {
      var p = new Intl.DateTimeFormat('en-US', { timeZone: C.fuso || 'America/Recife', weekday: 'short', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).formatToParts(new Date());
      var o = {}; p.forEach(function (x) { o[x.type] = x.value; });
      return { d: ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].indexOf(o.weekday), m: (+o.hour % 24) * 60 + +o.minute };
    } catch (e) { var n = new Date(); return { d: n.getDay(), m: n.getHours() * 60 + n.getMinutes() }; }
  }
  function hm(m) { return String(Math.floor(m / 60)).padStart(2, '0') + ':' + String(m % 60).padStart(2, '0'); }
  function status() {
    if (!temHorario) return null;
    var a = agora(), hoje = faixas(DIAS[a.d]);
    for (var i = 0; i < hoje.length; i++) if (a.m >= hoje[i][0] && a.m < hoje[i][1]) return { on: true, b: 'Aberto agora', s: ' · fecha às ' + hm(hoje[i][1]) };
    for (i = 0; i < hoje.length; i++) if (a.m < hoje[i][0]) return { on: false, b: 'Fechado agora', s: ' · abre hoje às ' + hm(hoje[i][0]) };
    for (var k = 1; k <= 7; k++) {
      var d = (a.d + k) % 7, f = faixas(DIAS[d]);
      if (f.length) return { on: false, b: 'Fechado agora', s: ' · abre ' + (k === 1 ? 'amanhã' : NOMES[DIAS[d]].toLowerCase()) + ' às ' + hm(f[0][0]) };
    }
    return null;
  }
  function stEl() {
    var s = status(); if (!s) return null;
    var e = h('span.st' + (s.on ? '.on' : ''), { role: 'status' }, h('i'), h('span', null, h('b', { text: s.b }), s.s));
    setInterval(function () { var n = status(); if (!n) return; e.classList.toggle('on', n.on); e.lastChild.firstChild.textContent = n.b; e.lastChild.lastChild.textContent = n.s; }, 60000);
    return e;
  }

  /* =====================================================================
     3) SEÇÕES
     ===================================================================== */
  var S = {};
  var ROT = { servicos: 'Serviços', planos: 'Valores', sobre: 'Sobre', galeria: 'Fotos', formulario: 'Contato', local: 'Onde estamos', faq: 'Dúvidas' };
  function sec(id, cfg, alt) {
    return h('section.sec' + (alt ? '.alt' : ''), { id: id, 'aria-labelledby': id + '-t' });
  }
  function cab(id, cfg, extra) {
    return h('div.sh', null,
      h('div.rv', null,
        cfg.chamada ? h('span.kick', { text: cfg.chamada }) : null,
        h('h2.dp', { id: id + '-t' }, rico(cfg.titulo || ROT[id]))),
      cfg.texto ? h('p.rv', { style: '--d:120ms' }, rico(cfg.texto)) : null, extra || null);
  }

  /* --- HERO --- */
  function hero() {
    var c = C.hero || {};
    var lay = /^(lado|centro|fundo)$/.test(V.hero) ? V.hero : base.hero;
    if (vazio(c.foto) && lay !== 'centro') lay = 'centro';
    if (lay === 'fundo') root.classList.add('tem-fundo');
    var alvo = c.botao && c.botao.secao ? '#' + c.botao.secao : null;
    var el = h('section.hero.hero--' + lay, { id: 'inicio' },
      h('div.tex', { 'aria-hidden': 'true' }),
      h('div.wrap', null,
        h('div', null,
          c.chamada ? h('span.kick.ani', { style: '--i:0', text: c.chamada }) : null,
          h('h1.dp.ani', { style: '--i:1' }, rico(c.titulo || C.nome)),
          c.texto ? h('p.lead.ani', { style: '--i:2' }, rico(c.texto)) : null,
          h('div.cta.ani', { style: '--i:3' },
            alvo ? h('a.btn.b-ac', { href: alvo }, h('span', { text: c.botao.texto || 'Ver mais' }), ico('ar', 'ar')) : null,
            waBtn('btn.' + (alvo ? 'b-gh' : 'b-ac'), c.textoWhatsApp || 'Chamar no WhatsApp')),
          (function () { var s = stEl(); if (s) s.classList.add('ani'), s.style.setProperty('--i', 4); return s; })()),
        vazio(c.foto) ? null : h('div.hero-f' + (lay === 'fundo' ? '' : '.ani'), { style: '--i:2' }, foto(c.foto, c.fotoDescricao || C.nome, { loading: 'eager', fetchpriority: 'high', sizes: '(max-width:900px) 100vw, 50vw' }))));
    requestAnimationFrame(function () { requestAnimationFrame(function () { el.classList.add('in'); }); });
    return el;
  }

  /* --- SERVIÇOS --- */
  S.servicos = function (c, alt) {
    var it = arr(c.itens).filter(function (x) { return x && x.nome; });
    if (!it.length) return null;
    var s = sec('servicos', c, alt), w = h('div.wrap', null, cab('servicos', c));
    if (c.estilo === 'lista') {
      w.appendChild(h('div.acc.rv', null, it.map(function (x, i) {
        var pid = 'svc-a' + i;
        var q = h('button.acc-q', { type: 'button', 'aria-expanded': i === 0 ? 'true' : 'false', 'aria-controls': pid },
          h('span.n', { text: String(i + 1).padStart(2, '0') }), h('span.t.dp', { text: x.nome }),
          x.preco ? h('span.pr', { text: x.preco }) : null, h('span.pl', null, ico('pl')));
        return h('div.acc-i' + (i === 0 ? '.open' : ''), null, q,
          h('div.acc-a', { id: pid, role: 'region' }, h('div', null, h('div.in', null,
            foto(x.foto, x.nome),
            h('div', null, x.descricao ? paras(x.descricao) : null, x.preco ? h('p.svc-p', { text: x.preco }) : null)))));
      })));
    } else {
      w.appendChild(h('div.svc', null, it.map(function (x, i) {
        return h('article.card.lit.rv', { style: '--d:' + (i % 3) * 90 + 'ms' },
          vazio(x.foto) ? null : h('div.svc-f', null, foto(x.foto, x.nome)),
          h('div.svc-b', null, h('h3.dp', { text: x.nome }), x.descricao ? paras(x.descricao) : null, x.preco ? h('span.svc-p', { text: x.preco }) : null));
      })));
    }
    s.appendChild(w); return s;
  };

  /* --- PLANOS (com abas opcionais, carrossel no celular) --- */
  var temForm = false;
  S.planos = function (c, alt) {
    var grupos = arr(c.grupos).filter(function (g) { return g && arr(g.planos).length; });
    if (!grupos.length) return null;
    var s = sec('planos', c, alt), w = h('div.wrap', null, cab('planos', c)), tabs = null;
    if (grupos.length > 1) {
      tabs = h('div.tabs.rv', { role: 'tablist', 'aria-label': 'Modalidades' }, h('span.pill', { 'aria-hidden': 'true' }),
        grupos.map(function (g, i) { return h('button', { type: 'button', role: 'tab', id: 'tab' + i, 'aria-selected': i === 0 ? 'true' : 'false', 'aria-controls': 'grp' + i, text: g.nome || 'Opção ' + (i + 1) }); }));
      w.appendChild(tabs);
    }
    grupos.forEach(function (g, gi) {
      var ps = g.planos.filter(function (p) { return p && p.nome; });
      var dots = h('div.dots', { 'aria-hidden': 'true' });
      var pl = h('div.plans' + (ps.length === 2 ? '.n2' : ''), { style: '--n:' + Math.min(ps.length, 4) },
        ps.map(function (p, i) {
          dots.appendChild(h('button', { type: 'button', tabindex: '-1' }));
          var esc = (g.nome ? g.nome + ' • ' : '') + p.nome + (p.preco ? ' (R$ ' + p.preco + ')' : '');
          return h('article.plan.card.lit' + (p.destaque ? '.pop' : ''), null,
            p.destaque ? h('span.badge', { text: c.textoDestaque || 'Mais escolhido' }) : null,
            h('div', null,
              p.etiqueta ? h('span.p-tag', { text: p.etiqueta }) : null,
              h('h3.dp', { text: p.nome }),
              p.preco ? h('div.price', null, h('span.cur', { text: 'R$' }), h('span.val', { text: p.preco }), p.periodo ? h('span.per', { text: p.periodo }) : null) : null,
              p.nota ? h('span.p-note', { text: p.nota }) : null,
              arr(p.itens).length ? h('ul.p-list', null, p.itens.map(function (t) { return h('li', null, ico('ck'), h('span', { text: t })); })) : null),
            temForm ? h('a.btn.' + (p.destaque ? 'b-ac' : 'b-gh') + '.esc', { href: '#formulario', 'data-escolha': esc }, h('span', { text: c.textoBotao || 'Escolher' }), ico('ar', 'ar'))
                    : waBtn('btn.' + (p.destaque ? 'b-ac' : 'b-gh'), c.textoBotao || 'Escolher', 'Olá! Vi no site e tenho interesse em: ' + esc));
        }));
      w.appendChild(h('div.grp', { id: 'grp' + gi, role: tabs ? 'tabpanel' : null, 'aria-labelledby': tabs ? 'tab' + gi : null, hidden: gi > 0 },
        g.descricao ? h('p.grp-d', null, rico(g.descricao)) : null, h('div.rv', null, pl, dots)));
    });
    var ex = arr(c.extras).filter(function (x) { return x && x.nome; });
    if (ex.length) w.appendChild(h('div.extras', null, c.tituloExtras ? h('p.extras-t', { text: c.tituloExtras }) : null,
      ex.map(function (x, i) {
        var e = x.nome + (x.preco ? ' (' + x.preco + ')' : '');
        var inner = [h('div', null, h('strong', { text: x.nome }), x.descricao ? h('small', { text: x.descricao }) : null), x.preco ? h('span.pr', { text: x.preco }) : null];
        return temForm ? h('a.extra.card.lit.rv.esc', { href: '#formulario', 'data-escolha': e, style: '--d:' + i * 70 + 'ms' }, inner)
                       : h('a.extra.card.lit.rv', { href: wa('Oi, Gênesis! Vim pelo seu site e tenho interesse em ' + e + '.'), target: '_blank', rel: 'noopener', style: '--d:' + i * 70 + 'ms' }, inner);
      })));
    s.appendChild(w); return s;
  };

  /* --- SOBRE --- */
  S.sobre = function (c, alt) {
    if (vazio(c.texto) && vazio(c.titulo)) return null;
    var s = sec('sobre', c, alt), f = vazio(c.foto) ? null : h('div.about-f.rv', null, foto(c.foto, c.fotoDescricao || C.nome));
    s.appendChild(h('div.wrap', null, h('div.about' + (f ? '' : '.sem-foto'), null, f,
      h('div', null,
        c.chamada ? h('span.kick.rv', { text: c.chamada }) : null,
        h('h2.dp.rv', { id: 'sobre-t' }, rico(c.titulo || 'Sobre')),
        c.frase ? h('p.quote.rv', null, rico(c.frase)) : null,
        h('div.rv', { style: '--d:100ms' }, paras(c.texto)),
        arr(c.diferenciais).length ? h('ul.difs', null, c.diferenciais.map(function (t, i) { return h('li.rv', { style: '--d:' + i * 70 + 'ms' }, ico('ck'), h('span', { text: t })); })) : null,
        c.registro ? h('p.cred.rv', { text: c.registro }) : null))));
    return s;
  };

  /* --- GALERIA (arrasta com inércia + abre em tela cheia) --- */
  S.galeria = function (c, alt) {
    var fs = arr(c.fotos).map(function (x) { return typeof x === 'string' ? { foto: x } : x; }).filter(function (x) { return x && x.foto; });
    if (!fs.length) return null;
    var s = sec('galeria', c, alt);
    var g = h('div.gal.rv', { role: 'list' }, fs.map(function (x, i) {
      return h('button', { type: 'button', role: 'listitem', 'aria-label': 'Ampliar foto ' + (i + 1) + (x.legenda ? ': ' + x.legenda : ''), 'data-i': i },
        foto(x.foto, x.legenda || ''), x.legenda ? h('span', { text: x.legenda }) : null);
    }));
    var pv = h('button', { type: 'button', 'aria-label': 'Fotos anteriores' }, ico('bk')), nx = h('button', { type: 'button', 'aria-label': 'Próximas fotos' }, ico('ar'));
    s.appendChild(h('div.wrap', null, cab('galeria', c, h('div.gnav', null, pv, nx)), g));
    /* lightbox */
    var lb = h('dialog.lb', { 'aria-label': 'Foto ampliada' }), at = 0, img = h('img', { alt: '' }), leg = h('p');
    var bx = h('button.x', { type: 'button', 'aria-label': 'Fechar' }, ico('x')), bp = h('button.pv', { type: 'button', 'aria-label': 'Anterior' }, ico('bk')), bn = h('button.nx', { type: 'button', 'aria-label': 'Próxima' }, ico('ar'));
    add(lb, [h('div', null, img, leg), bx, bp, bn]);
    function show(i) { at = (i + fs.length) % fs.length; img.src = fs[at].foto; img.alt = fs[at].legenda || ''; leg.textContent = fs[at].legenda || ''; img.style.animation = 'none'; void img.offsetWidth; img.style.animation = ''; }
    g.addEventListener('click', function (e) { var b = e.target.closest('button'); if (!b || g.dataset.block) return; show(+b.dataset.i); if (lb.showModal) lb.showModal(); });
    bx.onclick = function () { lb.close(); }; bp.onclick = function () { show(at - 1); }; bn.onclick = function () { show(at + 1); };
    lb.addEventListener('click', function (e) { if (e.target === lb) lb.close(); });
    lb.addEventListener('keydown', function (e) { if (e.key === 'ArrowLeft') show(at - 1); if (e.key === 'ArrowRight') show(at + 1); });
    var tx0 = null; lb.addEventListener('touchstart', function (e) { tx0 = e.touches[0].clientX; }, { passive: true });
    lb.addEventListener('touchend', function (e) { if (tx0 == null) return; var d = e.changedTouches[0].clientX - tx0; if (Math.abs(d) > 50) show(at + (d < 0 ? 1 : -1)); tx0 = null; }, { passive: true });
    s._gal = { g: g, pv: pv, nx: nx, lb: lb };
    return s;
  };

  /* --- FORMULÁRIO (monta a mensagem e abre o WhatsApp) --- */
  S.formulario = function (c, alt) {
    var s = sec('formulario', c, alt);
    var escolhas = [];
    arr(((C.secoes || {}).planos || {}).grupos).forEach(function (g) { arr(g.planos).forEach(function (p) { if (p && p.nome) escolhas.push({ t: (g.nome && arr(C.secoes.planos.grupos).length > 1 ? g.nome + ' • ' : '') + p.nome, p: p.preco ? 'R$ ' + p.preco : '' }); }); });
    arr(((C.secoes || {}).planos || {}).extras).forEach(function (x) { if (x && x.nome) escolhas.push({ t: x.nome, p: x.preco || '' }); });
    arr(((C.secoes || {}).servicos || {}).itens).forEach(function (x) { if (x && x.nome && x.preco && !escolhas.some(function (e) { return e.t === x.nome; })) escolhas.push({ t: x.nome, p: x.preco || '' }); });
    escolhas = escolhas.map(function (e) { return { t: e.t, p: e.p, v: e.t + (e.p ? ' (' + e.p + ')' : '') }; });
    var perg = arr(c.perguntas).filter(function (p) { return p && p.pergunta; });
    var passos = [];
    if (escolhas.length) passos.push({ k: 'esc', t: c.perguntaEscolha || 'O que você procura?', ops: escolhas });
    perg.forEach(function (p, i) { passos.push({ k: 'p' + i, t: p.pergunta, ops: arr(p.opcoes).map(function (o) { return { t: o, v: o }; }), livre: !arr(p.opcoes).length }); });
    passos.push({ k: 'fim' });
    var tot = passos.length, cur = 0, resp = {};
    var nEl = h('b', { text: '1' }), bk = h('button.fm-bk', { type: 'button', hidden: true }, ico('bk'), 'Voltar');
    var bar = h('div.fm-bar', null, passos.map(function (_, i) { return h('i' + (i === 0 ? '.on' : '')); }));
    var f = h('form.fm.card.rv', { novalidate: true, 'aria-label': c.titulo || 'Contato' }, h('div.fm-top', null, h('span', null, 'Etapa ', nEl, ' de ' + tot), bk), bar);
    var nome = h('input', { id: 'fm-nome', type: 'text', autocomplete: 'name', maxlength: '60', required: true });
    var obs = h('textarea', { id: 'fm-obs', maxlength: '500' });
    /* data de nascimento: máscara dd/mm/aaaa + idade na hora (nada é guardado) */
    var nasc = h('input', { id: 'fm-nasc', type: 'text', inputmode: 'numeric', autocomplete: 'bday', maxlength: '10', placeholder: 'dd/mm/aaaa', required: true });
    var idadeEl = h('span.fm-age', { 'aria-live': 'polite' });
    var idade = null;
    function calcIdade(v) {
      var m = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(v); if (!m) return null;
      var d = +m[1], mo = +m[2], y = +m[3], t = new Date();
      var dt = new Date(y, mo - 1, d);
      if (dt.getFullYear() !== y || dt.getMonth() !== mo - 1 || dt.getDate() !== d) return null;
      var a = t.getFullYear() - y; if (t.getMonth() < mo - 1 || (t.getMonth() === mo - 1 && t.getDate() < d)) a--;
      return (a < 0 || a > 110) ? null : a;
    }
    nasc.addEventListener('input', function () {
      var dg = nasc.value.replace(/\D/g, '').slice(0, 8), o = dg.slice(0, 2);
      if (dg.length > 2) o += '/' + dg.slice(2, 4); if (dg.length > 4) o += '/' + dg.slice(4);
      nasc.value = o; idade = calcIdade(o);
      nasc.parentElement.classList.remove('err');
      idadeEl.textContent = idade !== null ? (idade === 1 ? 'Você tem 1 ano' : 'Você tem ' + idade + ' anos') : (o.length === 10 ? 'Confira essa data' : '');
      idadeEl.classList.toggle('ok', idade !== null);
    });
    var agree = c.exigirRegulamento && arr((C.regulamento || {}).itens).length ? h('input', { type: 'checkbox', id: 'fm-ok' }) : null;
    var msg = h('p.fm-msg', { role: 'alert' });
    passos.forEach(function (p, i) {
      var fs = h('fieldset.fm-s' + (i === 0 ? '.on' : ''), { 'data-i': i });
      if (p.k === 'fim') {
        add(fs, [h('legend', { text: c.tituloFinal || 'Pra finalizar' }),
          h('div.fl', null, h('label', { for: 'fm-nome', text: 'Seu nome' }), nome),
          h('div.fl', null, h('label', { for: 'fm-nasc', text: 'Data de nascimento' }), nasc, idadeEl),
          h('div.fl', null, h('label', { for: 'fm-obs', text: c.rotuloObservacao || 'Quer contar mais alguma coisa? (opcional)' }), obs),
          agree ? h('label.agree', null, agree, h('span', null, 'Li e concordo com o ', h('button.lk', { type: 'button', 'data-reg': true, text: (C.regulamento && C.regulamento.titulo) || 'regulamento' }))) : null,
          msg, h('button.btn.b-ac', { type: 'submit' }, ico('wa'), h('span', { text: c.textoEnviar || 'Enviar pelo WhatsApp' }))]);
      } else {
        add(fs, h('legend', { text: p.t }));
        if (p.livre) {
          var inp = h('input', { type: 'text', maxlength: '120', 'aria-label': p.t });
          add(fs, [h('div.fl', null, inp), h('button.btn.b-ac', { type: 'button', on: { click: function () { if (!inp.value.trim()) { inp.parentElement.classList.add('err'); inp.focus(); return; } inp.parentElement.classList.remove('err'); resp[p.k] = inp.value.trim().slice(0, 120); ir(i + 1); } } }, h('span', { text: 'Continuar' }), ico('ar', 'ar'))]);
        } else {
          add(fs, h('div.opts', { role: 'radiogroup' }, p.ops.map(function (o) {
            return h('button.opt', { type: 'button', role: 'radio', 'aria-checked': 'false', 'data-v': o.v, on: { click: function () {
              $$('.opt', fs).forEach(function (b) { b.setAttribute('aria-checked', b === this ? 'true' : 'false'); }, this);
              resp[p.k] = o.v; setTimeout(function () { ir(i + 1); }, RM ? 0 : 220);
            } } }, h('span', { text: o.t }), o.p ? h('small', { text: o.p }) : null);
          })));
        }
      }
      f.appendChild(fs);
    });
    function ir(i) {
      cur = Math.max(0, Math.min(tot - 1, i));
      $$('.fm-s', f).forEach(function (x, j) { x.classList.toggle('on', j === cur); });
      $$('i', bar).forEach(function (x, j) { x.classList.toggle('on', j <= cur); });
      nEl.textContent = cur + 1; bk.hidden = cur === 0;
      var foco = $('.fm-s.on input, .fm-s.on .opt', f); if (foco && FINE) foco.focus({ preventScroll: true });
    }
    bk.addEventListener('click', function () { ir(cur - 1); });
    f.addEventListener('submit', function (e) {
      e.preventDefault(); msg.textContent = '';
      var nm = nome.value.trim().replace(/\s+/g, ' ');
      if (nm.length < 2) { nome.parentElement.classList.add('err'); msg.textContent = 'Coloque seu nome, por favor.'; nome.focus(); return; }
      nome.parentElement.classList.remove('err');
      if (idade === null) { nasc.parentElement.classList.add('err'); msg.textContent = 'Coloque uma data de nascimento válida (dd/mm/aaaa).'; nasc.focus(); return; }
      if (agree && !agree.checked) { msg.textContent = 'Precisa aceitar o regulamento pra continuar.'; return; }
      var esc = escolhas.filter(function (e) { return e.v === resp.esc; })[0];
      var L = [(c.saudacao || 'Oi!') + ' Vim pelo seu site e quero começar. Seguem meus dados:', '', 'Nome: ' + nm, 'Idade: ' + idade + (idade === 1 ? ' ano' : ' anos')];
      if (esc) L.push('Plano: ' + esc.t.replace(/^.*•\s*/, '') + (esc.p ? ' (' + esc.p + ')' : ''));
      passos.forEach(function (p) {
        if (!resp[p.k] || p.k === 'esc') return;
        L.push((/prefere treinar/i.test(p.t) ? 'Modalidade' : p.t.replace(/[?:]\s*$/, '')) + ': ' + resp[p.k]);
      });
      if (obs.value.trim()) L.push('Observação: ' + obs.value.trim());
      var link = wa(L.join('\n'));
      var w = window.open(link, '_blank');
      if (w) { try { w.opener = null; } catch (er) { } } else location.href = link;
      f.replaceChildren(h('div.fm-ok', null, ico('ck'), h('h3.dp', { text: 'Mensagem pronta!' }), h('p', { text: 'Tudo certo! O WhatsApp abriu com a mensagem pronta, é só enviar.' }),
        h('a.btn.b-gh', { href: link, target: '_blank', rel: 'noopener' }, ico('wa'), h('span', { text: 'Abrir de novo' }))));
    });
    /* botões "Escolher" dos planos já marcam a opção aqui */
    document.addEventListener('click', function (e) {
      var a = e.target.closest('.esc'); if (!a) return;
      var v = a.getAttribute('data-escolha'), ok = escolhas.some(function (x) { return x.v === v; });
      if (!ok || !escolhas.length) return;
      resp.esc = v; $$('.fm-s[data-i="0"] .opt', f).forEach(function (b) { b.setAttribute('aria-checked', b.dataset.v === v ? 'true' : 'false'); });
      ir(1);
    });
    s.appendChild(h('div.wrap', null, h('div.form-w', null,
      h('div', null, c.chamada ? h('span.kick.rv', { text: c.chamada }) : null, h('h2.dp.rv', { id: 'formulario-t' }, rico(c.titulo || 'Fale com a gente')), c.texto ? h('div.rv', null, paras(c.texto)) : null),
      f)));
    return s;
  };

  /* --- LOCAL + HORÁRIOS --- */
  S.local = function (c, alt) {
    var end = C.endereco || {};
    var linha = [end.rua, end.bairro, [end.cidade, end.uf].filter(Boolean).join(' - '), end.cep].filter(function (x) { return !vazio(x); }).join(', ');
    if (!linha && !temHorario) return null;
    var s = sec('local', c, alt), hoje = agora().d, cards = [];
    if (linha) cards.push(h('div.card.lit.rv', null, h('h3.dp', { text: c.tituloEndereco || 'Endereço' }), h('address', { text: linha }),
      end.complemento ? h('p', { style: 'color:var(--mu);margin:-12px 0 20px', text: end.complemento }) : null,
      h('a.btn.b-ac', { href: 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(end.mapa || [C.nome, linha].join(', ')), target: '_blank', rel: 'noopener' }, ico('pin'), h('span', { text: 'Abrir no mapa' }))));
    if (temHorario) cards.push(h('div.card.lit.rv', { style: '--d:100ms' }, h('h3.dp', { text: c.tituloHorario || 'Horário' }), stEl(),
      h('ul.hrs', null, [1, 2, 3, 4, 5, 6, 0].map(function (d) {
        return h('li' + (d === hoje ? '.hj' : ''), null, h('span', { text: NOMES[DIAS[d]] }), h('span', { text: faixas(DIAS[d]).length ? HOR[DIAS[d]].replace(/\s*-\s*/g, ' às ').replace(/,\s*/g, ' e ') : 'Fechado' }));
      }))));
    s.appendChild(h('div.wrap', null, cab('local', c), h('div.loc', null, cards)));
    return s;
  };

  /* --- FAQ --- */
  S.faq = function (c, alt) {
    var it = arr(c.itens).filter(function (x) { return x && x.pergunta && x.resposta; });
    if (!it.length) return null;
    var s = sec('faq', c, alt);
    s.appendChild(h('div.wrap', null, cab('faq', c), h('div.acc.faq.rv', null, it.map(function (x, i) {
      var pid = 'faq-a' + i;
      return h('div.acc-i', null, h('button.acc-q', { type: 'button', 'aria-expanded': 'false', 'aria-controls': pid }, h('span.t', { text: x.pergunta }), h('span.pl', null, ico('pl'))),
        h('div.acc-a', { id: pid, role: 'region' }, h('div', null, h('div.in', null, h('div', null, paras(x.resposta))))));
    }))));
    return s;
  };

  /* =====================================================================
     4) MONTAGEM
     ===================================================================== */
  var main = h('main', { id: 'conteudo' });
  var ordem = arr(C.ordem).length ? C.ordem : ['servicos', 'planos', 'sobre', 'galeria', 'formulario', 'local', 'faq'];
  var cfgS = C.secoes || {};
  temForm = ordem.indexOf('formulario') > -1 && cfgS.formulario && cfgS.formulario.ativo !== false;
  main.appendChild(hero());
  var nav = [], alt = false, gal = null;
  ordem.forEach(function (id) {
    var c = cfgS[id]; if (!S[id] || !c || c.ativo === false) return;
    var el = S[id](c, alt); if (!el) return;
    alt = !alt; main.appendChild(el);
    if (el._gal) gal = el._gal;
    if (c.menu !== false) nav.push({ id: id, t: c.menu || ROT[id] });
  });

  /* cabeçalho */
  var marca = function () { return h('a.brand.dp', { href: '#inicio', 'aria-label': C.nome || 'Início' }, vazio(C.logo) ? h('span', { text: C.nome || '' }) : foto(C.logo, C.nome, { loading: 'eager' })); };
  var burger = h('button.burger', { type: 'button', 'aria-label': 'Abrir menu', 'aria-expanded': 'false', 'aria-controls': 'mnav' }, h('i'), h('i'));
  var mnav = h('nav.mnav', { id: 'mnav', 'aria-label': 'Menu' }, nav.map(function (n, i) { return h('a', { href: '#' + n.id, text: n.t, style: 'transition-delay:' + (60 + i * 50) + 'ms' }); }), waBtn('btn.b-ac', 'Chamar no WhatsApp'));
  var hdr = h('header.hdr', null, h('div.wrap', null, marca(), h('nav.nav', { 'aria-label': 'Principal' }, nav.map(function (n) { return h('a', { href: '#' + n.id, text: n.t }); })), waBtn('btn.b-ac', 'WhatsApp'), burger));
  function menu(o) { burger.setAttribute('aria-expanded', o ? 'true' : 'false'); burger.setAttribute('aria-label', o ? 'Fechar menu' : 'Abrir menu'); mnav.classList.toggle('open', o); document.body.style.overflow = o ? 'hidden' : ''; }
  burger.addEventListener('click', function () { menu(!mnav.classList.contains('open')); });
  mnav.addEventListener('click', function (e) { if (e.target.closest('a')) menu(false); });
  addEventListener('keydown', function (e) { if (e.key === 'Escape') menu(false); });

  /* rodapé */
  var ig = String(C.instagram || '').replace(/^@/, '').replace(/^https?:\/\/(www\.)?instagram\.com\//, '').replace(/\/.*$/, '');
  var ano = new Date().getFullYear();
  var ft = h('footer.ft', null, h('div.wrap', null,
    h('div', null, marca(), C.rodape ? h('p', { text: C.rodape }) : null),
    h('div.soc', null, ig ? h('a', { href: 'https://instagram.com/' + encodeURIComponent(ig), target: '_blank', rel: 'noopener', 'aria-label': 'Instagram' }, ico('ig')) : null,
      FONE ? h('a', { href: wa(), target: '_blank', rel: 'noopener', 'aria-label': 'WhatsApp' }, ico('wa')) : null),
    h('div.ft-b', null, h('span', { text: '© ' + ano + ' ' + (C.nome || '') + (C.documento ? ' • ' + C.documento : '') }),
      C.creditos === false ? null : h('a', { href: 'https://www.shtlab.com.br', target: '_blank', rel: 'noopener', text: 'Site feito pela shtlab' }))));

  /* WhatsApp fixo */
  var fab = h('a.fab', { href: wa('Oi, Gênesis! Vim pelo seu site e queria conversar sobre os treinos.'), target: '_blank', rel: 'noopener', 'aria-label': 'WhatsApp' }, ico('wa'), 'WhatsApp');
  var cta = C.botaoCelular || (temForm ? { texto: 'Fale com a gente', secao: 'formulario' } : null);
  var mbar = h('div.mbar', null, cta && cta.secao ? h('a.btn.b-ac', { href: '#' + cta.secao, text: cta.texto || 'Ver mais' }) : waBtn('btn.b-ac', 'Chamar no WhatsApp'), cta && cta.secao ? h('a.btn.wa', { href: wa(), target: '_blank', rel: 'noopener', 'aria-label': 'WhatsApp' }, ico('wa')) : null);

  /* regulamento */
  var R = C.regulamento || {}, reg = null;
  if (arr(R.itens).length) {
    reg = h('dialog.reg', { 'aria-labelledby': 'reg-t' },
      h('div.reg-h', null, h('h3.dp', { id: 'reg-t', text: R.titulo || 'Regulamento' }), h('button', { type: 'button', 'aria-label': 'Fechar', on: { click: function () { reg.close(); } } }, ico('x'))),
      h('div.reg-b', null, R.itens.map(function (t, i) { return h('p', null, h('strong', { text: (i + 1) + '. ' }), t); })),
      h('div.reg-f', null, h('button.btn.b-ac', { type: 'button', text: 'Li e concordo', on: { click: function () { var ok = $('#fm-ok'); if (ok) ok.checked = true; reg.close(); } } })));
    document.addEventListener('click', function (e) { if (e.target.closest('[data-reg]') && reg.showModal) { e.preventDefault(); reg.showModal(); } });
  }

  var prog = h('div.prog', { 'aria-hidden': 'true' });
  document.body.replaceChildren(prog, hdr, mnav, main, ft, fab, mbar);
  if (reg) document.body.appendChild(reg);
  if (gal) document.body.appendChild(gal.lb);

  /* =====================================================================
     5) MOVIMENTO (mesmo padrão do site da shtlab)
     ===================================================================== */
  var heroEl = $('.hero');
  function onScroll() {
    var y = scrollY, max = root.scrollHeight - innerHeight;
    prog.style.transform = 'scaleX(' + (max > 0 ? Math.min(y / max, 1) : 0) + ')';
    hdr.classList.toggle('sc', y > 10);
    var past = y > heroEl.offsetHeight * .6;
    fab.classList.toggle('on', past); mbar.classList.toggle('on', past);
  }
  addEventListener('scroll', onScroll, { passive: true }); onScroll();

  /* revelar no scroll: entra e sai */
  var rv = $$('.rv');
  if ('IntersectionObserver' in window && !RM) {
    var io = new IntersectionObserver(function (es) { es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }); }, { threshold: 0, rootMargin: '-4% 0px -8% 0px' });
    rv.forEach(function (el) { io.observe(el); });
  } else rv.forEach(function (el) { el.classList.add('in'); });

  /* brilho que segue o dedo/mouse */
  $$('.lit').forEach(function (el) {
    var r = null, raf = 0, lx = 0, ly = 0;
    function upd() { raf = 0; el.style.setProperty('--lx', lx + 'px'); el.style.setProperty('--ly', ly + 'px'); }
    el.addEventListener('pointerenter', function () { r = el.getBoundingClientRect(); el.classList.add('glow-on'); });
    el.addEventListener('pointermove', function (e) { if (!r) r = el.getBoundingClientRect(); lx = e.clientX - r.left; ly = e.clientY - r.top; if (!raf) raf = requestAnimationFrame(upd); }, { passive: true });
    el.addEventListener('pointerleave', function () { el.classList.remove('glow-on'); r = null; });
    el.addEventListener('pointercancel', function () { el.classList.remove('glow-on'); r = null; });
  });
  addEventListener('scroll', function () { $$('.glow-on').forEach(function (el) { el.classList.remove('glow-on'); }); }, { passive: true });

  /* acordeões (serviços em lista + FAQ) */
  $$('.acc-q').forEach(function (q) { q.addEventListener('click', function () {
    var it = q.parentElement, o = !it.classList.contains('open'); it.classList.toggle('open', o); q.setAttribute('aria-expanded', o ? 'true' : 'false');
  }); });

  /* deslizar suave (easeOutQuart) */
  function glide(el, to, ms, st) {
    if (st.anim) cancelAnimationFrame(st.anim);
    var from = el.scrollLeft, d = to - from, t0 = null;
    if (Math.abs(d) < 1) { st.anim = null; return; }
    if (RM) { el.scrollLeft = to; return; }
    function f(t) { if (!t0) t0 = t; var p = Math.min((t - t0) / ms, 1); el.scrollLeft = from + d * (1 - Math.pow(1 - p, 4)); st.anim = p < 1 ? requestAnimationFrame(f) : null; }
    st.anim = requestAnimationFrame(f);
  }
  /* arrastar com o mouse com inércia */
  function mouseDrag(el, st, onEnd) {
    var dr = null;
    el.addEventListener('pointerdown', function (e) {
      if (e.pointerType !== 'mouse' || el.scrollWidth <= el.clientWidth + 4) return;
      if (st.anim) { cancelAnimationFrame(st.anim); st.anim = null; }
      dr = { x: e.clientX, s: el.scrollLeft, v: 0, lx: e.clientX, lt: performance.now(), m: false }; el.classList.add('drag');
    });
    addEventListener('pointermove', function (e) {
      if (!dr) return; var now = performance.now(), dx = e.clientX - dr.x;
      if (Math.abs(dx) > 4) dr.m = true;
      el.scrollLeft = dr.s - dx; dr.v = (e.clientX - dr.lx) / Math.max(now - dr.lt, 1); dr.lx = e.clientX; dr.lt = now;
    });
    addEventListener('pointerup', function () {
      if (!dr) return; var v = dr.v, m = dr.m; dr = null; el.classList.remove('drag');
      if (!m) return; el.dataset.block = '1'; setTimeout(function () { delete el.dataset.block; }, 0);
      onEnd(el.scrollLeft - v * 260);
    });
    el.addEventListener('click', function (e) { if (el.dataset.block) { e.preventDefault(); e.stopPropagation(); } }, true);
  }

  /* carrossel dos planos no celular: meio em destaque, laterais pela metade, encaixe macio */
  function carrossel(pl) {
    var cards = $$('.plan', pl), dots = $$('.dots button', pl.parentElement), st = { anim: null }, idle = null, touching = false, ativo = -1;
    function isCar() { return pl.scrollWidth > pl.clientWidth + 4; }
    function alvo(el) { return el.offsetLeft - (pl.clientWidth - el.offsetWidth) / 2; }
    function perto(x) { var mid = (x == null ? pl.scrollLeft : x) + pl.clientWidth / 2, b = 0, bd = 1e9; cards.forEach(function (c, i) { var d = Math.abs(c.offsetLeft + c.offsetWidth / 2 - mid); if (d < bd) { bd = d; b = i; } }); return b; }
    function paint() {
      if (!isCar()) { cards.forEach(function (c) { c.style.transform = c.style.opacity = ''; }); return; }
      var mid = pl.scrollLeft + pl.clientWidth / 2;
      cards.forEach(function (c) {
        var d = Math.min(Math.abs(c.offsetLeft + c.offsetWidth / 2 - mid) / (c.offsetWidth + 10), 1), k = 1 - d * d * (3 - 2 * d);
        c.style.transform = 'scale(' + (.88 + .12 * k).toFixed(4) + ')'; c.style.opacity = (.45 + .55 * k).toFixed(3);
      });
      var n = perto(); if (n !== ativo) { ativo = n; dots.forEach(function (d, i) { d.classList.toggle('on', i === n); }); }
    }
    function settle() { if (isCar() && !touching) glide(pl, alvo(cards[perto()]), 520, st); }
    pl.addEventListener('touchstart', function () { touching = true; if (st.anim) { cancelAnimationFrame(st.anim); st.anim = null; } clearTimeout(idle); }, { passive: true });
    pl.addEventListener('touchend', function () { touching = false; clearTimeout(idle); idle = setTimeout(settle, 140); }, { passive: true });
    pl.addEventListener('scroll', function () { requestAnimationFrame(paint); if (!st.anim && !touching) { clearTimeout(idle); idle = setTimeout(settle, 140); } }, { passive: true });
    mouseDrag(pl, st, function (proj) { glide(pl, alvo(cards[perto(proj)]), 650, st); });
    dots.forEach(function (d, i) { d.addEventListener('click', function () { glide(pl, alvo(cards[i]), 600, st); }); });
    function init() { if (isCar()) pl.scrollLeft = alvo($('.pop', pl) || cards[Math.floor((cards.length - 1) / 2)]); paint(); }
    pl._init = init; init();
    addEventListener('load', init);
    var rz; addEventListener('resize', function () { clearTimeout(rz); rz = setTimeout(init, 150); });
  }
  $$('.plans').forEach(carrossel);

  /* abas dos planos com pílula deslizando */
  var tabs = $('.tabs');
  if (tabs) {
    var pill = $('.pill', tabs), tbs = $$('[role=tab]', tabs);
    function mexe(b) { pill.style.width = b.offsetWidth + 'px'; pill.style.transform = 'translateX(' + b.offsetLeft + 'px)'; }
    function abre(b) {
      tbs.forEach(function (x) { x.setAttribute('aria-selected', x === b ? 'true' : 'false'); x.tabIndex = x === b ? 0 : -1; });
      mexe(b);
      tbs.forEach(function (x) { var g = document.getElementById(x.getAttribute('aria-controls')); g.hidden = x !== b; });
      var g = document.getElementById(b.getAttribute('aria-controls')), pl = $('.plans', g);
      $$('.rv', g).forEach(function (r) { r.classList.remove('in'); void r.offsetWidth; r.classList.add('in'); });
      if (pl && pl._init) requestAnimationFrame(pl._init);
    }
    tbs.forEach(function (b, i) {
      b.addEventListener('click', function () { if (b.getAttribute('aria-selected') !== 'true') abre(b); });
      b.addEventListener('keydown', function (e) { var k = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0; if (k) { var n = tbs[(i + k + tbs.length) % tbs.length]; n.focus(); abre(n); } });
    });
    requestAnimationFrame(function () { mexe(tbs[0]); });
    addEventListener('resize', function () { mexe($('[aria-selected=true]', tabs)); });
    if (document.fonts) document.fonts.ready.then(function () { mexe($('[aria-selected=true]', tabs)); });
  }

  /* galeria: arrasta, setas e inércia */
  if (gal) {
    var gst = { anim: null }, g = gal.g;
    function passo() { var b = $('button', g); return b ? b.offsetWidth + 14 : 300; }
    function setas() { gal.pv.disabled = g.scrollLeft < 4; gal.nx.disabled = g.scrollLeft > g.scrollWidth - g.clientWidth - 4; }
    function encaixa(x) { var p = passo(), max = g.scrollWidth - g.clientWidth; glide(g, Math.max(0, Math.min(max, Math.round(x / p) * p)), 650, gst); }
    gal.pv.addEventListener('click', function () { encaixa(g.scrollLeft - passo() * 2); });
    gal.nx.addEventListener('click', function () { encaixa(g.scrollLeft + passo() * 2); });
    g.addEventListener('scroll', function () { requestAnimationFrame(setas); }, { passive: true });
    mouseDrag(g, gst, encaixa); setas();
  }

  /* =====================================================================
     6) GOOGLE: dados do negócio no formato que o Google lê
     ===================================================================== */
  try {
    var ld = { '@context': 'https://schema.org', '@type': C.tipoGoogle || 'LocalBusiness', name: C.nome, url: location.origin + location.pathname };
    if (FONE) ld.telephone = '+' + FONE;
    if (C.descricao) ld.description = C.descricao;
    var og = $('meta[property="og:image"]'); if (og && og.content) ld.image = og.content;
    var e2 = C.endereco || {};
    if (e2.rua || e2.cidade) ld.address = { '@type': 'PostalAddress', streetAddress: e2.rua || undefined, addressLocality: e2.cidade || undefined, addressRegion: e2.uf || undefined, postalCode: e2.cep || undefined, addressCountry: 'BR' };
    if (ig) ld.sameAs = ['https://instagram.com/' + ig];
    var oh = [];
    DIAS.forEach(function (d, i) { faixas(d).forEach(function (f) { oh.push({ '@type': 'OpeningHoursSpecification', dayOfWeek: ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'][i], opens: hm(f[0]), closes: hm(f[1]) }); }); });
    if (oh.length) ld.openingHoursSpecification = oh;
    var sj = document.createElement('script'); sj.type = 'application/ld+json'; sj.textContent = JSON.stringify(ld); document.head.appendChild(sj);
  } catch (e) { /* sem dados estruturados, segue o jogo */ }

  /* =====================================================================
     7) MODO RASCUNHO: avisa o que falta antes de publicar
     ===================================================================== */
  if (vazio(C.nome)) problemas.push('Falta o <code>nome</code> do negócio.');
  if (!/^55\d{10,11}$/.test(FONE)) problemas.push('<code>whatsapp</code> inválido. Formato: 55 + DDD + número, só números (ex: 5581999999999).');
  if (vazio((C.hero || {}).titulo)) problemas.push('Falta o título principal em <code>hero.titulo</code>.');
  if (vazio(C.descricao)) problemas.push('Falta a <code>descricao</code> (aparece no Google).');
  var tt = document.title || '';
  if (!C.nome || tt.indexOf(C.nome) < 0) problemas.push('O <code>&lt;title&gt;</code> lá em cima não tem o nome do cliente.');
  var md = $('meta[name="description"]');
  if (!md || vazio(md.content) || /TROCAR/i.test(md.content)) problemas.push('Preencher a <code>meta description</code> lá em cima (copia a descricao).');
  var ogi = $('meta[property="og:image"]');
  if (!ogi || vazio(ogi.content) || /TROCAR/i.test(ogi.content)) problemas.push('Preencher a <code>og:image</code> (imagem do preview no WhatsApp, endereço completo com https).');
  var cn = $('link[rel="canonical"]');
  if (!cn || /TROCAR/i.test(cn.href)) problemas.push('Preencher o <code>canonical</code> (endereço final do site).');
  (function varre(o, cam) {
    if (typeof o === 'string') { if (/PREENCHER|TROCAR|lorem ipsum/i.test(o)) problemas.push('Texto provisório em <code>' + esc(cam) + '</code>.'); return; }
    if (o && typeof o === 'object') for (var k in o) varre(o[k], cam ? cam + '.' + k : k);
  })(C, '');
  var rascEl = null;
  function mostraRascunho() {
    if (!problemas.length || C.esconderAvisos === true) return;
    if (rascEl) rascEl.remove();
    rascEl = document.createElement('details'); rascEl.className = 'rasc'; rascEl.open = true;
    rascEl.innerHTML = '<summary><span>RASCUNHO: falta ajustar ' + problemas.length + (problemas.length > 1 ? ' coisas' : ' coisa') + '</span><span>ver / esconder</span></summary><ul><li>' + problemas.join('</li><li>') + '</li></ul>';
    document.body.appendChild(rascEl);
  }
  mostraRascunho();
})();
