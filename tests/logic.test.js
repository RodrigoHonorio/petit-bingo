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

// ranking: vencedor > linha/coluna > mais marcas; desempate por tempo
const rk = L.ranking({
  a:{name:"Ana",joinedAt:1,marks:{0:10,1:20}},
  b:{name:"Beto",joinedAt:2,marks:{0:10,1:20,2:30,3:40,4:50}},
  c:{name:"Cida",joinedAt:3,marks:{0:10,1:20,2:30}},
  d:{name:"Duda",joinedAt:4,marks:{0:5,1:6,2:7,3:8,4:9,5:10,6:11}}
},{ linha:{uid:"b",at:100}, coluna:{uid:"c",at:90}, full:{uid:"a",at:200} });
assert.deepStrictEqual(rk.map(x=>x.uid), ["a","b","c","d"]);
assert.strictEqual(rk[0].pontos, 1020);
assert.deepStrictEqual(L.ranking({}, {}), []);

// sala ativa: vale em lobby/jogando; libera só ao terminar ou >24h
const t0 = 1000000000000;
assert.ok(L.salaAtivaValida({code:"ABC234",status:"lobby",createdAt:t0}, t0+3600000));
assert.ok(L.salaAtivaValida({code:"ABC234",status:"playing",createdAt:t0}, t0+23*3600000));
assert.ok(!L.salaAtivaValida({code:"ABC234",status:"finished",createdAt:t0}, t0+1000));
assert.ok(!L.salaAtivaValida({code:"ABC234",status:"playing",createdAt:t0}, t0+25*3600000));
assert.ok(!L.salaAtivaValida(null, t0));
assert.ok(!L.salaAtivaValida({code:"x",status:"lobby",createdAt:t0}, t0));

console.log("OK — todos os testes passaram");
