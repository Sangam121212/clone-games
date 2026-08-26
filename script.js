"use strict";

/* =========================================================
   ARENA RIVALS
   Original browser arena-battler
   ========================================================= */

const canvas = document.getElementById("gameCanvas");
const ctx = canvas.getContext("2d");

const WIDTH = canvas.width;
const HEIGHT = canvas.height;

const riverY = HEIGHT / 2;

let units = [];
let particles = [];

let selectedCard = null;

let playerElixir = 5;
let enemyElixir = 5;

let playerCrowns = 0;
let enemyCrowns = 0;

let gameTime = 180;

let gameEnded = false;

let lastTime = performance.now();

let enemyDecisionTimer = 2;


/* =========================================================
   CARD DATA
   ========================================================= */

const cards = [

    {
        id: "knight",
        name: "Knight",
        emoji: "⚔️",
        cost: 3,
        hp: 700,
        damage: 100,
        speed: 55,
        range: 32,
        attackSpeed: 0.9
    },

    {
        id: "archer",
        name: "Archer",
        emoji: "🏹",
        cost: 3,
        hp: 350,
        damage: 70,
        speed: 45,
        range: 150,
        attackSpeed: 1
    },

    {
        id: "giant",
        name: "Giant",
        emoji: "🗿",
        cost: 5,
        hp: 1700,
        damage: 180,
        speed: 25,
        range: 35,
        attackSpeed: 1.3
    },

    {
        id: "runner",
        name: "Runner",
        emoji: "⚡",
        cost: 2,
        hp: 280,
        damage: 120,
        speed: 110,
        range: 30,
        attackSpeed: .65
    },

    {
        id: "mage",
        name: "Mage",
        emoji: "🧙",
        cost: 4,
        hp: 500,
        damage: 115,
        speed: 40,
        range: 130,
        attackSpeed: 1.2
    },

    {
        id: "tank",
        name: "Tank",
        emoji: "🛡️",
        cost: 4,
        hp: 1100,
        damage: 90,
        speed: 35,
        range: 32,
        attackSpeed: 1
    },

    {
        id: "goblin",
        name: "Goblin",
        emoji: "👺",
        cost: 2,
        hp: 230,
        damage: 80,
        speed: 95,
        range: 28,
        attackSpeed: .55
    },

    {
        id: "dragon",
        name: "Dragon",
        emoji: "🐲",
        cost: 5,
        hp: 900,
        damage: 150,
        speed: 48,
        range: 115,
        attackSpeed: 1.1
    }

];


/* =========================================================
   TOWERS
   ========================================================= */

const towers = [

    {
        side: "enemy",
        type: "king",
        x: 450,
        y: 65,
        hp: 3000,
        maxHp: 3000,
        range: 190,
        damage: 100,
        attackSpeed: 1,
        cooldown: 0,
        destroyed: false
    },

    {
        side: "enemy",
        type: "tower",
        x: 150,
        y: 125,
        hp: 1800,
        maxHp: 1800,
        range: 175,
        damage: 80,
        attackSpeed: .8,
        cooldown: 0,
        destroyed: false
    },

    {
        side: "enemy",
        type: "tower",
        x: 750,
        y: 125,
        hp: 1800,
        maxHp: 1800,
        range: 175,
        damage: 80,
        attackSpeed: .8,
        cooldown: 0,
        destroyed: false
    },

    {
        side: "player",
        type: "king",
        x: 450,
        y: 535,
        hp: 3000,
        maxHp: 3000,
        range: 190,
        damage: 100,
        attackSpeed: 1,
        cooldown: 0,
        destroyed: false
    },

    {
        side: "player",
        type: "tower",
        x: 150,
        y: 475,
        hp: 1800,
        maxHp: 1800,
        range: 175,
        damage: 80,
        attackSpeed: .8,
        cooldown: 0,
        destroyed: false
    },

    {
        side: "player",
        type: "tower",
        x: 750,
        y: 475,
        hp: 1800,
        maxHp: 1800,
        range: 175,
        damage: 80,
        attackSpeed: .8,
        cooldown: 0,
        destroyed: false
    }

];


/* =========================================================
   CARD UI
   ========================================================= */

const cardsContainer = document.getElementById("cards");

function createCards() {

    cardsContainer.innerHTML = "";

    cards.forEach((card,index) => {

        const element = document.createElement("div");

        element.className = "card";

        element.innerHTML = `
            <div class="cost">${card.cost}</div>
            <div class="emoji">${card.emoji}</div>
            <div class="name">${card.name}</div>
            <div class="stats">
                HP ${card.hp}<br>
                DMG ${card.damage}
            </div>
        `;

        element.addEventListener("click", () => {

            if (gameEnded) return;

            if (playerElixir < card.cost) return;

            selectedCard = index;

            updateCardUI();

        });

        cardsContainer.appendChild(element);

    });

    updateCardUI();
}


function updateCardUI() {

    const elements = document.querySelectorAll(".card");

    elements.forEach((element,index) => {

        element.classList.remove("selected");

        if (index === selectedCard) {
            element.classList.add("selected");
        }

        if (playerElixir < cards[index].cost) {
            element.classList.add("disabled");
        } else {
            element.classList.remove("disabled");
        }

    });

}


/* =========================================================
   SPAWN UNIT
   ========================================================= */

function spawnUnit(card,x,y,side) {

    const unit = {

        side: side,

        x: x,
        y: y,

        hp: card.hp,
        maxHp: card.hp,

        damage: card.damage,

        speed: card.speed,

        range: card.range,

        attackSpeed: card.attackSpeed,

        cooldown: 0,

        emoji: card.emoji,

        name: card.name,

        radius: 18

    };

    units.push(unit);

}


/* =========================================================
   PLAYER DEPLOYMENT
   ========================================================= */

canvas.addEventListener("click",function(event) {

    if (gameEnded) return;

    if (selectedCard === null) return;

    const rectangle = canvas.getBoundingClientRect();

    const x =
        (event.clientX - rectangle.left)
        * WIDTH / rectangle.width;

    const y =
        (event.clientY - rectangle.top)
        * HEIGHT / rectangle.height;

    /*
       Player can deploy only below river.
    */

    if (y < riverY + 35) {

        return;

    }

    const card = cards[selectedCard];

    if (playerElixir < card.cost) return;

    playerElixir -= card.cost;

    spawnUnit(
        card,
        Math.max(40,Math.min(WIDTH-40,x)),
        Math.max(riverY+55,Math.min(HEIGHT-50,y)),
        "player"
    );

    selectedCard = null;

    updateCardUI();

});


/* =========================================================
   DISTANCE
   ========================================================= */

function distance(a,b) {

    return Math.hypot(
        a.x-b.x,
        a.y-b.y
    );

}


/* =========================================================
   FIND TARGET
   ========================================================= */

function findTarget(unit) {

    const possible = [];

    /*
       Enemy units first.
    */

    units.forEach(other => {

        if (
            other.side !== unit.side &&
            other.hp > 0
        ) {

            possible.push(other);

        }

    });


    /*
       Towers.
    */

    towers.forEach(tower => {

        if (
            tower.side !== unit.side &&
            tower.hp > 0
        ) {

            possible.push(tower);

        }

    });


    possible.sort((a,b) => {

        return distance(unit,a)-distance(unit,b);

    });


    return possible[0] || null;

}


/* =========================================================
   MOVE UNIT
   ========================================================= */

function moveUnit(unit,target,dt) {

    let dx = target.x-unit.x;
    let dy = target.y-unit.y;

    const length = Math.hypot(dx,dy);

    if (length === 0) return;

    unit.x += (dx/length)*unit.speed*dt;
    unit.y += (dy/length)*unit.speed*dt;

}


/* =========================================================
   UNIT COMBAT
   ========================================================= */

function updateUnits(dt) {

    units.forEach(unit => {

        if (unit.hp <= 0) return;

        unit.cooldown -= dt;

        const target = findTarget(unit);

        if (!target) return;

        const d = distance(unit,target);

        if (d <= unit.range + 15) {

            if (unit.cooldown <= 0) {

                target.hp -= unit.damage;

                unit.cooldown = unit.attackSpeed;

                createHitEffect(
                    target.x,
                    target.y
                );

            }

        } else {

            moveUnit(
                unit,
                target,
                dt
            );

        }

    });

}


/* =========================================================
   TOWER AI
   ========================================================= */

function updateTowers(dt) {

    towers.forEach(tower => {

        if (tower.hp <= 0) return;

        tower.cooldown -= dt;

        let targets = units.filter(unit => {

            return (
                unit.side !== tower.side &&
                unit.hp > 0 &&
                distance(unit,tower) <= tower.range
            );

        });

        if (targets.length === 0) return;

        targets.sort((a,b) => {

            return distance(tower,a)
                - distance(tower,b);

        });

        const target = targets[0];

        if (tower.cooldown <= 0) {

            target.hp -= tower.damage;

            tower.cooldown = tower.attackSpeed;

            createHitEffect(
                target.x,
                target.y
            );

        }

    });

}


/* =========================================================
   ENEMY AI
   ========================================================= */

function enemyAI(dt) {

    enemyDecisionTimer -= dt;

    if (enemyDecisionTimer > 0) return;

    enemyDecisionTimer =
        1.5 + Math.random()*2;

    const affordable =
        cards.filter(card =>
            card.cost <= enemyElixir
        );

    if (affordable.length === 0) return;

    const card =
        affordable[
            Math.floor(
                Math.random()*affordable.length
            )
        ];

    enemyElixir -= card.cost;

    /*
       Enemy deploys near one of two lanes.
    */

    const lane =
        Math.random() < .5
        ? 150
        : 750;

    const x =
        lane + (Math.random()*80-40);

    const y =
        170 + Math.random()*70;

    spawnUnit(
        card,
        x,
        y,
        "enemy"
    );

}


/* =========================================================
   ELIXIR
   ========================================================= */

function updateElixir(dt) {

    /*
       Around one elixir every 1.8 seconds.
    */

    const regeneration = .55;

    playerElixir += regeneration*dt;
    enemyElixir += regeneration*dt;

    playerElixir =
        Math.min(10,playerElixir);

    enemyElixir =
        Math.min(10,enemyElixir);

}


/* =========================================================
   TOWER DESTRUCTION
   ========================================================= */

function checkDestroyedTowers() {

    towers.forEach(tower => {

        if (
            tower.hp <= 0 &&
            !tower.destroyed
        ) {

            tower.hp = 0;

            tower.destroyed = true;

            if (tower.side === "enemy") {

                playerCrowns++;

            } else {

                enemyCrowns++;

            }

        }

    });

}


/* =========================================================
   WIN CONDITIONS
   ========================================================= */

function checkWinCondition() {

    const playerKing =
        towers.find(
            t =>
                t.side==="player" &&
                t.type==="king"
        );

    const enemyKing =
        towers.find(
            t =>
                t.side==="enemy" &&
                t.type==="king"
        );


    if (playerKing.hp <= 0) {

        endGame("💀 DEFEAT");

        return;

    }


    if (enemyKing.hp <= 0) {

        endGame("🏆 VICTORY!");

        return;

    }


    if (gameTime <= 0) {

        if (playerCrowns > enemyCrowns) {

            endGame("🏆 VICTORY!");

        }

        else if (enemyCrowns > playerCrowns) {

            endGame("💀 DEFEAT");

        }

        else {

            endGame("🤝 DRAW");

        }

    }

}


/* =========================================================
   END GAME
   ========================================================= */

function endGame(text) {

    if (gameEnded) return;

    gameEnded = true;

    const message =
        document.getElementById("gameMessage");

    message.textContent = text;

    message.style.opacity = "1";

}


/* =========================================================
   PARTICLES
   ========================================================= */

function createHitEffect(x,y) {

    for (let i=0;i<6;i++) {

        particles.push({

            x:x,
            y:y,

            vx:(Math.random()-.5)*100,
            vy:(Math.random()-.5)*100,

            life:.35

        });

    }

}


function updateParticles(dt) {

    particles.forEach(p => {

        p.x += p.vx*dt;

        p.y += p.vy*dt;

        p.life -= dt;

    });

    particles =
        particles.filter(
            p => p.life > 0
        );

}


/* =========================================================
   DRAW ARENA
   ========================================================= */

function drawArena() {

    /*
       Grass
    */

    ctx.fillStyle = "#65b85c";

    ctx.fillRect(
        0,
        0,
        WIDTH,
        HEIGHT
    );


    /*
       Grass stripes
    */

    ctx.fillStyle = "#70c467";

    for (
        let y=0;
        y<HEIGHT;
        y+=45
    ) {

        ctx.fillRect(
            0,
            y,
            WIDTH,
            2
        );

    }


    /*
       River
    */

    ctx.fillStyle = "#4b9ed1";

    ctx.fillRect(
        0,
        riverY-30,
        WIDTH,
        60
    );


    /*
       Water highlights
    */

    ctx.strokeStyle = "#ffffff33";

    ctx.lineWidth = 2;

    for (
        let x=20;
        x<WIDTH;
        x+=70
    ) {

        ctx.beginPath();

        ctx.moveTo(
            x,
            riverY
        );

        ctx.lineTo(
            x+30,
            riverY
        );

        ctx.stroke();

    }


    /*
       Bridges
    */

    drawBridge(150);

    drawBridge(750);


    /*
       Center line
    */

    ctx.setLineDash([8,8]);

    ctx.strokeStyle =
        "rgba(255,255,255,.35)";

    ctx.beginPath();

    ctx.moveTo(
        0,
        riverY
    );

    ctx.lineTo(
        WIDTH,
        riverY
    );

    ctx.stroke();

    ctx.setLineDash([]);

}


function drawBridge(centerX) {

    ctx.fillStyle = "#9b7048";

    ctx.fillRect(
        centerX-55,
        riverY-35,
        110,
        70
    );


    ctx.strokeStyle =
        "#c89961";

    ctx.lineWidth = 3;

    for (
        let x=centerX-45;
        x<centerX+55;
        x+=18
    ) {

        ctx.beginPath();

        ctx.moveTo(
            x,
            riverY-35
        );

        ctx.lineTo(
            x,
            riverY+35
        );

        ctx.stroke();

    }

}


/* =========================================================
   DRAW TOWERS
   ========================================================= */

function drawTower(tower) {

    if (tower.hp <= 0) {

        ctx.fillStyle = "#333";

        ctx.globalAlpha = .45;

        ctx.beginPath();

        ctx.arc(
            tower.x,
            tower.y,
            32,
            0,
            Math.PI*2
        );

        ctx.fill();

        ctx.globalAlpha = 1;

        return;

    }


    const color =
        tower.side === "player"
        ? "#347be5"
        : "#e24b4b";


    /*
       Tower body
    */

    ctx.fillStyle = color;

    ctx.fillRect(
        tower.x-28,
        tower.y-28,
        56,
        56
    );


    /*
       Roof
    */

    ctx.fillStyle = "#e5c35b";

    ctx.fillRect(
        tower.x-20,
        tower.y-38,
        40,
        12
    );


    /*
       Symbol
    */

    ctx.fillStyle = "white";

    ctx.font = "25px Arial";

    ctx.textAlign = "center";

    ctx.textBaseline = "middle";

    ctx.fillText(
        tower.type === "king"
        ? "♛"
        : "♜",
        tower.x,
        tower.y
    );


    /*
       Health background
    */

    ctx.fillStyle = "#222";

    ctx.fillRect(
        tower.x-38,
        tower.y-49,
        76,
        7
    );


    /*
       Health
    */

    ctx.fillStyle = "#45dc65";

    ctx.fillRect(
        tower.x-38,
        tower.y-49,
        76 *
        Math.max(
            0,
            tower.hp/tower.maxHp
        ),
        7
    );

}


/* =========================================================
   DRAW UNITS
   ========================================================= */

function drawUnit(unit) {

    /*
       Body
    */

    ctx.fillStyle =
        unit.side === "player"
        ? "#4389f4"
        : "#ed5555";


    ctx.beginPath();

    ctx.arc(
        unit.x,
        unit.y,
        unit.radius,
        0,
        Math.PI*2
    );

    ctx.fill();


    /*
       Border
    */

    ctx.strokeStyle =
        "rgba(255,255,255,.8)";

    ctx.lineWidth = 2;

    ctx.stroke();


    /*
       Emoji
    */

    ctx.font = "22px Arial";

    ctx.textAlign = "center";

    ctx.textBaseline = "middle";

    ctx.fillText(
        unit.emoji,
        unit.x,
        unit.y
    );


    /*
       Health background
    */

    ctx.fillStyle = "#222";

    ctx.fillRect(
        unit.x-22,
        unit.y-31,
        44,
        5
    );


    /*
       Health bar
    */

    ctx.fillStyle = "#48df66";

    ctx.fillRect(
        unit.x-22,
        unit.y-31,
        44 *
        Math.max(
            0,
            unit.hp/unit.maxHp
        ),
        5
    );

}


/* =========================================================
   DRAW PARTICLES
   ========================================================= */

function drawParticles() {

    particles.forEach(p => {

        ctx.globalAlpha =
            Math.max(0,p.life/.35);

        ctx.fillStyle = "#ffe36a";

        ctx.beginPath();

        ctx.arc(
            p.x,
            p.y,
            3,
            0,
            Math.PI*2
        );

        ctx.fill();

    });

    ctx.globalAlpha = 1;

}


/* =========================================================
   DRAW EVERYTHING
   ========================================================= */

function draw() {

    drawArena();

    towers.forEach(drawTower);

    units.forEach(drawUnit);

    drawParticles();

}


/* =========================================================
   UPDATE HUD
   ========================================================= */

function updateHUD() {

    const playerBar =
        document.getElementById(
            "playerElixirBar"
        );

    const enemyBar =
        document.getElementById(
            "enemyElixirBar"
        );


    playerBar.style.width =
        `${playerElixir*10}%`;

    enemyBar.style.width =
        `${enemyElixir*10}%`;


    document.getElementById(
        "playerElixirText"
    ).textContent =
        playerElixir.toFixed(1);


    document.getElementById(
        "enemyElixirText"
    ).textContent =
        enemyElixir.toFixed(1);


    document.getElementById(
        "score"
    ).textContent =
        `👑 ${playerCrowns} - ${enemyCrowns} 👑`;


    const minutes =
        Math.floor(gameTime/60);

    const seconds =
        Math.ceil(gameTime%60);


    document.getElementById(
        "timer"
    ).textContent =
        `${String(minutes).padStart(2,"0")}:${String(seconds).padStart(2,"0")}`;

}


/* =========================================================
   CLEAN DEAD UNITS
   ========================================================= */

function removeDeadUnits() {

    units =
        units.filter(unit => {

            return (
                unit.hp > 0 &&
                unit.x > -100 &&
                unit.x < WIDTH+100 &&
                unit.y > -100 &&
                unit.y < HEIGHT+100
            );

        });

}


/* =========================================================
   RESET GAME
   ========================================================= */

function resetGame() {

    units = [];

    particles = [];

    selectedCard = null;

    playerElixir = 5;

    enemyElixir = 5;

    playerCrowns = 0;

    enemyCrowns = 0;

    gameTime = 180;

    gameEnded = false;

    enemyDecisionTimer = 2;

    towers.forEach(tower => {

        tower.hp = tower.maxHp;

        tower.cooldown = 0;

        tower.destroyed = false;

    });


    document.getElementById(
        "gameMessage"
    ).style.opacity = "0";


    updateHUD();

    updateCardUI();

}


/* =========================================================
   MAIN GAME LOOP
   ========================================================= */

function gameLoop(currentTime) {

    const dt =
        Math.min(
            .05,
            (currentTime-lastTime)/1000
        );

    lastTime = currentTime;


    if (!gameEnded) {

        gameTime -= dt;

        updateElixir(dt);

        enemyAI(dt);

        updateUnits(dt);

        updateTowers(dt);

        updateParticles(dt);

        checkDestroyedTowers();

        removeDeadUnits();

        checkWinCondition();

        updateHUD();

        updateCardUI();

    }


    draw();


    requestAnimationFrame(gameLoop);

}


/* =========================================================
   RESTART BUTTON
   ========================================================= */

document
    .getElementById("restartBtn")
    .addEventListener(
        "click",
        resetGame
    );


/* =========================================================
   START
   ========================================================= */

createCards();

resetGame();

requestAnimationFrame(gameLoop);