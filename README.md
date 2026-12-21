# Petit Bingo (versão salas)

Mesma lógica do original — cartela 5×5, 24 frases sorteadas das 50, centro
livre, marcar ao ouvir na live — mas sem depender de um administrador fixo.

## Como funciona

1. **Qualquer pessoa cria uma sala** (nome + botão). Recebe um código de
   6 caracteres e vira o anfitrião 👑 daquela partida.
2. Os outros entram com **nome + código** (ou pelo link `?sala=ABC234`).
   Sem cadastro: o Firebase Anonymous Auth dá uma identidade invisível a
   cada navegador.
3. O anfitrião inicia quando quiser. **A cartela trava no início.**
4. **Linha 📏 e coluna 📊 não param o jogo**: registram quem fez primeiro,
   avisam todo mundo com banner e medalha na lista, e a partida continua.
5. **Só a cartela cheia 🏆 encerra** a partida, automaticamente.
6. O anfitrião pode encerrar na mão ou chamar uma **nova rodada**
   (limpa marcas/conquistas e sorteia cartelas novas).

## Anti-roubo (razoável, sem backend pago)

- Identidade anônima do Firebase + regras do banco (`database.rules.json`):
  cada jogador só escreve no próprio nó; só o anfitrião muda o estado da
  sala; conquista só pode ser registrada em nome próprio e **o primeiro
  registro ganha** (transação — ninguém sobrescreve o vencedor).
- Cartela gravada no servidor e **travada durante a partida** (regra do
  banco recusa troca com status `playing`).
- Cada marca guarda **horário do servidor**; a regra recusa horário
  inventado/forjado (aceita só ±2 min de `now`).
- Cooldown de 3 s entre marcas; desmarcar só em até 10 s (toque errado).
- Toda conquista mostra **frases + horários** para a sala conferir com a
  live. Quem marcar tudo de uma vez fica exposto pelos horários.

### Limitações honestas

- Não dá para provar que a frase foi realmente dita na live — quem confere
  é a comunidade, com os horários na mão. Um trapaceiro paciente, marcando
  no ritmo da live frases que não ouviu, só é pego na conferência.
- Trocar de navegador/aparelho = identidade nova (pode entrar de novo com
  outra cartela). As regras não impedem uma pessoa com dois aparelhos.
- O anfitrião é confiável por desenho: ele pode encerrar a partida ou
  limpar conquistas na nova rodada. Se ele sumir no meio, a sala fica
  aberta até alguém criar outra (o código é descartável).

## Para publicar (quando RODRIGO aprovar — nada foi publicado ainda)

1. No console do Firebase do projeto `petitbingo-542f0`:
   - **Authentication → Sign-in method → Anonymous → ativar** (grátis).
   - **Realtime Database → Rules** → colar o conteúdo de
     `database.rules.json` e publicar.
2. Publicar os arquivos (`index.html`, `style.css`, `logic.js`, `app.js`)
   no GitHub Pages do repo, substituindo os antigos. O `admin.html` antigo
   deixa de ser necessário (cada sala tem seu anfitrião).
3. Testar com duas janelas: criar sala numa, entrar com o código na outra.

A config web do Firebase no `app.js` é a mesma pública que já estava no
repo; quem protege os dados são as regras acima, não a chave.

## Entrada simplificada (21/12/2026)
- Tela inicial: 1 frase grande, campo nome e dois botões enormes (CRIAR SALA / ENTRAR).
- Link `?sala=CODIGO` preenche o código e esconde o campo: convidado só escreve o nome e toca ENTRAR.
- Sem link, tocar ENTRAR revela o campo do código.
- Na sala: botão Copiar link (só o link) e botão WhatsApp com convite pronto.
