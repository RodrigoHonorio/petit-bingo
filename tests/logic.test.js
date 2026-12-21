const assert = require("assert");
const L = require("../logic.js");

// cartela: 24 frases únicas, todas da lista
const c = L.gerarCartela();
assert.strictEqual(c.length, 24);
assert.strictEqual(new Set(c).size, 24);
c.forEach(f => assert.ok(L.FRASES.includes(f), f));
assert.strictEqual(L.FRASES.length, 50);

// linha não é cheia; centro livre conta
let r = L.conferir({ 10: 1, 11: 2, 13: 3, 14: 4 }); // linha do meio (12 livre)
assert.strictEqual(r.linhas.length, 1);
assert.strictEqual(r.cheia, false);

// coluna
r = L.conferir({ 2: 1, 7: 2, 17: 3, 22: 4 }); // coluna do meio
assert.strictEqual(r.colunas.length, 1);
assert.strictEqual(r.cheia, false);

// cartela cheia
const todas = {};
for (let i = 0; i < 25; i++) if (i !== 12) todas[i] = 1000 + i;
r = L.conferir(todas);
assert.strictEqual(r.cheia, true);
assert.strictEqual(r.linhas.length, 5);
assert.strictEqual(r.colunas.length, 5);

// detalhe conferível traz frase + horário
const d = L.detalheReivindicacao(c, { 0: 111, 1: 222 }, [0, 1, 12]);
assert.strictEqual(d[0].frase, c[0]);
assert.strictEqual(d[0].marcadaEm, 111);
assert.strictEqual(d[2].marcadaEm, null);

// código de sala
for (let i = 0; i < 200; i++) assert.ok(L.codigoValido(L.gerarCodigoSala()));
assert.ok(!L.codigoValido("ABC12"));
assert.ok(!L.codigoValido("ABC120")); // 0 fora do alfabeto

console.log("OK — todos os testes passaram");
