const firebaseConfig = {
    apiKey: "AIzaSyDgJWT-FD0KX7-CohLWYALrmxylAE9zyh8",
    authDomain: "petitbingo-542f0.firebaseapp.com",
    databaseURL: "https://petitbingo-542f0-default-rtdb.firebaseio.com",
    projectId: "petitbingo-542f0",
    storageBucket: "petitbingo-542f0.firebasestorage.app",
    messagingSenderId: "830297318820",
    appId: "1:830297318820:web:7f55816d1bd4f132b3cd31",
    measurementId: "G-B31RX8BF4C"
};

firebase.initializeApp(firebaseConfig);
const database = firebase.database();

let meuNome = "";
let jaGanheiLinha = false;
let jaGanheiColuna = false;
let jaGanheiFull = false;

const frasesPetit = ["Mundo incerto e pantanoso", "Daniel Sousa com S", "Meu caro Tanguy Baghdadi", "Estreito de Ormuz", "Geleia da Shakira", "Batalha de Aljubarrota", "Tarifado em 15%", "Inteligência e irreverência", "Doses diárias", "Tome nota", "Pois é, vejam vocês...", "O fato é que...", "Do ponto de vista econômico", "Até a próxima, tchau tchau!", "Cenário em ebulição", "Xadrez mundial", "Tabuleiro geopolítico", "Zonas de influência", "Soft power", "Realpolitik", "Status quo", "Jogo de soma zero", "Multilateralismo", "Escalada de tensões", "Sanções econômicas", "Ordem internacional", "Atolero", "Guerra por procuração", "Interesses estratégicos", "Vácuo de poder", "A conta não fecha", "Inelástico a preço", "Déficit fiscal", "Mercado financeiro", "Commodities", "Inflação", "PIB per capita", "Investimento Estrangeiro Direto", "Casa Branca", "Kremlin", "Pequim", "Donald Trump sendo Trump", "Brites de Almeida", "Dom Sebastião", "Petit Cursos", "Apoie o Petit Journal", "Petiteiros", "Análise artesanal", "Geopolítica pura", "Narrativas"];

window.onload = function() {
    // Escuta o status do jogo em tempo real
    database.ref('game_status').on('value', (snapshot) => {
        const status = snapshot.val();
        const waiting = document.getElementById('waiting-screen');
        const login = document.getElementById('login-screen');
        const game = document.getElementById('main-content');

        if (status === 'jogando') {
            waiting.classList.add('hidden');
            if (!meuNome) {
                login.classList.remove('hidden');
                game.classList.add('hidden');
            }
        } else {
            waiting.classList.remove('hidden');
            login.classList.add('hidden');
            game.classList.add('hidden');
            meuNome = ""; // Reseta identificação ao encerrar
        }
    });
};

function entrarNoJogo() {
    const nomeInput = document.getElementById('username-input').value.trim();
    if (!nomeInput) return alert("Por favor, digite seu nome!");
    meuNome = nomeInput;

    database.ref('presence/' + meuNome).set({ online: true });
    database.ref('presence/' + meuNome).onDisconnect().remove();

    document.getElementById('login-screen').classList.add('hidden');
    document.getElementById('main-content').classList.remove('hidden');
    
    gerarCartela();
    ouvirEventos();
}

function ouvirEventos() {
    // Lista de usuários e medalhas
    database.ref().on('value', (snap) => {
        const data = snap.val() || {};
        const onlineUsers = data.presence || {};
        const conquistas = data.conquistas || {};
        const list = document.getElementById('users-list');
        list.innerHTML = "";

        Object.keys(onlineUsers).forEach((user) => {
            let m = "";
            if (conquistas.linha === user) m += " 📏";
            if (conquistas.coluna === user) m += " 📊";
            if (conquistas.full === user) m += " 🏆";
            const li = document.createElement('li');
            li.innerHTML = `🌐 ${user} ${m}`;
            list.appendChild(li);
        });
    });

    // Alertas de animação
    database.ref('alerts').on('value', (snap) => {
        const d = snap.val();
        if (d && d.msg) {
            const ov = document.getElementById('overlay-anim');
            ov.innerText = d.msg;
            ov.classList.remove('hidden');
            ov.classList.add('animate-pop');
            setTimeout(() => { ov.classList.add('hidden'); ov.classList.remove('animate-pop'); }, 4000);
        }
    });
}

function tentarReivindicar(tipo) {
    const path = tipo === "LINHA" ? 'conquistas/linha' : (tipo === "COLUNA" ? 'conquistas/coluna' : 'conquistas/full');
    database.ref(path).transaction((curr) => {
        if (curr === null) return meuNome;
        return;
    }, (err, comm, snap) => {
        if (comm && snap.val() === meuNome) {
            database.ref('alerts').set({ msg: `${meuNome.toUpperCase()} FOI O PRIMEIRO A FAZER ${tipo}!`, ts: Date.now() });
        }
    });
}

function verificarGanhador() {
    const cells = Array.from(document.querySelectorAll('.cell'));
    const marcadas = cells.map(c => c.classList.contains('marked'));
    if (!jaGanheiLinha) {
        for (let r = 0; r < 5; r++) {
            if (marcadas.slice(r*5, r*5+5).every(v => v)) { tentarReivindicar("LINHA"); jaGanheiLinha = true; break; }
        }
    }
    if (!jaGanheiColuna) {
        for (let c = 0; c < 5; c++) {
            let col = [marcadas[c], marcadas[c+5], marcadas[c+10], marcadas[c+15], marcadas[c+20]];
            if (col.every(v => v)) { tentarReivindicar("COLUNA"); jaGanheiColuna = true; break; }
        }
    }
    if (!jaGanheiFull && marcadas.every(v => v)) { tentarReivindicar("CARTELA CHEIA"); jaGanheiFull = true; }
}

function gerarCartela() {
    const container = document.getElementById('cartela-container');
    container.innerHTML = '';
    const sorteadas = frasesPetit.sort(() => Math.random() - 0.5).slice(0, 24);
    const grid = document.createElement('div');
    grid.className = 'bingo-grid';
    let fIdx = 0;
    for (let i = 0; i < 25; i++) {
        const cell = document.createElement('div');
        cell.className = 'cell';
        if (i === 12) { cell.classList.add('free', 'marked'); } 
        else {
            cell.innerText = sorteadas[fIdx++];
            cell.onclick = function() { this.classList.toggle('marked'); verificarGanhador(); };
        }
        grid.appendChild(cell);
    }
    container.appendChild(grid);
}