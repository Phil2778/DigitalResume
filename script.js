// ==================
// ÉCRAN DE DÉMARRAGE
// ==================

const startButton = document.getElementById("start-button");
const startScreen = document.getElementById("start-screen");
const gameScreen = document.getElementById("game-screen");
const map = document.getElementById("map");

const cameraViewport =
    document.getElementById("camera-viewport");

let gameStarted = false;

startButton.addEventListener("click", function () {

    startScreen.style.display = "none";
    gameScreen.style.display = "flex";

    gameStarted = true;

    resizeGame();

});


// ====================
// FICHE DU PERSONNAGE
// ====================

const profileCard =
    document.getElementById("profile-card");

const profileButton =
    document.getElementById("profile-button");

const profileModal =
    document.getElementById("profile-modal");

const closeProfileButton =
    document.getElementById("close-profile");

const resumeButton =
    document.getElementById("resume-button");

const gameProfileContainer =
    document.getElementById("game-profile-container");

const startProfileContainer =
    document.getElementById("start-profile-container");

let profileOpen = false;


// ==========================
// CALCUL AUTOMATIQUE DE L'ÂGE
// ==========================

function updateAge() {

    const birthDate = new Date(2001, 7, 27);

    const today = new Date();

    let age = today.getFullYear() - birthDate.getFullYear();

    const monthDifference =
        today.getMonth() - birthDate.getMonth();

    if (

        monthDifference < 0 ||

        (
            monthDifference === 0 &&
            today.getDate() < birthDate.getDate()
        )

    ) {

        age--;

    }

    document.getElementById("profile-age").textContent =
        age + " ans";

}

updateAge();


// ====================
// OUVERTURE DU PROFIL
// ====================

function openProfile() {

    if (!gameStarted || profileOpen) {

        return;

    }

    profileOpen = true;

    clearKeys();

    animatePlayer(false);

    questArrow.style.display = "none";

    interactionMessage.style.display = "none";

    updateTouchButton();

    gameProfileContainer.appendChild(profileCard);

    profileModal.showModal();

    closeProfileButton.focus();

}


// ====================
// FERMETURE DU PROFIL
// ====================

function closeProfile() {

    if (!profileOpen) {

        return;

    }

    profileModal.close();

}

profileModal.addEventListener("close", function () {

    profileOpen = false;

    startProfileContainer.appendChild(profileCard);

    clearKeys();

    updateInteractions();

    updateQuestArrow();

    profileButton.focus();

});

profileButton.addEventListener("click", openProfile);

closeProfileButton.addEventListener("click", closeProfile);

resumeButton.addEventListener("click", closeProfile);


// ==========
// PERSONNAGE
// ==========

const player = document.getElementById("player");

const playerImage = player.querySelector("img");

let playerX = 410;
let playerY = 250;

const playerWidth = 55;
const playerHeight = 95;

const mapWidth = 900;
const mapHeight = 600;

const speed = 3;

const keys = {};


// =========================
// RÉINITIALISATION COMMANDES
// =========================

function clearKeys() {

    Object.keys(keys).forEach(function (key) {

        keys[key] = false;

    });

    resetJoystick();

}


// ==================
// CAMÉRA DYNAMIQUE
// ==================

// Position actuelle de la caméra.

let cameraX = 0;
let cameraY = 0;


// Facteur de zoom actuel.

let cameraScale = 1;


// Zoom supplémentaire pour permettre
// l'exploration sur les grands écrans.

const cameraZoom = 1.15;


// ========================
// MISE À JOUR DE LA CAMÉRA
// ========================

function updateCamera() {

    if (!gameStarted) {

        return;

    }


    // Dimensions visibles de l'écran.

    const viewportWidth =
        cameraViewport.clientWidth;

    const viewportHeight =
        cameraViewport.clientHeight;


    // Dimensions de la carte après zoom.

    const scaledMapWidth =
        mapWidth * cameraScale;

    const scaledMapHeight =
        mapHeight * cameraScale;


    // Centre du personnage.

    const playerCenterX =
        (playerX + playerWidth / 2) * cameraScale;

    const playerCenterY =
        (playerY + playerHeight / 2) * cameraScale;


    // La caméra essaie de garder
    // le personnage au centre de l'écran.

    cameraX =
        playerCenterX - viewportWidth / 2;

    cameraY =
        playerCenterY - viewportHeight / 2;


    // Limites maximales de la caméra.

    const maxCameraX = Math.max(

        0,

        scaledMapWidth - viewportWidth

    );

    const maxCameraY = Math.max(

        0,

        scaledMapHeight - viewportHeight

    );


    // Empêche la caméra de dépasser
    // les extrémités de la carte.

    cameraX = clamp(

        cameraX,

        0,

        maxCameraX

    );

    cameraY = clamp(

        cameraY,

        0,

        maxCameraY

    );


    // Déplacement du décor.

    map.style.transform =

        `translate3d(
            ${-cameraX}px,
            ${-cameraY}px,
            0
        ) scale(${cameraScale})`;

}


// =======
// SPRITES
// =======

const sprites = {

    down: [
        "images/player-down.png",
        "images/player-down-2.png",
        "images/player-down-3.png"
    ],

    up: [
        "images/player-up.png",
        "images/player-up-2.png",
        "images/player-up-3.png"
    ],

    left: [
        "images/player-left.png",
        "images/player-left-2.png",
        "images/player-left-3.png"
    ],

    right: [
        "images/player-right.png",
        "images/player-right-2.png",
        "images/player-right-3.png"
    ]

};


// =========
// ANIMATION
// =========

let currentFrame = 0;

let lastAnimationTime = 0;

let direction = "down";

const animationSpeed = 150;


// ============
// INTERACTIONS
// ============

const interactionMessage =
    document.getElementById("interaction-message");

const dialogueBox =
    document.getElementById("dialogue-box");

const dialogueText =
    document.getElementById("dialogue-text");

let dialogueOpen = false;

let activeQuest = null;

let dialoguePage = 0;

let nearQuest = null;


// =================
// FLÈCHE DE GUIDAGE
// =================

const questArrow =
    document.getElementById("quest-arrow");

const arrowDistance = 70;


// ===================
// COMMANDES TACTILES
// ===================

const joystick =
    document.getElementById("joystick");

const joystickKnob =
    document.getElementById("joystick-knob");

const interactButton =
    document.getElementById("interact-button");

const touchActionLabel =
    document.getElementById("touch-action-label");

let joystickX = 0;
let joystickY = 0;

let joystickPointerId = null;

const joystickDeadZone = 0.15;


// ========================
// DÉPLACEMENT DU JOYSTICK
// ========================

function updateJoystick(event) {

    const joystickRect =
        joystick.getBoundingClientRect();


    // Centre du joystick.

    const centerX =
        joystickRect.left + joystickRect.width / 2;

    const centerY =
        joystickRect.top + joystickRect.height / 2;


    // Position du doigt par rapport au centre.

    let deltaX = event.clientX - centerX;

    let deltaY = event.clientY - centerY;


    const distance = Math.hypot(deltaX, deltaY);


    // Distance maximale autorisée.

    const maxDistance = Math.max(

        1,

        joystick.clientWidth / 2 -
        joystickKnob.offsetWidth / 2 - 4

    );


    // Empêche la molette de sortir du joystick.

    if (distance > maxDistance) {

        deltaX =
            deltaX / distance * maxDistance;

        deltaY =
            deltaY / distance * maxDistance;

    }


    // Conversion entre -1 et 1.

    joystickX = deltaX / maxDistance;

    joystickY = deltaY / maxDistance;


    // Zone morte.

    if (

        Math.hypot(joystickX, joystickY)
        < joystickDeadZone

    ) {

        joystickX = 0;

        joystickY = 0;

        deltaX = 0;

        deltaY = 0;

    }


    // Déplacement visuel de la molette.

    joystickKnob.style.transform =

        `translate(-50%, -50%)
         translate(${deltaX}px, ${deltaY}px)`;

}


// ==============================
// RETOUR DU JOYSTICK AU CENTRE
// ==============================

function resetJoystick() {

    const previousPointerId = joystickPointerId;

    joystickPointerId = null;

    joystickX = 0;

    joystickY = 0;

    joystickKnob.style.transform =
        "translate(-50%, -50%)";


    if (

        previousPointerId !== null &&

        joystick.hasPointerCapture(previousPointerId)

    ) {

        joystick.releasePointerCapture(previousPointerId);

    }

}


// =====================
// APPUI SUR LE JOYSTICK
// =====================

joystick.addEventListener("pointerdown", function (event) {

    if (

        !gameStarted ||

        profileOpen ||

        dialogueOpen ||

        joystickPointerId !== null

    ) {

        return;

    }

    if (event.pointerType === "mouse" && event.button !== 0) {

        return;

    }

    event.preventDefault();

    joystickPointerId = event.pointerId;

    joystick.setPointerCapture(event.pointerId);

    updateJoystick(event);

});


// ==========================
// GLISSEMENT SUR LE JOYSTICK
// ==========================

joystick.addEventListener("pointermove", function (event) {

    if (

        joystickPointerId !== event.pointerId ||

        profileOpen ||

        dialogueOpen

    ) {

        return;

    }

    event.preventDefault();

    updateJoystick(event);

});


// ======================
// RELÂCHEMENT DU JOYSTICK
// ======================

function stopJoystick(event) {

    if (joystickPointerId === event.pointerId) {

        resetJoystick();

    }

}

joystick.addEventListener(
    "pointerup",
    stopJoystick
);

joystick.addEventListener(
    "pointercancel",
    stopJoystick
);

joystick.addEventListener(
    "lostpointercapture",
    stopJoystick
);


// ===========================
// BOUTON TACTILE D'INTERACTION
// ===========================

interactButton.addEventListener("click", function () {

    interact();

});


// ============================
// AFFICHAGE DU BOUTON TACTILE
// ============================

function updateTouchButton() {

    const interactionAvailable =

        gameStarted &&

        !profileOpen &&

        (dialogueOpen || nearQuest !== null);


    interactButton.classList.toggle(

        "available",

        interactionAvailable

    );


    if (dialogueOpen && activeQuest) {

        if (dialoguePage < activeQuest.dialogues.length - 1) {

            touchActionLabel.textContent = "SUIVANT";

            interactButton.setAttribute(
                "aria-label",
                "Page suivante"
            );

        } else {

            touchActionLabel.textContent = "FERMER";

            interactButton.setAttribute(
                "aria-label",
                "Fermer le dialogue"
            );

        }

    } else {

        touchActionLabel.textContent = "INTERAGIR";

        interactButton.setAttribute(
            "aria-label",
            "Interagir"
        );

    }

}


// ==========================
// ÉTABLISSEMENTS ET OBJECTIFS
// ==========================

const quests = [

    // ======================
    // 1. LYCÉE — 2019
    // ======================

    {
        id: "lycee",

        name: "Lycée",

        visited: false,

        collision: {
            left: 306,
            right: 556,
            top: 18,
            bottom: 171
        },

        interaction: {
            left: 410,
            right: 490,
            top: 150,
            bottom: 200
        },

        target: {
            x: 440,
            y: 180
        },

        dialogues: [

            "<strong>LYCÉE — 2019</strong><br><br>" +
            "Obtention du Baccalauréat général.<br>" +
            "Échange linguistique à Boston."

        ]

    },


    // ======================
    // 2. CERGY — 2021–2024
    // ======================

    {
        id: "cergy",

        name: "CY Cergy Paris Université",

        visited: false,

        collision: {
            left: 14,
            right: 305,
            top: 198,
            bottom: 364
        },

        interaction: {
            left: 155,
            right: 215,
            top: 330,
            bottom: 370
        },

        target: {
            x: 185,
            y: 340
        },

        dialogues: [

            "<strong>CY CERGY PARIS UNIVERSITÉ — 2021–2024</strong><br><br>" +
            "Licence Langues Étrangères Appliquées.<br>" +
            "• Anglais<br>" +
            "• Espagnol"

        ]

    },


    // ============================
    // 3. CENTRE DE LOISIRS — 2021
    // ============================

    {
        id: "centre-loisirs",

        name: "Centre de loisirs",

        visited: false,

        collision: {
            left: 16,
            right: 197,
            top: 391,
            bottom: 577
        },

        interaction: {
            left: 98,
            right: 200,
            top: 490,
            bottom: 560
        },

        target: {
            x: 200,
            y: 465
        },

        dialogues: [

            "<strong>CENTRE DE LOISIRS — LE MESNIL-LE-ROI</strong><br><br>" +
            "<strong>Animatrice</strong><br>" +
            "Octobre 2021 → Avril 2023<br><br>" +
            "• Encadrement des enfants<br>" +
            "• Animation d'activités et de projets",

            "<strong>ÉVOLUTION DU POSTE !!!</strong><br><br>" +
            "<strong>Responsable d'équipe</strong><br>" +
            "Août 2023 → Septembre 2025<br><br>" +
            "• Gestion d'une équipe de 12 personnes<br>" +
            "• Organisation et coordination de projets"

        ]

    },


    // =========================
    // 4. GOLF BLUEGREEN — 2023
    // =========================

    {
        id: "golf",

        name: "Golf Bluegreen",

        visited: false,

        collision: {
            left: 560,
            right: 893,
            top: 27,
            bottom: 215
        },

        interaction: {
            left: 650,
            right: 850,
            top: 210,
            bottom: 260
        },

        target: {
            x: 580,
            y: 195
        },

        dialogues: [

            "<strong>GOLF BLUEGREEN Villennes-sur-Seine — 2023</strong><br><br>" +
            "<strong>Stage — Mai → Juillet 2023</strong><br><br>" +
            "• Accueil et relation client<br>" +
            "• Communication en français, anglais et espagnol<br>" +
            "• Outils numériques et suivi des réservations"

        ]

    },


    // ==============================
    // 5. MONTPELLIER — 2024–2026
    // ==============================

    {
        id: "montpellier",

        name: "Université Montpellier 3",

        visited: false,

        collision: {
            left: 716,
            right: 879,
            top: 407,
            bottom: 556
        },

        interaction: {
            left: 650,
            right: 850,
            top: 480,
            bottom: 560
        },

        target: {
            x: 690,
            y: 470
        },

        dialogues: [

            "<strong>UNIVERSITÉ MONTPELLIER 3 — 2024–2026</strong><br><br>" +
            "<strong>Master à distance</strong><br>" +
            "Septembre 2024 → Juin 2026<br><br>" +
            "Sociolinguistique et Gestion Éducative et Politique des Plurilinguismes"

        ]

    },


    // ==========================
    // 6. XPERTECH — 2025–2026
    // ==========================

    {
        id: "xpertech",

        name: "XperTech",

        visited: false,

        collision: {
            left: 591,
            right: 888,
            top: 249,
            bottom: 368
        },

        interaction: {
            left: 600,
            right: 765,
            top: 345,
            bottom: 365
        },

        target: {
            x: 675,
            y: 335
        },

        dialogues: [

            "<strong>XPERTECH — 2025–2026</strong><br><br>" +
            "<strong>Account Executive / Assistante technico-commerciale</strong><br>" +
            "Octobre 2025 → Juillet 2026<br><br>" +
            "• Démonstrations de solutions IT<br>" +
            "• Réseaux, postes de travail et sécurité<br>" +
            "• Analyse des besoins clients en cybersécurité<br>" +
            "• Gestion d'un portefeuille B2B"

        ]

    }

];


// =====================
// COLLISIONS DU DÉCOR
// =====================

const decorCollisions = [

    // Haut gauche

    {
        left: 0,
        right: 300,
        top: 0,
        bottom: 185
    },

    // Haut droite

    {
        left: 600,
        right: 900,
        top: 0,
        bottom: 105
    },

    // Bas gauche

    {
        left: 0,
        right: 300,
        top: 520,
        bottom: 600
    },

    // Végétation bas centre-gauche

    {
        left: 260,
        right: 370,
        top: 490,
        bottom: 600
    },

    // Végétation bas centre-droit

    {
        left: 520,
        right: 650,
        top: 500,
        bottom: 600
    },

    // Bas droite

    {
        left: 650,
        right: 900,
        top: 560,
        bottom: 600
    }

];


// ============================
// REGROUPEMENT DES COLLISIONS
// ============================

const allCollisions = [

    ...quests.map(quest => quest.collision),

    ...decorCollisions

];


// =====================
// FONCTION DE COLLISION
// =====================

function touchesCollision(nextX, nextY, collision) {

    const playerHitbox = {

        left: nextX + 12,
        right: nextX + 43,
        top: nextY + 72,
        bottom: nextY + 95

    };

    return (

        playerHitbox.left < collision.right &&
        playerHitbox.right > collision.left &&
        playerHitbox.top < collision.bottom &&
        playerHitbox.bottom > collision.top

    );

}


function canMove(nextX, nextY) {

    return !allCollisions.some(function (collision) {

        return touchesCollision(nextX, nextY, collision);

    });

}


// ===========================
// DÉTECTION DES INTERACTIONS
// ===========================

function touchesInteraction(zone) {

    return (

        playerX < zone.right &&
        playerX + playerWidth > zone.left &&
        playerY < zone.bottom &&
        playerY + playerHeight > zone.top

    );

}


function updateInteractions() {

    const nearbyQuests = quests.filter(function (quest) {

        return touchesInteraction(quest.interaction);

    });

    const currentQuest = getCurrentQuest();


    // Priorité à l'objectif actuel.

    if (nearbyQuests.includes(currentQuest)) {

        nearQuest = currentQuest;

    } else {

        nearQuest = nearbyQuests[0] || null;

    }


    if (nearQuest && !dialogueOpen && !profileOpen) {

        interactionMessage.style.display = "block";

    } else {

        interactionMessage.style.display = "none";

    }

    updateTouchButton();

}


// =========================
// OBJECTIF CHRONOLOGIQUE
// =========================

function getCurrentQuest() {

    return quests.find(function (quest) {

        return !quest.visited;

    });

}


// ============================
// GESTION DE LA FLÈCHE
// ============================

function updateQuestArrow() {

    const currentQuest = getCurrentQuest();

    if (

        !gameStarted ||
        !currentQuest ||
        dialogueOpen ||
        profileOpen ||
        touchesInteraction(currentQuest.interaction)

    ) {

        questArrow.style.display = "none";

        return;

    }


    // Centre du personnage.

    const centerX = playerX + playerWidth / 2;

    const centerY = playerY + playerHeight / 2;


    // Distance jusqu'à l'objectif.

    const dx = currentQuest.target.x - centerX;

    const dy = currentQuest.target.y - centerY;


    // Calcul de l'angle.

    const angle = Math.atan2(dy, dx);


    // Position du chevron.

    const arrowX =
        centerX + Math.cos(angle) * arrowDistance;

    const arrowY =
        centerY + Math.sin(angle) * arrowDistance;

    questArrow.style.left = (arrowX - 16) + "px";

    questArrow.style.top = (arrowY - 16) + "px";


    // Orientation du chevron.

    const rotation = angle * 180 / Math.PI - 90;

    questArrow.style.transform =
        `rotate(${rotation}deg)`;

    questArrow.style.display = "block";

}


// ====================
// OUVERTURE DU DIALOGUE
// ====================

function openDialogue(quest) {

    activeQuest = quest;

    dialoguePage = 0;

    dialogueOpen = true;


    // Arrête le personnage.

    clearKeys();

    animatePlayer(false);


    // Permet de masquer le joystick en CSS.

    gameScreen.classList.add("dialogue-open");


    dialogueBox.style.display = "block";

    interactionMessage.style.display = "none";

    questArrow.style.display = "none";

    displayDialoguePage();

}


// ======================
// AFFICHAGE DU DIALOGUE
// ======================

function displayDialoguePage() {

    let content = activeQuest.dialogues[dialoguePage];


    if (dialoguePage < activeQuest.dialogues.length - 1) {

        content += "<br><br><em>E — Suivant</em>";

    } else {

        content += "<br><br><em>E — Fermer</em>";

    }

    dialogueText.innerHTML = content;

    dialogueBox.scrollTop = 0;

    updateTouchButton();

}


// ======================
// FERMETURE DU DIALOGUE
// ======================

function closeDialogue(validateQuest = false) {

    if (activeQuest && validateQuest) {

        activeQuest.visited = true;

        console.log(

            "Établissement découvert :",

            activeQuest.name

        );

    }


    dialogueBox.style.display = "none";

    dialogueOpen = false;

    activeQuest = null;

    dialoguePage = 0;


    // Réaffiche le joystick.

    gameScreen.classList.remove("dialogue-open");

    updateInteractions();

    updateQuestArrow();

}


// =====================
// FONCTION D'INTERACTION
// =====================

function interact() {

    if (!gameStarted || profileOpen) {

        return;

    }


    if (dialogueOpen) {

        if (dialoguePage < activeQuest.dialogues.length - 1) {

            dialoguePage++;

            displayDialoguePage();

        } else {

            closeDialogue(true);

        }

        return;

    }


    if (nearQuest) {

        openDialogue(nearQuest);

    }

}


// ==================
// TOUCHES DU CLAVIER
// ==================

const movementKeys = [

    "ArrowUp",
    "ArrowDown",
    "ArrowLeft",
    "ArrowRight",

    "z",
    "q",
    "s",
    "d"

];


document.addEventListener("keydown", function (event) {

    if (!gameStarted) {

        return;

    }

    const key = event.key.length === 1
        ? event.key.toLowerCase()
        : event.key;


    // TOUCHE C — PROFIL

    if (key === "c") {

        if (!event.repeat) {

            event.preventDefault();

            if (profileOpen) {

                closeProfile();

            } else {

                openProfile();

            }

        }

        return;

    }


    if (profileOpen) {

        return;

    }


    // TOUCHE E — INTERACTION

    if (key === "e") {

        if (!event.repeat) {

            interact();

        }

        return;

    }


    // TOUCHES DE DÉPLACEMENT

    if (movementKeys.includes(key)) {

        event.preventDefault();

        if (dialogueOpen) {

            const lastPage =
                dialoguePage === activeQuest.dialogues.length - 1;

            closeDialogue(lastPage);

        }

        keys[key] = true;

    }

});


// =================
// TOUCHE RELÂCHÉE
// =================

document.addEventListener("keyup", function (event) {

    const key = event.key.length === 1
        ? event.key.toLowerCase()
        : event.key;

    keys[key] = false;

});


// Réinitialisation des commandes
// lorsque la fenêtre perd le focus.

window.addEventListener("blur", clearKeys);

document.addEventListener("visibilitychange", function () {

    if (document.hidden) {

        clearKeys();

    }

});


// ========================
// ANIMATION DU PERSONNAGE
// ========================

function animatePlayer(moving) {

    if (!moving || dialogueOpen || profileOpen) {

        currentFrame = 0;

        playerImage.src = sprites[direction][0];

        return;

    }

    const now = Date.now();

    if (now - lastAnimationTime > animationSpeed) {

        currentFrame++;

        if (currentFrame >= 3) {

            currentFrame = 0;

        }

        lastAnimationTime = now;

    }

    playerImage.src = sprites[direction][currentFrame];

}


// =========================
// LIMITES DE LA CARTE
// =========================

function clamp(value, min, max) {

    return Math.max(min, Math.min(value, max));

}


// =================
// BOUCLE DU JEU
// =================

let lastFrameTime = null;

function movePlayer(timestamp) {

    // Normalise la vitesse selon le taux de
    // rafraîchissement de l'écran.

    const frameScale = lastFrameTime === null
        ? 1
        : Math.min((timestamp - lastFrameTime) / 16.67, 2);

    lastFrameTime = timestamp;


    // Pause du jeu.

    if (!gameStarted || profileOpen) {

        requestAnimationFrame(movePlayer);

        return;

    }


    let dx = 0;
    let dy = 0;


    // =====================
    // DÉPLACEMENTS CLAVIER
    // =====================

    if (!dialogueOpen) {

        if (keys["ArrowUp"] || keys["z"]) {

            dy -= speed;

            direction = "up";

        }

        if (keys["ArrowDown"] || keys["s"]) {

            dy += speed;

            direction = "down";

        }

        if (keys["ArrowLeft"] || keys["q"]) {

            dx -= speed;

            direction = "left";

        }

        if (keys["ArrowRight"] || keys["d"]) {

            dx += speed;

            direction = "right";

        }


        // ======================
        // DÉPLACEMENTS JOYSTICK
        // ======================

        if (joystickX !== 0 || joystickY !== 0) {

            dx = joystickX * speed;

            dy = joystickY * speed;


            if (Math.abs(joystickX) > Math.abs(joystickY)) {

                if (joystickX > 0) {

                    direction = "right";

                } else {

                    direction = "left";

                }

            } else {

                if (joystickY > 0) {

                    direction = "down";

                } else {

                    direction = "up";

                }

            }

        }

    }


    // ==========================
    // NORMALISATION DE LA VITESSE
    // ==========================

    const movementLength = Math.hypot(dx, dy);

    if (movementLength > speed) {

        dx = dx / movementLength * speed;

        dy = dy / movementLength * speed;

    }

    dx *= frameScale;

    dy *= frameScale;


    // Ancienne position.

    const previousX = playerX;

    const previousY = playerY;


    // =====================
    // DÉPLACEMENT HORIZONTAL
    // =====================

    const nextX = clamp(

        playerX + dx,

        0,

        mapWidth - playerWidth

    );

    if (canMove(nextX, playerY)) {

        playerX = nextX;

    }


    // ====================
    // DÉPLACEMENT VERTICAL
    // ====================

    const nextY = clamp(

        playerY + dy,

        0,

        mapHeight - playerHeight

    );

    if (canMove(playerX, nextY)) {

        playerY = nextY;

    }


    // =======================
    // POSITION DU PERSONNAGE
    // =======================

    player.style.left = playerX + "px";

    player.style.top = playerY + "px";


    const moving =

        playerX !== previousX ||
        playerY !== previousY;


    // =================
    // MISES À JOUR
    // =================

    animatePlayer(moving);

    updateInteractions();

    updateQuestArrow();


    // ====================
    // SUIVI DE LA CAMÉRA
    // ====================

    updateCamera();


    // Image suivante.

    requestAnimationFrame(movePlayer);

}


// ======================
// RESPONSIVE AUTOMATIQUE
// ======================

function resizeGame() {

    if (!gameStarted) {

        return;

    }


    // Dimensions visibles de l'écran.

    const viewportWidth =
        cameraViewport.clientWidth;

    const viewportHeight =
        cameraViewport.clientHeight;


    if (viewportWidth === 0 || viewportHeight === 0) {

        return;

    }


    // Zoom nécessaire pour remplir tout l'écran.

    const scaleX =
        viewportWidth / mapWidth;

    const scaleY =
        viewportHeight / mapHeight;


    // Utilise le plus grand facteur
    // pour éviter les bandes noires.

    cameraScale = Math.max(

        1,

        Math.max(scaleX, scaleY) * cameraZoom

    );


    // Réinitialise le joystick.

    resetJoystick();


    // Recalcule immédiatement la caméra.

    updateCamera();

}


window.addEventListener("resize", resizeGame);


const touchMediaQuery =
    window.matchMedia("(any-pointer: coarse)");

touchMediaQuery.addEventListener("change", resizeGame);


// =======================
// MODE DEBUG COLLISIONS
// =======================

const DEBUG_COLLISIONS = false;


function afficherZoneDebug(zone, couleur, nom) {

    const rectangle = document.createElement("div");

    rectangle.style.position = "absolute";

    rectangle.style.left = zone.left + "px";

    rectangle.style.top = zone.top + "px";

    rectangle.style.width =
        (zone.right - zone.left) + "px";

    rectangle.style.height =
        (zone.bottom - zone.top) + "px";

    rectangle.style.backgroundColor = couleur;

    rectangle.style.border = "2px solid white";

    rectangle.style.zIndex = "50";

    rectangle.style.pointerEvents = "none";

    rectangle.style.fontSize = "11px";

    rectangle.style.fontWeight = "bold";

    rectangle.style.color = "white";

    rectangle.style.display = "flex";

    rectangle.style.alignItems = "center";

    rectangle.style.justifyContent = "center";

    rectangle.textContent = nom;

    map.appendChild(rectangle);

}


function afficherCollisionsDebug() {

    if (!DEBUG_COLLISIONS) {

        return;

    }


    quests.forEach(function (quest) {

        afficherZoneDebug(

            quest.collision,

            "rgba(255, 0, 0, 0.35)",

            quest.name

        );


        afficherZoneDebug(

            quest.interaction,

            "rgba(0, 255, 0, 0.35)",

            "E — " + quest.name

        );

    });


    decorCollisions.forEach(function (zone) {

        afficherZoneDebug(

            zone,

            "rgba(255, 0, 0, 0.20)",

            "DÉCOR"

        );

    });

}

afficherCollisionsDebug();


// ======================================
// OUTIL POUR DESSINER LES COLLISIONS
// ======================================

if (DEBUG_COLLISIONS) {

    let dessinCollision = false;

    let debutX = 0;

    let debutY = 0;

    let rectangleTemporaire = null;


    // Convertit les coordonnées de la souris
    // en coordonnées réelles de la carte,
    // en tenant compte du zoom et de la caméra.

    function getMapCoordinates(event) {

        const mapRect = map.getBoundingClientRect();

        return {

            x: clamp(

                (event.clientX - mapRect.left) / cameraScale,

                0,

                mapWidth

            ),

            y: clamp(

                (event.clientY - mapRect.top) / cameraScale,

                0,

                mapHeight

            )

        };

    }


    // DÉBUT DU DESSIN

    map.addEventListener("mousedown", function (event) {

        const position = getMapCoordinates(event);

        debutX = position.x;

        debutY = position.y;

        dessinCollision = true;

        rectangleTemporaire =
            document.createElement("div");

        rectangleTemporaire.style.position = "absolute";

        rectangleTemporaire.style.left = debutX + "px";

        rectangleTemporaire.style.top = debutY + "px";

        rectangleTemporaire.style.backgroundColor =
            "rgba(0, 100, 255, 0.35)";

        rectangleTemporaire.style.border =
            "2px solid blue";

        rectangleTemporaire.style.zIndex = "100";

        rectangleTemporaire.style.pointerEvents = "none";

        map.appendChild(rectangleTemporaire);

    });


    // REDIMENSIONNEMENT DU RECTANGLE

    window.addEventListener("mousemove", function (event) {

        if (!dessinCollision) {

            return;

        }

        const position = getMapCoordinates(event);

        const left = Math.min(debutX, position.x);

        const top = Math.min(debutY, position.y);

        const width = Math.abs(position.x - debutX);

        const height = Math.abs(position.y - debutY);

        rectangleTemporaire.style.left = left + "px";

        rectangleTemporaire.style.top = top + "px";

        rectangleTemporaire.style.width = width + "px";

        rectangleTemporaire.style.height = height + "px";

    });


    // FIN DU DESSIN

    window.addEventListener("mouseup", function (event) {

        if (!dessinCollision) {

            return;

        }

        dessinCollision = false;

        const position = getMapCoordinates(event);

        const left = Math.round(
            Math.min(debutX, position.x)
        );

        const right = Math.round(
            Math.max(debutX, position.x)
        );

        const top = Math.round(
            Math.min(debutY, position.y)
        );

        const bottom = Math.round(
            Math.max(debutY, position.y)
        );


        console.log(`
COLLISION :

{
    left: ${left},
    right: ${right},
    top: ${top},
    bottom: ${bottom}
},
        `);

        rectangleTemporaire = null;

    });

}


// =================
// LANCEMENT DU JEU
// =================

requestAnimationFrame(movePlayer);