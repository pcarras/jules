const canvas = document.getElementById('gameCanvas');
const context = canvas.getContext('2d');

const COLS = 6;
const ROWS = 9;
const BLOCK_SIZE = canvas.width / COLS;

let board = [];
let gameOver = false;
let isPaused = false;

function createBoard() {
    for (let r = 0; r < ROWS; r++) {
        board[r] = [];
        for (let c = 0; c < COLS; c++) {
            board[r][c] = 0; // 0 represents an empty cell
        }
    }
}

function drawBoard() {
    for (let r = 0; r < ROWS; r++) {
        for (let c = 0; c < COLS; c++) {
            drawSquare(c, r, 'rgba(255, 255, 255, 0.05)');
        }
    }
}

function drawSquare(x, y, color) {
    context.fillStyle = color;
    context.fillRect(x * BLOCK_SIZE, y * BLOCK_SIZE, BLOCK_SIZE, BLOCK_SIZE);
    context.strokeStyle = 'rgba(0, 0, 0, 0.2)';
    context.strokeRect(x * BLOCK_SIZE, y * BLOCK_SIZE, BLOCK_SIZE, BLOCK_SIZE);
}

const NUMBERS = [1, 2, 3, 4, 5, 6, 7, 8, 9];
const OPERATORS = ['+', '-', '×', '÷'];
const COLORS = ['#00FFFF', '#FFA500', '#39FF14', '#FF00FF'];

class Block {
    constructor(x, y, value, color) {
        this.x = x;
        this.y = y;
        this.value = value;
        this.color = color;
    }

    draw() {
        drawSquare(this.x, this.y, this.color);
        // Draw the text (number or operator)
        context.fillStyle = 'black';
        context.font = `bold ${BLOCK_SIZE / 2}px 'Space Grotesk'`;
        context.textAlign = 'center';
        context.textBaseline = 'middle';
        const centerX = this.x * BLOCK_SIZE + BLOCK_SIZE / 2;
        const centerY = this.y * BLOCK_SIZE + BLOCK_SIZE / 2;
        context.fillText(this.value, centerX, centerY);
    }
}

let currentBlock;
let nextBlock;

function createNewBlock() {
    const isNumber = Math.random() > 0.3; // 70% chance of a number
    const value = isNumber
        ? NUMBERS[Math.floor(Math.random() * NUMBERS.length)]
        : OPERATORS[Math.floor(Math.random() * OPERATORS.length)];

    const color = COLORS[Math.floor(Math.random() * COLORS.length)];

    return new Block(Math.floor(COLS / 2) - 1, 0, value, color);
}

function spawnNewBlock() {
    currentBlock = nextBlock || createNewBlock();
    nextBlock = createNewBlock();

    if (isCollision()) {
        gameOver = true;
    }
    drawNextBlock();
}

function drawNextBlock() {
    const nextBlockElement = document.getElementById('next-block');
    nextBlockElement.innerHTML = nextBlock.value;
    nextBlockElement.style.backgroundColor = nextBlock.color;
}


let lastTime = 0;
let dropCounter = 0;
const dropInterval = 1000; // ms

function update(time = 0) {
    if (isPaused) {
        lastTime = time;
        context.fillStyle = 'black';
        context.globalAlpha = 0.5;
        context.fillRect(0, 0, canvas.width, canvas.height);
        context.globalAlpha = 1.0;
        context.fillStyle = 'white';
        context.font = "30px 'Space Grotesk'";
        context.textAlign = 'center';
        context.fillText('PAUSED', canvas.width / 2, canvas.height / 2);
        requestAnimationFrame(update);
        return;
    }

    if (gameOver) {
        // Display Game Over message
        context.fillStyle = 'black';
        context.globalAlpha = 0.75;
        context.fillRect(0, 0, canvas.width, canvas.height);
        context.globalAlpha = 1.0;
        context.fillStyle = 'white';
        context.font = "30px 'Space Grotesk'";
        context.textAlign = 'center';
        context.fillText('GAME OVER', canvas.width / 2, canvas.height / 2);

        // Show restart button
        document.getElementById('game-over-overlay').classList.remove('hidden');

        return; // Stop the game loop
    }

    const deltaTime = time - lastTime;
    lastTime = time;

    dropCounter += deltaTime;
    if (dropCounter > dropInterval) {
        dropBlock();
    }

    draw();
    requestAnimationFrame(update);
}

function dropBlock() {
    currentBlock.y++;
    if (isCollision()) {
        currentBlock.y--;
        placeBlock();
        spawnNewBlock();
    }
    dropCounter = 0;
}

function isCollision() {
    const { x, y } = currentBlock;

    // Check board boundaries (left, right, bottom)
    if (x < 0 || x >= COLS || y >= ROWS) {
        return true;
    }

    // Check against placed blocks (only if the block is on the board)
    if (y >= 0 && board[y] && board[y][x] !== 0) {
        return true;
    }

    return false;
}

function placeBlock() {
    board[currentBlock.y][currentBlock.x] = currentBlock;
    checkEquations();
}

function getTargetNumber() {
    return parseInt(document.getElementById('target-number').innerText);
}


let score = 0;

function updateScore(newScore) {
    score = newScore;
    document.getElementById('score').innerText = score;
}

function generateNewTarget() {
    // A simple target generator. This can be made more complex.
    const num1 = NUMBERS[Math.floor(Math.random() * NUMBERS.length)];
    const num2 = NUMBERS[Math.floor(Math.random() * NUMBERS.length)];
    const op = OPERATORS[Math.floor(Math.random() * 2)]; // Only + and - for simpler targets

    let target;
    switch (op) {
        case '+': target = num1 + num2; break;
        case '-': target = Math.abs(num1 - num2); break; // Avoid negative targets for now
        case '×': target = num1 * num2; break;
        case '÷': target = Math.floor(num1 / num2); break;
    }

    document.getElementById('target-number').innerText = target;
}


function checkEquations() {
    for (let r = 0; r < ROWS; r++) {
        for (let c = 0; c <= COLS - 3; c++) {
            const first = board[r][c];
            const second = board[r][c + 1];
            const third = board[r][c + 2];

            if (first && second && third &&
                typeof first.value === 'number' &&
                OPERATORS.includes(second.value) &&
                typeof third.value === 'number') {

                let result;
                switch (second.value) {
                    case '+': result = first.value + third.value; break;
                    case '-': result = first.value - third.value; break;
                    case '×': result = first.value * third.value; break;
                    case '÷': result = first.value / third.value; break;
                }

                if (result === getTargetNumber()) {
                    // Clear the entire row and shift down
                    for (let y = r; y > 0; y--) {
                        for (let x = 0; x < COLS; x++) {
                            board[y][x] = board[y - 1][x];
                            if (board[y][x] !== 0) {
                                board[y][x].y = y; // Update block position
                            }
                        }
                    }
                    // Clear the top row
                    for (let x = 0; x < COLS; x++) {
                        board[0][x] = 0;
                    }

                    updateScore(score + 100); // Add 100 points for a correct equation
                    generateNewTarget();
                    return;
                }
            }
        }
    }
}


function draw() {
    context.clearRect(0, 0, canvas.width, canvas.height);
    drawBoard();
    // Draw the placed blocks
    for (let r = 0; r < ROWS; r++) {
        for (let c = 0; c < COLS; c++) {
            if (board[r][c] !== 0) {
                board[r][c].draw();
            }
        }
    }
    // Draw the current falling block
    if (currentBlock) {
        currentBlock.draw();
    }
}


document.querySelector('.pause-button').addEventListener('click', togglePause);

function togglePause() {
    isPaused = !isPaused;
    const pauseIcon = document.querySelector('.pause-button span');
    pauseIcon.innerText = isPaused ? 'play_arrow' : 'pause';
}

document.getElementById('restart-button').addEventListener('click', resetGame);

function resetGame() {
    // Hide overlay
    document.getElementById('game-over-overlay').classList.add('hidden');

    // Reset game state
    createBoard();
    score = 0;
    updateScore(0);
    gameOver = false;
    isPaused = false;
    document.querySelector('.pause-button span').innerText = 'pause';

    generateNewTarget();

    // Restart loop
    lastTime = performance.now();
    nextBlock = null; // Ensure fresh blocks
    spawnNewBlock();
    requestAnimationFrame(update);
}

document.addEventListener('keydown', event => {
    if (isPaused || gameOver) return;

    switch (event.key) {
        case 'ArrowLeft':
            currentBlock.x--;
            if (isCollision()) {
                currentBlock.x++; // Revert if collision
            }
            break;
        case 'ArrowRight':
            currentBlock.x++;
            if (isCollision()) {
                currentBlock.x--; // Revert if collision
            }
            break;
        case 'ArrowDown':
            dropBlock();
            break;
        case ' ':
            while (true) {
                currentBlock.y++;
                if (isCollision()) {
                    currentBlock.y--;
                    placeBlock();
                    spawnNewBlock();
                    dropCounter = 0;
                    break;
                }
            }
            break;
    }
});

createBoard();
spawnNewBlock();
update();
