(() => {
  "use strict";
  const cfg = window.LOJA_CONFIG, raiz = document.getElementById("loja");
  let dados = null;
  // Monta elemento sem innerHTML: texto do lojista nunca vira código.
  function el(tag, props, ...filhos) {
    const n = document.createElement(tag);
    for (const [k, v] of Object.entries(props || {})) { if (v == null || v === false) continue; if (k.startsWith("on")) n.addEventListener(k.slice(2), v); else if (k in n) n[k] = v; else n.setAttribute(k, v); }
    n.append(...filhos.flat(Infinity).filter(f => f != null && f !== false)); return n;
  }
  const reais = c => (c / 100).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
  const dia = d => new Date(d.length === 10 ? d + "T12:00:00" : d).toLocaleDateString("pt-BR", { day: "2-digit", month: "2-digit" });
  const sobre = h => { const [r, g, b] = [1, 3, 5].map(i => parseInt(h.substr(i, 2), 16) / 255).map(v => v <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4); return .2126 * r + .7152 * g + .0722 * b > .179 ? "#0A0A0C" : "#FFFFFF"; };
  // Cópia dentro de outro site (ex.: shtlab.com.br/lariacessorios): cfg.base é a pasta e cfg.slug a loja. Sem eles, o endereço é /<slug>.
  const base = cfg.base || "";
  const partes = () => { const p = location.pathname.slice(base.length).split("/").filter(x => x && x !== "index.html"); return cfg.slug ? [cfg.slug, ...p] : p; };
  // Recarregar numa tela de dentro: a página 404 do site devolve pra cá com ?tela=.
  const tela = cfg.slug && new URLSearchParams(location.search).get("tela");
  if (tela && /^[a-z0-9\/-]+$/i.test(tela)) history.replaceState(history.state, "", base + "/" + tela);
  const esgotado = p => p.tamanhos.length > 0 && !p.tamanhos.some(t => t.tem);
  const vende = p => p.situacao === "ativo" && p.tamanhos.some(t => t.tem);
  const recado = p => p.situacao === "em_breve" ? "Em breve" : p.situacao === "encerrado" ? "Vendas encerradas" : esgotado(p) ? voz("Esgotado", "Esgotada") : !p.tamanhos.length ? "Indisponível" : p.tipo === "pre_venda" ? "Pré-venda" + (p.previsao ? ", previsão " + dia(p.previsao) : "") : p.promo || null;
  // Opções do produto: nenhuma (["Único"]), uma ("M") ou duas ("Preto / M"). Cada combinação pode ter preço próprio.
  const nomes = p => p.opcoes || ["Tamanho"], valores = (p, t) => nomes(p).length > 1 ? t.split(" / ") : [t];
  const custa = (p, t) => t && t.preco || p.preco, menor = p => { const v = p.tamanhos.filter(t => t.tem).concat(p.tamanhos.some(t => t.tem) ? [] : p.tamanhos).map(t => custa(p, t)); return v.length ? [Math.min(...v), Math.max(...v)] : [p.preco, p.preco]; };
  const qual = (p, t) => !t || t === "Único" ? "" : p ? valores(p, t).map((v, i) => (nomes(p)[i] || "Tamanho") + " " + v).join(", ") : t;
  const preco = (p, t) => { const [a, b] = t ? [custa(p, t), custa(p, t)] : menor(p); return el("p", { className: "preco" }, a !== b && el("small", {}, "a partir de"), el("span", {}, reais(a)), p.antes > a && a === p.preco && el("s", { "aria-label": "antes " + reais(p.antes) }, reais(p.antes))); };
  const mini = u => (u || "").replace(/\/fotos\/([a-z0-9-]+)\/(p\d+[ab]?\.webp)$/, "/fotos/$1/m/$2");
  function foto(url, alt, primeira) {
    const c = el("div", { className: "foto" }), semFoto = () => c.replaceChildren(el("span", {}, alt));
    if (!/^https:\/\//.test(url || "")) { semFoto(); return c; }
    c.append(el("img", { alt, loading: primeira ? "eager" : "lazy", decoding: "async", onerror: e => { const i = e.target, cheia = i.src.replace("/m/", "/"); if (i.src !== cheia) i.src = cheia; else semFoto(); }, src: url })); return c;
  }
  const parado = matchMedia("(prefers-reduced-motion:reduce)");
  // Troca de tela suave onde o navegador sabe fazer; a foto tocada vira a foto do produto. Nos outros, troca direto.
  function trocar(href, origem) {
    const vai = () => { history.replaceState({ ...history.state, y: scrollY }, ""); history.pushState({ dentro: true, y: 0 }, "", href); desenhar(); scrollTo({ top: 0, behavior: "instant" }); };
    if (!document.startViewTransition || parado.matches) return vai();
    const nomear = n => { if (n) n.style.viewTransitionName = "foto"; return n; }, a = nomear(origem);
    let b; const t = document.startViewTransition(() => { if (a) a.style.viewTransitionName = ""; vai(); if (a) b = nomear(raiz.querySelector(".fotos .foto")); });
    t.finished.catch(() => {}).then(() => { if (b) b.style.viewTransitionName = ""; }); t.ready.catch(() => {}); t.updateCallbackDone.catch(() => {});
  }
  const ir = (href, props, ...f) => el("a", { ...props, href, onclick: e => { if (e.metaKey || e.ctrlKey || e.shiftKey || e.button) return; e.preventDefault(); const c = e.currentTarget; trocar(href, c.querySelector(".foto") || (c.closest(".capa") && raiz.querySelector(".capa .foto"))); } }, ...f);
  // Entrada em cascata: roda uma vez, só na primeira tela aberta. Sem suporte ou com "reduzir movimento", tudo já aparece.
  let olho = null, estreou = false;
  function estrear() {
    if (estreou) return; estreou = true; if (!window.IntersectionObserver || parado.matches) return;
    olho = new IntersectionObserver(l => l.forEach(x => { if (x.isIntersecting) { x.target.classList.add("on"); olho.unobserve(x.target); } }), { rootMargin: "0px 0px -6% 0px" });
    raiz.querySelectorAll(".grade>li,.titulo").forEach(n => { n.style.setProperty("--d", (n.tagName === "LI" ? [...n.parentNode.children].indexOf(n) % 4 : 0) * 90 + "ms"); n.classList.add("rv"); olho.observe(n); });
  }
  // Frase da capa: palavra por palavra, com a última na cor da loja quando dá leitura.
  function frase(t) {
    const p = t.trim().split(/\s+/), h = el("h1", { className: "frase" });
    h.style.setProperty("--k", Math.max(.38, Math.min(1, Math.sqrt(24 / t.length), 10 / Math.max(...p.map(w => w.length)))).toFixed(3)); // frase comprida, letra menor
    p.forEach((w, i) => { const s = el("span", { className: "pal" + (p.length > 1 && i === p.length - 1 ? " cor" : "") }, w); s.style.setProperty("--i", i); h.append(s, i < p.length - 1 ? " " : ""); });
    return h;
  }
  // Estilo cartaz: a frase ocupa a largura toda, no tamanho que couber.
  function esticar() {
    const h = raiz.querySelector(".frase"); if (!h || document.documentElement.dataset.estilo !== "cartaz") return;
    const larg = h.clientWidth, alto = innerHeight * (innerWidth < 760 ? .32 : .46), pal = [...h.children]; if (!larg || !pal.length) return;
    h.style.fontSize = "100px"; const w = pal.map(x => x.getBoundingClientRect().width), vao = 24; let melhor = 0;
    for (let n = 1; n <= Math.min(4, pal.length); n++) { // tenta 1 a 4 linhas e fica com a letra maior
      let a = Math.max(...w), b = w.reduce((s, x) => s + x + vao, 0);
      for (let k = 0; k < 18; k++) { const m = (a + b) / 2; let li = 1, x = 0; for (const q of w) { if (x && x + vao + q > m) { li++; x = q; } else x += (x ? vao : 0) + q; } if (li <= n) b = m; else a = m; }
      melhor = Math.max(melhor, Math.min(larg / b * 98.5, alto / n / 1.16));
    }
    h.style.fontSize = Math.max(34, Math.min(melhor, 330)).toFixed(1) + "px";
  }
  addEventListener("resize", esticar); if (document.fonts) document.fonts.addEventListener("loadingdone", esticar);
  const inicio = () => cfg.slug ? base : "/" + dados.loja.slug, linkProd = p => inicio() + "/" + p.id;

  // ---------- sacola: fica só no aparelho do cliente e guarda produto, tamanho e quantidade. Preço vem sempre do servidor. ----------
  const chaveSacola = () => "sacola:" + dados.loja.slug;
  let naMemoria = null; // celular com armazenamento bloqueado: a sacola vale até fechar a página
  function sacola() {
    let s = naMemoria; if (!s) try { s = JSON.parse(localStorage.getItem(chaveSacola())); } catch { /* bloqueado */ }
    return Array.isArray(s) ? s.filter(i => i && typeof i.id === "string" && typeof i.t === "string" && Number.isInteger(i.q) && i.q > 0 && i.q < 100).slice(0, 50) : [];
  }
  function guardar(s) { try { localStorage.setItem(chaveSacola(), JSON.stringify(s)); } catch { naMemoria = s; } contar(); }
  const total = () => sacola().reduce((n, i) => n + i.q, 0);
  function contar() {
    const b = document.getElementById("sacola"); if (!b) return; const n = total(); b.classList.toggle("tem", n > 0);
    if (!delicado()) { b.textContent = "Sacola (" + n + ")"; return; }
    b.hidden = !n; b.querySelector("i").textContent = n; b.setAttribute("aria-label", "Sacola com " + n + (n === 1 ? " peça" : " peças"));
  }
  async function rpc(nome, corpo) {
    const r = await fetch(cfg.url + "/rest/v1/rpc/" + nome, { method: "POST", headers: { "Content-Type": "application/json", apikey: cfg.chave }, body: JSON.stringify(corpo) });
    if (!r.ok) throw new Error(r.status); return r.json();
  }

  const delicado = () => dados.loja.estilo === "delicado";
  const texto = k => (dados.loja.textos || {})[k];
  // Voz da loja delicada: suave, feminina, sem gíria. As outras lojas seguem no texto delas.
  const voz = (comum, suave) => delicado() ? suave : comum;
  const fora = (href, props, ...f) => el("a", { ...props, href, target: "_blank", rel: "noopener" }, ...f);
  const zap = msg => "https://wa.me/" + dados.loja.whatsapp + (msg ? "?text=" + encodeURIComponent(msg) : "");
  const insta = () => "https://instagram.com/" + dados.loja.instagram;
  const grupo = () => /^https:\/\/chat\.whatsapp\.com\/[A-Za-z0-9]+$/.test(texto("grupo") || "") ? texto("grupo") : "";
  // Ícones desenhados aqui: nada vem de fora.
  const TRACOS = {
    menu: "M3 7h18M3 12h12M3 17h18", fechar: "M6 6l12 12M18 6L6 18", voltar: "M15 5l-7 7 7 7", seta: "M9 5l7 7-7 7",
    sacola: "M5 8h14l-1 12H6L5 8zM9 10V6.5a3 3 0 0 1 6 0V10",
    instagram: "M8 3.5h8A4.5 4.5 0 0 1 20.500 8v8a4.500 4.500 0 0 1-4.500 4.500H8A4.500 4.500 0 0 1 3.500 16V8A4.500 4.500 0 0 1 8 3.500zM12 8.200a3.800 3.800 0 1 0 0 7.600 3.800 3.800 0 0 0 0-7.600zM17 6.800h.010",
    whatsapp: "M3.500 20.500l1.300-4.200a8.500 8.500 0 1 1 3 3l-4.300 1.200zM9 8.300c-.700.400-.900 1.500-.300 2.800a9 9 0 0 0 4.300 4.200c1.200.500 2.200.200 2.600-.700l.100-.800-2-1-.900 1c-1.400-.500-2.400-1.500-3-2.800l.800-.900-.800-2z",
    local: "M12 21s-6.500-6-6.500-11a6.500 6.500 0 0 1 13 0c0 5-6.500 11-6.500 11zM12 7.600a2.400 2.400 0 1 0 0 4.800 2.400 2.400 0 0 0 0-4.800z",
    lixo: "M5 7h14M10 4h4M7 7l1 13h8l1-13M10 11v5M14 11v5", certo: "M5 12.500l4.500 4.500L19 7.500", brilho: "M12 3c.800 5.500 3.500 8.200 9 9-5.500.800-8.200 3.500-9 9-.800-5.500-3.500-8.200-9-9 5.500-.800 8.200-3.500 9-9z"
  };
  function icone(n) {
    const ns = "http://www.w3.org/2000/svg", g = document.createElementNS(ns, "svg"), p = document.createElementNS(ns, "path");
    g.setAttribute("viewBox", "0 0 24 24"); g.setAttribute("class", "ic ic-" + n); g.setAttribute("aria-hidden", "true"); p.setAttribute("d", TRACOS[n]); g.append(p); return g;
  }
  const marca = () => { const p = dados.loja.nome.trim().split(/\s+/), fim = p.length > 2 ? p.pop() : ""; return el("span", { className: "assina" }, el("b", {}, p.join(" ")), fim && el("small", {}, fim)); };

  // Ir pra um trecho da página inicial, de qualquer tela.
  function irPara(id) {
    const rolar = () => { const a = document.getElementById(id); if (a) a.scrollIntoView({ behavior: parado.matches ? "instant" : "smooth", block: "start" }); };
    if (partes().length > 1) trocar(inicio()); requestAnimationFrame(() => setTimeout(rolar, 60));
  }
  function menu() {
    const d = el("dialog", { className: "gaveta", "aria-label": "Menu" }), fecha = () => { d.close(); d.remove(); };
    const vai = (rot, f) => el("button", { type: "button", onclick: () => { fecha(); f(); } }, rot, icone("seta"));
    d.append(el("div", {},
      el("div", { className: "cab" }, marca(), el("button", { type: "button", className: "redondo", "aria-label": "Fechar menu", onclick: fecha }, icone("fechar"))),
      el("nav", {}, vai("Início", () => { if (partes().length > 1) trocar(inicio()); else scrollTo({ top: 0, behavior: parado.matches ? "instant" : "smooth" }); }),
        texto("sobre") && vai("Quem somos", () => trocar(inicio() + "/sobre")), vai("Como comprar", () => trocar(inicio() + "/comprar")), vai("Contato", () => irPara("contato"))),
      el("h2", {}, "Coleção"),
      el("nav", { className: "menor" }, categorias().map((c, i) => vai(c, () => irPara("c-" + i)))),
      el("div", { className: "redes" }, grupo() && fora(grupo(), { className: "bt" }, icone("brilho"), "Entrar no grupo VIP"), dados.loja.whatsapp && fora(zap(), { className: "bt leve" }, icone("whatsapp"), "WhatsApp"), dados.loja.instagram && fora(insta(), { className: "bt leve" }, icone("instagram"), "Instagram"))));
    d.addEventListener("click", e => { if (e.target === d) fecha(); }); d.addEventListener("cancel", () => d.remove());
    document.body.append(d); d.showModal();
  }
  const assinaturaShtlab = () => fora("https://www.shtlab.com.br", { className: "ass" }, "Desenvolvido por ", el("img", { src: base + "/mark.webp", alt: "", width: 22, height: 22 }), el("b", {}, "shtlab"));
  function encerramento() {
    const l = dados.loja;
    return el("footer", { className: "fim", id: "contato" },
      el("div", { className: "larg" }, icone("brilho"), marca(), texto("frase") && el("p", { className: "lema" }, texto("frase")),
        grupo() && el("div", { className: "vip" }, el("h2", {}, "Grupo VIP"), el("p", {}, "Participe do nosso grupo no WhatsApp."), fora(grupo(), { className: "bt" }, icone("whatsapp"), "Entrar no grupo VIP")),
        el("h2", {}, "Atendimento personalizado"),
        el("div", { className: "redes" }, l.whatsapp && fora(zap(), { className: "bt leve" }, icone("whatsapp"), "WhatsApp"), l.instagram && fora(insta(), { className: "bt leve" }, icone("instagram"), "@" + l.instagram)),
        el("nav", {}, el("button", { type: "button", onclick: menu }, icone("menu"), "Menu"), texto("sobre") && ir(inicio() + "/sobre", {}, "Quem somos"), ir(inicio() + "/comprar", {}, "Como comprar")),
        assinaturaShtlab()));
  }
  function moldura(...miolo) {
    const l = dados.loja, logo = /^https:\/\//.test(l.logo || "");
    // Ícone da aba da própria loja: fica ao lado do logo, em /fotos/<loja>/icone.png.
    const icone_aba = /\/fotos\/[a-z0-9-]+\/logo\.webp$/.test(l.logo || "") && l.logo.replace(/logo\.webp$/, "icone.png"), aba = document.querySelector("link[rel=icon]");
    if (icone_aba && aba && aba.href !== icone_aba) aba.href = icone_aba;
    document.querySelectorAll(".brinde,.gaveta").forEach(n => n.remove());
    if (delicado()) {
      const n = total();
      raiz.replaceChildren(
        el("header", { className: "topo" }, el("div", { className: "larg" },
          el("button", { type: "button", className: "redondo", "aria-label": "Menu", onclick: menu }, icone("menu")),
          ir(inicio(), { className: "marca" }, marca()),
          el("div", { className: "icones" }, grupo() && fora(grupo(), { className: "vipbt", "aria-label": "Entrar no grupo VIP" }, el("span", {}, "Grupo "), el("b", {}, "VIP")), l.instagram && fora(insta(), { className: "redondo", "aria-label": "Instagram" }, icone("instagram")), l.whatsapp && fora(zap(), { className: "redondo", "aria-label": "WhatsApp" }, icone("whatsapp")),
            ir(inicio() + "/sacola", { id: "sacola", className: "redondo" + (n ? " tem" : ""), hidden: !n, "aria-label": "Sacola com " + n + (n === 1 ? " peça" : " peças") }, icone("sacola"), el("i", {}, String(n)))))),
        el("main", { tabIndex: -1 }, ...miolo), encerramento());
      return rolou();
    }
    raiz.replaceChildren(
      el("header", { className: "topo" }, el("div", { className: "larg" }, ir(inicio(), { className: "marca" }, logo ? el("img", { src: l.logo, alt: l.nome }) : l.nome), ir(inicio() + "/sacola", { id: "sacola", className: total() ? "tem" : "" }, "Sacola (" + total() + ")"))),
      el("main", { tabIndex: -1 }, ...miolo),
      el("footer", {}, el("div", { className: "larg" }, l.whatsapp && fora(zap(), {}, "WhatsApp"), l.instagram ? fora(insta(), {}, "@" + l.instagram) : el("span", {}, l.nome), assinaturaShtlab())));
  }
  // A marca da capa encolhe e sobe pro cabeçalho conforme rola; o botão da categoria em que a pessoa está fica marcado.
  let quadro = 0;
  function rolou() {
    quadro = 0; if (!dados || !delicado()) return;
    const capa = raiz.querySelector(".dl-capa"), p = capa ? Math.max(0, Math.min(1, scrollY / 190)) : 1, t = raiz.querySelector(".topo"); if (!t) return;
    t.style.setProperty("--m", Math.max(0, Math.min(1, (p - .45) / .55)).toFixed(3)); t.classList.toggle("solto", scrollY > 8); if (capa) capa.style.setProperty("--p", p.toFixed(3));
    const chips = raiz.querySelector(".chips"); if (!chips) return;
    let atual = ""; raiz.querySelectorAll("#pecas .vit").forEach(v => { if (v.getBoundingClientRect().top < 180) atual = v.id; }); marcar(chips, atual);
  }
  addEventListener("scroll", () => { if (!quadro) quadro = requestAnimationFrame(rolou); }, { passive: true });
  // Aviso de que entrou na sacola: aparece embaixo, não mexe na página e some sozinho.
  let relogio = 0;
  function brinde(p, qtd, msg) {
    document.querySelectorAll(".brinde").forEach(n => n.remove()); clearTimeout(relogio);
    const some = () => n.remove();
    const n = el("div", { className: "brinde", role: "status" },
      el("div", { className: "quem" }, foto(mini(p.fotos[0]), p.nome, true), el("div", {}, el("b", {}, icone("certo"), msg), el("span", {}, p.nome + (qtd > 1 ? " (" + qtd + ")" : ""))), el("button", { type: "button", className: "redondo", "aria-label": "Fechar aviso", onclick: some }, icone("fechar"))),
      el("div", { className: "dois" }, el("button", { type: "button", className: "bt leve", onclick: some }, voz("Continuar vendo", "Continuar olhando")), ir(inicio() + "/sacola", { className: "bt", onclick: undefined }, "Ver sacola")));
    document.body.append(n); n.querySelector(".dois a").addEventListener("click", some); relogio = setTimeout(some, 7000);
    const b = document.getElementById("sacola"); if (b) { b.classList.remove("pulo"); void b.offsetWidth; b.classList.add("pulo"); }
  }
  function vitrine() {
    if (dados.loja.estilo === "delicado") return delicada();
    const { loja, produtos } = dados, capa = produtos.find(p => p.destaque && vende(p)), resto = produtos.filter(p => p !== capa);
    document.title = loja.nome;
    const seta = () => el("i", { "aria-hidden": "true" }, "\u2192"), lista = capa && produtos.length > 3 ? resto : produtos, n = lista.length;
    const temFoto = capa && /^https:\/\//.test(capa.fotos[0] || "");
    moldura(
      capa ? el("section", { className: "capa" + (temFoto ? "" : " seca") }, el("div", { className: "larg" },
        frase(loja.chamada || capa.nome),
        temFoto && el("div", { className: "palco" }, foto(capa.fotos[0], capa.nome, true)),
        el("div", { className: "txt" }, el("div", { className: "oferta" }, loja.chamada && el("p", { className: "qual" }, capa.nome), preco(capa), recado(capa) && el("p", { className: "nota" }, recado(capa))), ir(linkProd(capa), { className: "bt" }, nomes(capa).length && capa.tamanhos.length > 1 ? "Escolher " + nomes(capa)[0].toLowerCase() : "Comprar", seta()))))
        : el("div", { className: "larg so" }, frase(loja.chamada || loja.nome)),
      n > 0 && el("section", { className: "larg vit" }, el("h2", { className: "titulo" }, lista === resto ? "Mais produtos" : "Produtos"), el("ul", { className: "grade n" + (n < 3 ? 2 : n % 3 && n % 4 === 0 ? 4 : 3) }, lista.map((p, i) => el("li", {}, cartao(p, !capa && i < 2))))),
      !produtos.length && el("p", { className: "nota larg" }, voz("Os produtos chegam já já.", "Em breve, novidades por aqui.")));
    esticar(); estrear();
  }
  // ---------- estilo delicado: marca no alto, peças em destaque flutuando e o catálogo corrido, categoria por categoria ----------
  const PRIMEIRAS = 4, categorias = () => [...new Set([...dados.produtos].sort((a, b) => !!a.destaque - !!b.destaque).map(p => p.categoria).filter(Boolean))];
  const grade = lista => el("ul", { className: "grade n4" }, lista.map(p => el("li", {}, cartao(p))));
  const abertas = () => (history.state && history.state.abertas) || [];
  function secao(c, i) {
    const l = [...(c ? dados.produtos.filter(p => p.categoria === c) : dados.produtos)].sort((a, b) => esgotado(a) - esgotado(b)), // esgotadas vão pro fim
      resto = l.slice(PRIMEIRAS), ul = grade(l.slice(0, PRIMEIRAS)), nome = (c || "peças").toLowerCase();
    const sec = el("section", { className: "vit", id: "c-" + i });
    const botao = resto.length > 0 && el("button", { type: "button", className: "bt leve ver" }), atalho = resto.length > 0 && el("button", { type: "button", className: "menos", hidden: true }, "ver menos");
    const mostrar = (aberta, anima) => {
      while (ul.children.length > PRIMEIRAS) ul.lastChild.remove();
      if (aberta) ul.append(...resto.map((p, k) => el("li", { className: anima && k < 8 ? "novo" : "", style: "--d:" + (k % 4) * 70 + "ms" }, cartao(p))));
      if (botao) { botao.textContent = aberta ? "Ver menos" : "Ver " + nome + " (" + l.length + ")"; botao.setAttribute("aria-expanded", String(aberta)); atalho.hidden = !aberta; }
      sec.classList.toggle("aberta", aberta);
    };
    // Abrir entra no histórico: o voltar do celular fecha, sem sair da loja.
    const abrir = () => { history.replaceState({ ...history.state, y: scrollY }, ""); history.pushState({ abertas: [...abertas(), c], ultima: c, y: scrollY }, ""); mostrar(true, true); };
    const fechar = () => {
      if (history.state && history.state.ultima === c) return history.back();
      history.replaceState({ ...history.state, abertas: abertas().filter(x => x !== c) }, ""); mostrar(false); sec.scrollIntoView({ block: "start" });
    };
    if (botao) { botao.onclick = () => sec.classList.contains("aberta") ? fechar() : abrir(); atalho.onclick = fechar; }
    sec.append(el("h2", { className: "titulo" }, c || "Coleção"), atalho || "", ul, botao || "");
    sec.mostrar = aberta => { if (botao && aberta !== sec.classList.contains("aberta")) { mostrar(aberta); return true; } return false; };
    sec.categoria = c; mostrar(abertas().includes(c));
    return sec;
  }
  function marcar(chips, id) {
    let mudou = null;
    [...chips.firstChild.children].forEach(b => { const on = b.dataset.c === id; if (on && b.getAttribute("aria-current") !== "true") mudou = b; b.setAttribute("aria-current", String(on)); });
    if (mudou) chips.firstChild.scrollTo({ left: mudou.offsetLeft - (chips.firstChild.clientWidth - mudou.offsetWidth) / 2, behavior: parado.matches ? "auto" : "smooth" });
  }
  // Peças do topo: o destaque da loja e a primeira peça de cada outra categoria, até quatro. O banco só deixa um destaque por loja.
  function vitrinados(todas) {
    const l = dados.produtos.filter(p => p.destaque && vende(p));
    for (const c of todas) { if (l.length >= 4) break; if (l.some(p => p.categoria === c)) continue; const p = dados.produtos.find(x => x.categoria === c && vende(x)); if (p) l.push(p); }
    return l;
  }
  const passos = () => el("ol", { className: "passos" }, voz([["Escolhe", "Toca na peça, vê os detalhes e põe na sacola."], ["Fecha o pedido", "Deixa teu nome e WhatsApp e manda tua localização ou o endereço."], ["Paga e recebe", "Paga no Pix e manda o comprovante no WhatsApp. A loja combina a entrega contigo."]], [["Escolha", "Toque na peça, veja os detalhes e adicione à sua sacola."], ["Finalize o pedido", "Informe seu nome e WhatsApp e compartilhe sua localização ou o endereço."], ["Pagamento e entrega", "O pagamento é feito por Pix. Após a confirmação do pedido, combinamos a entrega pelo WhatsApp."]]).map(([a, b], i) => el("li", {}, el("i", {}, String(i + 1)), el("div", {}, el("b", {}, a), el("p", {}, b)))));
  function delicada() {
    const { loja, produtos } = dados, todas = categorias(), arcos = vitrinados(todas), sobre = texto("sobre");
    const chips = todas.length > 1 && el("nav", { className: "chips", "aria-label": "Categorias" }, el("div", { className: "larg" }, todas.map((c, i) => { const b = el("button", { type: "button", onclick: () => irPara("c-" + i) }, c); b.dataset.c = "c-" + i; return b; })));
    document.title = loja.nome;
    moldura(el("section", { className: "dl-capa" }, el("div", { className: "larg" },
      el("div", { className: "portal" }, el("h1", {}, /^https:\/\//.test(loja.logo || "") ? el("img", { className: "dl-logo", src: loja.logo, alt: loja.nome, width: 900, height: 527 }) : loja.nome),
        loja.chamada && el("p", { className: "dl-frase" }, loja.chamada), el("p", { className: "dl-tipo" }, "Semijoias · Pratas · Acessórios"),
        el("button", { type: "button", className: "bt", onclick: () => irPara("pecas") }, "Ver a coleção")),
      arcos.length > 2 && el("ul", { className: "mosaico" }, arcos.slice(0, 3).map((p, i) => el("li", { style: "--i:" + i }, ir(linkProd(p), { className: "peca" }, foto(i ? mini(p.fotos[0]) : p.fotos[0], p.nome, true), el("span", {}, el("b", {}, p.nome), el("small", {}, reais(menor(p)[0])))))))))  ,
      chips || null, el("div", { id: "pecas", className: "larg" }, (todas.length ? todas : [""]).map(secao)), !produtos.length && el("p", { className: "nota larg" }, voz("Os produtos chegam já já.", "Em breve, novidades por aqui.")),
      sobre && el("section", { className: "historia larg" }, el("h2", { className: "titulo" }, "Nossa história"), el("p", {}, sobre[0]), ir(inicio() + "/sobre", { className: "bt leve" }, "Ler a história completa")),
      el("section", { className: "como larg" }, el("h2", { className: "titulo" }, "Como comprar"), passos()));
    estrear();
  }
  const botaoVoltar = (destino) => el("a", { className: "voltar" + (delicado() ? " pilula" : ""), href: inicio(), onclick: e => { e.preventDefault(); if (history.state && history.state.dentro) history.back(); else { trocar(inicio()); if (destino) irPara(destino); } } }, delicado() ? [icone("voltar"), "Voltar"] : "Voltar pra loja");
  function pagina(qual) {
    const sobre = texto("sobre") || [];
    document.title = (qual === "sobre" ? "Quem somos" : "Como comprar") + " | " + dados.loja.nome;
    moldura(el("div", { className: "larg artigo" }, botaoVoltar(),
      qual === "sobre" ? [el("h1", { className: "titulo" }, "Quem somos"), sobre.map(t => el("p", {}, t)), texto("frase") && el("p", { className: "lema" }, texto("frase"))] : [el("h1", { className: "titulo" }, "Como comprar"), passos()],
      el("button", { type: "button", className: "bt", onclick: () => irPara("pecas") }, "Ver a coleção")));
  }
  const cartao = (p, cedo) => ir(linkProd(p), { className: "item" + (vende(p) ? "" : " fora") }, foto(mini(p.fotos[0]), p.nome, cedo), el("div", { className: "leg" }, el("b", {}, p.nome), preco(p), recado(p) && el("span", { className: "nota" }, recado(p))));
  function produto(p) {
    const { loja } = dados; document.title = p.nome + " | " + loja.nome;
    const fotos = p.fotos.filter(f => /^https:\/\//.test(f)), trilho = el("div", { className: "fotos", tabIndex: fotos.length > 1 ? 0 : -1, role: "group", "aria-label": "Fotos" }, (fotos.length ? fotos : [null]).map((f, i) => foto(f, fotos.length > 1 ? `${p.nome}, foto ${i + 1}` : p.nome, !i)));
    const minis = fotos.length > 1 && el("div", { className: "minis" }, fotos.map((f, i) => el("button", { type: "button", "aria-label": "Foto " + (i + 1), "aria-current": String(!i), onclick: () => trilho.scrollTo({ left: trilho.clientWidth * i, behavior: matchMedia("(prefers-reduced-motion:reduce)").matches ? "auto" : "smooth" }) }, el("img", { src: mini(f), alt: "", loading: "lazy" }))));
    if (minis) trilho.addEventListener("scroll", () => { const n = Math.round(trilho.scrollLeft / trilho.clientWidth); [...minis.children].forEach((b, i) => b.setAttribute("aria-current", String(i === n))); }, { passive: true });
    let barra = null; const aviso = el("p", { className: "aviso", role: "alert" }), ops = nomes(p), sem = !ops.length, valor = el("div", { "aria-live": "polite" }, preco(p));
    const marcado = i => { const m = raiz.querySelector(`[name=tam${i || ""}]:checked`); return m && m.value; };
    const achar = vs => p.tamanhos.find(t => t.t === vs.join(" / ")), escolhida = () => sem ? p.tamanhos[0] : achar(ops.map((_, i) => marcado(i) || ""));
    const listas = ops.map((_, i) => [...new Set(p.tamanhos.map(t => valores(p, t.t)[i]))]);
    // A primeira opção apaga o que não tem em nenhuma combinação; a segunda depende da primeira.
    const tem = (i, v, outra) => p.situacao === "ativo" && p.tamanhos.some(t => { const x = valores(p, t.t); return t.tem && x[i] === v && (outra == null || x[1 - i] === outra); });
    const mudou = i => { aviso.textContent = ""; if (ops.length > 1 && i === 0) raiz.querySelectorAll("[name=tam1]").forEach(x => { x.disabled = !tem(1, x.value, marcado(0)); if (x.disabled) x.checked = false; }); const c = escolhida(); valor.replaceChildren(preco(p, c)); if (barra) barra.querySelector(".preco").replaceWith(preco(p, c)); };
    const tams = !sem && p.tamanhos.length > 0 && el("div", { className: "ops" }, ops.map((n, i) => el("fieldset", {}, el("legend", {}, n), el("div", { className: "tams" }, listas[i].map(v => el("label", {}, el("input", { type: "radio", name: "tam" + (i || ""), value: v, disabled: !tem(i, v), checked: listas[i].length === 1 && tem(i, v), onchange: () => mudou(i) }), el("span", {}, v)))))));
    const ver = ir(inicio() + "/sacola", { className: "bt leve", hidden: true }, "Ver sacola");
    const por = () => {
      const falta = ops.findIndex((_, i) => !marcado(i)), c = escolhida();
      if (falta >= 0 || !c) { aviso.textContent = voz("Escolhe: ", "Selecione: ") + ops[Math.max(falta, 0)].toLowerCase() + "."; const x = raiz.querySelector(`[name=tam${falta > 0 ? falta : ""}]:enabled`); if (x) x.focus(); return false; }
      entrar(c).catch(() => {}); return true;
    };
    // Entra na sacola e pergunta ao servidor se tem essa quantidade: se não tiver, volta pro que tem.
    const entrar = async c => {
      const s = sacola(); let i = s.find(x => x.id === p.id && x.t === c.t);
      if (i) i.q = Math.min(i.q + 1, 99); else s.push(i = { id: p.id, t: c.t, q: 1 });
      guardar(s); aviso.textContent = sem ? voz("Na sacola.", "Adicionada à sacola.") : voz("Na sacola: ", "Adicionada à sacola: ") + qual(p, c.t) + "."; ver.hidden = delicado();
      if (botao && delicado()) botao.replaceChildren(icone("certo"), "Adicionada");
      let msg = voz("Entrou na sacola", "Adicionada à sacola");
      if (i.q > 1) try {
        const r = await rpc("cotar", { p_slug: dados.loja.slug, p_itens: s, p_uf: null, p_cidade: null }), it = r.itens && r.itens.find(x => x.id === p.id && x.t === c.t);
        if (it && it.problema === "pouco" && it.max > 0) { i.q = it.max; guardar(s); msg = voz("Só tem " + it.max + ", já tá na sacola", "Temos apenas " + it.max + ", já na sua sacola"); aviso.textContent = msg + "."; }
      } catch { /* a sacola confere de novo */ }
      if (botao && botao.isConnected) brinde(p, i.q, msg);
    };
    const outros = dados.produtos.filter(x => x !== p && vende(x)).sort((a, b) => (b.categoria === p.categoria) - (a.categoria === p.categoria)).slice(0, loja.estilo === "delicado" ? 12 : 3), botao = vende(p) && el("button", { type: "button", className: "bt", onclick: por }, voz("Pôr na sacola", "Adicionar à sacola"));
    barra = botao && !delicado() && el("div", { className: "barra" }, el("div", {}, el("b", {}, p.nome), preco(p)), el("button", { type: "button", className: "bt", onclick: () => { if (!por()) tams.scrollIntoView({ block: "center" }); else barra.querySelector("b").textContent = "Na sacola"; } }, "Comprar"));
    const volta = botaoVoltar(p.categoria && delicado() ? "c-" + categorias().indexOf(p.categoria) : "");
    const corpo = [el("h1", {}, p.nome), valor, recado(p) && el("p", { className: "nota" }, recado(p)), p.encerra && p.situacao === "ativo" && el("p", { className: "nota" }, "Vendas até " + dia(p.encerra)), p.resumo && el("p", {}, p.resumo), tams, aviso, botao, ver, p.detalhes && el("p", { className: "det" }, p.detalhes)];
    // "+" abre e fecha deslizando. Sem suporte ou com "reduzir movimento", abre direto.
    const dobra = (titulo, aberta, ...f) => {
      const miolo = el("div", {}, ...f); let anda = null;
      const d = el("details", { open: aberta }, el("summary", { onclick: e => {
        if (parado.matches || !miolo.animate) return;
        e.preventDefault();
        const abre = !d.open || d.classList.contains("fechando"), agora = () => ({ height: miolo.offsetHeight + "px", paddingBottom: getComputedStyle(miolo).paddingBottom, opacity: getComputedStyle(miolo).opacity });
        const nada = { height: "0px", paddingBottom: "0px", opacity: 0 }, de = d.open ? agora() : nada;
        if (anda) anda.cancel();
        d.open = true; d.classList.toggle("fechando", !abre);
        const eu = anda = miolo.animate([de, abre ? agora() : nada], { duration: abre ? 700 : 550, easing: "cubic-bezier(.22,1,.36,1)", fill: "forwards" });
        eu.onfinish = () => { if (!abre) d.open = false; d.classList.remove("fechando"); eu.cancel(); if (anda === eu) anda = null; };
      } }, titulo), miolo);
      return d;
    };
    if (delicado()) {
      // Esgotada: no lugar de comprar, a cliente pede pra ser avisada. O link vai junto porque há peças de nome parecido.
      if (p.situacao === "ativo" && esgotado(p) && loja.whatsapp) corpo.splice(corpo.indexOf(tams), 0, fora(zap(`Olá! Gostaria de ser avisada quando a peça "${p.nome}" chegar. ${location.href}`), { className: "bt avise" }, icone("whatsapp"), "Me avise quando chegar"));
      corpo.unshift(p.categoria && el("p", { className: "sobretitulo" }, p.categoria));
      corpo.push(loja.whatsapp && fora(zap(`Olá! Gostaria de tirar uma dúvida sobre a peça "${p.nome}" (${reais(menor(p)[0])}).`), { className: "bt leve" }, icone("whatsapp"), "Tire sua dúvida no WhatsApp"),
        el("div", { className: "dobras" },
          dobra("Sobre a peça", true, el("ul", {}, p.categoria && el("li", {}, "Categoria: " + p.categoria), el("li", {}, vende(p) ? "Disponível" : recado(p) || "Indisponível"), el("li", {}, "Em caso de dúvida sobre tamanho, cor ou material, fale conosco pelo WhatsApp."))),
          dobra("Entrega e pagamento", false, el("p", {}, "O pagamento é feito por Pix. Após a confirmação do pedido, combinamos a entrega pelo WhatsApp. O envio é feito por Uber Moto ou similar, com o valor por conta da cliente.")),
          texto("cuidados") && /conjunto|colar|brinco|pulseira|rel/i.test(p.categoria || "") && dobra("Como cuidar", false, el("p", {}, texto("cuidados")))));
    }
    moldura(el("div", { className: "larg" }, volta, el("article", { className: "prod" }, el("div", {}, trilho, minis), el("div", { className: "txt" }, corpo)),
      outros.length > 0 && el("section", { className: "vit leva" }, el("h2", { className: "titulo" }, voz("Leva também", "Você também pode gostar")), el("ul", { className: "grade n" + Math.max(outros.length, 2) }, outros.map(x => el("li", {}, cartao(x)))))), barra);
    if (barra && window.IntersectionObserver) new IntersectionObserver(([x]) => barra.classList.toggle("on", !x.isIntersecting && x.boundingClientRect.top !== 0)).observe(botao);
    estrear();
  }
  // ---------- tela da sacola: itens, endereço e entrega ----------
  const PROBLEMA = { fechado: "Não está mais à venda", acabou: "Acabou", pouco: "Não tem essa quantidade" };
  const ENTREGA = { motoqueiro: "Motoqueiro", correios: "Correios", retirada: "Retirar na loja", combinar: "Entrega a combinar" };
  const UFS = "AC AL AM AP BA CE DF ES GO MA MG MS MT PA PB PE PI PR RJ RN RO RR RS SC SE SP TO".split(" ");
  const fim = { nome: "", zap: "", cep: "", rua: "", numero: "", comp: "", bairro: "", cidade: "", uf: "", obs: "", entrega: "", local: null }; // só na memória: endereço não fica gravado no aparelho
  function telaSacola() {
    document.title = "Sacola | " + dados.loja.nome;
    const lista = el("ul", { className: "linhas" }), erro = el("p", { className: "aviso", role: "alert" }), conta = el("div", { className: "conta", "aria-live": "polite" }), opcoes = el("div", { className: "opcoes" }), fecha = el("div", { className: "txt" }), recadoQtd = el("p", { className: "recado", role: "status" });
    let vez = 0, cot = null, espera;
    const vazia = () => moldura(el("div", { className: "larg meio" }, delicado() && el("span", { className: "bolha" }, icone("sacola")), el("h1", {}, voz("Tua sacola está vazia", "Sua sacola está vazia")), ir(inicio(), { className: "bt" }, voz("Ver os produtos", "Ver a coleção"))));
    if (!sacola().length) return vazia();
    const mudar = (it, q) => { const s = sacola(), i = s.findIndex(x => x.id === it.id && x.t === it.t); if (i < 0) return; recadoQtd.textContent = ""; if (q < 1) s.splice(i, 1); else s[i].q = Math.min(q, 99); guardar(s); if (!s.length) return vazia(); cotar(); };
    const linha = (a, b, f) => el("div", { className: f ? "forte" : "" }, el("span", {}, a), el("span", {}, b));
    // Pediu mais do que tem: fica com o que tem e avisa.
    function acertar(c) {
      const s = sacola(); let mexeu = "";
      for (const it of c.itens) if (it.problema === "pouco" && it.max > 0) { const x = s.find(y => y.id === it.id && y.t === it.t); if (x) { x.q = it.max; mexeu = voz("Só tem " + it.max + " de " + it.nome + ". Ajustei pra ti.", "Temos apenas " + it.max + " de " + it.nome + ". Ajustamos a quantidade para você."); } }
      if (mexeu) { guardar(s); recadoQtd.textContent = mexeu; }
      return !!mexeu;
    }
    let certeza = 0;
    const limpar = el("button", { type: "button", className: "limpar", onclick: () => {
      if (!certeza) { limpar.replaceChildren(voz("Toca de novo pra esvaziar", "Toque novamente para confirmar")); limpar.classList.add("certo"); certeza = setTimeout(() => { certeza = 0; limpar.classList.remove("certo"); limpar.replaceChildren(icone("lixo"), voz("Limpar sacola", "Esvaziar sacola")); }, 4000); return; }
      clearTimeout(certeza); guardar([]); vazia();
    } }, icone("lixo"), voz("Limpar sacola", "Esvaziar sacola"));
    function pintar() {
      lista.replaceChildren(...cot.itens.map(it => { const p = dados.produtos.find(x => x.id === it.id), nome = it.nome || (p && p.nome) || "Produto", de = nome + " " + qual(p, it.t);
        return el("li", {}, p ? ir(linkProd(p), { className: "ft", "aria-label": nome }, foto(mini(p.fotos[0]), nome, true)) : foto(null, nome),
          el("div", {}, el("b", {}, nome), el("p", { className: "nota" }, [qual(p, it.t), it.tipo === "pre_venda" && it.previsao && "previsão " + dia(it.previsao)].filter(Boolean).join(" · ")), it.problema ? el("p", { className: "aviso" }, voz(PROBLEMA, { fechado: "Não está mais disponível", acabou: "Esgotada", pouco: "Quantidade indisponível" })[it.problema]) : el("p", { className: "preco" }, reais(it.preco * it.q))),
          el("div", { className: "qtd" },
            el("button", { type: "button", "aria-label": `Tirar um ${de}`, disabled: it.q < 2, onclick: () => mudar(it, it.q - 1) }, "−"),
            el("input", { type: "number", min: 1, max: 99, inputMode: "numeric", value: String(it.q), "aria-label": `Quantidade de ${de}`, onchange: e => mudar(it, Math.max(1, Math.floor(+e.target.value) || 1)) }),
            el("button", { type: "button", "aria-label": `Mais um ${de}`, disabled: !!it.problema, onclick: () => mudar(it, it.q + 1) }, "+"),
            el("button", { type: "button", className: "tira", "aria-label": `Tirar ${de} da sacola`, onclick: () => mudar(it, 0) }, icone("lixo")))); }));
      if (!cot.opcoes.some(o => o.tipo === fim.entrega)) fim.entrega = cot.opcoes.length === 1 ? cot.opcoes[0].tipo : "";
      const temLugar = fim.uf && fim.cidade, combina = cot.opcoes.length === 1 && cot.opcoes[0].tipo === "combinar";
      cidadeLocal.hidden = !fim.local || combina;
      opcoes.replaceChildren(...(combina ? [el("p", { className: "combina" }, el("b", {}, voz("Entrega a combinar", "Entrega combinada pelo WhatsApp")), el("span", {}, voz("A loja te fala o valor e o prazo no WhatsApp.", "Após a confirmação do pedido, combinamos o envio. É feito por Uber Moto ou similar, com o valor por conta da cliente.")))]
        : cot.opcoes.length ? cot.opcoes.filter(o => !(fim.local && o.tipo === "correios")).map(o => el("label", {}, el("input", { type: "radio", name: "entrega", value: o.tipo, checked: o.tipo === fim.entrega, onchange: () => { fim.entrega = o.tipo; somar(); } }), el("span", {}, el("b", {}, ENTREGA[o.tipo]), o.prazo && el("small", {}, o.prazo)), el("b", {}, o.frete ? reais(o.frete) : "Grátis")))
        : [el("p", { className: "nota" }, temLugar && cot.ok ? voz("Esta loja ainda não entrega aí.", "Ainda não entregamos nessa região.") : voz("Preenche o CEP pra ver as entregas.", "Informe o CEP para ver as opções de entrega."))]));
      somar();
    }
    function somar() {
      const o = cot.opcoes.find(x => x.tipo === fim.entrega), comb = o && o.tipo === "combinar";
      conta.replaceChildren(...[linha("Produtos", reais(cot.subtotal)), o && linha("Entrega", comb ? "A combinar" : o.frete ? reais(o.frete) : "Grátis"), linha(comb ? "Total das peças" : o ? "Total no Pix" : "Total sem a entrega", reais(o ? o.total : cot.subtotal), true), o && o.taxa_cartao > 0 && linha("No cartão", reais(o.total + o.taxa_cartao))].filter(Boolean));
      fecha.replaceChildren(...[!cot.ok && el("p", { className: "aviso" }, voz("Ajusta os itens marcados pra continuar.", "Ajuste os itens sinalizados para continuar.")), el("button", { type: "submit", className: "bt", disabled: !cot.ok || indo }, indo ? voz("Fechando...", "Finalizando...") : voz("Fechar pedido", "Finalizar pedido")), el("p", { className: "nota" }, texto("pix") ? voz("O pagamento aparece na próxima tela. Teus dados servem só pra este pedido.", "O pagamento é feito na próxima tela. Seus dados servem somente para este pedido.") : voz("A loja combina o pagamento contigo no WhatsApp. Teus dados servem só pra este pedido.", "O pagamento é combinado pelo WhatsApp. Seus dados servem somente para este pedido."))].filter(Boolean));
    }
    async function cotar() {
      const v = ++vez; conta.setAttribute("aria-busy", "true");
      try { const c = await rpc("cotar", { p_slug: dados.loja.slug, p_itens: sacola(), p_uf: fim.uf || null, p_cidade: fim.cidade || null }); if (v !== vez) return; if (c.erro) throw new Error(c.erro); if (acertar(c)) return cotar(); cot = c; erro.textContent = ""; pintar(); }
      catch (e) { if (v !== vez) return; if (e.message === "sacola_invalida") { guardar([]); return vazia(); } erro.textContent = e.message === "loja_fechada" ? voz("A loja está fechada agora.", "A loja está fechada no momento.") : voz("Não deu pra somar. Confere a internet.", "Não foi possível calcular o total. Verifique sua internet."); conta.replaceChildren(el("button", { type: "button", className: "bt leve", onclick: cotar }, voz("Tentar de novo", "Tentar novamente"))); fecha.replaceChildren(); }
      finally { if (v === vez) conta.removeAttribute("aria-busy"); }
    }
    // A mesma chave vai de novo se a internet cair no meio: o servidor devolve o pedido que já existe em vez de criar outro.
    let indo = false, chave = "", chaveDe = "";
    async function fechar() {
      if (indo) return; const o = cot.opcoes.find(x => x.tipo === fim.entrega), corpo = { loja: dados.loja.slug, itens: cot.itens.map(i => ({ id: i.id, t: i.t, q: i.q })), cliente: { ...fim }, entrega: fim.entrega, total: o.total };
      if (fim.local) for (const k of ["cep", "rua", "numero", "bairro"]) corpo.cliente[k] = "";
      const igual = JSON.stringify(corpo);
      if (igual !== chaveDe) { chaveDe = igual; chave = [...crypto.getRandomValues(new Uint8Array(16))].map(b => b.toString(16).padStart(2, "0")).join(""); }
      indo = true; somar(); let m = "";
      try {
        const r = await fetch(cfg.url + "/functions/v1/pedido", { method: "POST", headers: { "Content-Type": "application/json", apikey: cfg.chave }, body: JSON.stringify({ ...corpo, chave }) }), d = await r.json();
        if (r.ok && d.codigo) { guardar([]); history.replaceState({ novo: true }, "", inicio() + "/pedido/" + d.codigo); scrollTo(0, 0); return desenhar(); }
        m = { mudou: voz("O preço, a entrega ou o estoque mudou. Confere o total e fecha de novo.", "O preço, a entrega ou o estoque mudou. Confira o total e finalize novamente."), cep_cidade: voz("Esse CEP não é dessa cidade. Confere os dois.", "Esse CEP não é desta cidade. Confira os dois, por favor."), muitos_pedidos: voz("Muitos pedidos seguidos. Espera um pouco e tenta de novo.", "Muitos pedidos seguidos. Aguarde um instante e tente novamente."), loja_fechada: voz("A loja está fechada agora.", "A loja está fechada no momento."), faltou_dado: voz("Falta preencher alguma coisa no endereço.", "Falta completar o endereço.") }[d.erro];
        if (d.erro === "mudou") await cotar();
      } catch { m = voz("Sem conexão. Tenta de novo, o pedido não vai sair repetido.", "Sem conexão. Tente novamente, o pedido não será repetido."); }
      indo = false; somar(); erro.textContent = m || voz("Não deu certo agora. Tenta de novo daqui a pouco.", "Não foi possível concluir agora. Tente novamente em instantes.");
    }
    const cx = {}, campo = (n, rot, p) => el("label", { className: p && p.larga ? "larga" : "" }, rot, cx[n] = el("input", { name: n, value: fim[n], required: true, maxLength: 80, ...p, larga: null, oninput: e => { fim[n] = e.target.value; e.target.removeAttribute("aria-invalid"); if (n === "cep") buscar(); if (n === "cidade") { clearTimeout(espera); espera = setTimeout(cotar, 600); } } }));
    const avisoCep = el("small", { role: "status" }), achado = el("p", { className: "achado larga", hidden: true });
    // Endereço curto: com o CEP achado, rua, bairro, cidade e estado somem num resumo. Só aparece pra digitar se faltar.
    function resumir(aberto) {
      const cheio = fim.rua && fim.bairro && fim.cidade && fim.uf, esconde = !aberto && (cheio || !fim.cep);
      resto.hidden = esconde; achado.hidden = !(esconde && cheio);
      if (!achado.hidden) achado.replaceChildren(el("span", {}, `${fim.rua}, ${fim.bairro} · ${fim.cidade}/${fim.uf}`), el("button", { type: "button", onclick: () => resumir(true) }, voz("corrigir", "editar")));
    }
    async function buscar() {
      const d = fim.cep.replace(/\D/g, "").slice(0, 8), f = d.length > 5 ? d.slice(0, 5) + "-" + d.slice(5) : d; fim.cep = cx.cep.value = f; if (d.length !== 8) { avisoCep.textContent = ""; return; }
      avisoCep.textContent = voz("Procurando...", "Buscando o endereço..."); let a = null;
      try { const r = await fetch("https://viacep.com.br/ws/" + d + "/json/", { signal: AbortSignal.timeout(7000) }); a = await r.json(); } catch { /* segue na mão */ }
      if (fim.cep.replace(/\D/g, "") !== d) return;
      if (!a || a.erro) { avisoCep.textContent = a ? voz("CEP não encontrado. Confere ou preenche na mão.", "CEP não encontrado. Confira ou preencha o endereço.") : voz("Não achei agora. Preenche na mão.", "Não foi possível buscar agora. Preencha o endereço, por favor."); if (a) { fim.cidade = cx.cidade.value = ""; fim.uf = cx.uf.value = ""; cotar(); } return resumir(true); }
      avisoCep.textContent = "";
      for (const [k, v] of [["rua", a.logradouro], ["bairro", a.bairro], ["cidade", a.localidade], ["uf", a.uf]]) if (v || k === "cidade" || k === "uf") fim[k] = cx[k].value = v || "";
      cotar(); resumir(false); (!fim.rua ? cx.rua : !fim.bairro ? cx.bairro : cx.numero).focus();
    }
    const uf = () => el("select", { name: "uf", required: true, onchange: e => { fim.uf = e.target.value; cotar(); } }, el("option", { value: "" }, voz("Escolhe", "Selecione")), UFS.map(u => el("option", { value: u, selected: u === fim.uf }, u)));
    const resto = el("div", { className: "campos larga" }, campo("rua", "Rua", { autocomplete: "address-line1", larga: 1 }), campo("bairro", "Bairro", {}), campo("cidade", "Cidade", { autocomplete: "address-level2" }), el("label", {}, "Estado", cx.uf = uf()));
    const digitado = el("div", { className: "campos" }, el("div", { className: "larga" }, campo("cep", "CEP", { inputMode: "numeric", autocomplete: "postal-code", maxLength: 9, pattern: "\\d{5}-\\d{3}" }), avisoCep), achado, resto,
      campo("numero", "Número", { maxLength: 12 }), campo("comp", voz("Complemento", "Complemento (opcional)"), { required: false }));
    // Localização do celular: um toque em vez do endereço. O navegador pede a permissão; o ponto só vai junto com o pedido.
    const cidadeLocal = el("div", { className: "campos", hidden: true }, el("label", {}, "Cidade", el("input", { name: "cidadeLocal", maxLength: 80, value: fim.cidade, oninput: e => { fim.cidade = e.target.value; clearTimeout(espera); espera = setTimeout(cotar, 600); } })), el("label", {}, "Estado", uf()));
    const referencia = el("label", { className: "ref" }, voz("Ponto de referência (se quiser)", "Ponto de referência (opcional)"), el("input", { name: "referencia", maxLength: 80, value: fim.comp, oninput: e => { fim.comp = e.target.value; } }));
    const avisoLocal = el("p", { className: "aviso", role: "alert" }), comLocal = el("div", { className: "comlocal", hidden: true }), semLocal = el("div", { className: "semlocal" });
    function lugar() {
      const l = fim.local; semLocal.hidden = !!l; comLocal.hidden = !l; cidadeLocal.hidden = !l || !cot || cot.opcoes.some(o => o.tipo === "combinar");
      if (l) comLocal.replaceChildren(el("p", { className: "achado" }, icone("certo"), el("span", {}, voz("Localização pega. ", "Localização confirmada. "), fora(`https://www.google.com/maps?q=${l.lat},${l.lng}`, {}, voz("Conferir no mapa", "Ver no mapa")))), referencia, el("button", { type: "button", className: "troca", onclick: () => { fim.local = null; lugar(); cotar(); } }, "Prefiro digitar o endereço"));
    }
    const botaoLocal = el("button", { type: "button", className: "bt local", onclick: () => {
      if (!navigator.geolocation) { avisoLocal.textContent = voz("Teu navegador não manda localização. Digita o endereço.", "Seu navegador não compartilha a localização. Digite o endereço, por favor."); return; }
      botaoLocal.disabled = true; avisoLocal.textContent = ""; botaoLocal.replaceChildren(icone("local"), voz("Pegando tua localização...", "Buscando sua localização..."));
      const volta = () => { botaoLocal.disabled = false; botaoLocal.replaceChildren(icone("local"), "Usar minha localização"); };
      navigator.geolocation.getCurrentPosition(g => { volta(); fim.local = { lat: +g.coords.latitude.toFixed(6), lng: +g.coords.longitude.toFixed(6) }; erro.textContent = ""; lugar(); cotar(); },
        e => { volta(); avisoLocal.textContent = e.code === 1 ? voz("A localização não foi liberada. Libera no navegador ou digita o endereço.", "Não tivemos acesso à sua localização. Autorize no navegador ou digite o endereço.") : voz("Não achei tua localização. Digita o endereço.", "Não encontramos sua localização. Digite o endereço, por favor."); }, { enableHighAccuracy: true, timeout: 12000 });
    } }, icone("local"), "Usar minha localização");
    semLocal.append(botaoLocal, avisoLocal, el("p", { className: "ou" }, voz("ou digita", "ou digite o endereço")), digitado);
    const form = el("form", { className: "sac", noValidate: true, onsubmit: ev => {
      ev.preventDefault(); if (!cot) return;
      const falha = (i, m) => { if (resto.contains(i)) resumir(true); i.setAttribute("aria-invalid", "true"); i.focus(); erro.textContent = m; };
      const olhar = ["nome", "zap", ...(fim.local ? [] : ["cep", "rua", "bairro", "cidade", "uf", "numero"])].map(n => cx[n]);
      const ruim = olhar.find(i => !i.checkValidity() || !i.value.trim());
      if (ruim) return falha(ruim, voz("Falta preencher: ", "Por favor, preencha: ") + ruim.closest("label").firstChild.textContent + ".");
      if (!/^\d{10,11}$/.test(fim.zap.replace(/\D/g, ""))) return falha(cx.zap, voz("Confere o WhatsApp: DDD e número.", "Confira o WhatsApp, com DDD e número."));
      if (!fim.entrega) { erro.textContent = voz("Escolhe a entrega.", "Selecione a forma de entrega."); const r = form.querySelector("[name=entrega]"); if (r) r.focus(); return; }
      erro.textContent = ""; fechar();
    } }, el("div", {}, recadoQtd, lista, limpar,
      el("h2", { className: "titulo" }, voz("Pra quem é", "Seus dados")), el("div", { className: "campos" }, campo("nome", "Nome completo", { autocomplete: "name", larga: 1 }), campo("zap", "WhatsApp", { type: "tel", autocomplete: "tel-national", placeholder: "(81) 99999-9999", maxLength: 20, larga: 1 })),
      el("h2", { className: "titulo" }, voz("Onde entregar", "Endereço de entrega")), semLocal, comLocal, cidadeLocal, opcoes,
      el("div", { className: "campos obs" }, campo("obs", voz("Observação", "Observação (opcional)"), { required: false, larga: 1, maxLength: 300 }))),
      el("div", { className: "lado" }, conta, erro, fecha));
    lugar(); resumir(false);
    moldura(el("div", { className: "larg sacolao" }, delicado() ? botaoVoltar() : ir(inicio(), { className: "voltar" }, "Continuar comprando"), el("h1", { className: "tit" }, "Sacola"), form)); cotar();
  }
  // ---------- acompanhar: abre só pelo código secreto que está no endereço ----------
  const SITUACAO = { conferir_pagamento: "Esperando a loja confirmar o pagamento", pronto_envio: "Pagamento confirmado, separando o pedido", motoqueiro: "Saiu com o motoqueiro", correios: "Enviado pelos Correios", entregue: "Entregue", cancelado: "Cancelado" };
  // Voltar do Mercado Pago pelo botão do celular reabre a página congelada, com os botões travados: carrega de novo.
  addEventListener("pageshow", e => { if (e.persisted && /\/pedido\/[0-9a-f]+$/.test(location.pathname)) location.reload(); });
  async function telaPedido(codigo, vezes = 0) {
    document.title = "Pedido | " + dados.loja.nome; if (!vezes) moldura(el("p", { className: "carregando" }, "Carregando..."));
    const aqui = location.pathname; let p; try { p = await rpc("acompanhar", { p_codigo: codigo }); } catch { p = undefined; }
    if (location.pathname !== aqui) return;
    if (p === undefined) return moldura(el("div", { className: "larg meio" }, el("h1", {}, voz("O pedido não carregou", "Não foi possível carregar o pedido")), el("button", { type: "button", className: "bt", onclick: () => telaPedido(codigo) }, voz("Tentar de novo", "Tentar novamente"))));
    if (!p || p.loja !== dados.loja.slug) return moldura(el("div", { className: "larg meio" }, el("h1", {}, "Pedido não encontrado"), el("p", {}, voz("Confere o link que tu guardou.", "Confira o link que você salvou.")), ir(inicio(), { className: "bt" }, voz("Ir pra loja", "Ir para a loja"))));
    const l = (a, b, f) => el("div", { className: f ? "forte" : "" }, el("span", {}, a), el("span", {}, b)), erro = el("p", { className: "aviso", role: "alert" });
    const pagar = (meio, rot) => el("button", { type: "button", className: "bt" + (meio === "pix" ? "" : " leve"), onclick: async e => {
      const bs = [...e.currentTarget.parentNode.querySelectorAll("button")]; bs.forEach(b => { b.disabled = true; }); erro.textContent = "Abrindo o Mercado Pago...";
      let m = voz("Não deu pra abrir o pagamento. Tenta de novo.", "Não foi possível abrir o pagamento. Tente novamente.");
      try {
        const r = await fetch(cfg.url + "/functions/v1/pagar", { method: "POST", headers: { "Content-Type": "application/json", apikey: cfg.chave }, body: JSON.stringify({ codigo, meio }) }), d = await r.json();
        if (r.ok && /^https:\/\/([a-z0-9-]+\.)*mercadopago\.com(\.br)?\//.test(d.url)) { location.assign(d.url); return; }
        if (d.erro === "ja_pago") return telaPedido(codigo); if (d.erro === "muitos_pedidos") m = voz("Muitas tentativas. Espera um pouco.", "Muitas tentativas. Aguarde um instante.");
      } catch { m = voz("Sem conexão. Tenta de novo.", "Sem conexão. Tente novamente."); }
      bs.forEach(b => { b.disabled = false; }); erro.textContent = m;
    } }, rot);
    // Voltou do Mercado Pago: quem confirma é o servidor, então a página pergunta de vez em quando, por 2 minutos.
    const olhar = v => { if (v < 12) setTimeout(async () => { try { const n = location.pathname === aqui && await rpc("acompanhar", { p_codigo: codigo }); if (!n) return; if (n.pago !== p.pago || n.mp !== p.mp || n.status !== p.status) telaPedido(codigo, v + 1); else olhar(v + 1); } catch { olhar(v + 1); } }, 10000); };
    if (p.pagar) olhar(vezes);
    const situacao = p.mp === "estornado" ? "O pagamento foi devolvido" : p.mp === "valor_errado" ? voz("O valor pago não bateu. Fala com a loja.", "O valor pago não confere. Fale conosco, por favor.") : p.pago && p.status === "conferir_pagamento" ? "Pagamento recebido. A loja vai confirmar o pedido." : p.pagar ? (p.mp === "pendente" ? voz("Esperando o pagamento cair", "Aguardando o pagamento") : p.mp === "recusado" ? voz("O pagamento não passou. Tenta de novo.", "O pagamento não foi aprovado. Tente novamente.") : voz("Falta pagar", "Aguardando pagamento")) : voz(SITUACAO, { ...SITUACAO, conferir_pagamento: "Aguardando a confirmação do pagamento", pronto_envio: "Pagamento confirmado, estamos preparando seu pedido", motoqueiro: "Saiu para entrega" })[p.status] || p.status;
    const ok = el("span", { className: "nota", role: "status" });
    const pix = texto("pix"), link = texto("link"), aPagar = p.status === "conferir_pagamento" && !p.pagar && !p.pago && !p.mp, copiado = el("span", { className: "nota", role: "status" });
    const copiar = async (t, onde, ok) => { try { await navigator.clipboard.writeText(t); onde.textContent = ok; } catch { onde.textContent = voz("Não copiou. Segura no texto pra copiar.", "Não foi possível copiar. Pressione o texto para copiar."); } };
    const valorPagar = p.subtotal + p.frete;
    const quitar = aPagar && pix && el("section", { className: "quitar" },
      el("h2", {}, voz("Paga no Pix", "Pagamento por Pix")), el("p", { className: "valor" }, reais(valorPagar)), p.entrega === "combinar" && el("p", { className: "nota" }, voz("Esse é o valor das peças. A entrega a loja combina contigo.", "Este é o valor das peças. Após a confirmação, combinamos a entrega pelo WhatsApp, com o valor por conta da cliente.")),
      el("p", { className: "chave" }, el("small", {}, "Chave Pix"), el("b", {}, pix)), el("button", { type: "button", className: "bt", onclick: () => copiar(pix, copiado, "Chave copiada.") }, "Copiar chave Pix"), copiado,
      /^https:\/\//.test(link || "") ? fora(link, { className: "bt leve" }, "Pagar pelo link") : el("button", { type: "button", className: "bt leve", onclick: () => { copiado.textContent = voz("O link de pagamento ainda é de teste.", "O link de pagamento ainda está em teste."); } }, "Pagar pelo link"));
    moldura(el("div", { className: "larg pedido" }, delicado() && el("span", { className: "bolha" }, icone("certo")), el("h1", { className: "tit" }, "Pedido " + p.numero), el("p", { className: "aviso", role: "status" }, quitar && p.status === "conferir_pagamento" ? voz("Pedido recebido! Agora é só pagar.", "Recebemos seu pedido! Falta apenas o pagamento.") : situacao), p.rastreio && el("p", {}, "Rastreio dos Correios: " + p.rastreio),
      quitar,
      dados.loja.whatsapp && p.status === "conferir_pagamento" && !p.pagar && fora(zap(p.pago || p.mp ? voz(`Oi! É sobre o pedido ${p.numero}.`, `Olá! Gostaria de falar sobre o pedido ${p.numero}.`) : quitar ? voz(`Oi! Fiz o pedido ${p.numero}, ${reais(valorPagar)}${p.entrega === "combinar" ? " em peças, entrega a combinar" : ""}. Segue o comprovante.`, `Olá! Fiz o pedido ${p.numero}, no valor de ${reais(valorPagar)}${p.entrega === "combinar" ? " em peças, com entrega a combinar" : ""}. Segue o comprovante.`) : voz(`Oi! Fiz o pedido ${p.numero}, total ${reais(p.total)}. Como faço pra pagar?`, `Olá! Fiz o pedido ${p.numero}, no total de ${reais(p.total)}. Como posso fazer o pagamento?`)), { className: "bt" + (quitar ? " zap" : "") }, p.pago || p.mp ? voz("Falar com a loja no WhatsApp", "Falar conosco no WhatsApp") : quitar ? "Enviar comprovante no WhatsApp" : "Combinar pagamento no WhatsApp"),

      el("div", { className: "conta" }, p.itens.map(i => l(`${i.q}x ${i.nome}${i.t && i.t !== "Único" ? ", " + i.t : ""}`, reais(i.preco * i.q))), l(voz(ENTREGA, { ...ENTREGA, combinar: "Entrega" })[p.entrega], p.entrega === "combinar" ? "A combinar" : p.frete ? reais(p.frete) : "Grátis"), p.taxa > 0 && l("Taxa do cartão", reais(p.taxa)), l("Total", reais(p.total), true)),
      p.pagar && el("div", { className: "pagar" }, pagar("pix", "Pagar no Pix, " + reais(p.pix)), pagar("cartao", "Pagar no cartão, " + reais(p.cartao)), el("p", { className: "nota" }, voz("O pagamento abre no Mercado Pago. A loja não vê os dados do teu cartão.", "O pagamento abre no Mercado Pago. A loja não vê os dados do seu cartão."))), erro,
      el("p", {}, voz("Guarda este link pra acompanhar. Só quem tem ele vê o pedido.", "Salve este link para acompanhar. Somente quem o tem pode ver o pedido.")),
      el("button", { type: "button", className: "bt leve", onclick: async () => { try { await navigator.clipboard.writeText(location.href); ok.textContent = "Link copiado."; } catch { ok.textContent = voz("Copia o endereço lá em cima.", "Copie o endereço no topo da tela."); } } }, "Copiar link"), ok, ir(inicio(), { className: "bt leve" }, voz("Voltar pra loja", "Voltar para a loja"))));
  }
  const meio = (t, m, b) => { document.title = t; raiz.replaceChildren(el("main", { className: "meio" }, el("h1", {}, t), m && el("p", {}, m), b)); };
  function desenhar() {
    const id = partes()[1]; if (!id) return vitrine(); if (id === "sacola") return telaSacola(); if (delicado() && (id === "sobre" || id === "comprar")) return pagina(id); if (id === "pedido") return telaPedido(partes()[2] || "");
    const p = dados.produtos.find(x => x.id === id);
    if (p) produto(p); else moldura(el("div", { className: "larg meio" }, el("h1", {}, voz("Esse produto saiu da loja", "Esta peça não está mais disponível")), ir(inicio(), { className: "bt" }, voz("Ver os outros", "Ver a coleção"))));
  }
  async function abrir() {
    const slug = (partes()[0] || "").toLowerCase();
    if (!/^[a-z0-9-]{1,40}$/.test(slug)) return meio("Loja não encontrada", "Confira o endereço com quem enviou.");
    try {
      dados = await rpc("vitrine", { p_slug: slug });
    } catch { return meio("A loja não carregou", "Verifique sua internet e tente novamente.", el("button", { className: "bt", type: "button", onclick: abrir }, "Tentar de novo")); }
    if (!dados) return meio("Loja não encontrada", "Confira o endereço com quem enviou.");
    const s = document.documentElement.style, l = dados.loja, luz = h => { const [r, g, b] = [1, 3, 5].map(i => parseInt(h.substr(i, 2), 16) / 255).map(v => v <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4); return .2126 * r + .7152 * g + .0722 * b; };
    const le = (a, b) => { const [x, y] = [luz(a), luz(b)].sort((m, n) => n - m); return (x + .05) / (y + .05) >= 3; };
    document.documentElement.dataset.estilo = ["impacto", "limpo", "cartaz", "pop", "delicado"].includes(l.estilo) ? l.estilo : "limpo";
    s.setProperty("--real-topo", le(l.botao, l.topo) ? l.botao : sobre(l.topo)); s.setProperty("--real-fundo", le(l.botao, l.fundo) ? l.botao : sobre(l.fundo));
    for (const [k, v] of Object.entries({ topo: l.topo, "no-topo": sobre(l.topo), botao: l.botao, "no-botao": sobre(l.botao), fundo: l.fundo, txt: sobre(l.fundo) })) s.setProperty("--" + k, v);
    desenhar();
  }
  addEventListener("storage", e => { if (dados && e.key === chaveSacola()) contar(); });
  // Voltar do produto devolve a pessoa pro mesmo ponto da lista.
  history.scrollRestoration = "manual";
  addEventListener("popstate", e => {
    if (!dados) return; document.querySelectorAll(".brinde,.gaveta").forEach(n => n.remove());
    // Fechando um "ver mais": a página já é essa, só recolhe no lugar, sem redesenhar.
    const secoes = partes().length === 1 && raiz.querySelectorAll("#pecas .vit");
    if (secoes && secoes.length) { let mexeu = null; secoes.forEach(v => { if (v.mostrar(abertas().includes(v.categoria))) mexeu = v; }); if (mexeu && !mexeu.classList.contains("aberta")) scrollTo({ top: e.state ? e.state.y : 0, behavior: "instant" }); return rolou(); }
    desenhar(); scrollTo({ top: e.state ? e.state.y : 0, behavior: "instant" }); rolou();
  });
  abrir();
})();
