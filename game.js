// 1. Canvas, constants and game objects
const canvas = document.getElementById("gameCanvas");
const ctx = canvas.getContext("2d");
const maxShots = 5;
const SHOT_TIME = 0.65; // seconds
const RESULT_TIME = 1.2; // seconds
const goal = { x: 220, y: 65, width: 360, height: 100 };
const GOAL_LINE = goal.y + goal.height;
const ball = { startX: 400, startY: 470, x: 400, y: 470,
    radius: 18, vx: 0, vy: 0 };
// The rectangular hitbox approximates the goalkeeper's reach.
const keeper = { x: 356, y: 130, width: 88, height: 58,
    targetX: 356, speed: 320 };
const keeperCenter = goal.x + (goal.width - keeper.width) / 2;
let state = "AIMING";
let score = 0, shots = 0, saves = 0, misses = 0;
const results = [];
let aimX = ball.startX, shotElapsed = 0, resultElapsed = 0;
let lastTime = null, resultMessage = "";
const restartBtn = document.getElementById("restartBtn");
const statusEl = document.getElementById("status");

function clamp(value, min, max) {
    return Math.max(min, Math.min(max, value));
}

// 2. Player input and goalkeeper decision
function aimFromMouse(event) {
    if (state !== "AIMING") return;
    const rect = canvas.getBoundingClientRect();
    const x = (event.clientX - rect.left) * canvas.width / rect.width;
    aimX = clamp(x, 150, 650);
}

function shoot(event) {
    if (state !== "AIMING" || shots >= maxShots) return;
    aimFromMouse(event);
    state = "SHOOTING";
    shots++;
    shotElapsed = 0;
    ball.vx = (aimX - ball.x) / SHOT_TIME;
    ball.vy = (GOAL_LINE - ball.y) / SHOT_TIME;
    const positions = [goal.x + 12, keeperCenter,
        goal.x + goal.width - keeper.width - 12];
    keeper.targetX = positions[Math.floor(Math.random() * positions.length)];
    updateHUD();
}

// 3. Collision and scoring
function circleHitsRect(circle, rect) {
    const closestX = clamp(circle.x, rect.x, rect.x + rect.width);
    const closestY = clamp(circle.y, rect.y, rect.y + rect.height);
    const dx = circle.x - closestX;
    const dy = circle.y - closestY;
    return dx * dx + dy * dy <= circle.radius * circle.radius;
}

function checkGoal() {
    state = "RESULT";
    resultElapsed = 0;
    const insidePosts = ball.x - ball.radius > goal.x &&
        ball.x + ball.radius < goal.x + goal.width;
    if (!insidePosts) {
        misses++;
        results.push("M");
        resultMessage = "MISSED WIDE!";
    } else if (circleHitsRect(ball, keeper)) {
        saves++;
        results.push("S");
        resultMessage = "SAVED BY KEEPER!";
    } else {
        score++;
        results.push("G");
        resultMessage = "GOAL!";
    }
    updateHUD();
}

function updateHUD() {
    document.getElementById("score").textContent = score;
    document.getElementById("shots").textContent = shots;
    document.getElementById("saved").textContent = saves;
    document.getElementById("missed").textContent = misses;
    const slots = document.getElementById("history").children;
    for (let i = 0; i < maxShots; i++) {
        const result = results[i];
        slots[i].textContent = result || "–";
        slots[i].className = result === "G" ? "goal" :
            result === "S" ? "saved" : result === "M" ? "missed" : "";
    }
    restartBtn.hidden = state !== "GAMEOVER";
    statusEl.textContent = state === "AIMING" ? "Aim with your mouse and click to shoot." :
        state === "SHOOTING" ? "Shot in progress..." : resultMessage;
}

// 4. Reset and time-based updates
function resetShot() {
    ball.x = ball.startX;
    ball.y = ball.startY;
    ball.radius = 18;
    ball.vx = ball.vy = 0;
    keeper.x = keeper.targetX = keeperCenter;
    aimX = ball.startX;
    shotElapsed = resultElapsed = 0;
    resultMessage = "";
    state = "AIMING";
    updateHUD();
}

function resetGame() {
    if (state !== "GAMEOVER") return;
    score = shots = saves = misses = 0;
    results.length = 0;
    resetShot();
}

function update(dt) {
    if (state === "SHOOTING") {
        const step = Math.min(dt, SHOT_TIME - shotElapsed);
        shotElapsed = Math.min(SHOT_TIME, shotElapsed + step);
        ball.x += ball.vx * step;
        ball.y += ball.vy * step;
        ball.radius = 18 - 7 * shotElapsed / SHOT_TIME;
        const distance = keeper.targetX - keeper.x;
        keeper.x += clamp(distance, -keeper.speed * step, keeper.speed * step);
        if (shotElapsed >= SHOT_TIME) {
            ball.x = aimX;
            ball.y = GOAL_LINE;
            checkGoal();
        }
    } else if (state === "RESULT") {
        resultElapsed += dt;
        if (resultElapsed >= RESULT_TIME) {
            if (shots >= maxShots) {
                state = "GAMEOVER";
                resultMessage = `FINAL SCORE: ${score} / ${maxShots}`;
                updateHUD();
            } else {
                resetShot();
            }
        }
    }
}

// 5. Canvas graphics: pitch, stadium, goal and aiming line
function drawPitch() {
    ctx.fillStyle = "#246b49";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.fillStyle = "#2b7953";
    for (let y = 60; y < canvas.height; y += 80) {
        ctx.fillRect(0, y, canvas.width, 40);
    }
    // Stadium stand and alternating seat blocks
    ctx.fillStyle = "#142d38";
    ctx.fillRect(0, 0, canvas.width, 52);
    for (let x = 8; x < canvas.width - 12; x += 24) {
        ctx.fillStyle = x % 48 === 8 ? "#47636a" : "#2f4954";
        ctx.fillRect(x, 8, 16, 10);
        ctx.fillRect(x, 25, 16, 10);
    }
    ctx.fillStyle = "#eac477";
    ctx.fillRect(0, 48, canvas.width, 4);
    // Penalty area and goal area
    ctx.strokeStyle = "#e3eee4";
    ctx.lineWidth = 2;
    ctx.strokeRect(65, GOAL_LINE, 670, 350);
    ctx.strokeRect(170, GOAL_LINE, 460, 105);
    // Goal net: vertical and horizontal grid lines
    ctx.fillStyle = "#173d36";
    ctx.fillRect(goal.x, goal.y, goal.width, goal.height);
    ctx.strokeStyle = "#688c83";
    ctx.lineWidth = 1;
    ctx.beginPath();
    for (let x = goal.x + 20; x < goal.x + goal.width; x += 20) {
        ctx.moveTo(x, goal.y);
        ctx.lineTo(x, GOAL_LINE);
    }
    for (let y = goal.y + 20; y < GOAL_LINE; y += 20) {
        ctx.moveTo(goal.x, y);
        ctx.lineTo(goal.x + goal.width, y);
    }
    ctx.stroke();
    ctx.strokeStyle = "white";
    ctx.lineWidth = 5;
    ctx.strokeRect(goal.x, goal.y, goal.width, goal.height);
    // Penalty spot
    ctx.beginPath();
    ctx.arc(ball.startX, ball.startY, 5, 0, 2 * Math.PI);
    ctx.fillStyle = "white";
    ctx.fill();
}

function drawAimLine() {
    if (state !== "AIMING") return;
    ctx.save();
    ctx.beginPath();
    ctx.setLineDash([8, 8]);
    ctx.moveTo(ball.x, ball.y);
    ctx.lineTo(aimX, GOAL_LINE);
    ctx.strokeStyle = "#ffe095";
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.beginPath();
    ctx.arc(aimX, GOAL_LINE, 8, 0, 2 * Math.PI);
    ctx.stroke();
    ctx.restore();
}

function drawKeeper() {
    const x = keeper.x, y = keeper.y, w = keeper.width;
    // Head and hair
    ctx.beginPath();
    ctx.arc(x + w / 2, y - 9, 11, 0, 2 * Math.PI);
    ctx.fillStyle = "#dba87d";
    ctx.fill();
    // Jersey and outstretched arms
    ctx.fillStyle = "#e5a749";
    ctx.fillRect(x + 24, y, w - 48, 34);
    ctx.fillRect(x + 8, y + 19, w - 16, 18);
    // Gloves, shorts and legs
    ctx.fillStyle = "#edf5f1";
    ctx.fillRect(x, y + 19, 10, 18);
    ctx.fillRect(x + w - 10, y + 19, 10, 18);
    ctx.fillStyle = "#233846";
    ctx.fillRect(x + 24, y + 34, w - 48, 12);
    ctx.fillRect(x + 24, y + 46, 15, 12);
    ctx.fillRect(x + w - 39, y + 46, 15, 12);
    ctx.fillStyle = "white";
    ctx.font = "bold 17px Arial";
    ctx.textAlign = "center";
    ctx.fillText("1", x + w / 2, y + 24);
}

function drawBall() {
    ctx.save();
    ctx.translate(ball.x, ball.y);
    const r = ball.radius;
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, 2 * Math.PI);
    ctx.fillStyle = "white";
    ctx.fill();
    ctx.strokeStyle = "#17252b";
    ctx.lineWidth = 1.5;
    ctx.stroke();
    // Five vertices of the central pentagon
    ctx.beginPath();
    for (let i = 0; i < 5; i++) {
        const angle = -Math.PI / 2 + i * 2 * Math.PI / 5;
        const x = Math.cos(angle) * r * 0.48;
        const y = Math.sin(angle) * r * 0.48;
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
    }
    ctx.closePath();
    ctx.fillStyle = "#17252b";
    ctx.fill();
    // Outer markings
    for (let i = 0; i < 5; i++) {
        const angle = -Math.PI / 2 + i * 2 * Math.PI / 5;
        ctx.beginPath();
        ctx.moveTo(Math.cos(angle) * r * 0.48, Math.sin(angle) * r * 0.48);
        ctx.lineTo(Math.cos(angle) * r * 0.85, Math.sin(angle) * r * 0.85);
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(Math.cos(angle) * r * 0.83, Math.sin(angle) * r * 0.83,
            r * 0.14, 0, 2 * Math.PI);
        ctx.fill();
    }
    ctx.restore();
}

function drawBanner() {
    if (!resultMessage) return;
    ctx.fillStyle = "rgba(13, 29, 38, 0.92)";
    ctx.fillRect(140, 260, 520, 72);
    ctx.fillStyle = "#ffe095";
    ctx.font = "bold 30px Arial";
    ctx.textAlign = "center";
    ctx.fillText(resultMessage, canvas.width / 2, 305);
}

// 6. Main animation loop: update, draw, schedule next frame
function gameLoop(timestamp) {
    const dt = lastTime === null ? 0 :
        Math.min((timestamp - lastTime) / 1000, 0.05);
    lastTime = timestamp;
    update(dt);
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    drawPitch();
    drawAimLine();
    drawKeeper();
    drawBall();
    drawBanner();
    requestAnimationFrame(gameLoop);
}

// Register event handlers only once.
canvas.addEventListener("mousemove", aimFromMouse);
canvas.addEventListener("click", shoot);
restartBtn.addEventListener("click", resetGame);
updateHUD();
requestAnimationFrame(gameLoop);
