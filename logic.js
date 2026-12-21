// Lógica pura do Petit Bingo (testável, sem Firebase/DOM)
(function (root) {
  const FRASES = ["Mundo incerto e pantanoso","Daniel Sousa com S","Meu caro Tanguy Baghdadi","Estreito de Ormuz","Geleia da Shakira","Batalha de Aljubarrota","Tarifado em 15%","Inteligência e irreverência","Doses diárias","Tome nota","Pois é, vejam vocês...","O fato é que...","Do ponto de vista econômico","Até a próxima, tchau tchau!","Cenário em ebulição","Xadrez mundial","Tabuleiro geopolítico","Zonas de influência","Soft power","Realpolitik","Status quo","Jogo de soma zero","Multilateralismo","Escalada de tensões","Sanções econômicas","Ordem internacional","Atolero","Guerra por procuração","Interesses estratégicos","Vácuo de poder","A conta não fecha","Inelástico a preço","Déficit fiscal","Mercado financeiro","Commodities","Inflação","PIB per capita","Investimento Estrangeiro Direto","Casa Branca","Kremlin","Pequim","Donald Trump sendo Trump","Brites de Almeida","Dom Sebastião","Petit Cursos","Apoie o Petit Journal","Petiteiros","Análise artesanal","Geopolítica pura","Narrativas"];

  function gerarCartela(rand) {
    rand = rand || Math.random;
    const pool = FRASES.slice();
    for (let i = pool.length - 1; i > 0; i--) {
      const j = Math.floor(rand() * (i + 1));
      [pool[i], pool[j]] = [pool[j], pool[i]];
    }
    return pool.slice(0, 24); // 24 frases + centro livre = 25 casas
  }

  // marks: objeto {indiceCasa(0-24): timestamp}. Centro (12) sempre marcado.
  function casasMarcadas(marks) {
    const s = new Set(Object.keys(marks || {}).map(Number));
    s.add(12);
    return s;
  }

  function conferir(marks) {
    const m = casasMarcadas(marks);
    const linhas = [], colunas = [];
    for (let r = 0; r < 5; r++) {
      const casas = [0,1,2,3,4].map(c => r * 5 + c);
      if (casas.every(i => m.has(i))) linhas.push(casas);
    }
    for (let c = 0; c < 5; c++) {
      const casas = [0,1,2,3,4].map(r => r * 5 + c);
      if (casas.every(i => m.has(i))) colunas.push(casas);
    }
    const cheia = m.size >= 25;
    return { linhas, colunas, cheia };
  }

  // Frase de cada casa (centro = livre)
  function fraseDaCasa(cartela, casa) {
    if (casa === 12) return "★ LIVRE ★";
    return cartela[casa < 12 ? casa : casa - 1];
  }

  // Detalhe conferível de uma reivindicação: frases + horário de cada marca
  function detalheReivindicacao(cartela, marks, casas) {
    return casas.map(casa => ({
      casa,
      frase: fraseDaCasa(cartela, casa),
      marcadaEm: casa === 12 ? null : (marks[casa] || null)
    }));
  }

  const ALFABETO = "ABCDEFGHJKMNPQRSTUVWXYZ23456789"; // sem 0/O/1/I/L
  function gerarCodigoSala(rand) {
    rand = rand || Math.random;
    let c = "";
    for (let i = 0; i < 6; i++) c += ALFABETO[Math.floor(rand() * ALFABETO.length)];
    return c;
  }
  function codigoValido(c) {
    return typeof c === "string" && /^[A-HJ-KM-NP-Z2-9]{6}$/.test(c.toUpperCase());
  }

  const api = { FRASES, gerarCartela, conferir, fraseDaCasa, detalheReivindicacao, gerarCodigoSala, codigoValido };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  root.PetitLogic = api;
})(typeof window !== "undefined" ? window : globalThis);
