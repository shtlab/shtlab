(() => {
  "use strict";
  const cfg = window.LOJAS_CONFIG;
  const db = supabase.createClient(cfg.url, cfg.chave, { auth: { detectSessionInUrl: false } });
  const tela = document.getElementById("tela"), conta = document.getElementById("conta");
  let eu = null, geracao = 0, sujo = false, palco = tela, casca = null;

  // Monta elemento sem innerHTML: texto de lojista ou cliente nunca vira código.
  function el(tag, props, ...filhos) {
    const n = document.createElement(tag);
    for (const [k, v] of Object.entries(props || {})) {
      if (v == null || v === false) continue;
      if (k.startsWith("on")) n.addEventListener(k.slice(2), v);
      else if (k === "estilo") Object.assign(n.style, v);
      else if (k in n && k !== "list" && k !== "form") n[k] = v; else n.setAttribute(k, v);
    }
    n.append(...filhos.flat().filter(f => f != null && f !== false));
    return n;
  }
  const mostrar = (...n) => { palco.replaceChildren(...n); };
  let tAviso;
  function avisar(m) { const a = document.getElementById("aviso"); a.textContent = m; a.classList.add("on"); clearTimeout(tAviso); tAviso = setTimeout(() => a.classList.remove("on"), 3200); }

  const MSG = {
    email_ou_senha: "E-mail ou senha errados.",
    muitas_tentativas: "Muitas tentativas. Espera 15 minutos e tenta de novo.",
    convite_invalido: "Este convite venceu ou já foi usado. Pede um novo a quem te mandou.",
    senha_curta: "A senha precisa de pelo menos 10 letras ou números.",
    senha_fraca: "Essa senha é fácil de adivinhar. Escolhe outra.",
    ja_tem_conta: "Este e-mail já tem conta. Usa a senha que tu já usa aqui.",
    faltou_dado: "Preenche todos os campos.",
    robo: "Não deu pra confirmar que tu é gente. Recarrega a página e tenta de novo.",
    link_senha: "Este link venceu ou já foi usado. Pede outro.",
    sem_rede: "Sem conexão. Confere a internet e tenta de novo.",
  };
  const PADRAO = "Não deu certo agora. Tenta de novo daqui a pouco.";
  function erroBanco(e) {
    const m = (e && (e.message || "")) + " " + ((e && e.details) || "");
    if (/fetch|network|load failed/i.test(m)) return MSG.sem_rede;
    if (e && e.code === "23505") return /slug/.test(m) ? "Já existe loja com esse endereço." : /dominio/.test(m) ? "Esse domínio já está em outra loja." : "Já existe um cadastro igual.";
    if (e && e.code === "42501") return "Tu não tem permissão pra isso.";
    return PADRAO;
  }
  async function acesso(corpo) {
    let r;
    try { r = await fetch(cfg.url + "/functions/v1/acesso", { method: "POST", headers: { "Content-Type": "application/json", apikey: cfg.chave }, body: JSON.stringify(corpo) }); }
    catch { throw new Error(MSG.sem_rede); }
    const d = await r.json().catch(() => ({}));
    if (!r.ok) throw new Error(MSG[d.erro] || PADRAO);
    return d;
  }

  // Prova de que é gente (Turnstile). Sem a chave no config.js, fica desligado e nada muda.
  let robo = null;
  function carregarRobo() {
    robo = robo || new Promise((ok, ruim) => {
      const s = el("script", { src: "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit", async: true });
      s.onload = () => ok(window.turnstile); s.onerror = () => { robo = null; s.remove(); ruim(new Error(MSG.robo)); };
      document.head.append(s);
    });
    return robo;
  }
  function campoRobo() {
    if (!cfg.captcha) return { no: null, pegar: async () => undefined };
    const no = el("div", { className: "robo" }); let id = null, codigo = "", espera = [];
    const soltar = v => { codigo = v; espera.splice(0).forEach(f => f(v)); };
    const montar = async () => { const ts = await carregarRobo(); if (id === null && no.isConnected) id = ts.render(no, { sitekey: cfg.captcha, theme: "light", size: "flexible", language: "pt-BR", callback: soltar, "expired-callback": () => { codigo = ""; }, "error-callback": () => { soltar(""); return true; } }); };
    setTimeout(() => montar().catch(() => {}), 0);
    return { no, pegar: async () => {
      await montar();
      const v = codigo || await new Promise(f => { espera.push(f); setTimeout(() => f(""), 20000); });
      codigo = ""; setTimeout(() => { if (no.isConnected) window.turnstile.reset(id); }, 0); // cada código vale uma vez
      if (!v) throw new Error(MSG.robo);
      return v;
    } };
  }

  // Formulário: trava o botão enquanto salva e mostra o erro perto dele.
  function formulario(classe, botao, aoEnviar, ...campos) {
    const erro = el("p", { className: "erro", role: "alert" });
    const f = el("form", { className: classe, noValidate: true }, campos, erro, botao);
    const b = botao.matches("button") ? botao : botao.querySelector("button[type=submit]");
    f.addEventListener("submit", async ev => {
      ev.preventDefault(); if (b.disabled) return;
      erro.textContent = ""; f.querySelectorAll("[aria-invalid]").forEach(i => i.removeAttribute("aria-invalid"));
      const ruim = [...f.elements].find(i => i.willValidate && !i.checkValidity());
      if (ruim) { ruim.setAttribute("aria-invalid", "true"); erro.textContent = ruim.dataset.erro || "Confere este campo."; ruim.focus(); return; }
      const t = b.textContent; b.disabled = true; b.textContent = b.dataset.indo || "Salvando...";
      try { await aoEnviar(f); } catch (e) { erro.textContent = e.message || PADRAO; }
      finally { b.disabled = false; b.textContent = t; }
    });
    return f;
  }
  const campo = (rotulo, props, dica) => el("label", {}, rotulo, el("input", props), dica && el("small", {}, dica));
  function campoSenha(rotulo, nova) {
    const i = el("input", { name: "senha", type: "password", required: true, minLength: nova ? 10 : 1, maxLength: 200, autocomplete: nova ? "new-password" : "current-password", "data-erro": nova ? MSG.senha_curta : "Digita tua senha." });
    const b = el("button", { type: "button", className: "menor", onclick: () => { const ver = i.type === "password"; i.type = ver ? "text" : "password"; b.textContent = ver ? "Esconder" : "Ver"; b.setAttribute("aria-label", ver ? "Esconder senha" : "Ver senha"); } }, "Ver");
    b.setAttribute("aria-label", "Ver senha");
    return el("div", { className: "campo" }, el("label", { htmlFor: "senha" }, rotulo), el("div", { className: "prefixo" }, Object.assign(i, { id: "senha" }), b), nova && el("small", {}, "Pelo menos 10 letras ou números."));
  }

  // ---------- entrar e convite ----------
  async function abrirSessao(s) {
    const { error } = await db.auth.setSession(s);
    if (error) throw new Error(PADRAO);
    eu = null; history.replaceState(null, "", "#/"); await navegar();
  }
  function telaEntrar() {
    const r = campoRobo();
    mostrar(el("div", { className: "estreita pilha" }, el("h1", {}, "Entrar"),
      formulario("pilha", el("button", { type: "submit", className: "forte", "data-indo": "Entrando..." }, "Entrar"),
        async f => abrirSessao(await acesso({ acao: "entrar", email: f.elements.email.value, senha: f.elements.senha.value, captcha: await r.pegar() })),
        campo("E-mail", { name: "email", type: "email", required: true, autocomplete: "username", inputMode: "email", autocapitalize: "none", "data-erro": "Confere o e-mail." }),
        campoSenha("Senha"), r.no), el("a", { href: "#/esqueci" }, "Esqueci a senha")));
  }
  // A resposta é sempre a mesma: não conta pra ninguém se o e-mail tem conta.
  function telaEsqueci(problema) {
    const r = campoRobo();
    mostrar(el("div", { className: "estreita pilha" }, el("h1", {}, "Esqueci a senha"), problema && el("p", { className: "erro", role: "alert" }, problema),
      formulario("pilha", el("button", { type: "submit", className: "forte", "data-indo": "Enviando..." }, "Mandar link"),
        async f => {
          const { error } = await db.auth.resetPasswordForEmail(f.elements.email.value.trim().toLowerCase(), { redirectTo: location.href.split("#")[0], captchaToken: await r.pegar() });
          if (error && (error.name === "AuthRetryableFetchError" || error.code === "captcha_failed")) throw new Error(error.code ? MSG.robo : MSG.sem_rede);
          if (error) console.error("esqueci", error.code || error.status);
          mostrar(el("div", { className: "estreita pilha" }, el("h1", {}, "Confere teu e-mail"), el("p", {}, "Se esse e-mail tiver conta, chega um link pra criar outra senha. Olha também no spam."), el("a", { className: "botao", href: "#/" }, "Voltar pra entrada")));
        },
        campo("E-mail", { name: "email", type: "email", required: true, autocomplete: "username", inputMode: "email", autocapitalize: "none", "data-erro": "Confere o e-mail." }), r.no),
      el("a", { href: "#/" }, "Voltar")));
  }
  function telaNovaSenha() {
    conta.replaceChildren();
    mostrar(el("div", { className: "estreita pilha" }, el("h1", {}, "Cria outra senha"),
      formulario("pilha", el("button", { type: "submit", className: "forte" }, "Salvar e entrar"), async f => {
        const { error } = await db.auth.updateUser({ password: f.elements.senha.value });
        if (error) throw new Error(error.code === "same_password" ? "Essa é a senha antiga. Escolhe outra." : error.code === "weak_password" ? MSG.senha_fraca : /session|jwt/i.test(error.code || error.name) ? MSG.link_senha : PADRAO);
        await db.auth.signOut({ scope: "others" }); // quem estava dentro com a senha velha sai
        eu = null; avisar("Senha trocada"); history.replaceState(null, "", "#/"); await navegar();
      }, campoSenha("Senha nova", true))));
  }
  // Volta do e-mail: o link traz a sessão no endereço. Tira do endereço antes de qualquer coisa.
  async function voltaDoEmail() {
    const q = new URLSearchParams(location.hash.slice(1));
    if (!q.has("access_token") && !q.has("error_code") && !q.has("error")) return false;
    history.replaceState(null, "", "#/");
    if (q.get("type") !== "recovery" || !q.get("refresh_token")) { telaEsqueci(MSG.link_senha); return true; }
    const { error } = await db.auth.setSession({ access_token: q.get("access_token"), refresh_token: q.get("refresh_token") });
    if (error) telaEsqueci(MSG.link_senha); else telaNovaSenha();
    return true;
  }
  async function telaConvite(codigo, g) {
    let c; try { c = await acesso({ acao: "ver_convite", codigo }); }
    catch (e) { if (g === geracao) mostrar(el("div", { className: "estreita pilha" }, el("h1", {}, "Convite"), el("p", { className: "erro" }, e.message), el("a", { className: "botao", href: "#/" }, "Ir pra entrada"))); return; }
    if (g !== geracao) return;
    const r = campoRobo();
    mostrar(el("div", { className: "estreita pilha" }, el("div", {}, el("h1", {}, "Cria tua senha"), el("p", { className: "fraco corta" }, c.loja_nome + " · " + (c.papel === "dono" ? "dono" : "equipe"))),
      formulario("pilha", el("button", { type: "submit", className: "forte", "data-indo": "Criando..." }, "Criar e entrar"),
        async f => abrirSessao(await acesso({ acao: "usar_convite", codigo, nome: f.elements.nome.value, senha: f.elements.senha.value, captcha: await r.pegar() })),
        campo("E-mail", { name: "email", value: c.email, disabled: true, autocomplete: "username" }),
        campo("Teu nome", { name: "nome", required: true, maxLength: 80, autocomplete: "name", "data-erro": "Escreve teu nome." }),
        campoSenha("Senha", true), r.no)));
  }

  // ---------- lojas ----------
  const ESTADO = { rascunho: "Rascunho", no_ar: "No ar", suspensa: "Suspensa" };
  async function telaLojas(g) {
    const { data, error } = await db.from("lojas").select("id,nome,slug,status,cor_destaque").order("criada_em", { ascending: false });
    if (g !== geracao) return;
    if (error) return telaErro(error);
    if (!eu.admin && data.length === 1) { history.replaceState(null, "", "#/loja/" + data[0].id); return navegar(); }
    const nova = eu.admin && el("a", { className: "botao forte", href: "#/nova" }, "Nova loja");
    mostrar(el("div", { className: "pilha" }, el("div", { className: "linha" }, el("h1", {}, "Lojas"), data.length > 0 && nova),
      data.length ? el("ul", { className: "lista" }, data.map(l => el("li", {}, el("a", { className: "caixa loja", href: "#/loja/" + l.id },
        el("i", { estilo: { background: l.cor_destaque } }), el("div", {}, el("b", {}, l.nome), el("small", { className: "corta" }, l.slug)), el("span", { className: "estado " + l.status }, ESTADO[l.status])))))
        : el("div", { className: "caixa vazio pilha" }, el("p", {}, eu.admin ? "Nenhuma loja ainda." : "Teu acesso não está ligado a nenhuma loja. Fala com quem te convidou."), nova)));
  }

  const slugDe = s => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 40).replace(/-+$/, "");
  const letraSobre = h => { const [r, g, b] = [1, 3, 5].map(i => parseInt(h.substr(i, 2), 16) / 255).map(v => v <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4); return .2126 * r + .7152 * g + .0722 * b > .179 ? "#0A0A0C" : "#FFFFFF"; };
  const zapBanco = v => { const d = v.replace(/\D/g, ""); return !d ? null : (d.length === 10 || d.length === 11) ? "55" + d : d; };
  const zapTela = v => (v || "").replace(/^55(\d{2})(\d{4,5})(\d{4})$/, "($1) $2-$3");

  async function telaLoja(id, g) {
    let loja = null, conf = null;
    if (id) {
      const [a, b] = await Promise.all([db.from("lojas").select("*").eq("id", id).maybeSingle(), db.from("loja_config").select("email_aviso").eq("loja_id", id).maybeSingle()]);
      if (g !== geracao) return;
      if (a.error || b.error) return telaErro(a.error || b.error);
      loja = a.data; conf = b.data;
      if (!loja) return telaErro(null, "Loja não encontrada.");
    }
    const dono = eu.admin || !!conf, v = loja || { cor_primaria: "#111216", cor_destaque: "#A3E635", cor_fundo: "#FFFFFF", estilo: "limpo", status: "rascunho" };
    const so = !dono, soAdmin = !eu.admin;
    const nome = campo("Nome da loja", { name: "nome", required: true, maxLength: 80, value: v.nome || "", disabled: so, "data-erro": "Escreve o nome da loja." });
    const slug = campo("Endereço", { name: "slug", required: true, pattern: "[a-z0-9]([a-z0-9\\-]{0,38}[a-z0-9])?", maxLength: 40, value: v.slug || "", disabled: soAdmin, autocapitalize: "none", spellcheck: false, "data-erro": "No endereço só vale letra minúscula, número e traço." });
    const pre = campo("Sigla dos pedidos", { name: "prefixo_pedido", required: true, pattern: "[A-Za-z0-9]{2,5}", maxLength: 5, value: v.prefixo_pedido || "", disabled: soAdmin, autocapitalize: "characters", placeholder: "MA", "data-erro": "A sigla tem de 2 a 5 letras ou números." });
    const iSlug = slug.querySelector("input"), iPre = pre.querySelector("input");
    if (!loja) {
      iSlug.addEventListener("input", () => { iSlug.dataset.mexeu = 1; }); iPre.addEventListener("input", () => { iPre.dataset.mexeu = 1; });
      nome.querySelector("input").addEventListener("input", e => {
        const s = slugDe(e.target.value), p = s.split("-").filter(Boolean);
        if (!iSlug.dataset.mexeu) iSlug.value = s;
        if (!iPre.dataset.mexeu) iPre.value = (p.length > 1 ? p.map(x => x[0]).join("").slice(0, 3) : s.slice(0, 2)).toUpperCase();
      });
    }
    const cor = (r, n) => campo(r, { name: n, type: "color", value: v[n].toLowerCase() });
    const ESTILO = { impacto: "Impacto", limpo: "Limpo", cartaz: "Cartaz", pop: "Pop", delicado: "Delicado" };
    const estilos = eu.admin && el("fieldset", { className: "estilos" }, el("legend", {}, "Estilo da página"), Object.entries(ESTILO).map(([k, t]) => el("label", {}, el("input", { type: "radio", name: "estilo", value: k, checked: k === (v.estilo || "limpo") }), el("span", { className: "mini " + k, "aria-hidden": "true" }, el("i", { className: "m-frase" }, k === "cartaz" ? "FRASE" : k === "impacto" ? "TUA FRASE" : "Tua frase"), el("i", { className: "m-foto" }), el("i", { className: "m-bt" })), el("b", {}, t))));
    // aparência é trabalho do SHTLAB: o lojista não vê isso
    const aparencia = eu.admin && el("details", { className: "caixa", open: !loja }, el("summary", {}, "Aparência do site (só o SHTLAB vê)"), el("div", { className: "pilha" }, el("div", { className: "tres" }, cor("Topo", "cor_primaria"), cor("Botão", "cor_destaque"), cor("Fundo", "cor_fundo")), estilos, campo("Frase da capa", { name: "chamada_capa", maxLength: 140, value: v.chamada_capa || "" })));
    const status = eu.admin && el("label", {}, "Situação", el("select", { name: "status" }, Object.entries(ESTADO).map(([k, t]) => el("option", { value: k, selected: k === v.status }, t))));
    const salvar = el("button", { type: "submit", className: "forte" }, loja ? "Salvar" : "Criar loja");
    const f = formulario("pilha", so ? el("button", { type: "submit", hidden: true }, "") : el("div", { className: "barra" }, salvar), async f => {
      const x = f.elements, dados = { nome: x.nome.value.trim(), whatsapp: zapBanco(x.whatsapp.value), instagram: x.instagram.value.trim().replace(/^.*instagram\.com\//i, "").replace(/^@/, "").replace(/[/?].*$/, "") || null };
      if (dados.whatsapp && !/^\d{12,13}$/.test(dados.whatsapp)) { x.whatsapp.setAttribute("aria-invalid", "true"); x.whatsapp.focus(); throw new Error("Confere o WhatsApp: DDD e número."); }
      if (dados.instagram && !/^[A-Za-z0-9._]{1,30}$/.test(dados.instagram)) { x.instagram.setAttribute("aria-invalid", "true"); x.instagram.focus(); throw new Error("Confere o Instagram."); }
      if (eu.admin) Object.assign(dados, { cor_primaria: x.cor_primaria.value, cor_destaque: x.cor_destaque.value, cor_fundo: x.cor_fundo.value, estilo: x.estilo.value, chamada_capa: x.chamada_capa.value.trim() || null, slug: x.slug.value, prefixo_pedido: x.prefixo_pedido.value.toUpperCase(), status: x.status.value });
      const r = loja ? await db.from("lojas").update(dados).eq("id", id).select("id") : await db.from("lojas").insert(dados).select("id");
      if (r.error) throw new Error(erroBanco(r.error));
      if (!r.data.length) throw new Error("Tu não tem permissão pra isso.");
      const novoId = r.data[0].id;
      const c = await db.from("loja_config").update({ email_aviso: x.email_aviso.value.trim().toLowerCase() || null }).eq("loja_id", novoId);
      sujo = false;
      if (!loja) { avisar(c.error ? "Loja criada, mas o e-mail de aviso não salvou." : "Loja criada"); location.hash = "#/loja/" + novoId + "/dados"; return; }
      if (c.error) throw new Error("A loja salvou, mas o e-mail de aviso não. Tenta de novo.");
      avisar("Salvo");
    },
      el("section", { className: "caixa pilha" }, nome, el("div", { className: "duas" }, slug, pre), status),
      el("section", { className: "caixa pilha" }, el("h2", {}, "Contato"), el("div", { className: "duas" },
        campo("WhatsApp", { name: "whatsapp", type: "tel", value: zapTela(v.whatsapp), disabled: so, placeholder: "(81) 99999-9999" }),
        campo("Instagram", { name: "instagram", value: v.instagram ? "@" + v.instagram : "", disabled: so, autocapitalize: "none", placeholder: "@loja" })),
        dono && campo("E-mail que recebe aviso de pedido", { name: "email_aviso", type: "email", value: (conf && conf.email_aviso) || "", autocapitalize: "none", "data-erro": "Confere o e-mail de aviso." })),
      aparencia);
    const pintar = () => { if (!estilos) return; const x = f.elements, [a, b, c] = [x.cor_primaria.value, x.cor_destaque.value, x.cor_fundo.value];
      estilos.querySelectorAll(".mini").forEach(m => { const f = m.matches(".impacto,.pop") ? a : c; m.style.setProperty("--f", f); m.style.setProperty("--l", letraSobre(f)); m.style.setProperty("--b", b); }); };
    f.addEventListener("input", () => { sujo = true; pintar(); }); pintar();
    const pessoas = loja && dono && el("section", { className: "caixa pilha" });
    mostrar(el("div", { className: "pilha" }, el("h1", {}, loja ? "Dados da loja" : "Nova loja"), el("div", { className: pessoas ? "ficha" : "pilha" }, f, pessoas)));
    if (pessoas) desenharPessoas(pessoas, loja);
  }

  // ---------- pedidos em planilha (rota, etiqueta, Correios e disparo ainda não existem) ----------
  const SITUACAO = { conferir_pagamento: "Conferir pagamento", pronto_envio: "Pronto pra envio", motoqueiro: "Motoqueiro", correios: "Correios", entregue: "Entregue", cancelado: "Cancelado" };
  const PAGO = { aprovado: "Pago pelo Mercado Pago", sem_estoque: "Pago, mas acabou o estoque. Combina com o cliente.", valor_errado: "Pagou valor menor que o total. Confere no Mercado Pago antes de enviar.", estornado: "O dinheiro voltou pro cliente. Confere antes de enviar.", pendente: "Pagamento começado, ainda não caiu.", recusado: "O pagamento não passou." };
  const grana = c => (c / 100).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
  const ENVIO = { motoqueiro: "Motoqueiro", correios: "Correios", retirada: "Retirada", combinar: "A combinar" };
  async function telaPedidos(id, g, quantos = 300) {
    const b = await db.from("pedidos").select("id,numero,status,cliente_nome,cliente_whatsapp,entrega,endereco,total_centavos,obs_cliente,criado_em,mp_situacao,pagamento,pedido_itens(nome,tamanho,qtd)").eq("loja_id", id).order("criado_em", { ascending: false }).limit(quantos + 1);
    if (g !== geracao) return;
    if (b.error) return telaErro(b.error);
    const todos = b.data.slice(0, quantos), prefixo = casca.loja.prefixo_pedido, marcados = new Set(), escondidos = new Set(["entregue", "cancelado"]);
    let envio = "", ordem = "novo";
    const num = p => prefixo + "-" + String(p.numero).padStart(3, "0");
    const item = i => `${i.qtd}x ${i.nome}${i.tamanho && i.tamanho !== "Único" ? " (" + i.tamanho + ")" : ""}`;
    const quando = p => new Date(p.criado_em).toLocaleString("pt-BR", { dateStyle: "short", timeStyle: "short" });
    const zap = p => el("a", { className: "botao menor", href: "https://wa.me/" + p.cliente_whatsapp, target: "_blank", rel: "noopener", "aria-label": "WhatsApp de " + p.cliente_nome }, "WhatsApp");
    const erro = el("p", { className: "erro", role: "alert" }), corpo = el("tbody"), numeros = el("div", { className: "numeros" }), chips = el("div", { className: "chips" });
    const busca = el("input", { type: "search", placeholder: "Buscar pedido, cliente, celular, peça ou bairro", "aria-label": "Buscar pedido", oninput: () => pintar() });
    const lote = el("select", { "aria-label": "Mudar a situação dos marcados", onchange: async () => {
      const s = lote.value; lote.value = ""; if (!s) return; const alvo = visiveis().filter(p => marcados.has(p.id)), falhas = []; erro.textContent = ""; lote.disabled = true;
      for (const p of alvo) if (!await mudar(p, s)) falhas.push(num(p));
      lote.disabled = false; marcados.clear(); if (falhas.length) erro.textContent = "Não mudou: " + falhas.join(", ") + ". " + erro.textContent; else avisar(alvo.length + " pedido(s): " + SITUACAO[s]); pintar(); } });
    const tudo = el("input", { type: "checkbox", "aria-label": "Marcar todos", onchange: () => { visiveis().forEach(p => tudo.checked ? marcados.add(p.id) : marcados.delete(p.id)); pintar(); } });
    async function mudar(p, s) {
      const r = await db.from("pedidos").update({ status: s }).eq("id", p.id).select("status");
      if (r.error || !r.data.length) { erro.textContent = r.error ? (r.error.code === "P0001" ? r.error.message + "." : erroBanco(r.error)) : "Tu não tem permissão pra isso."; return false; }
      p.status = s; return true;
    }
    const passa = p => { const q = semAcento(busca.value.trim()), e = p.endereco || {}; return (!envio || p.entrega === envio) && (!q || semAcento([num(p), p.cliente_nome, p.cliente_whatsapp, e.bairro, e.cidade, ...p.pedido_itens.map(item)].join(" ")).includes(q)); };
    // quem está buscando quer achar o pedido mesmo que a situação esteja escondida
    const visiveis = () => todos.filter(p => passa(p) && (busca.value.trim() || !escondidos.has(p.status))).sort((x, y) => ordem === "nome" ? x.cliente_nome.localeCompare(y.cliente_nome, "pt-BR") : ordem === "velho" ? x.numero - y.numero : y.numero - x.numero);
    function detalhes(p) {
      const e = p.endereco || {}, linha = (r, ...v) => el("div", {}, el("small", {}, r), ...v);
      const d = el("dialog", { className: "ficha-pedido", onclose: () => d.remove(), onclick: ev => { if (ev.target === d) d.close(); } }, el("div", { className: "pilha" },
        el("div", { className: "linha" }, el("h2", {}, num(p) + " · " + grana(p.total_centavos)), el("button", { type: "button", className: "menor", onclick: () => d.close() }, "Fechar")),
        PAGO[p.mp_situacao] && el("p", { className: /errado|estoque|estornado/.test(p.mp_situacao) ? "erro" : "" }, PAGO[p.mp_situacao] + (p.mp_situacao === "aprovado" ? (p.pagamento === "cartao" ? " no cartão" : " no Pix") : "")),
        linha("Peças", p.pedido_itens.map(i => el("p", {}, item(i)))),
        linha("Cliente", el("p", {}, p.cliente_nome), el("p", {}, zapTela(p.cliente_whatsapp))),
        linha("Entrega: " + (ENVIO[p.entrega] || p.entrega), e.rua && el("p", {}, `${e.rua}, ${e.numero}${e.comp ? ", " + e.comp : ""}, ${e.bairro}, ${e.cidade}/${e.uf}, ${e.cep}`),
          /^https:\/\/www\.google\.com\/maps\?q=[-\d.,]+$/.test(e.mapa || "") && el("p", {}, el("a", { href: e.mapa, target: "_blank", rel: "noopener" }, "Ver a localização no mapa"), e.comp && !e.rua ? " · " + e.comp : ""),
          e.conferido === false && el("p", { className: "fraco" }, "CEP não conferido: o serviço estava fora na hora.")),
        p.obs_cliente && linha("Cliente escreveu", el("p", {}, p.obs_cliente)), linha("Feito em", el("p", {}, quando(p))), zap(p)));
      document.body.append(d); d.showModal();
    }
    function linhaDe(p) {
      const s = el("select", { "aria-label": "Situação do pedido " + p.numero, onchange: async () => { s.disabled = true; erro.textContent = ""; if (await mudar(p, s.value)) { avisar("Pedido " + p.numero + ": " + SITUACAO[p.status]); pintar(); } else { s.value = p.status; s.disabled = false; } } }, Object.entries(SITUACAO).map(([k, t]) => el("option", { value: k, selected: k === p.status }, t)));
      const m = el("input", { type: "checkbox", checked: marcados.has(p.id), "aria-label": "Marcar " + num(p), onchange: () => { m.checked ? marcados.add(p.id) : marcados.delete(p.id); pintar(); } });
      return el("tr", { className: "st-" + p.status }, el("td", { className: "c-marca" }, m),
        el("td", { className: "c-num" }, el("b", {}, num(p)), el("small", {}, quando(p))),
        el("td", { className: "c-cli" }, el("b", { className: "corta" }, p.cliente_nome), el("small", {}, zapTela(p.cliente_whatsapp))),
        el("td", { className: "c-itens" }, p.pedido_itens.map(i => el("span", { className: "corta" }, item(i))), p.obs_cliente && el("small", { className: "corta" }, "Obs: " + p.obs_cliente)),
        el("td", { className: "c-envio" }, el("span", { className: "selo" }, ENVIO[p.entrega] || p.entrega), p.endereco && p.endereco.bairro && el("small", { className: "corta" }, p.endereco.bairro)),
        el("td", { className: "c-sit" }, s, /errado|estoque|estornado/.test(p.mp_situacao || "") && el("small", { className: "erro" }, "Olha o pagamento")),
        el("td", { className: "c-total" }, grana(p.total_centavos)),
        el("td", { className: "c-acoes" }, zap(p), el("button", { type: "button", className: "menor forte", onclick: () => detalhes(p) }, "Dados")));
    }
    const numero = (r, v) => el("div", { className: "caixa" }, el("small", {}, r), el("b", {}, v));
    function pintar() {
      const v = visiveis(), n = v.filter(p => marcados.has(p.id)).length, vivos = v.filter(p => p.status !== "cancelado");
      numeros.replaceChildren(numero("Pedidos na tela", v.length), numero("A conferir", v.filter(p => p.status === "conferir_pagamento").length), numero("Peças", vivos.reduce((s, p) => s + p.pedido_itens.reduce((t, i) => t + i.qtd, 0), 0)));
      const chip = (t, ligado, acao, cls) => el("button", { type: "button", className: "chip " + (cls || "") + (ligado ? " on" : ""), "aria-pressed": String(ligado), onclick: () => { acao(); pintar(); } }, t);
      chips.replaceChildren(
        el("div", {}, chip("Todos", !envio, () => { envio = ""; }), Object.entries(ENVIO).filter(([k]) => todos.some(p => p.entrega === k)).map(([k, t]) => chip(t, envio === k, () => { envio = k; }))),
        el("div", {}, [["novo", "Mais novo"], ["velho", "Mais antigo"], ["nome", "A-Z"]].map(([k, t]) => chip(t, ordem === k, () => { ordem = k; }))),
        el("div", { className: "situacoes" }, el("small", {}, "Mostrar:"), Object.entries(SITUACAO).filter(([k]) => todos.some(p => p.status === k)).map(([k, t]) => chip(t + " " + todos.filter(p => p.status === k && passa(p)).length, !escondidos.has(k), () => { escondidos.has(k) ? escondidos.delete(k) : escondidos.add(k); }, "ver"))));
      lote.replaceChildren(el("option", { value: "" }, `Mudar situação (${n})`), ...Object.entries(SITUACAO).map(([k, t]) => el("option", { value: k }, t))); lote.hidden = !n;
      tudo.checked = v.length > 0 && n === v.length;
      corpo.replaceChildren(...(v.length ? v.map(linhaDe) : [el("tr", { className: "nada" }, el("td", { colSpan: 8 }, todos.length ? "Nenhum pedido com esses filtros." : "Nenhum pedido ainda."))]));
    }
    mostrar(el("div", { className: "pilha" }, el("h1", {}, "Pedidos"), numeros, el("div", { className: "caixa pilha" }, el("div", { className: "filtro" }, busca, lote), chips), erro,
      el("div", { className: "planilha" }, el("table", {}, el("thead", {}, el("tr", {}, el("th", {}, tudo), ["Pedido", "Cliente", "Peças", "Envio", "Situação", "Total", "Ações"].map(t => el("th", {}, t)))), corpo)),
      b.data.length > quantos && el("button", { type: "button", onclick: () => telaPedidos(id, geracao, quantos + 300) }, "Carregar pedidos mais antigos")));
    pintar();
  }

  // ---------- produtos: por enquanto só opções, estoque e preço de cada uma (cadastro completo entra na etapa 3) ----------
  const PRONTAS = { "Tamanho de roupa": ["Tamanho", "P, M, G, GG"], "Calçado": ["Número", "34, 35, 36, 37, 38, 39, 40, 41, 42, 43, 44"], "Pulseira": ["Tamanho", "16 cm, 18 cm, 20 cm"], "Cor": ["Cor", "Preto, Branco"], "Modelo": ["Modelo", ""], "Volume": ["Volume", "300 ml, 500 ml"], "Outra": ["", ""] };
  const listar = t => { const v = []; for (const x of t.split(/[,;\n]/).map(s => s.trim().replace(/\s+/g, " ").replace(/ \/ /g, "/")).filter(Boolean)) if (!v.some(y => y.toLowerCase() === x.toLowerCase())) v.push(x); return v; };
  const centavos = t => { const s = t.replace(/[^\d.,]/g, ""); if (!s) return null; const m = s.replace(/\.(?=\d{3}(\D|$))/g, "").replace(",", "."); return /^\d+(\.\d{1,2})?$/.test(m) && +m > 0 ? Math.round(+m * 100) : NaN; };
  const semAcento = t => t.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
  async function telaProdutos(id, g) {
    const [a, b] = await Promise.all([db.from("lojas").select("nome").eq("id", id).maybeSingle(), db.from("produtos").select("id,nome,categoria,resumo,situacao,ordem,preco_centavos,opcoes,fotos,produto_tamanhos(tamanho,estoque,ordem,preco_centavos)").eq("loja_id", id).order("ordem")]);
    if (g !== geracao) return;
    if (a.error || b.error) return telaErro(a.error || b.error);
    if (!a.data) return telaErro(null, "Loja não encontrada.");
    const resumo = p => { const n = p.produto_tamanhos.reduce((s, t) => s + t.estoque, 0); return (p.opcoes.length ? p.opcoes.join(" e ") + ": " + p.produto_tamanhos.map(t => t.tamanho).join(", ") : "Sem opção") + " · " + n + " em estoque"; };
    const cartao = p => { p.produto_tamanhos.sort((x, y) => x.ordem - y.ordem);
      const li = el("li", { className: "caixa pilha" }), fechado = () => li.replaceChildren(el("div", { className: "linha" }, p.fotos && /^https:\/\//.test(p.fotos[0] || "") && el("img", { className: "mini-foto", src: p.fotos[0], alt: "", loading: "lazy", width: 56, height: 56 }), el("b", { className: "corta", estilo: { flex: "1" } }, p.nome), el("b", {}, grana(p.preco_centavos))), el("p", { className: "fraco corta" }, (p.situacao && p.situacao !== "ativo" ? SIT_PECA[p.situacao] + " · " : "") + resumo(p)), el("div", { className: "duas-sempre" }, el("button", { type: "button", className: "menor", onclick: () => fichaPeca(id, p, () => telaProdutos(id, geracao), b.data) }, "Editar peça"), el("button", { type: "button", className: "menor", onclick: () => editor(li, p, fechado) }, "Mudar opções e estoque")));
      fechado(); li.dataset.busca = semAcento(p.nome + " " + (p.categoria || "")); li.dataset.cat = p.categoria || ""; return li; };
    // loja com muita peça: busca por nome e filtro por categoria, sem ir no banco de novo
    const lista = el("ul", { className: "lista grade" }, b.data.map(cartao)), cats = [...new Set(b.data.map(p => p.categoria).filter(Boolean))], conta = el("p", { className: "fraco", role: "status" });
    const busca = el("input", { type: "search", placeholder: "Buscar pelo nome", "aria-label": "Buscar produto", oninput: () => filtrar() }), cat = el("select", { "aria-label": "Categoria", onchange: () => filtrar() }, el("option", { value: "" }, "Todas as categorias"), cats.map(c => el("option", { value: c }, c)));
    function filtrar() { const q = semAcento(busca.value.trim()); let n = 0; [...lista.children].forEach(li => { li.hidden = !(li.dataset.busca.includes(q) && (!cat.value || li.dataset.cat === cat.value)); if (!li.hidden) n++; }); conta.textContent = n + (n === 1 ? " produto" : " produtos"); }
    filtrar();
    mostrar(el("div", { className: "pilha" }, el("div", { className: "linha" }, el("h1", {}, "Produtos"), el("button", { type: "button", className: "forte", onclick: () => fichaPeca(id, null, () => telaProdutos(id, geracao), b.data) }, "Nova peça")),
      b.data.length > 8 && el("div", { className: "caixa pilha" }, busca, cats.length > 1 && cat, conta), b.data.length ? lista : el("div", { className: "caixa vazio" }, el("p", {}, "Nenhum produto ainda."))));
  }
  const SIT_PECA = { ativo: "À venda", oculto: "Escondida", em_breve: "Em breve", encerrado: "Encerrada" };
  const emReais = c => c === 0 ? "0" : c ? (c / 100).toFixed(2).replace(".", ",") : "";
  // diminui a foto no próprio aparelho: foto de celular pesa vários MB e deixaria a loja lenta
  async function encolher(arquivo) {
    let img; try { img = await createImageBitmap(arquivo); } catch { throw new Error("Não consegui abrir essa foto. Usa JPG ou PNG: " + arquivo.name); }
    const e = Math.min(1, 1200 / Math.max(img.width, img.height)), c = el("canvas", { width: Math.round(img.width * e), height: Math.round(img.height * e) }), x = c.getContext("2d");
    x.fillStyle = "#fff"; x.fillRect(0, 0, c.width, c.height); x.drawImage(img, 0, 0, c.width, c.height);
    const gerar = tipo => new Promise(ok => c.toBlob(ok, tipo, .82));
    const b = await gerar("image/webp");
    return b && b.type === "image/webp" ? b : gerar("image/jpeg"); // iPhone não gera webp
  }
  function fichaPeca(lojaId, p, pronto, todas) {
    let fotos = p ? [...(p.fotos || [])] : []; const novas = [], quadro = el("div", { className: "fotos-peca" }), cats = [...new Set(todas.map(x => x.categoria).filter(Boolean))];
    const pintar = () => quadro.replaceChildren(...fotos.map((f, i) => el("figure", {}, el("img", { src: f, alt: "Foto " + (i + 1) }), el("button", { type: "button", className: "menor", onclick: () => { fotos.splice(i, 1); pintar(); } }, "Tirar"))));
    const d = el("dialog", { className: "ficha-pedido", onclose: () => d.remove() });
    const form = formulario("pilha", el("div", { className: "duas-sempre" }, el("button", { type: "submit", className: "forte" }, "Salvar"), el("button", { type: "button", onclick: () => d.close() }, "Cancelar")), async f => {
      const x = f.elements, preco = centavos(x.preco.value);
      if (!preco) throw new Error("Confere o preço.");
      const arquivos = [...x.arquivos.files];
      if (fotos.length + arquivos.length > 6) throw new Error("No máximo 6 fotos por peça.");
      if (!p && !/^\d{1,6}$/.test(x.estoque.value.trim())) throw new Error("Confere o estoque.");
      // o que já subiu numa tentativa que falhou não sobe de novo
      for (const a of arquivos) {
        if (novas.some(n => n.a === a)) continue;
        const b = await encolher(a), caminho = lojaId + "/" + crypto.randomUUID() + (b.type === "image/webp" ? ".webp" : ".jpg");
        const r = await db.storage.from("fotos").upload(caminho, b, { contentType: b.type, cacheControl: "31536000" });
        if (r.error) throw new Error("A foto não subiu. Tenta de novo.");
        novas.push({ a, url: db.storage.from("fotos").getPublicUrl(caminho).data.publicUrl });
      }
      const dados = { nome: x.nome.value.trim(), preco_centavos: preco, categoria: x.categoria.value.trim() || null, resumo: x.resumo.value.trim() || null, fotos: fotos.concat(arquivos.map(a => novas.find(n => n.a === a).url)) };
      const situacao = x.situacao.value;
      if (p) {
        const r = await db.from("produtos").update({ ...dados, situacao }).eq("id", p.id).select("id");
        if (r.error || !r.data.length) throw new Error(r.error ? erroBanco(r.error) : "Tu não tem permissão pra isso.");
      } else {
        // nasce escondida e só aparece depois que o estoque entrou
        const r = await db.from("produtos").insert({ ...dados, loja_id: lojaId, situacao: "oculto", ordem: Math.min(0, ...todas.map(t => t.ordem || 0)) - 1 }).select("id");
        if (r.error) throw new Error(erroBanco(r.error));
        const novo = r.data[0].id, e = await db.rpc("salvar_opcoes", { p_produto: novo, p_opcoes: [], p_linhas: [{ v: [], estoque: +x.estoque.value, lido: 0, preco: null }] });
        const v = e.error ? e : await db.from("produtos").update({ situacao }).eq("id", novo);
        if (v.error) { d.close(); avisar("A peça foi criada escondida. Confere o estoque dela."); return pronto(); }
      }
      d.close(); avisar("Peça salva"); pronto();
    },
      el("h2", {}, p ? "Editar peça" : "Nova peça"),
      campo("Nome", { name: "nome", required: true, maxLength: 120, value: p ? p.nome : "", "data-erro": "Escreve o nome da peça." }),
      el("div", { className: "duas-sempre" }, campo("Preço", { name: "preco", required: true, inputMode: "decimal", maxLength: 12, value: p ? emReais(p.preco_centavos) : "", placeholder: "59,90", "data-erro": "Escreve o preço." }),
        !p && campo("Quantas tem", { name: "estoque", inputMode: "numeric", maxLength: 6, value: "1" })),
      campo("Categoria", { name: "categoria", maxLength: 40, value: (p && p.categoria) || "", list: "cats", placeholder: "Brincos" }), el("datalist", { id: "cats" }, cats.map(c => el("option", { value: c }))),
      el("label", {}, "Descrição", el("textarea", { name: "resumo", maxLength: 600, value: (p && p.resumo) || "" })),
      el("div", { className: "campo" }, el("span", {}, "Fotos"), quadro, el("input", { name: "arquivos", type: "file", accept: "image/*", multiple: true, "aria-label": "Escolher fotos" })),
      el("label", {}, "Na loja", el("select", { name: "situacao" }, Object.entries(SIT_PECA).map(([k, t]) => el("option", { value: k, selected: k === (p ? p.situacao : "ativo") }, t)))),
      !p && el("p", { className: "fraco" }, "Tamanho ou cor: salva primeiro e usa \"Mudar opções e estoque\"."));
    d.append(form); document.body.append(d); pintar(); d.showModal();
  }

  function editor(li, p, fechado) {
    const partes = t => p.opcoes.length > 1 ? t.split(" / ") : [t], chaveDe = v => v.length ? v.join(" / ") : "Único";
    // guarda o que foi digitado por combinação: mudar a lista de valores não apaga o estoque das outras
    const sabe = {}; p.produto_tamanhos.forEach(t => { sabe[t.tamanho] = { estoque: String(t.estoque), preco: t.preco_centavos ? (t.preco_centavos / 100).toFixed(2).replace(".", ",") : "" }; });
    const lido = Object.fromEntries(p.produto_tamanhos.map(t => [t.tamanho, t.estoque]));
    const op = [0, 1].map(i => ({ nome: p.opcoes[i] || "", valores: p.opcoes[i] ? [...new Set(p.produto_tamanhos.map(t => partes(t.tamanho)[i]))].join(", ") : "" }));
    let n = p.opcoes.length; const grade = el("div", { className: "combos" }), blocos = el("div", { className: "pilha" }), erro = el("p", { className: "erro", role: "alert" });
    const combos = () => { const l = op.slice(0, n).map(o => listar(o.valores)); return n === 0 ? [[]] : n === 1 ? l[0].map(x => [x]) : l[0].flatMap(x => l[1].map(y => [x, y])); };
    const pintar = () => { const cs = combos();
      grade.replaceChildren(...(cs.length > 200 ? [el("p", { className: "erro" }, "São opções demais. O máximo é 200 combinações.")] : cs.map(v => { const k = chaveDe(v), s = sabe[k] = sabe[k] || { estoque: "0", preco: "" }, nome = v.length ? k : p.nome;
        return el("div", { className: "combo" }, v.length ? el("b", { className: "corta" }, k) : null, el("label", {}, "Estoque", el("input", { inputMode: "numeric", maxLength: 6, value: s.estoque, "aria-label": "Estoque de " + nome, oninput: e => { s.estoque = e.target.value; } })), v.length ? el("label", {}, "Preço", el("input", { inputMode: "decimal", maxLength: 12, placeholder: (p.preco_centavos / 100).toFixed(2).replace(".", ","), value: s.preco, "aria-label": "Preço de " + nome, oninput: e => { s.preco = e.target.value; } })) : null); }))); };
    const desenhar = () => { blocos.replaceChildren(...op.slice(0, n).map((o, i) => { const nome = el("input", { maxLength: 20, value: o.nome, placeholder: "Cor", oninput: e => { o.nome = e.target.value; } }), vals = el("input", { value: o.valores, placeholder: "Preto, Branco", autocapitalize: "words", oninput: e => { o.valores = e.target.value; pintar(); } });
      return el("div", { className: "pilha" }, el("label", {}, n > 1 ? (i ? "Segunda opção" : "Primeira opção") : "Lista pronta", el("select", { onchange: e => { const x = PRONTAS[e.target.value]; if (!x) return; [o.nome, o.valores] = x; desenhar(); } }, el("option", { value: "" }, "Escolher uma lista pronta"), Object.keys(PRONTAS).map(k => el("option", { value: k }, k)))), el("div", { className: "duas" }, el("label", {}, "Nome", nome), el("label", {}, "Valores, separados por vírgula", vals))); })); pintar(); };
    const salvar = el("button", { type: "button", className: "forte", onclick: async () => {
      const nomes = op.slice(0, n).map(o => o.nome.trim().replace(/\s+/g, " ")), cs = combos(), linhas = []; erro.textContent = "";
      if (nomes.some(x => !x)) { erro.textContent = "Escreve o nome da opção. Ex.: Cor."; return; }
      if (n > 1 && nomes[0].toLowerCase() === nomes[1].toLowerCase()) { erro.textContent = "As duas opções estão com o mesmo nome."; return; }
      if (!cs.length || cs.length > 200) { erro.textContent = cs.length ? "São opções demais." : "Escreve os valores. Ex.: Preto, Branco."; return; }
      for (const v of cs) { const k = chaveDe(v), s = sabe[k], pr = v.length ? centavos(s.preco) : null; if (v.some(x => x.length > 28)) { erro.textContent = "Encurta esse nome: " + k; return; } if (!/^\d{1,6}$/.test(s.estoque.trim())) { erro.textContent = "Confere o estoque" + (v.length ? " de " + k : "") + "."; return; } if (Number.isNaN(pr)) { erro.textContent = "Confere o preço de " + k + "."; return; } linhas.push({ v, estoque: +s.estoque, lido: lido[k] || 0, preco: pr }); }
      salvar.disabled = true; salvar.textContent = "Salvando...";
      const r = await db.rpc("salvar_opcoes", { p_produto: p.id, p_opcoes: nomes, p_linhas: linhas }), f = r.error ? null : await db.from("produtos").select("opcoes,produto_tamanhos(tamanho,estoque,ordem,preco_centavos)").eq("id", p.id).maybeSingle();
      salvar.disabled = false; salvar.textContent = "Salvar";
      if (r.error) { erro.textContent = r.error.code === "P0001" ? r.error.message : erroBanco(r.error); return; }
      sujo = false; if (f.data) { Object.assign(p, f.data); p.produto_tamanhos.sort((x, y) => x.ordem - y.ordem); } avisar("Salvo"); fechado();
    } }, "Salvar");
    li.replaceChildren(el("b", { className: "corta" }, p.nome), el("label", {}, "O cliente escolhe alguma coisa?", el("select", { onchange: e => { n = +e.target.value; if (n && !op[0].nome) [op[0].nome, op[0].valores] = PRONTAS["Tamanho de roupa"]; if (n > 1 && !op[1].nome) [op[1].nome, op[1].valores] = PRONTAS[op[0].nome === "Cor" ? "Tamanho de roupa" : "Cor"]; desenhar(); } }, ["Não, só põe na sacola", "Sim, uma opção (tamanho, cor...)", "Sim, duas juntas (cor e tamanho)"].map((t, i) => el("option", { value: i, selected: i === n }, t)))), blocos, grade, n >= 0 && el("p", { className: "fraco" }, "Preço em branco usa o preço do produto."), erro, el("div", { className: "duas" }, salvar, el("button", { type: "button", onclick: () => { sujo = false; fechado(); } }, "Cancelar")));
    li.oninput = () => { sujo = true; }; desenhar(); li.querySelector("select").focus();
  }

  // ---------- frete ----------
  const UFS = "AC AL AM AP BA CE DF ES GO MA MG MS MT PA PB PE PI PR RJ RN RO RR RS SC SE SP TO".split(" ");
  const chaveCidade = t => semAcento(t).replace(/\s+/g, " ").trim(); // igual à conta que o banco faz
  async function telaFrete(id, g) {
    const r = await db.from("loja_config").select("entrega").eq("loja_id", id).maybeSingle();
    if (g !== geracao) return;
    if (r.error || !r.data) return telaErro(r.error, r.error ? null : "Só o dono da loja mexe no frete.");
    const e = r.data.entrega || {};
    const entrada = (rotulo, valor, props) => el("label", {}, rotulo, el("input", { value: valor, ...props }));
    const uf = v => el("label", {}, "Estado", el("select", { "data-c": "uf" }, UFS.map(u => el("option", { value: u, selected: u === v }, u))));
    const tabela = (linhas, montar, botao) => {
      const corpo = el("div", { className: "tabela-frete" });
      const por = x => { const d = el("div", {}, montar(x), el("button", { type: "button", className: "menor", onclick: () => { d.remove(); sujo = true; } }, "Tirar")); corpo.append(d); };
      linhas.forEach(por);
      return { corpo, no: el("div", { className: "pilha" }, corpo, el("button", { type: "button", onclick: () => por({}) }, botao)) };
    };
    const moto = tabela(Object.entries((e.motoqueiro || {}).cidades || {}).map(([k, v]) => ({ uf: k.split("|")[0], cidade: k.split("|")[1], v })), x => [
      entrada("Cidade", (x.cidade || "").replace(/(^|\s)(?!d[aeo]s? )\p{L}/gu, l => l.toUpperCase()), { "data-c": "cidade", maxLength: 60 }), uf(x.uf || "PE"), entrada("Valor", emReais(x.v) , { "data-c": "v", inputMode: "decimal" })], "Mais uma cidade");
    const cor = e.correios || {};
    const correios = tabela(Object.entries(cor.estados || {}).map(([k, v]) => ({ uf: k, capital: v[0], interior: v[1], prazo: v[2] })), x => [
      uf(x.uf || "PE"), entrada("Capital", emReais(x.capital), { "data-c": "capital", inputMode: "decimal" }), entrada("Interior", emReais(x.interior), { "data-c": "interior", inputMode: "decimal" }), entrada("Prazo", x.prazo || "", { "data-c": "prazo", maxLength: 40, placeholder: "3 a 5 dias" })], "Mais um estado");
    const marcar = (rotulo, nome, ligado) => el("label", { className: "marcar" }, el("input", { type: "checkbox", name: nome, checked: ligado }), rotulo);
    const valor = (t, onde) => { if (t.trim() === "0") return 0; const c = centavos(t); if (c == null || Number.isNaN(c)) throw new Error("Confere o valor " + onde + "."); return c; };
    const ler = d => Object.fromEntries([...d.querySelectorAll("[data-c]")].map(i => [i.dataset.c, i.value.trim()]));
    const f = formulario("pilha", el("div", { className: "barra" }, el("button", { type: "submit", className: "forte" }, "Salvar frete")), async f => {
      const x = f.elements, novo = { ...e }, cidades = {}, estados = {};
      for (const d of moto.corpo.children) { const l = ler(d); if (!l.cidade) throw new Error("Escreve o nome da cidade ou tira a linha."); cidades[l.uf + "|" + chaveCidade(l.cidade)] = valor(l.v, "de " + l.cidade); }
      for (const d of correios.corpo.children) { const l = ler(d); estados[l.uf] = [valor(l.capital, "da capital de " + l.uf), valor(l.interior, "do interior de " + l.uf), l.prazo]; }
      delete novo.motoqueiro; delete novo.correios; delete novo.retirada; delete novo.combinar;
      if (Object.keys(cidades).length) novo.motoqueiro = { ...e.motoqueiro, cidades };
      if (Object.keys(estados).length) novo.correios = { ...cor, estados, pecas: Math.max(1, parseInt(x.pecas.value, 10) || 1), extra: x.extra.value.trim() ? valor(x.extra.value, "do item extra") : 0 };
      if (x.retirada.checked) novo.retirada = { ...e.retirada, texto: x.texto.value.trim() };
      if (x.combinar.checked) novo.combinar = true;
      const s = await db.from("loja_config").update({ entrega: novo }).eq("loja_id", id).select("loja_id");
      if (s.error || !s.data.length) throw new Error(s.error ? erroBanco(s.error) : "Tu não tem permissão pra isso.");
      Object.keys(e).forEach(k => delete e[k]); Object.assign(e, novo); sujo = false; avisar("Frete salvo");
    },
      el("section", { className: "caixa pilha" }, el("h2", {}, "Motoqueiro"), el("p", { className: "fraco" }, "Só entrega nas cidades da lista."), moto.no),
      el("section", { className: "caixa pilha" }, el("h2", {}, "Correios"), correios.no, el("div", { className: "duas-sempre" }, entrada("Peças que cabem nesse preço", String(cor.pecas || 1), { name: "pecas", inputMode: "numeric" }), entrada("Cada peça a mais", emReais(cor.extra), { name: "extra", inputMode: "decimal" }))),
      el("section", { className: "caixa pilha" }, el("h2", {}, "Retirada e combinar"), marcar("O cliente pode retirar", "retirada", !!e.retirada), entrada("Onde e quando retirar", (e.retirada || {}).texto || "", { name: "texto", maxLength: 120 }), marcar("Sem valor na tabela, combinar a entrega no WhatsApp", "combinar", !!e.combinar)));
    f.addEventListener("input", () => { sujo = true; });
    mostrar(el("div", { className: "pilha" }, el("h1", {}, "Frete"), f));
  }

  // ---------- pessoas da loja ----------
  async function desenharPessoas(caixa, loja, link) {
    const [m, c] = await Promise.all([db.from("loja_membros").select("user_id,nome,email,papel").eq("loja_id", loja.id).order("criado_em"),
      db.from("convites").select("id,email,papel,expira_em").eq("loja_id", loja.id).is("usado_em", null).gt("expira_em", new Date().toISOString()).order("criado_em")]);
    if (m.error || c.error) { caixa.replaceChildren(el("h2", {}, "Quem entra"), el("p", { className: "erro" }, erroBanco(m.error || c.error)), el("button", { type: "button", onclick: () => desenharPessoas(caixa, loja) }, "Tentar de novo")); return; }
    const tirar = (tabela, filtro, pergunta) => {
      const b = el("button", { type: "button", className: "menor", onclick: async () => {
        if (!b.dataset.certeza) { b.dataset.certeza = 1; b.textContent = pergunta; setTimeout(() => { if (b.isConnected && !b.disabled) { delete b.dataset.certeza; b.textContent = "Tirar"; } }, 4000); return; }
        b.disabled = true; b.textContent = "Tirando...";
        const r = await db.from(tabela).delete().match(filtro).select();
        if (r.error || !r.data.length) { avisar(r.error ? erroBanco(r.error) : "Tu não tem permissão pra isso."); b.disabled = false; delete b.dataset.certeza; b.textContent = "Tirar"; return; }
        avisar("Acesso tirado"); desenharPessoas(caixa, loja);
      } }, "Tirar"); return b;
    };
    const papelTxt = p => p === "dono" ? "Dono" : "Equipe";
    const itens = [
      ...m.data.map(p => el("li", { className: "linha" }, el("div", { estilo: { minWidth: 0, flex: "1" } }, el("b", { className: "corta" }, p.nome), el("small", { className: "corta" }, papelTxt(p.papel) + " · " + p.email)), p.user_id !== eu.id && (eu.admin || p.papel === "equipe") && tirar("loja_membros", { loja_id: loja.id, user_id: p.user_id }, "Tirar mesmo?"))),
      ...c.data.map(p => el("li", { className: "linha" }, el("div", { estilo: { minWidth: 0, flex: "1" } }, el("b", { className: "corta" }, p.email), el("small", {}, papelTxt(p.papel) + " · convite até " + new Date(p.expira_em).toLocaleDateString("pt-BR"))), (eu.admin || p.papel === "equipe") && tirar("convites", { id: p.id }, "Cancelar convite?")))];
    const form = formulario("pilha", el("button", { type: "submit", "data-indo": "Criando..." }, "Criar link de convite"), async f => {
      const r = await db.rpc("criar_convite", { p_loja: loja.id, p_email: f.elements.email.value, p_papel: eu.admin ? f.elements.papel.value : "equipe" });
      if (r.error) throw new Error(erroBanco(r.error));
      await desenharPessoas(caixa, loja, location.href.split("#")[0] + "#/convite/" + r.data);
    }, campo("E-mail de quem vai entrar", { name: "email", type: "email", required: true, autocapitalize: "none", autocomplete: "off", "data-erro": "Confere o e-mail." }),
      eu.admin && el("label", {}, "Acesso", el("select", { name: "papel" }, el("option", { value: "dono", selected: !m.data.some(p => p.papel === "dono") }, "Dono"), el("option", { value: "equipe", selected: m.data.some(p => p.papel === "dono") }, "Equipe"))));
    const caixaLink = link && el("div", { className: "pilha" }, el("p", {}, "Manda este link só pra essa pessoa. Vale 7 dias e uma vez. Ele não aparece de novo."), el("p", { className: "link" }, link),
      el("button", { type: "button", className: "forte", onclick: async () => { try { await navigator.clipboard.writeText(link); avisar("Link copiado"); } catch { avisar("Segura o dedo no link pra copiar"); } } }, "Copiar link"));
    caixa.replaceChildren(...[el("h2", {}, "Quem entra"), itens.length ? el("ul", { className: "lista" }, itens) : el("p", { className: "fraco" }, "Ninguém ainda. Convida o dono."), caixaLink, form].filter(Boolean));
  }

  function telaErro(e, m) { mostrar(el("div", { className: "estreita pilha" }, el("p", { className: "erro", role: "alert" }, m || erroBanco(e)), el("button", { type: "button", onclick: navegar }, "Tentar de novo"), el("a", { className: "botao", href: "#/" }, "Voltar pro começo"))); }

  // ---------- dentro da loja: a marca é a da loja ----------
  const botaoSair = () => el("button", { type: "button", className: "menor", onclick: async () => { await db.auth.signOut({ scope: "local" }); eu = null; location.hash = "#/"; navegar(); } }, "Sair");
  function sairDaLoja() { casca = null; palco = tela; document.body.classList.remove("dentro"); document.title = "shtlab lojas"; }
  async function entrarNaLoja(id, aba, g) {
    if (!casca || casca.loja.id !== id || !casca.no.isConnected) {
      sairDaLoja(); mostrar(el("p", { className: "carregando" }, "Carregando..."));
      const [a, m] = await Promise.all([db.from("lojas").select("id,nome,slug,status,prefixo_pedido,logo_url").eq("id", id).maybeSingle(), db.from("loja_membros").select("user_id,nome,papel").eq("loja_id", id).order("criado_em")]);
      if (g !== geracao) return false;
      if (a.error || m.error) { telaErro(a.error || m.error); return false; }
      if (!a.data) { telaErro(null, "Loja não encontrada."); return false; }
      const loja = a.data, manda = eu.admin || m.data.some(x => x.user_id === eu.id && x.papel === "dono"), dono = m.data.find(x => x.papel === "dono") || m.data.find(x => x.user_id === eu.id);
      const logo = /^https:\/\//.test(loja.logo_url || "") ? el("img", { src: loja.logo_url, alt: "" }) : el("span", { className: "sigla", "aria-hidden": "true" }, loja.prefixo_pedido);
      const abas = el("nav", { "aria-label": "Menu da loja" }, [["pedidos", "Pedidos"], ["produtos", "Produtos"], manda && ["frete", "Frete"], ["dados", "Dados da loja"]].filter(Boolean).map(([k, t]) => el("a", { href: "#/loja/" + id + (k === "pedidos" ? "" : "/" + k), "data-aba": k }, t)));
      const corpo = el("div", { className: "corpo" });
      const no = el("div", { className: "casca" }, el("aside", {}, el("div", { className: "dona" }, logo, el("div", {}, el("b", { className: "corta" }, loja.nome), dono && el("small", { className: "corta" }, dono.nome))), abas,
        el("div", { className: "rodape" }, loja.status === "no_ar" && el("a", { className: "botao menor", href: (cfg.enderecos || {})[loja.slug] || cfg.loja + loja.slug, target: "_blank", rel: "noopener" }, "Ver a loja"), eu.varias && el("a", { className: "botao menor", href: "#/" }, "Trocar de loja"), botaoSair())), corpo);
      casca = { loja, no, corpo }; tela.replaceChildren(no); document.body.classList.add("dentro"); document.title = loja.nome;
    }
    palco = casca.corpo;
    casca.no.querySelectorAll("[data-aba]").forEach(x => x.toggleAttribute("aria-current", x.dataset.aba === aba));
    mostrar(el("p", { className: "carregando" }, "Carregando..."));
    return true;
  }

  // ---------- navegação ----------
  async function navegar() {
    const g = ++geracao;
    palco = casca && casca.no.isConnected ? casca.corpo : tela;
    if (await voltaDoEmail()) return;
    if (g !== geracao) return;
    const h = location.hash.replace(/^#\/?/, "").split("/");
    sujo = false; window.scrollTo(0, 0);
    const naLoja = h[0] === "loja" && /^[0-9a-f-]{36}$/.test(h[1] || "");
    if (!naLoja) sairDaLoja();
    if (h[0] === "convite") { conta.replaceChildren(); mostrar(el("p", { className: "carregando" }, "Carregando...")); return telaConvite(h[1] || "", g); }
    const { data: { session } } = await db.auth.getSession();
    if (g !== geracao) return;
    if (!session) { eu = null; sairDaLoja(); conta.replaceChildren(); return h[0] === "esqueci" ? telaEsqueci() : telaEntrar(); }
    if (!casca) mostrar(el("p", { className: "carregando" }, "Carregando..."));
    if (!eu || eu.id !== session.user.id) {
      const [a, n] = await Promise.all([db.from("plataforma_admins").select("user_id").eq("user_id", session.user.id), db.from("loja_membros").select("loja_id").eq("user_id", session.user.id)]);
      if (g !== geracao) return;
      if (a.error || n.error) return telaErro(a.error || n.error);
      eu = { id: session.user.id, admin: a.data.length > 0, varias: a.data.length > 0 || n.data.length > 1 };
    }
    conta.replaceChildren(botaoSair());
    if (h[0] === "nova" && eu.admin) return telaLoja(null, g);
    if (naLoja) {
      const aba = ["produtos", "frete", "dados"].includes(h[2]) ? h[2] : "pedidos";
      if (!await entrarNaLoja(h[1], aba, g)) return;
      return aba === "frete" ? telaFrete(h[1], g) : aba === "produtos" ? telaProdutos(h[1], g) : aba === "dados" ? telaLoja(h[1], g) : telaPedidos(h[1], g);
    }
    return telaLojas(g);
  }
  window.addEventListener("hashchange", navegar);
  window.addEventListener("beforeunload", e => { if (sujo) e.preventDefault(); });
  navegar().catch(e => telaErro(e));
})();
