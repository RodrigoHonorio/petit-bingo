// Petit Bingo — salas com anfitrião rotativo, sem cadastro.
// Identidade: Firebase Anonymous Auth (grátis). Cada navegador ganha um uid;
// as regras do banco (database.rules.json) só deixam cada um mexer no seu
// próprio jogador, e só o anfitrião muda o estado da sala.
(function () {
  "use strict";
  const L = window.PetitLogic;
  const firebaseConfig = {
    apiKey: "AIzaSyDgJWT-FD0KX7-CohLWYALrmxylAE9zyh8",
    authDomain: "petitbingo-542f0.firebaseapp.com",
    databaseURL: "https://petitbingo-542f0-default-rtdb.firebaseio.com",
    projectId: "petitbingo-542f0",
    storageBucket: "petitbingo-542f0.firebasestorage.app",
    messagingSenderId: "830297318820",
    appId: "1:830297318820:web:7f55816d1bd4f132b3cd31"
  };
  firebase.initializeApp(firebaseConfig);
  const db = firebase.database();
  const auth = firebase.auth();

  const $ = id => document.getElementById(id);
  const COOLDOWN_MS = 3000;      // entre uma marca e outra
  const DESMARCAR_MS = 10000;    // janela para corrigir toque errado
  let uid = null, sala = null, meuNome = "", souHost = false;
  let estado = null;             // snapshot da sala
  let ultimaMarca = 0;
  let reivindicado = { linha: false, coluna: false, full: false };
  let rodadaVista = null;
  let ativa = null; let ativaPronta = false; let ativaResolve = null; const ativaEspera = new Promise(r => { ativaResolve = r; }); function marcarAtivaPronta() { if (!ativaPronta) { ativaPronta = true; ativaResolve(); } } // sala ativa global (/activeRoom)

  const salaRef = () => db.ref("rooms/" + sala);
  const euRef = () => db.ref("rooms/" + sala + "/players/" + uid);
  const agora = () => firebase.database.ServerValue.TIMESTAMP;

  function erro(msg) { $("erro-entrada").textContent = msg || ""; }
  function banner(msg) {
    const b = $("banner"); b.textContent = msg; b.classList.remove("hidden");
    clearTimeout(banner._t); banner._t = setTimeout(() => b.classList.add("hidden"), 6000);
  }
  function hora(ts) {
    return ts ? new Date(ts).toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit", second: "2-digit" }) : "—";
  }
  function escapar(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, c =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  }

  async function garantirLogin() {
    if (auth.currentUser) { uid = auth.currentUser.uid; return; }
    try {
      const cred = await auth.signInAnonymously();
      uid = cred.user.uid;
    } catch (e) {
      throw new Error("Não consegui entrar sem cadastro. O dono do Firebase precisa ativar " +
        "Authentication → Sign-in method → Anonymous (é grátis). Detalhe: " + e.code);
    }
  }

  function nomeValido() {
    meuNome = $("nome").value.trim().slice(0, 24);
    if (!meuNome) { erro("Digite seu nome ou apelido primeiro."); return false; }
    localStorage.setItem("petit-nome", meuNome);
    return true;
  }

  const ativaRef = () => db.ref("activeRoom");
  // Reivindica a sala ativa global (transação: só um ganha a corrida).
  // Só toma o lugar se não houver sala, se a anterior terminou
  // (cartela cheia/host encerrou) ou se for muito antiga (>24h).
  async function reivindicarAtiva(codigo) {
    const dados = { code: codigo, hostUid: uid, hostName: meuNome,
      status: "lobby", createdAt: Date.now() };
    const res = await ativaRef().transaction(atual =>
      (!atual || !L.salaAtivaValida(atual, Date.now())) ? dados : undefined);
    return res.committed;
  }
  async function atualizarAtiva(status) {
    try {
      await ativaRef().transaction(atual =>
        (atual && atual.code === sala) ? Object.assign({}, atual, { status }) : undefined);
    } catch (e) { /* sala segue mesmo se o espelho falhar */ }
  }

  // Página inicial: havendo sala ativa, some o CRIAR SALA e todo mundo
  // entra direto nela (só nome + ENTRAR). Volta ao normal quando alguém
  // fecha a cartela cheia (ou host encerra / sala passa de 24h).
  function atualizarEntrada() {
    if (sala) return; // já estou numa sala
    const params = new URLSearchParams(location.search);
    if (L.codigoValido((params.get("sala") || "").toUpperCase())) return; // link direto manda
    const info = $("sala-ativa-info"); $("campo-codigo").classList.add("hidden"); if (!ativaPronta) { $("btn-criar").classList.add("hidden"); $("btn-entrar").classList.add("hidden"); $("instrucao-entrada").textContent = "Procurando a sala ativa… ⏳"; info.classList.add("hidden"); return; }
    if (L.salaAtivaValida(ativa, Date.now())) {
      $("btn-criar").classList.add("hidden");
      $("campo-codigo").classList.add("hidden");
      $("codigo").value = ativa.code;
      $("btn-entrar").classList.remove("hidden"); $("btn-entrar").textContent = "🚪 ENTRAR"; erro("");
      $("instrucao-entrada").textContent = "Escreva seu nome e toque ENTRAR. 👇";
      info.textContent = "🎲 Sala de " + (ativa.hostName || "alguém") +
        (ativa.status === "playing" ? " — partida rolando!" : " — aguardando começar.");
      info.classList.remove("hidden");
    } else {
      $("btn-criar").classList.remove("hidden"); $("btn-entrar").classList.add("hidden"); $("codigo").value = "";
      if ($("codigo").value && ativa && $("codigo").value === ativa.code) $("codigo").value = "";
      $("instrucao-entrada").textContent = "Escreva seu nome e toque CRIAR SALA. 👇";
      info.classList.add("hidden");
    }
  }

  async function criarSala() {
    if (!nomeValido()) return;
    erro(""); $("btn-criar").disabled = true;
    try {
      await garantirLogin();
      for (let tentativa = 0; tentativa < 8; tentativa++) {
        const codigo = L.gerarCodigoSala();
        const ref = db.ref("rooms/" + codigo);
        const existente = await ref.child("meta").once("value");
        if (existente.exists()) continue;
        if (!(await reivindicarAtiva(codigo))) {
          erro("Já existe uma sala ativa — é só escrever seu nome e tocar ENTRAR. 👇");
          atualizarEntrada();
          return;
        }
        sala = codigo; souHost = true;
        try {
          await ref.child("meta").set({
            hostUid: uid, hostName: meuNome, status: "lobby",
            rodada: 1, createdAt: agora()
          });
        } catch (e) {
          await ativaRef().transaction(a => (a && a.code === codigo ? null : undefined));
          sala = null; throw e;
        }
        await entrarComoJogador();
        return;
      }
      erro("Não consegui gerar um código livre. Tente de novo.");
    } catch (e) { erro(e.message); }
    finally { $("btn-criar").disabled = false; }
  }

  async function entrarSala() {
    if (!nomeValido()) return;
    // Sem sala ativa: nunca pede código; só CRIAR SALA.
    if (!$("codigo").value.trim() && $("campo-codigo").classList.contains("hidden")) {
      atualizarEntrada();
      // sem campo de código
      erro("Nenhuma sala ativa agora — escreva seu nome e toque CRIAR SALA. 👇");
      $("nome").focus();
      return;
    }
    const codigo = $("codigo").value.trim().toUpperCase();
    if (!L.codigoValido(codigo)) { erro("Nenhuma sala ativa agora — escreva seu nome e toque CRIAR SALA. 👇"); return; }
    erro(""); $("btn-entrar").disabled = true;
    try {
      await garantirLogin();
      const meta = await db.ref("rooms/" + codigo + "/meta").once("value");
      if (!meta.exists()) { erro("Essa sala não existe mais. Volte ao link puro do Petit Bingo. 👇"); return; }
      sala = codigo;
      souHost = meta.val().hostUid === uid;
      await entrarComoJogador();
    } catch (e) { erro(e.message); }
    finally { $("btn-entrar").disabled = false; }
  }

  async function entrarComoJogador() {
    const snap = await euRef().once("value");
    if (!snap.exists()) {
      await euRef().set({
        name: meuNome, joinedAt: agora(), online: true,
        card: L.gerarCartela(), marks: {}
      });
    } else {
      await euRef().update({ name: meuNome, online: true });
    }
    euRef().child("online").onDisconnect().set(false);
    localStorage.setItem("petit-sala", sala);
    history.replaceState(null, "", "?sala=" + sala);
    $("tela-entrada").classList.add("hidden");
    $("tela-jogo").classList.remove("hidden");
    $("sala-codigo").textContent = sala;
    const linkConvite = location.origin + location.pathname + "?sala=" + sala;
    $("btn-whatsapp").href = "https://wa.me/?text=" +
      encodeURIComponent("Vem pro Petit Bingo! Toque no link, escreva seu nome e aperte ENTRAR: " + linkConvite);
    salaRef().on("value", s => { estado = s.val() || {}; render(); });
  }

  // ---------- ações do anfitrião ----------
  async function iniciar() {
    await salaRef().child("meta").update({ status: "playing", startedAt: agora() });
    atualizarAtiva("playing");
  }
  async function encerrar() {
    await salaRef().child("meta").update({ status: "finished", finishedAt: agora() });
    atualizarAtiva("finished"); // host encerrou: libera criar sala de novo
  }
  async function novaRodada() {
    // Limpa conquistas e marcas de todos e volta ao lobby; cada jogador
    // sorteia cartela nova ao ver a rodada mudar.
    const updates = {};
    updates["meta/status"] = "lobby";
    updates["meta/rodada"] = (estado.meta.rodada || 1) + 1;
    updates["meta/startedAt"] = null;
    ["linha","coluna","full"].forEach(t=>{updates["winners/"+t]=null;});
    Object.keys(estado.players || {}).forEach(p => { updates["players/" + p + "/marks"] = null; });
    await salaRef().update(updates);
    // Nova rodada tenta voltar a ser a sala ativa (se ninguém criou outra).
    if (!(await reivindicarAtiva(sala))) {
      banner("Outra sala já está ativa — quem chegar agora entra nela.");
    }
  }

  // ---------- marcar / reivindicar ----------
  async function tocarCasa(casa) {
    if (!estado || !estado.meta || estado.meta.status !== "playing") return;
    if (casa === 12) return;
    const eu = (estado.players || {})[uid] || {};
    const marks = eu.marks || {};
    const t = Date.now();
    if (marks[casa]) {
      if (t - marks[casa] > DESMARCAR_MS) {
        banner("Marca antiga não sai — é a prova do horário. 😉");
        return;
      }
      await euRef().child("marks/" + casa).remove();
      return;
    }
    if (t - ultimaMarca < COOLDOWN_MS) {
      banner("Calma! Uma marca a cada 3 segundos.");
      return;
    }
    ultimaMarca = t;
    await euRef().child("marks/" + casa).set(agora());
    // confere com a marca nova incluída
    const novas = Object.assign({}, marks, { [casa]: t });
    verificarConquistas(eu.card, novas);
  }

  // Linha e coluna NÃO param o jogo: só registram quem fez primeiro e
  // avisam todo mundo. Só a cartela cheia (bingo total) encerra a partida.
  async function verificarConquistas(cartela, marks) {
    const r = L.conferir(marks);
    if (r.linhas.length && !reivindicado.linha) {
      reivindicado.linha = true;
      await reivindicar("linha", cartela, marks, r.linhas[0]);
    }
    if (r.colunas.length && !reivindicado.coluna) {
      reivindicado.coluna = true;
      await reivindicar("coluna", cartela, marks, r.colunas[0]);
    }
    if (r.cheia && !reivindicado.full) {
      reivindicado.full = true;
      const ganhou = await reivindicar("full", cartela, marks,
        Array.from({ length: 25 }, (_, i) => i));
      if (ganhou) {
        // Bingo total encerra para todos (a regra do banco só permite
        // encerrar assim quem acabou de registrar a cartela cheia).
        await salaRef().child("meta").update({ status: "finished", finishedAt: agora() });
        atualizarAtiva("finished"); // cartela cheia: CRIAR SALA volta na inicial
      }
    }
  }

  async function reivindicar(tipo, cartela, marks, casas) {
    const ref = salaRef().child("winners/" + tipo);
    const dados = {
      uid, name: meuNome, at: Date.now(),
      detalhe: L.detalheReivindicacao(cartela, marks, casas)
    };
    const res = await ref.transaction(atual => (atual === null ? dados : undefined));
    return res.committed;
  }

  // ---------- desenho da tela ----------
  function render() {
    if (!estado || !estado.meta) return;
    const meta = estado.meta;
    souHost = meta.hostUid === uid;

    if (rodadaVista !== meta.rodada) {
      rodadaVista = meta.rodada;
      reivindicado = { linha: false, coluna: false, full: false };
      // rodada nova no lobby: cartela nova (a antiga já não vale)
      if (meta.status === "lobby" && rodadaVista > 1) {
        euRef().update({ card: L.gerarCartela(), marks: null });
      }
    }

    const rotulos = { lobby: "aguardando início", playing: "jogando ▶", finished: "encerrado 🏁" };
    const selo = $("sala-status");
    selo.textContent = rotulos[meta.status] || meta.status;
    selo.className = "selo" + (meta.status === "playing" ? " jogando" : "");

    $("painel-host").classList.toggle("hidden", !souHost);
    $("btn-iniciar").classList.toggle("hidden", meta.status !== "lobby");
    $("btn-encerrar").classList.toggle("hidden", meta.status !== "playing");
    $("btn-nova-rodada").classList.toggle("hidden", meta.status !== "finished");

    const winners = estado.winners || {};
    const avisos = {
      lobby: "Aguardando " + escapar(meta.hostName) + " iniciar. Sua cartela já está sorteada; ela trava quando a partida começar.",
      playing: "Valendo! Marque ao ouvir na live. Linha e coluna só anunciam o primeiro — o jogo continua. Só a cartela cheia encerra.",
      finished: winners.full
        ? "🏆 BINGO! " + escapar(winners.full.name) + " fechou a cartela às " + hora(winners.full.at) + " e encerrou a partida."
        : "Partida encerrada pelo anfitrião."
    };
    $("aviso-jogo").innerHTML = avisos[meta.status] || "";

    renderCartela(meta);
    renderJogadores(winners);
    renderConquistas(winners);
    renderFestaFinal(winners);
    anunciarNovidades(winners);
  }

  function renderCartela(meta) {
    const eu = (estado.players || {})[uid] || {};
    const cartela = eu.card || [];
    const marks = eu.marks || {};
    const grade = $("cartela");
    grade.innerHTML = "";
    for (let casa = 0; casa < 25; casa++) {
      const div = document.createElement("div");
      div.className = "casa" + (casa === 12 ? " livre marcada" : marks[casa] ? " marcada" : "");
      if (!marks[casa] && casa !== 12 && meta.status === "playing") {
        const linha = Math.floor(casa / 5), coluna = casa % 5;
        const conta = casas => casas.filter(c => c === 12 || marks[c]).length;
        const naLinha = conta([0,1,2,3,4].map(c => linha * 5 + c));
        const naColuna = conta([0,1,2,3,4].map(r => r * 5 + coluna));
        if (naLinha === 3 || naColuna === 3) div.classList.add("quase");
      }
      if (meta.status !== "playing") div.classList.add("travada");
      div.textContent = L.fraseDaCasa(cartela, casa);
      if (marks[casa]) div.title = "Marcada às " + hora(marks[casa]);
      div.addEventListener("click", () => tocarCasa(casa));
      grade.appendChild(div);
    }
  }

  function renderJogadores(winners) {
    const players = estado.players || {};
    const lista = $("jogadores");
    lista.innerHTML = "";
    let online = 0;
    Object.entries(players)
      .sort((a, b) => (a[1].joinedAt || 0) - (b[1].joinedAt || 0))
      .forEach(([pid, p]) => {
        if (p.online) online++;
        const medalhas =
          (winners.linha && winners.linha.uid === pid ? " 📏" : "") +
          (winners.coluna && winners.coluna.uid === pid ? " 📊" : "") +
          (winners.full && winners.full.uid === pid ? " 🏆" : "");
        const li = document.createElement("li");
        li.innerHTML = "<span><span class='ponto" + (p.online ? "" : " off") + "'>●</span> " +
          escapar(p.name) + (pid === estado.meta.hostUid ? " 👑" : "") +
          (pid === uid ? " (você)" : "") + "</span><span>" + medalhas + "</span>";
        lista.appendChild(li);
      });
    $("qtd-online").textContent = online;
  }

  function renderConquistas(winners) {
    const nomes = { linha: "📏 Linha", coluna: "📊 Coluna", full: "🏆 Cartela cheia (bingo!)" };
    const caixa = $("conquistas");
    const itens = ["linha", "coluna", "full"].filter(t => winners[t]);
    if (!itens.length) {
      caixa.innerHTML = "<p class='dica'>Ninguém ainda. Linha, coluna e cartela cheia valem medalha.</p>";
      return;
    }
    caixa.innerHTML = itens.map(t => {
      const w = winners[t];
      const detalhe = (w.detalhe || []).map(d =>
        "<li>" + escapar(d.frase) + (d.marcadaEm ? " — " + hora(d.marcadaEm) : "") + "</li>").join("");
      return "<div class='conquista'><strong>" + nomes[t] + ": " + escapar(w.name) +
        "</strong>às " + hora(w.at) +
        "<details><summary>Conferir frases e horários</summary><ul>" + detalhe + "</ul></details></div>";
    }).join("");
  }

  // Festa pequena (linha/coluna): fogos + dupla sorrindo, SEM bloquear:
  // pointer-events:none no CSS, some sozinha, cartela segue clicável.
  function festaPequena(texto) {
    $("festa-texto").textContent = texto;
    const fogos = $("fogos"); fogos.innerHTML = "";
    const cores = ["#b91c1c", "#d97706", "#1f9d55", "#2563eb", "#db2777"];
    for (let i = 0; i < 42; i++) {
      const f = document.createElement("i");
      f.style.left = (8 + Math.random() * 84) + "vw";
      f.style.background = cores[i % cores.length];
      f.style.setProperty("--dx", (Math.random() * 180 - 90) + "px");
      f.style.setProperty("--dy", -(90 + Math.random() * 190) + "px");
      f.style.animationDelay = (Math.random() * 0.45) + "s";
      fogos.appendChild(f);
    }
    const caixa = $("festa-pequena");
    caixa.classList.remove("hidden");
    clearTimeout(festaPequena._t);
    festaPequena._t = setTimeout(() => caixa.classList.add("hidden"), 4600);
  }

  // Festa final (cartela cheia): mesma tela para todos, dupla bem grande
  // parabenizando o nick + ranking de todos ao lado.
  let finalFechadaEm = null;
  function renderFestaFinal(winners) {
    const caixa = $("festa-final");
    if (!winners.full || finalFechadaEm === winners.full.at) {
      caixa.classList.add("hidden"); return;
    }
    const nick = winners.full.name || "?";
    $("balao-daniel").textContent = "Parabéns, " + nick + "! Cartela cheia, vejam vocês… 🎉";
    $("balao-tanguy").textContent = "Meu caro " + nick + ", isso é geopolítica pura: soma não zero! 🏆";
    const medalha = { linha: "📏 linha", coluna: "📊 coluna", full: "🏆 bingo" };
    $("ranking").innerHTML = L.ranking(estado.players, winners).map((r, i) =>
      "<li>" + (i === 0 ? "👑 " : "") + escapar(r.name) +
      (r.uid === uid ? " (você)" : "") +
      " <small>" + r.marcadas + " casas" +
      (r.medalhas.length ? " · " + r.medalhas.map(m => medalha[m]).join(" · ") : "") +
      "</small></li>").join("");
    caixa.classList.remove("hidden");
  }

  const vistos = {}; let vistosProntos = false;
  function anunciarNovidades(winners) {
    const msgs = {
      linha: w => "📏 " + w.name + " fez LINHA primeiro! O jogo continua…",
      coluna: w => "📊 " + w.name + " fez COLUNA primeiro! O jogo continua…",
      full: w => "🏆 BINGO! " + w.name + " fechou a cartela cheia!"
    };
    ["linha", "coluna", "full"].forEach(t => {
      if (winners[t] && vistos[t] !== winners[t].at) {
        if (vistosProntos) {
          if (t === "full") { $("festa-pequena").classList.add("hidden"); banner(msgs[t](winners[t])); }
          else festaPequena(msgs[t](winners[t]) + " ,");
        }
        vistos[t] = winners[t].at;
      }
      if (!winners[t]) { vistos[t] = undefined; if (t === "full") finalFechadaEm = null; }
    });
    vistosProntos = true;
  }

  // ---------- popup de honestidade ----------
  let honestoResolve = null;
  function pedirHonestidade(tipo) {
    $("honesto-texto").textContent = tipo === "criar"
      ? "Você vai criar a sala e ser o anfitrião da brincadeira. 🎲 " +
        "Promete jogar limpo, marcar só o que realmente ouvir na live e " +
        "cuidar da sala com carinho? Assim a diversão é de todo mundo — " +
        "e a sua também, que vitória honesta tem outro sabor. 🏆"
      : "Que bom te ver por aqui! 🎉 Promete jogar limpo, marcar só o " +
        "que realmente ouvir na live e respeitar a galera da sala? " +
        "Assim a diversão é de todo mundo — e a sua também, que vitória " +
        "honesta tem outro sabor. 🏆";
    $("popup-honesto").classList.remove("hidden");
    $("btn-honesto-concordo").focus();
    return new Promise(res => { honestoResolve = res; });
  }
  function fecharHonesto(concordou) {
    $("popup-honesto").classList.add("hidden");
    if (honestoResolve) { honestoResolve(concordou); honestoResolve = null; }
  }
  $("btn-honesto-concordo").addEventListener("click", () => fecharHonesto(true));
  $("btn-honesto-x").addEventListener("click", () => fecharHonesto(false));
  $("popup-honesto").addEventListener("click", e => {
    if (e.target === $("popup-honesto")) fecharHonesto(false);
  });
  document.addEventListener("keydown", e => {
    if (e.key === "Escape" && !$("popup-honesto").classList.contains("hidden")) fecharHonesto(false);
  });

  // ---------- ligar botões ----------
  $("btn-criar").addEventListener("click", async () => {
    if (!nomeValido()) return;
    if (await pedirHonestidade("criar")) criarSala();
  });
  $("btn-entrar").addEventListener("click", async () => {
    if (!nomeValido()) return;
    if (!ativaPronta && !$("codigo").value.trim()) { const b = $("btn-entrar"); b.disabled = true; b.textContent = "⏳ Procurando sala…"; await Promise.race([ativaEspera, new Promise(r => setTimeout(r, 8000))]); b.disabled = false; b.textContent = "🚪 ENTRAR"; atualizarEntrada(); if (!$("codigo").value.trim()) return; } // Sem sala ativa: nunca pede código.
    // aparece quando for entrar de verdade.
    if (!$("codigo").value.trim() && $("campo-codigo").classList.contains("hidden")) {
      entrarSala(); return;
    }
    if (await pedirHonestidade("entrar")) entrarSala();
  });
  $("btn-iniciar").addEventListener("click", iniciar);
  $("btn-encerrar").addEventListener("click", encerrar);
  $("btn-nova-rodada").addEventListener("click", novaRodada);
  $("btn-copiar").addEventListener("click", async () => {
    const link = location.origin + location.pathname + "?sala=" + sala;
    try { await navigator.clipboard.writeText(link); banner("Link copiado! É só colar e mandar. 📋"); }
    catch (e) { banner("Sala " + sala + " — " + link); }
  });
  $("btn-fechar-final").addEventListener("click", () => {
    const w = (estado && estado.winners) || {};
    if (w.full) finalFechadaEm = w.full.at;
    $("festa-final").classList.add("hidden");
  });
  $("btn-loja").addEventListener("click", () =>
    $("loja-16bits").classList.toggle("recolhido"));
  async function sairDaSala() {
    // Volta à página inicial: se a sala terminou (cartela cheia), o
    // CRIAR SALA reaparece — a menos que alguém já tenha criado outra.
    if (sala) { salaRef().off(); try { await euRef().child("online").set(false); } catch (e) {} }
    location.href = location.pathname;
  }
  $("btn-sair").addEventListener("click", sairDaSala);
  $("btn-sair-final").addEventListener("click", sairDaSala);
  $("btn-jogar-denovo").addEventListener("click", async () => {
    if (souHost) { const w=(estado&&estado.winners)||{}; if(w.full) finalFechadaEm=w.full.at; $("festa-final").classList.add("hidden"); $("festa-pequena").classList.add("hidden"); await novaRodada(); }
    else banner("Fica na sala, amor da galera: o anfitrião já pode começar outra rodada. 🎲");
  });
  $("codigo").addEventListener("keydown", e => { if (e.key === "Enter") $("btn-entrar").click(); });
  $("nome").addEventListener("keydown", e => { if (e.key === "Enter") ($("btn-entrar").classList.contains("hidden") ? $("btn-criar") : $("btn-entrar")).click(); });

  // Link de convite ?sala=CODIGO: convidado vê SÓ nome + um botão enorme
  // ENTRAR. Sem criar sala, sem código. Quem criou já entrou como jogador
  // (com cartela) e anfitrião em criarSala() → entrarComoJogador().
  const params = new URLSearchParams(location.search);
  const salaDoLink = (params.get("sala") || "").toUpperCase();
  if (L.codigoValido(salaDoLink)) {
    $("codigo").value = salaDoLink;
    $("campo-codigo").classList.add("hidden");
    $("btn-criar").classList.add("hidden");
    $("btn-entrar").classList.remove("hidden"); $("btn-entrar").textContent = "🚪 ENTRAR"; erro("");
    document.querySelector(".instrucao-grande").textContent =
      "Você foi convidado! 🎉 Escreva seu nome e toque ENTRAR. 👇";
  }
  const nomeSalvo = localStorage.getItem("petit-nome");
  if (nomeSalvo) $("nome").value = nomeSalvo;
  atualizarEntrada(); // Escuta a sala ativa global para montar a página inicial.
  garantirLogin().then(() => {
    ativaRef().on("value", snap => { ativa = snap.val(); marcarAtivaPronta(); atualizarEntrada(); }, () => { marcarAtivaPronta(); atualizarEntrada(); });
    setInterval(atualizarEntrada, 60000); // libera sozinho se passar de 24h
  }).catch(() => { marcarAtivaPronta(); atualizarEntrada(); /* sem login anônimo, mantém CRIAR como antes */ });
})();
