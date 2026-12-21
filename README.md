# Petit Bingo (versão salas)

Mesma lógica do original — cartela 5×5, 24 frases sorteadas das 72, centro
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

## Festa, ranking, 16 Bits e sala ativa (21/12/2026)
- Linha/coluna: fogos + Daniel/Tanguy sorrindo + vírgula, overlay pequeno
  que não bloqueia a cartela e some sozinho (~4,6 s); o jogo continua.
- Cartela cheia: tela final igual para todos, dupla bem grande com balões
  parabenizando o nick, ranking ao lado (vencedor > linha/coluna > casas
  marcadas; desempate por tempo). Botão para fechar e ver a cartela.
- Canto inferior esquerdo: logo 16 Bits + QR clicável para
  instagram.com/16bits.shop (recolhível no botão "16").
- **Sala ativa global** (`/activeRoom`): criada uma sala, a página inicial
  esconde o CRIAR SALA, mostra "Sala de <anfitrião>" e todo mundo entra
  direto com nome + ENTRAR. O CRIAR SALA só volta quando alguém fecha a
  cartela cheia (ou o anfitrião encerra, ou a sala passa de 24 h — trava
  de segurança). Corrida de criação resolvida por transação no Firebase.
  Requer as regras atualizadas de `database.rules.json` publicadas.

## Frases revisadas — LOCAL, aguardando liberação (21/12/2026)
- Banco ampliado de 50 para 72 a partir de transcrições públicas de duas
  lives (Invest 138 e BP 1138): abertura/fecho, conectores frequentes,
  temas recorrentes elaborados e piadas internas.
- Retiradas palavras genéricas soltas e itens datados (ex.: "Inflação",
  "Kremlin", "Pequim", "Narrativas", "Tarifado em 15%").
- **Não publicar/commitar até RODRIGO liberar** (ele ainda está dando ideias).
