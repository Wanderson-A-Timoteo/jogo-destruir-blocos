// --- Elementos do DOM e Configuração Inicial ---
const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');

const scoreValueElement = document.getElementById('scoreValue');
const livesValueElement = document.getElementById('livesValue');
const pauseButton = document.getElementById('pauseButton');
const gameOverScreen = document.getElementById('gameOverScreen');
const finalScoreElement = document.getElementById('finalScore');
const restartButton = document.getElementById('restartButton');
const rankingScreen = document.getElementById('rankingScreen');
const highScoreList = document.getElementById('highScoreList');
const closeRankingButton = document.getElementById('closeRanking');

// --- Constantes do Jogo ---
const GAME_WIDTH = canvas.width;
const GAME_HEIGHT = canvas.height;
const PLAYER_SIZE = 40;
const PLAYER_SPEED = 5;
const BULLET_SIZE = 5;
const ENEMY_SIZE = 30;
const ENEMY_SPEED = 0.5;
const ENEMY_ROWS = 5;
const ENEMY_COLUMNS = 10;
const ENEMY_SPACING = 40;
const POWERUP_SIZE = 20;

// --- Variáveis do Jogo ---
let score = 0;
let lives = 3;
let isPaused = false;
let isGameOver = false;

let player;
let enemies = [];
let playerBullets = [];
let enemyBullets = [];
let powerUps = [];

let lastPlayerShotTime = 0;
const playerShotCooldown = 500; // 500ms

let lastEnemyShotTime = 0;
const enemyShotInterval = 2000; // 2000ms

let keys = {};

// --- Classes dos Objetos do Jogo ---

// Classe para a Nave do Jogador
class Player {
    constructor() {
        this.width = PLAYER_SIZE;
        this.height = PLAYER_SIZE;
        this.x = GAME_WIDTH / 2 - this.width / 2;
        this.y = GAME_HEIGHT - this.height - 20;
        this.speed = PLAYER_SPEED;
    }

    draw() {
        ctx.fillStyle = '#00ff00';
        ctx.fillRect(this.x, this.y, this.width, this.height);
    }

    update() {
        if (keys['ArrowLeft'] || keys['a']) {
            this.x -= this.speed;
        }
        if (keys['ArrowRight'] || keys['d']) {
            this.x += this.speed;
        }
        
        // Mantém o jogador dentro da tela
        if (this.x < 0) this.x = 0;
        if (this.x + this.width > GAME_WIDTH) this.x = GAME_WIDTH - this.width;
    }

    shoot() {
        // Cria um novo tiro na posição da nave
        playerBullets.push(new Bullet(this.x + this.width / 2 - BULLET_SIZE / 2, this.y, -5));
    }
}

// Classe para os Inimigos
class Enemy {
    constructor(x, y) {
        this.x = x;
        this.y = y;
        this.width = ENEMY_SIZE;
        this.height = ENEMY_SIZE;
        this.speedX = ENEMY_SPEED;
        this.speedY = 0;
    }

    draw() {
        ctx.fillStyle = '#ff0000';
        ctx.fillRect(this.x, this.y, this.width, this.height);
    }

    update() {
        this.x += this.speedX;
        this.y += this.speedY;
    }
}

// Classe para os Tiros (Balas)
class Bullet {
    constructor(x, y, speedY) {
        this.x = x;
        this.y = y;
        this.width = BULLET_SIZE;
        this.height = BULLET_SIZE * 3;
        this.speedY = speedY;
    }

    draw() {
        ctx.fillStyle = this.speedY < 0 ? '#00ffff' : '#ff00ff';
        ctx.fillRect(this.x, this.y, this.width, this.height);
    }

    update() {
        this.y += this.speedY;
    }
}

// Classe para os Power-ups
class PowerUp {
    constructor(x, y) {
        this.x = x;
        this.y = y;
        this.width = POWERUP_SIZE;
        this.height = POWERUP_SIZE;
        this.type = Math.random() < 0.5 ? 'speed' : 'life';
        this.speedY = 1;
    }

    draw() {
        ctx.fillStyle = this.type === 'speed' ? 'yellow' : 'pink';
        ctx.fillRect(this.x, this.y, this.width, this.height);
    }

    update() {
        this.y += this.speedY;
    }
}

// --- Funções do Jogo ---

// Inicia/Reinicia o jogo
function initGame() {
    score = 0;
    lives = 3;
    isGameOver = false;
    isPaused = false;
    
    player = new Player();
    enemies = [];
    playerBullets = [];
    enemyBullets = [];
    powerUps = [];

    scoreValueElement.textContent = score;
    livesValueElement.textContent = lives;
    gameOverScreen.classList.add('hidden');
    rankingScreen.classList.add('hidden');

    createEnemies();
    gameLoop();
}

// Cria a formação inicial de inimigos
function createEnemies() {
    enemies = [];
    let startX = (GAME_WIDTH - (ENEMY_COLUMNS * ENEMY_SPACING)) / 2;
    for (let r = 0; r < ENEMY_ROWS; r++) {
        for (let c = 0; c < ENEMY_COLUMNS; c++) {
            enemies.push(new Enemy(
                startX + c * ENEMY_SPACING,
                50 + r * ENEMY_SPACING
            ));
        }
    }
}

// Move a frota de inimigos
function moveEnemies() {
    let directionChange = false;
    for (const enemy of enemies) {
        enemy.x += enemy.speedX;
        if (enemy.x + enemy.width > GAME_WIDTH || enemy.x < 0) {
            directionChange = true;
        }
    }

    if (directionChange) {
        for (const enemy of enemies) {
            enemy.speedX *= -1;
            enemy.y += 20; // Movem para baixo
        }
    }
}

// Função para checar colisão entre dois retângulos
function checkCollision(rect1, rect2) {
    return rect1.x < rect2.x + rect2.width &&
           rect1.x + rect1.width > rect2.x &&
           rect1.y < rect2.y + rect2.height &&
           rect1.y + rect1.height > rect2.y;
}

// Lida com a pontuação e o ranking
function updateScore(points) {
    score += points;
    scoreValueElement.textContent = score;
}

function handleGameOver() {
    isGameOver = true;
    gameOverScreen.classList.remove('hidden');
    finalScoreElement.textContent = score;
    
    // Salva a pontuação no ranking
    saveScore(score);
    // Exibe o ranking
    displayRanking();
}

function saveScore(newScore) {
    const highScores = JSON.parse(localStorage.getItem('highScores')) || [];
    const entry = { score: newScore, date: new Date().toLocaleString() };
    highScores.push(entry);
    highScores.sort((a, b) => b.score - a.score);
    localStorage.setItem('highScores', JSON.stringify(highScores.slice(0, 10))); // Salva os 10 melhores
}

function displayRanking() {
    const highScores = JSON.parse(localStorage.getItem('highScores')) || [];
    highScoreList.innerHTML = '';
    highScores.forEach((entry, index) => {
        const li = document.createElement('li');
        li.textContent = `${index + 1}. ${entry.score} pontos - ${entry.date}`;
        highScoreList.appendChild(li);
    });
    rankingScreen.classList.remove('hidden');
}

// --- Loop Principal do Jogo ---

function gameLoop() {
    if (isGameOver) {
        return;
    }

    if (!isPaused) {
        // --- Atualização de Lógica ---
        ctx.clearRect(0, 0, GAME_WIDTH, GAME_HEIGHT);

        player.update();
        moveEnemies();
        
        // Movimento e remoção de tiros do jogador
        playerBullets = playerBullets.filter(bullet => {
            bullet.update();
            return bullet.y > 0;
        });

        // Movimento e remoção de tiros dos inimigos
        enemyBullets = enemyBullets.filter(bullet => {
            bullet.update();
            return bullet.y < GAME_HEIGHT;
        });

        // Movimento e remoção de power-ups
        powerUps = powerUps.filter(pu => {
            pu.update();
            return pu.y < GAME_HEIGHT;
        });

        // Lógica de disparo dos inimigos
        if (Date.now() - lastEnemyShotTime > enemyShotInterval) {
            if (enemies.length > 0) {
                const randomEnemy = enemies[Math.floor(Math.random() * enemies.length)];
                enemyBullets.push(new Bullet(randomEnemy.x + randomEnemy.width / 2, randomEnemy.y + randomEnemy.height, 3));
            }
            lastEnemyShotTime = Date.now();
        }

        // --- Detecção de Colisões ---
        // Tiros do jogador vs Inimigos
        playerBullets.forEach((bullet, bIndex) => {
            enemies.forEach((enemy, eIndex) => {
                if (checkCollision(bullet, enemy)) {
                    // Colisão detectada: remove o tiro e o inimigo
                    playerBullets.splice(bIndex, 1);
                    enemies.splice(eIndex, 1);
                    updateScore(100);

                    // Chance de criar um power-up
                    if (Math.random() < 0.1) { // 10% de chance
                        powerUps.push(new PowerUp(enemy.x, enemy.y));
                    }
                }
            });
        });

        // Tiros dos inimigos vs Jogador
        enemyBullets.forEach((bullet, bIndex) => {
            if (checkCollision(bullet, player)) {
                enemyBullets.splice(bIndex, 1);
                lives--;
                livesValueElement.textContent = lives;
                if (lives <= 0) {
                    handleGameOver();
                }
            }
        });

        // Jogador vs Power-ups
        powerUps.forEach((pu, puIndex) => {
            if (checkCollision(pu, player)) {
                powerUps.splice(puIndex, 1);
                if (pu.type === 'speed') {
                    player.speed += 2; // Aumenta a velocidade
                    setTimeout(() => player.speed = PLAYER_SPEED, 5000); // Volta ao normal após 5s
                } else if (pu.type === 'life') {
                    lives++;
                    livesValueElement.textContent = lives;
                }
            }
        });

        // Se todos os inimigos foram destruídos, cria uma nova frota
        if (enemies.length === 0) {
            createEnemies();
        }

        // --- Desenho na Tela ---
        player.draw();
        enemies.forEach(enemy => enemy.draw());
        playerBullets.forEach(bullet => bullet.draw());
        enemyBullets.forEach(bullet => bullet.draw());
        powerUps.forEach(pu => pu.draw());
    }

    requestAnimationFrame(gameLoop);
}

// --- Listeners de Eventos (Controles e UI) ---
document.addEventListener('keydown', (e) => {
    keys[e.key] = true;
    if (e.key === ' ' && Date.now() - lastPlayerShotTime > playerShotCooldown && !isPaused) {
        player.shoot();
        lastPlayerShotTime = Date.now();
    }
});

document.addEventListener('keyup', (e) => {
    keys[e.key] = false;
});

pauseButton.addEventListener('click', () => {
    isPaused = !isPaused;
    pauseButton.textContent = isPaused ? 'Retomar' : 'Pausar';
});

restartButton.addEventListener('click', () => {
    initGame();
});

// Ações para mostrar/esconder o ranking
document.addEventListener('keydown', (e) => {
    if (e.key === 'r') {
        displayRanking();
    }
});
closeRankingButton.addEventListener('click', () => {
    rankingScreen.classList.add('hidden');
});

// --- Inicia o Jogo ao Carregar a Página ---
initGame();
