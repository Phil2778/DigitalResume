// ========================
// CONFIGURATION DU JEU
// ========================

const DEBUG_COLLISIONS = false;
const DEBUG_TRAVEL = true;

// ========================
// ÉLÉMENTS HTML
// ========================

const startButton = document.getElementById("start-button");
const startScreen = document.getElementById("start-screen");
const gameScreen = document.getElementById("game-screen");
const map = document.getElementById("map");
const cameraViewport = document.getElementById("camera-viewport");
const flightScreen = document.getElementById("flight-screen");

let gameStarted = false;
let transitioning = false;
let gameCompleted = false;

// ========================
// CONFIGURATION DES MAPS
// ========================

const maps = {
    paris: {
        image: "images/fond.png",
        width: 900,
        height: 600,
        spawnX: 410,
        spawnY: 250,
        direction: "down"
    },

    nice: {
        image: "images/carte_nice.png",
        width: 1199,
        height: 1312,
        spawnX: 245,
        spawnY: 285,
        direction: "down"
    }
};

let currentMap = "paris";
let mapWidth = maps.paris.width;
let mapHeight = maps.paris.height;

// ========================
// FICHE DU PERSONNAGE
// ========================

const profileCard = document.getElementById("profile-card");
const profileButton = document.getElementById("profile-button");
const profileModal = document.getElementById("profile-modal");
const closeProfileButton = document.getElementById("close-profile");
const resumeButton = document.getElementById("resume-button");
const gameProfileContainer = document.getElementById("game-profile-container");
const startProfileContainer = document.getElementById("start-profile-container");

let profileOpen = false;

// ========================
// CALCUL AUTOMATIQUE DE L'ÂGE
// ========================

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

// ========================
// PERSONNAGE
// ========================

const player = document.getElementById("player");
const playerImage = player.querySelector("img");

let playerX = 410;
let playerY = 250;

const playerWidth = 55;
const playerHeight = 95;

const speed = 3;
const keys = {};

// ========================
// SPRITES
// ========================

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

// ========================
// ANIMATION
// ========================

let currentFrame = 0;
let lastAnimationTime = 0;
let direction = "down";

const animationSpeed = 150;

// ========================
// INTERACTIONS
// ========================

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

// Dialogue actuellement affiché.

let currentDialogues = [];
let lockedDialogue = false;

// ========================
// FLÈCHE DE GUIDAGE
// ========================

const questArrow = document.getElementById("quest-arrow");
const arrowDistance = 70;

// ========================
// COMMANDES TACTILES
// ========================

const joystick = document.getElementById("joystick");
const joystickKnob = document.getElementById("joystick-knob");
const interactButton = document.getElementById("interact-button");
const touchActionLabel = document.getElementById("touch-action-label");

let joystickX = 0;
let joystickY = 0;
let joystickPointerId = null;

const joystickDeadZone = 0.15;

// ========================
// RÉINITIALISATION COMMANDES
// ========================

function clearKeys() {
    Object.keys(keys).forEach(function (key) {
        keys[key] = false;
    });

    resetJoystick();
}

// ========================
// OUVERTURE DU PROFIL
// ========================

function openProfile() {
    if (
        !gameStarted ||
        profileOpen ||
        transitioning
    ) {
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

// ========================
// FERMETURE DU PROFIL
// ========================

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

// ========================
// CAMÉRA DYNAMIQUE
// ========================

let cameraX = 0;
let cameraY = 0;
let cameraScale = 1;

const cameraZoom = 1.15;

function updateCamera() {
    if (!gameStarted) {
        return;
    }

    const viewportWidth = cameraViewport.clientWidth;
    const viewportHeight = cameraViewport.clientHeight;

    const scaledMapWidth = mapWidth * cameraScale;
    const scaledMapHeight = mapHeight * cameraScale;

    const playerCenterX =
        (playerX + playerWidth / 2) * cameraScale;

    const playerCenterY =
        (playerY + playerHeight / 2) * cameraScale;

    cameraX = playerCenterX - viewportWidth / 2;
    cameraY = playerCenterY - viewportHeight / 2;

    const maxCameraX = Math.max(
        0,
        scaledMapWidth - viewportWidth
    );

    const maxCameraY = Math.max(
        0,
        scaledMapHeight - viewportHeight
    );

    cameraX = clamp(cameraX, 0, maxCameraX);
    cameraY = clamp(cameraY, 0, maxCameraY);

    map.style.transform =
        `translate3d(${-cameraX}px, ${-cameraY}px, 0)
         scale(${cameraScale})`;
}

// ========================
// JOYSTICK
// ========================

function updateJoystick(event) {
    const joystickRect = joystick.getBoundingClientRect();

    const centerX =
        joystickRect.left + joystickRect.width / 2;

    const centerY =
        joystickRect.top + joystickRect.height / 2;

    let deltaX = event.clientX - centerX;
    let deltaY = event.clientY - centerY;

    const distance = Math.hypot(deltaX, deltaY);

    const maxDistance = Math.max(
        1,
        joystick.clientWidth / 2 -
        joystickKnob.offsetWidth / 2 - 4
    );

    if (distance > maxDistance) {
        deltaX = deltaX / distance * maxDistance;
        deltaY = deltaY / distance * maxDistance;
    }

    joystickX = deltaX / maxDistance;
    joystickY = deltaY / maxDistance;

    if (
        Math.hypot(joystickX, joystickY)
        < joystickDeadZone
    ) {
        joystickX = 0;
        joystickY = 0;

        deltaX = 0;
        deltaY = 0;
    }

    joystickKnob.style.transform =
        `translate(-50%, -50%)
         translate(${deltaX}px, ${deltaY}px)`;
}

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

joystick.addEventListener("pointerdown", function (event) {
    if (
        !gameStarted ||
        profileOpen ||
        dialogueOpen ||
        transitioning ||
        joystickPointerId !== null
    ) {
        return;
    }

    if (
        event.pointerType === "mouse" &&
        event.button !== 0
    ) {
        return;
    }

    event.preventDefault();

    joystickPointerId = event.pointerId;

    joystick.setPointerCapture(event.pointerId);

    updateJoystick(event);
});

joystick.addEventListener("pointermove", function (event) {
    if (
        joystickPointerId !== event.pointerId ||
        profileOpen ||
        dialogueOpen ||
        transitioning
    ) {
        return;
    }

    event.preventDefault();

    updateJoystick(event);
});

function stopJoystick(event) {
    if (joystickPointerId === event.pointerId) {
        resetJoystick();
    }
}

joystick.addEventListener("pointerup", stopJoystick);
joystick.addEventListener("pointercancel", stopJoystick);
joystick.addEventListener("lostpointercapture", stopJoystick);

// ========================
// BOUTON TACTILE
// ========================

interactButton.addEventListener("click", function () {
    interact();
});

function getDialogueAction() {
    if (
        activeQuest &&
        activeQuest.id === "mystere" &&
        !lockedDialogue
    ) {
        if (dialoguePage === 0) {
            return "DÉBLOQUER";
        }

        return "CONTINUER";
    }

    if (dialoguePage < currentDialogues.length - 1) {
        return "SUIVANT";
    }

    return "FERMER";
}

function updateTouchButton() {
    const interactionAvailable =
        gameStarted &&
        !profileOpen &&
        !transitioning &&
        (dialogueOpen || nearQuest !== null);

    interactButton.classList.toggle(
        "available",
        interactionAvailable
    );

    interactButton.disabled = transitioning;

    if (dialogueOpen && activeQuest) {
        const action = getDialogueAction();

        touchActionLabel.textContent = action;

        interactButton.setAttribute(
            "aria-label",
            action
        );
    } else {
        touchActionLabel.textContent = "INTERAGIR";

        interactButton.setAttribute(
            "aria-label",
            "Interagir"
        );
    }
}

// ==================================
// CHAPITRE 1 — QUÊTES ÎLE-DE-FRANCE
// ==================================

const parisQuests = [

    // 1. LYCÉE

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

    // 2. CERGY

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

    // 3. CENTRE DE LOISIRS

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

    // 4. GOLF BLUEGREEN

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

    // 5. MONTPELLIER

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

    // 6. XPERTECH

    {
        id: "xpertech",
        name: "XperTech",
        visited: false,

        collision: {
            left: 610,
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

// ================================
// CHAPITRE 2 — QUÊTES CÔTE D'AZUR
// ================================

const niceQuests = [

    // ======================
    // 1. AÉROPORT
    // ======================

    {
        id: "aeroport",
        name: "Aéroport Nice Côte d'Azur",
        visited: false,

        collision: {
            left: 95,
            right: 425,
            top: 145,
            bottom: 345
        },

        interaction: {
            left: 200,
            right: 340,
            top: 340,
            bottom: 405
        },

        target: {
            x: 270,
            y: 365
        },

        dialogues: [
            "<strong>SEPTEMBRE 2026</strong><br><br>" +
            "Bienvenue sur la Côte d'Azur !<br><br>" +
            "Une nouvelle région, une nouvelle école, " +
            "une nouvelle aventure.<br><br>" +
            "Direction mon nouveau chez-moi !"
        ]
    },

    // ======================
    // 2. MAISON — ANTIBES
    // ======================

    {
        id: "maison",
        name: "Maison — Antibes",
        visited: false,

        collision: {
            left: 695,
            right: 1040,
            top: 155,
            bottom: 375
        },

        interaction: {
            left: 780,
            right: 950,
            top: 370,
            bottom: 420
        },

        target: {
            x: 865,
            y: 400
        },

        dialogues: [
            "<strong>ANTIBES — SEPTEMBRE 2026</strong><br><br>" +
            "Me voilà installée dans ma nouvelle région !<br><br>" +
            "Un nouveau départ sur la Côte d'Azur, " +
            "pour poursuivre mes études en informatique.<br><br>" +
            "Prochaine destination : EPITECH !"
        ]
    },

    // ======================
    // 3. EPITECH — NICE
    // ======================

    {
        id: "epitech",
        name: "EPITECH Nice",
        visited: false,

        collision: {
            left: 100,
            right: 430,
            top: 525,
            bottom: 735
        },

        interaction: {
            left: 180,
            right: 360,
            top: 730,
            bottom: 790
        },

        target: {
            x: 270,
            y: 765
        },

        dialogues: [

            // PAGE 1 — FORMATION

            "<strong>EPITECH NICE — SEPTEMBRE 2026</strong><br><br>" +
            "Intégration du programme Pré-MSc en informatique.<br><br>" +
            "Développement de compétences techniques à travers " +
            "une pédagogie immersive, basée sur la pratique, " +
            "l'autonomie et la réalisation de projets.",

            // PAGE 2 — PROGRAMMATION

            "<strong>COMPÉTENCES — PROGRAMMATION</strong><br><br>" +
            "• Python : algorithmique et développement de jeux<br>" +
            "• Java : programmation orientée objet<br>" +
            "• JavaScript : développement interactif<br>" +
            "• C# : développement sous Unity<br>" +
            "• Bash : scripting et automatisation",

            // PAGE 3 — DÉVELOPPEMENT WEB

            "<strong>COMPÉTENCES — DÉVELOPPEMENT WEB</strong><br><br>" +
            "• HTML / CSS : interfaces responsive<br>" +
            "• JavaScript : interactions et fonctionnalités<br>" +
            "• PHP / SQL : gestion de bases de données<br>" +
            "• Node.js / EJS : développement d'applications web<br>" +
            "• API REST : communication client-serveur",

            // PAGE 4 — ADMINISTRATION SYSTÈME

            "<strong>COMPÉTENCES — SYSTÈMES ET RÉSEAUX</strong><br><br>" +
            "• Linux / Debian : administration système<br>" +
            "• VirtualBox : virtualisation<br>" +
            "• DHCP / DNS : configuration de services réseau<br>" +
            "• Routage et pare-feu avec nftables<br>" +
            "• Docker : conteneurisation<br>" +
            "• Git / GitHub : gestion de versions",

            // PAGE 5 — PROJETS

            "<strong>QUELQUES PROJETS INFORMATIQUES</strong><br><br>" +
            "• Digital Resume : CV interactif sous forme de RPG<br>" +
            "• Chronosphère : jeu vidéo 3D sous Unity<br>" +
            "• Job Board : plateforme de recrutement full-stack<br>" +
            "• FootStep : projet web",

            // PAGE 6 — OBJECTIF

            "<strong>OBJECTIF PROFESSIONNEL</strong><br><br>" +
            "Poursuivre mon parcours en MSc à EPITECH " +
            "et développer mes compétences en entreprise.<br><br>" +
            "Recherche d'une alternance en informatique " +
            "à partir de janvier 2027.<br><br>" +
            "Mais avant de poursuivre cette aventure, " +
            "direction la plage !"
        ]
    },

    // ======================
    // 4. PLAGE — LOISIRS
    // ======================

    {
        id: "plage",
        name: "Plage",
        visited: false,

        collision: null,

        interaction: {
            left: 450,
            right: 750,
            top: 1000,
            bottom: 1130
        },

        target: {
            x: 600,
            y: 1065
        },

        dialogues: [

            // PAGE 1 — CENTRES D'INTÉRÊT

            "<strong>AU-DELÀ DE L'INFORMATIQUE...</strong><br><br>" +

            "<strong>Sport</strong><br>" +
            "Musculation et jiu-jitsu brésilien.<br><br>" +

            "<strong>Musique</strong><br>" +
            "Pratique de la batterie, du piano et de la guitare.<br><br>" +

            "<strong>Création</strong><br>" +
            "Dessin, développement informatique et création de jeux vidéo.<br><br>" +

            "<strong>Engagement associatif</strong><br>" +
            "Bénévolat en refuge animalier.",

            // PAGE 2 — INTRODUCTION DE LA DERNIÈRE QUÊTE

            "<strong>UN ÉTRANGE ÉTABLISSEMENT...</strong><br><br>" +
            "Tiens... Quel est ce mystérieux bâtiment ?<br><br>" +
            "Il ne ressemble à aucun des établissements " +
            "visités jusqu'à présent...<br><br>" +
            "Allons voir !"
        ]
    },

    // ==========================
    // 5. ÉTABLISSEMENT MYSTÈRE
    // ==========================

    {
        id: "mystere",
        name: "Établissement mystère",
        visited: false,

        collision: {
            left: 850,
            right: 1130,
            top: 500,
            bottom: 735
        },

        interaction: {
            left: 900,
            right: 1080,
            top: 730,
            bottom: 800
        },

        target: {
            x: 990,
            y: 765
        },

        // Conditions nécessaires au déblocage.

        requires: [
            "aeroport",
            "maison",
            "epitech",
            "plage"
        ],

        // Dialogue si le bâtiment est verrouillé.

        lockedDialogues: [
            "<strong>ÉTABLISSEMENT MYSTÈRE</strong><br><br>" +
            "Cet établissement semble verrouillé...<br><br>" +
            "Il reste encore des lieux à découvrir " +
            "avant de pouvoir y accéder."
        ],

        // Dialogues après le déblocage.

        dialogues: [

            // PAGE 1 — DÉBLOCAGE

            "<strong>ÉTABLISSEMENT MYSTÈRE</strong><br><br>" +
            "Toutes les étapes de l'aventure ont été découvertes.<br><br>" +
            "Une nouvelle destination se débloque...",

            // PAGE 2 — RÉVÉLATION FINALE

            "<strong>ET SI CE PROCHAIN ÉTABLISSEMENT ÉTAIT LE VÔTRE ?</strong><br><br>" +
            "Mon parcours ne s'arrête pas ici.<br><br>" +
            "La suite de cette aventure pourrait " +
            "s'écrire à vos côtés."
        ]
    }
];

// ========================
// COLLISIONS FIXES — PARIS
// ========================

const parisDecorCollisions = [

    {
        left: 0,
        right: 300,
        top: 0,
        bottom: 185
    },

    {
        left: 600,
        right: 900,
        top: 0,
        bottom: 105
    },

    {
        left: 0,
        right: 300,
        top: 520,
        bottom: 600
    },

    {
        left: 260,
        right: 350,
        top: 490,
        bottom: 600
    },

    {
        left: 546,
        right: 650,
        top: 500,
        bottom: 600
    },

    {
        left: 650,
        right: 900,
        top: 560,
        bottom: 600
    }
];

// ========================
// COLLISIONS FIXES — NICE
// ========================

const niceDecorCollisions = [

    // Piste de l'aéroport

    {
        left: 300,
        right: 585,
        top: 125,
        bottom: 310
    },

    // Fontaine centrale

    {
        left: 550,
        right: 635,
        top: 675,
        bottom: 740
    },

    // Mer

    {
        left: 0,
        right: 1199,
        top: 1155,
        bottom: 1312
    }
];

// ========================
// MODÈLES DES DÉCORS
// ========================

const decorModels = {
    cypres: {
        image: "images/Cypres.png"
    },

    lampadaire: {
        image: "images/Lampadaire.png"
    },

    fleurs: {
        image: "images/Fleurs.png"
    },

    buisson: {
        image: "images/Buisson.png"
    }
};

// ========================
// DÉCOR DYNAMIQUE — PARIS
// ========================

const parisDecorObjects = [

    // LAMPADAIRES

    {
        id: "lampadaire-1",
        type: "lampadaire",
        x: 370,
        y: 274,
        width: 16,
        height: 51,

        collision: {
            left: 370,
            right: 384,
            top: 313,
            bottom: 327
        }
    },

    {
        id: "lampadaire-2",
        type: "lampadaire",
        x: 502,
        y: 273,
        width: 18,
        height: 53,

        collision: {
            left: 502,
            right: 519,
            top: 316,
            bottom: 327
        }
    },

    {
        id: "lampadaire-3",
        type: "lampadaire",
        x: 371,
        y: 399,
        width: 12,
        height: 55,

        collision: {
            left: 367,
            right: 387,
            top: 443,
            bottom: 464
        }
    },

    {
        id: "lampadaire-4",
        type: "lampadaire",
        x: 497,
        y: 401,
        width: 19,
        height: 62,

        collision: {
            left: 497,
            right: 516,
            top: 441,
            bottom: 463
        }
    },

    {
        id: "lampadaire-5",
        type: "lampadaire",
        x: 359,
        y: 510,
        width: 22,
        height: 47,

        collision: {
            left: 360,
            right: 381,
            top: 548,
            bottom: 557
        }
    },

    {
        id: "lampadaire-6",
        type: "lampadaire",
        x: 509,
        y: 516,
        width: 20,
        height: 41,

        collision: {
            left: 511,
            right: 530,
            top: 549,
            bottom: 557
        }
    },

    // CYPRÈS

    {
        id: "cypres-1",
        type: "cypres",
        x: 308,
        y: 209,
        width: 31,
        height: 91,

        collision: {
            left: 309,
            right: 338,
            top: 280,
            bottom: 302
        }
    },

    {
        id: "cypres-2",
        type: "cypres",
        x: 335,
        y: 243,
        width: 24,
        height: 58,

        collision: {
            left: 336,
            right: 360,
            top: 288,
            bottom: 302
        }
    },

    {
        id: "cypres-3",
        type: "cypres",
        x: 572,
        y: 239,
        width: 35,
        height: 83,

        collision: {
            left: 573,
            right: 607,
            top: 305,
            bottom: 323
        }
    },

    {
        id: "cypres-4",
        type: "cypres",
        x: 351,
        y: 450,
        width: 28,
        height: 73,

        collision: {
            left: 352,
            right: 378,
            top: 500,
            bottom: 523
        }
    },

    {
        id: "cypres-5",
        type: "cypres",
        x: 512,
        y: 443,
        width: 33,
        height: 89,

        collision: {
            left: 513,
            right: 545,
            top: 502,
            bottom: 532
        }
    },

    // FLEURS

    {
        id: "fleurs-1",
        type: "fleurs",
        x: 308,
        y: 287,
        width: 65,
        height: 37,

        collision: {
            left: 308,
            right: 373,
            top: 310,
            bottom: 324
        }
    },

    {
        id: "fleurs-2",
        type: "fleurs",
        x: 515,
        y: 290,
        width: 33,
        height: 28,

        collision: {
            left: 517,
            right: 548,
            top: 305,
            bottom: 319
        }
    },

    {
        id: "fleurs-3",
        type: "fleurs",
        x: 308,
        y: 380,
        width: 63,
        height: 43,

        collision: {
            left: 310,
            right: 372,
            top: 399,
            bottom: 423
        }
    },

    {
        id: "fleurs-4",
        type: "fleurs",
        x: 508,
        y: 384,
        width: 58,
        height: 41,

        collision: {
            left: 508,
            right: 565,
            top: 408,
            bottom: 425
        }
    },

    {
        id: "fleurs-5",
        type: "fleurs",
        x: 550,
        y: 411,
        width: 36,
        height: 27,

        collision: {
            left: 552,
            right: 584,
            top: 425,
            bottom: 438
        }
    },

    // BUISSONS

    {
        id: "buisson-1",
        type: "buisson",
        x: 351,
        y: 208,
        width: 45,
        height: 40,

        collision: {
            left: 351,
            right: 394,
            top: 233,
            bottom: 249
        }
    },

    {
        id: "buisson-2",
        type: "buisson",
        x: 481,
        y: 218,
        width: 35,
        height: 31,

        collision: {
            left: 483,
            right: 516,
            top: 236,
            bottom: 250
        }
    },

    {
        id: "buisson-3",
        type: "buisson",
        x: 540,
        y: 277,
        width: 34,
        height: 41,

        collision: {
            left: 540,
            right: 574,
            top: 301,
            bottom: 319
        }
    },

    {
        id: "buisson-4",
        type: "buisson",
        x: 596,
        y: 398,
        width: 50,
        height: 32,

        collision: {
            left: 596,
            right: 646,
            top: 413,
            bottom: 430
        }
    }
];

// ========================
// DÉCOR DYNAMIQUE — NICE
// ========================

const niceDecorObjects = [];

let activeDecorObjects = [];

// ========================
// CHARGEMENT DU DÉCOR
// ========================

function loadDecorObjects() {
    map.querySelectorAll(".decor-object")
        .forEach(element => element.remove());

    const objects = currentMap === "paris"
        ? parisDecorObjects
        : niceDecorObjects;

    activeDecorObjects = [];

    objects.forEach(function (config) {
        const model = decorModels[config.type];

        if (!model) {
            console.warn(
                "Type de décor inconnu :",
                config.type
            );

            return;
        }

        const object = {
            ...model,
            ...config
        };

        object.collision = config.collision;

        const element = document.createElement("img");

        element.alt = "";
        element.id = object.id;
        element.draggable = false;

        element.classList.add("decor-object");

        element.style.position = "absolute";
        element.style.left = object.x + "px";
        element.style.top = object.y + "px";
        element.style.width = object.width + "px";
        element.style.height = object.height + "px";

        element.style.objectFit = "fill";
        element.style.imageRendering = "pixelated";
        element.style.pointerEvents = "none";
        element.style.userSelect = "none";
        element.style.zIndex = "1";

        object.element = element;

        activeDecorObjects.push(object);

        map.appendChild(element);

        element.addEventListener("error", function () {
            console.warn(
                "Image de décor introuvable :",
                object.image
            );

            element.remove();
        });

        element.src = object.image;
    });

    updateDecorDepth();
}

// ========================
// PROFONDEUR DYNAMIQUE
// ========================

function updateDecorDepth() {
    const playerFeet = playerY + playerHeight;

    player.style.zIndex =
        String(Math.round(playerFeet * 2) + 2);

    activeDecorObjects.forEach(function (object) {
        const objectBase = object.collision
            ? object.collision.bottom
            : object.y + object.height;

        object.element.style.zIndex =
            String(Math.round(objectBase * 2) + 1);
    });

    questArrow.style.zIndex = "10000";
}

// ========================
// QUÊTES ET COLLISIONS ACTIVES
// ========================

let quests = parisQuests;
let decorCollisions = parisDecorCollisions;
let allCollisions = [];

function updateMapCollisions() {
    allCollisions = [
        ...quests
            .map(quest => quest.collision)
            .filter(Boolean),

        ...decorCollisions,

        ...activeDecorObjects
            .map(object => object.collision)
            .filter(Boolean)
    ];
}

updateMapCollisions();

// ========================
// COLLISIONS DU PERSONNAGE
// ========================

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
        return touchesCollision(
            nextX,
            nextY,
            collision
        );
    });
}

// ========================
// DÉTECTION DES INTERACTIONS
// ========================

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

    if (nearbyQuests.includes(currentQuest)) {
        nearQuest = currentQuest;
    } else {
        nearQuest = nearbyQuests[0] || null;
    }

    if (
        nearQuest &&
        !dialogueOpen &&
        !profileOpen &&
        !transitioning
    ) {
        interactionMessage.style.display = "block";
    } else {
        interactionMessage.style.display = "none";
    }

    updateTouchButton();
}

// ========================
// VÉRIFICATION DU DÉBLOCAGE
// ========================

function isQuestUnlocked(quest) {

    // Les quêtes classiques sont toujours accessibles.

    if (!quest.requires) {
        return true;
    }

    // Vérifie chaque quête nécessaire.

    return quest.requires.every(function (requiredId) {
        const requiredQuest = quests.find(function (item) {
            return item.id === requiredId;
        });

        return requiredQuest && requiredQuest.visited;
    });
}

// ========================
// OBJECTIF CHRONOLOGIQUE
// ========================

function getCurrentQuest() {
    return quests.find(function (quest) {
        return !quest.visited && isQuestUnlocked(quest);
    });
}

// ========================
// FLÈCHE DE GUIDAGE
// ========================

function updateQuestArrow() {
    const currentQuest = getCurrentQuest();

    if (
        !gameStarted ||
        !currentQuest ||
        dialogueOpen ||
        profileOpen ||
        transitioning ||
        gameCompleted ||
        touchesInteraction(currentQuest.interaction)
    ) {
        questArrow.style.display = "none";
        return;
    }

    const centerX = playerX + playerWidth / 2;
    const centerY = playerY + playerHeight / 2;

    const dx = currentQuest.target.x - centerX;
    const dy = currentQuest.target.y - centerY;

    const angle = Math.atan2(dy, dx);

    const arrowX =
        centerX + Math.cos(angle) * arrowDistance;

    const arrowY =
        centerY + Math.sin(angle) * arrowDistance;

    questArrow.style.left = (arrowX - 16) + "px";
    questArrow.style.top = (arrowY - 16) + "px";

    const rotation = angle * 180 / Math.PI - 90;

    questArrow.style.transform =
        `rotate(${rotation}deg)`;

    questArrow.style.display = "block";
}

// ========================
// OUVERTURE DU DIALOGUE
// ========================

function openDialogue(quest) {
    activeQuest = quest;
    dialoguePage = 0;
    dialogueOpen = true;

    // Vérifie si la quête est verrouillée.

    lockedDialogue = !isQuestUnlocked(quest);

    if (lockedDialogue) {
        currentDialogues = quest.lockedDialogues;
    } else {
        currentDialogues = quest.dialogues;
    }

    clearKeys();
    animatePlayer(false);

    gameScreen.classList.add("dialogue-open");

    dialogueBox.style.display = "block";
    interactionMessage.style.display = "none";
    questArrow.style.display = "none";

    displayDialoguePage();
}

// ========================
// AFFICHAGE DU DIALOGUE
// ========================

function displayDialoguePage() {
    let content = currentDialogues[dialoguePage];

    const action = getDialogueAction();

    content +=
        "<br><br><em>E — " +
        action.charAt(0) +
        action.slice(1).toLowerCase() +
        "</em>";

    dialogueText.innerHTML = content;
    dialogueBox.scrollTop = 0;

    updateTouchButton();
}

// ========================
// FERMETURE DU DIALOGUE
// ========================

function closeDialogue(validateQuest = false) {

    let finalQuestCompleted = false;

    if (
        activeQuest &&
        validateQuest &&
        !lockedDialogue &&
        isQuestUnlocked(activeQuest)
    ) {
        activeQuest.visited = true;

        console.log(
            "Établissement découvert :",
            activeQuest.name
        );

        if (activeQuest.id === "mystere") {
            finalQuestCompleted = true;
        }
    }

    dialogueBox.style.display = "none";

    dialogueOpen = false;
    activeQuest = null;
    dialoguePage = 0;

    currentDialogues = [];
    lockedDialogue = false;

    gameScreen.classList.remove("dialogue-open");

    updateInteractions();
    updateQuestArrow();

    if (finalQuestCompleted) {
        showEndingScreen();
        return;
    }

    if (validateQuest) {
        checkChapterCompletion();
    }
}

// ========================
// INTERACTION
// ========================

function interact() {
    if (
        !gameStarted ||
        profileOpen ||
        transitioning
    ) {
        return;
    }

    if (dialogueOpen) {
        if (dialoguePage < currentDialogues.length - 1) {
            dialoguePage++;
            displayDialoguePage();
        } else {
            closeDialogue(!lockedDialogue);
        }

        return;
    }

    if (nearQuest) {
        openDialogue(nearQuest);
    }
}

// ========================
// FIN DU PREMIER CHAPITRE
// ========================

function checkChapterCompletion() {
    if (
        currentMap !== "paris" ||
        transitioning
    ) {
        return;
    }

    const allVisited = parisQuests.every(function (quest) {
        return quest.visited;
    });

    if (allVisited) {
        startFlightTransition();
    }
}

// ========================
// FIN DE L'AVENTURE
// ========================

async function showEndingScreen() {

    if (
        gameCompleted ||
        transitioning ||
        !gameStarted
    ) {
        return;
    }

    gameCompleted = true;
    transitioning = true;

    clearKeys();
    animatePlayer(false);

    questArrow.style.display = "none";
    interactionMessage.style.display = "none";

    gameScreen.classList.add("transitioning");

    const reducedMotion = window.matchMedia(
        "(prefers-reduced-motion: reduce)"
    ).matches;

    // Préchargement des sprites.

    const loadedFrames = await rotationReady;

    // ÉTAPE 1 — Transition lumineuse.

    endingFlash.hidden = false;
    endingFlash.classList.add("active");

    await endingWait(reducedMotion ? 0 : 800);

    // ÉTAPE 2 — Apparition du nouvel écran.

    gameScreen.style.display = "none";

    endingScreen.hidden = false;
    endingScreen.classList.add("active");

    endingPlayer.src = "images/1.png";

    createEndingParticles();

    await endingWait(reducedMotion ? 0 : 800);

    endingFlash.classList.remove("active");
    endingFlash.hidden = true;

    // ÉTAPE 3 — Apparition du personnage.

    endingScreen.classList.add("character-visible");

    await endingWait(reducedMotion ? 0 : 900);

    // ÉTAPE 4 — Rotation complète.

    if (loadedFrames && !reducedMotion) {
        await playEndingRotation();
    }

    await endingWait(reducedMotion ? 0 : 250);

    // ÉTAPE 5 — Animation de victoire.

    endingScreen.classList.add("victory");

    await endingWait(reducedMotion ? 0 : 850);

    // ÉTAPE 6 — Apparition du titre.

    endingScreen.classList.add("title-visible");

    await endingWait(reducedMotion ? 0 : 1200);

    // ÉTAPE 7 — Apparition du menu.

    endingMenu.hidden = false;

    endingScreen.classList.add("menu-visible");

    await endingWait(reducedMotion ? 0 : 600);

    selectEndingOption(0);

    gameStarted = false;
    transitioning = false;

    console.log("AVENTURE TERMINÉE !");
}

// ========================
// PRÉCHARGEMENT DES IMAGES
// ========================

function preloadImage(source) {
    return new Promise(function (resolve, reject) {
        const image = new Image();

        image.onload = function () {
            resolve(image);
        };

        image.onerror = function () {
            reject(
                new Error("Image introuvable : " + source)
            );
        };

        image.src = source;
    });
}

// Préchargement du décor.

Object.values(decorModels).forEach(function (model) {
    preloadImage(model.image).catch(function (error) {
        console.warn(error.message);
    });
});

// Préchargement de Nice.

const niceMapReady = preloadImage(maps.nice.image)
    .then(function (image) {
        return image;
    })
    .catch(function (error) {
        console.warn(error.message);
        return null;
    });

// ========================
// CHANGEMENT DE CARTE
// ========================

function loadMap(mapName) {
    const mapConfig = maps[mapName];

    if (!mapConfig) {
        console.error("Carte inconnue :", mapName);
        return;
    }

    currentMap = mapName;

    mapWidth = mapConfig.width;
    mapHeight = mapConfig.height;

    map.style.backgroundImage =
        `url("${mapConfig.image}")`;

    map.style.width = mapWidth + "px";
    map.style.height = mapHeight + "px";

    map.style.backgroundSize =
        `${mapWidth}px ${mapHeight}px`;

    // Sélection des quêtes et collisions.

    if (currentMap === "paris") {
        quests = parisQuests;
        decorCollisions = parisDecorCollisions;
    } else if (currentMap === "nice") {
        quests = niceQuests;
        decorCollisions = niceDecorCollisions;
    }

    // Réinitialisation des interactions.

    dialogueOpen = false;
    activeQuest = null;
    dialoguePage = 0;
    nearQuest = null;

    currentDialogues = [];
    lockedDialogue = false;

    dialogueBox.style.display = "none";
    interactionMessage.style.display = "none";
    questArrow.style.display = "none";

    gameScreen.classList.remove("dialogue-open");

    // Position du personnage.

    playerX = mapConfig.spawnX;
    playerY = mapConfig.spawnY;

    direction = mapConfig.direction;
    currentFrame = 0;

    player.style.left = playerX + "px";
    player.style.top = playerY + "px";

    playerImage.src = sprites[direction][0];

    // Décor et collisions.

    loadDecorObjects();
    updateMapCollisions();
    updateDecorDepth();

    cameraX = 0;
    cameraY = 0;

    clearKeys();
    resizeGame();
    afficherCollisionsDebug();
    updateInteractions();
    updateQuestArrow();

    console.log("Carte actuelle :", currentMap);

    console.log(
        "Éléments dynamiques :",
        activeDecorObjects.length
    );
}

// ========================
// TRANSITION EN AVION
// ========================

async function startFlightTransition() {
    if (
        !gameStarted ||
        transitioning ||
        currentMap !== "paris" ||
        profileOpen
    ) {
        return;
    }

    transitioning = true;

    clearKeys();
    animatePlayer(false);
    updateTouchButton();

    questArrow.style.display = "none";
    interactionMessage.style.display = "none";

    gameScreen.classList.add("transitioning");

    try {
        const loadedImage = await niceMapReady;

        if (!loadedImage) {
            await preloadImage(maps.nice.image);
        }
    } catch (error) {
        console.error(error);

        transitioning = false;

        gameScreen.classList.remove("transitioning");

        updateInteractions();
        updateQuestArrow();

        alert(
            "Impossible de charger la carte de Nice. " +
            "Vérifie le fichier images/carte_nice.png."
        );

        return;
    }

    // Affichage de l'animation.

    flightScreen.classList.add("active");

    flightScreen.setAttribute(
        "aria-hidden",
        "false"
    );

    const reducedMotion = window.matchMedia(
        "(prefers-reduced-motion: reduce)"
    ).matches;

    const flightDuration =
        reducedMotion ? 1500 : 6000;

    const mapChangeTime =
        reducedMotion ? 1200 : 5400;

    setTimeout(function () {
        loadMap("nice");
    }, mapChangeTime);

    setTimeout(function () {
        flightScreen.classList.remove("active");

        flightScreen.setAttribute(
            "aria-hidden",
            "true"
        );

        transitioning = false;

        gameScreen.classList.remove("transitioning");

        clearKeys();
        updateInteractions();
        updateQuestArrow();
        updateDecorDepth();
        updateCamera();

    }, flightDuration);
}

// ========================
// COMMANDES CLAVIER
// ========================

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
    if (!gameStarted || transitioning) {
        return;
    }

    const key = event.key.length === 1
        ? event.key.toLowerCase()
        : event.key;

    // F2 — Mode debug.

    if (key === "F2") {
        event.preventDefault();

        if (!event.repeat) {
            debugVisible = !debugVisible;
            afficherCollisionsDebug();
        }

        return;
    }

    // N — Tester Nice.

    if (
        key === "n" &&
        DEBUG_TRAVEL &&
        !profileOpen &&
        !dialogueOpen &&
        !event.repeat
    ) {
        if (currentMap === "paris") {
            startFlightTransition();
        }

        return;
    }

    // C — Fiche du personnage.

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

    // E — Interaction.

    if (key === "e") {
        if (!event.repeat) {
            interact();
        }

        return;
    }

    // Déplacements.

    if (movementKeys.includes(key)) {
        event.preventDefault();

        if (dialogueOpen) {

            // La dernière quête doit être validée
            // volontairement avec E.

            if (activeQuest && activeQuest.id === "mystere") {
                return;
            }

            const lastPage =
                dialoguePage ===
                currentDialogues.length - 1;

            closeDialogue(
                lastPage && !lockedDialogue
            );
        }

        if (transitioning) {
            return;
        }

        keys[key] = true;
    }
});

document.addEventListener("keyup", function (event) {
    const key = event.key.length === 1
        ? event.key.toLowerCase()
        : event.key;

    keys[key] = false;
});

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
    if (
        !moving ||
        dialogueOpen ||
        profileOpen ||
        transitioning
    ) {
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

// ========================
// LIMITES DE LA CARTE
// ========================

function clamp(value, min, max) {
    return Math.max(
        min,
        Math.min(value, max)
    );
}

// ========================
// BOUCLE PRINCIPALE DU JEU
// ========================

let lastFrameTime = null;

function movePlayer(timestamp) {
    const frameScale = lastFrameTime === null
        ? 1
        : Math.min(
            (timestamp - lastFrameTime) / 16.67,
            2
        );

    lastFrameTime = timestamp;

    if (
        !gameStarted ||
        profileOpen ||
        transitioning
    ) {
        requestAnimationFrame(movePlayer);
        return;
    }

    let dx = 0;
    let dy = 0;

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

        // Joystick.

        if (joystickX !== 0 || joystickY !== 0) {
            dx = joystickX * speed;
            dy = joystickY * speed;

            if (Math.abs(joystickX) > Math.abs(joystickY)) {
                direction = joystickX > 0
                    ? "right"
                    : "left";
            } else {
                direction = joystickY > 0
                    ? "down"
                    : "up";
            }
        }
    }

    const movementLength = Math.hypot(dx, dy);

    if (movementLength > speed) {
        dx = dx / movementLength * speed;
        dy = dy / movementLength * speed;
    }

    dx *= frameScale;
    dy *= frameScale;

    const previousX = playerX;
    const previousY = playerY;

    // Déplacement horizontal.

    const nextX = clamp(
        playerX + dx,
        0,
        mapWidth - playerWidth
    );

    if (canMove(nextX, playerY)) {
        playerX = nextX;
    }

    // Déplacement vertical.

    const nextY = clamp(
        playerY + dy,
        0,
        mapHeight - playerHeight
    );

    if (canMove(playerX, nextY)) {
        playerY = nextY;
    }

    player.style.left = playerX + "px";
    player.style.top = playerY + "px";

    const moving =
        playerX !== previousX ||
        playerY !== previousY;

    animatePlayer(moving);
    updateInteractions();
    updateQuestArrow();
    updateDecorDepth();
    updateCamera();

    requestAnimationFrame(movePlayer);
}

// ========================
// RESPONSIVE AUTOMATIQUE
// ========================

function resizeGame() {
    if (!gameStarted) {
        return;
    }

    const viewportWidth = cameraViewport.clientWidth;
    const viewportHeight = cameraViewport.clientHeight;

    if (
        viewportWidth === 0 ||
        viewportHeight === 0
    ) {
        return;
    }

    const scaleX = viewportWidth / mapWidth;
    const scaleY = viewportHeight / mapHeight;

    cameraScale = Math.max(
        1,
        Math.max(scaleX, scaleY) * cameraZoom
    );

    resetJoystick();
    updateCamera();
}

window.addEventListener("resize", resizeGame);

const touchMediaQuery =
    window.matchMedia("(any-pointer: coarse)");

touchMediaQuery.addEventListener(
    "change",
    resizeGame
);

// ========================
// MODE DEBUG
// ========================

let debugVisible = DEBUG_COLLISIONS;

function afficherZoneDebug(zone, couleur, nom) {
    if (!zone) {
        return;
    }

    const rectangle = document.createElement("div");

    rectangle.classList.add("debug-zone");

    rectangle.style.position = "absolute";
    rectangle.style.boxSizing = "border-box";

    rectangle.style.left = zone.left + "px";
    rectangle.style.top = zone.top + "px";

    rectangle.style.width =
        (zone.right - zone.left) + "px";

    rectangle.style.height =
        (zone.bottom - zone.top) + "px";

    rectangle.style.backgroundColor = couleur;
    rectangle.style.border = "2px solid white";
    rectangle.style.zIndex = "20000";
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

// ========================
// AFFICHAGE DES COLLISIONS
// ========================

function afficherCollisionsDebug() {
    map.querySelectorAll(".debug-zone")
        .forEach(function (zone) {
            zone.remove();
        });

    if (!debugVisible) {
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

    activeDecorObjects.forEach(function (object) {
        afficherZoneDebug(
            object.collision,
            "rgba(255, 165, 0, 0.65)",
            ""
        );
    });
}

// ========================
// OUTIL DE DESSIN DEBUG
// ========================

if (DEBUG_COLLISIONS) {
    let dessinCollision = false;

    let debutX = 0;
    let debutY = 0;

    let rectangleTemporaire = null;
    let carteDessin = null;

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

    // Début du dessin.

    map.addEventListener("mousedown", function (event) {
        if (
            !debugVisible ||
            !gameStarted ||
            transitioning ||
            profileOpen ||
            dialogueOpen ||
            event.button !== 0
        ) {
            return;
        }

        event.preventDefault();

        const position = getMapCoordinates(event);

        debutX = position.x;
        debutY = position.y;

        dessinCollision = true;
        carteDessin = currentMap;

        rectangleTemporaire =
            document.createElement("div");

        rectangleTemporaire.classList.add("debug-zone");

        rectangleTemporaire.style.position = "absolute";
        rectangleTemporaire.style.boxSizing = "border-box";

        rectangleTemporaire.style.left = debutX + "px";
        rectangleTemporaire.style.top = debutY + "px";

        rectangleTemporaire.style.backgroundColor =
            "rgba(0, 100, 255, 0.35)";

        rectangleTemporaire.style.border =
            "2px solid blue";

        rectangleTemporaire.style.zIndex = "30000";
        rectangleTemporaire.style.pointerEvents = "none";

        map.appendChild(rectangleTemporaire);
    });

    // Redimensionnement du rectangle.

    window.addEventListener("mousemove", function (event) {
        if (
            !dessinCollision ||
            !rectangleTemporaire ||
            transitioning ||
            currentMap !== carteDessin
        ) {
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

    // Fin du dessin.

    window.addEventListener("mouseup", function (event) {
        if (!dessinCollision) {
            return;
        }

        dessinCollision = false;

        if (
            transitioning ||
            currentMap !== carteDessin ||
            !debugVisible
        ) {
            rectangleTemporaire?.remove();
            rectangleTemporaire = null;
            return;
        }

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

        if (
            right - left < 2 ||
            bottom - top < 2
        ) {
            rectangleTemporaire?.remove();
            rectangleTemporaire = null;
            return;
        }

        console.log(`

CARTE : ${currentMap}

COLLISION :

{
    left: ${left},
    right: ${right},
    top: ${top},
    bottom: ${bottom}
},

        `);

        console.log(`

POSITION DU DÉCOR :

{
    x: ${left},
    y: ${top},
    width: ${right - left},
    height: ${bottom - top}
},

        `);

        rectangleTemporaire = null;
    });
}

// ========================
// ÉCRAN DE DÉMARRAGE
// ========================

startButton.addEventListener("click", function () {
    startScreen.style.display = "none";
    gameScreen.style.display = "flex";

    gameStarted = true;
    gameCompleted = false;

    loadMap("paris");
});

// ========================
// LANCEMENT DU JEU
// ========================

requestAnimationFrame(movePlayer);

// =====================================
// CINÉMATIQUE FINALE — ÉLÉMENTS HTML
// =====================================

const endingScreen =
    document.getElementById("ending-screen");

const endingFlash =
    document.getElementById("ending-flash");

const endingPlayer =
    document.getElementById("ending-player");

const endingParticles =
    document.getElementById("ending-particles");

const endingMenu =
    document.getElementById("ending-menu");

const endingContactButton =
    document.getElementById("ending-contact-button");

const endingProjectsButton =
    document.getElementById("ending-projects-button");

const endingLinkedinButton =
    document.getElementById("ending-linkedin-button");

const endingCvButton =
    document.getElementById("ending-cv-button");

const endingReplayButton =
    document.getElementById("ending-replay-button");


// ========================
// FENÊTRES DU MENU FINAL
// ========================

const contactModal =
    document.getElementById("contact-modal");

const projectsModal =
    document.getElementById("projects-modal");

const closeContactButton =
    document.getElementById("close-contact");

const closeProjectsButton =
    document.getElementById("close-projects");

const contactForm =
    document.getElementById("contact-form");

const contactStatus =
    document.getElementById("contact-status");


// ========================
// SPRITES DE ROTATION
// ========================

const rotationFrames = Array.from(
    { length: 11 },
    (_, i) => `images/${i + 1}.png`
);

const rotationSpeed = 100;


// ========================
// PRÉCHARGEMENT DES SPRITES
// ========================

const rotationReady = Promise.all(
    rotationFrames.map(source => preloadImage(source))
).catch(function (error) {

    console.error(
        "Erreur de chargement des sprites :",
        error
    );

    return null;
});


// ========================
// FONCTION D'ATTENTE
// ========================

function endingWait(duration) {

    return new Promise(function (resolve) {

        setTimeout(resolve, duration);

    });
}


// ========================
// ROTATION DU PERSONNAGE
// ========================

async function playEndingRotation() {

    for (let i = 0; i < rotationFrames.length; i++) {

        endingPlayer.src = rotationFrames[i];

        await endingWait(rotationSpeed);

    }

    // Retour à la position de face.

    endingPlayer.src = rotationFrames[0];
}


// ========================
// COULEURS DES CONFETTIS
// ========================

const endingParticleColors = [

    "#fff081",
    "#ff83ac",
    "#83def3",
    "#ffffff",
    "#ffae6b",
    "#c3a6ff",
    "#ffdc57"

];


// ========================
// CRÉATION DES PARTICULES
// ========================

function createEndingParticles() {

    endingParticles.innerHTML = "";

    const reducedMotion = window.matchMedia(
        "(prefers-reduced-motion: reduce)"
    ).matches;

    if (reducedMotion) {
        return;
    }

    // CONFETTIS PIXELISÉS

    for (let i = 0; i < 65; i++) {

        const particle =
            document.createElement("div");

        particle.classList.add("ending-particle");

        const color = endingParticleColors[
            Math.floor(
                Math.random() *
                endingParticleColors.length
            )
        ];

        const size =
            Math.floor(Math.random() * 7) + 4;

        const duration =
            3 + Math.random() * 5;

        const delay =
            Math.random() * -8;

        const drift =
            Math.random() * 180 - 90;

        particle.style.left =
            Math.random() * 100 + "%";

        particle.style.setProperty(
            "--particle-color",
            color
        );

        particle.style.setProperty(
            "--particle-size",
            size + "px"
        );

        particle.style.setProperty(
            "--particle-duration",
            duration + "s"
        );

        particle.style.setProperty(
            "--particle-delay",
            delay + "s"
        );

        particle.style.setProperty(
            "--particle-drift",
            drift + "px"
        );

        endingParticles.appendChild(particle);
    }


    // ÉTOILES PIXELISÉES

    for (let i = 0; i < 28; i++) {

        const star =
            document.createElement("div");

        star.classList.add("ending-star");

        const size =
            Math.floor(Math.random() * 16) + 8;

        star.style.left =
            Math.random() * 100 + "%";

        star.style.top =
            Math.random() * 100 + "%";

        star.style.setProperty(
            "--star-size",
            size + "px"
        );

        star.style.setProperty(
            "--star-delay",
            Math.random() * -3 + "s"
        );

        endingParticles.appendChild(star);
    }
}


// ========================
// MENU FINAL INTERACTIF
// ========================

let selectedEndingOption = 0;


// Récupère uniquement les boutons disponibles.

function getEndingOptions() {

    return Array.from(

        endingMenu.querySelectorAll(
            ".ending-menu-button:not(:disabled)"
        )

    );
}


// Sélection d'une option.

function selectEndingOption(index) {

    const options = getEndingOptions();

    if (options.length === 0) {
        return;
    }

    selectedEndingOption =

        (index + options.length) %

        options.length;

    endingMenu.querySelectorAll(
        ".ending-menu-button"
    ).forEach(function (button) {

        button.classList.remove("selected");

    });

    const selectedButton =
        options[selectedEndingOption];

    selectedButton.classList.add("selected");

    selectedButton.focus({
        preventScroll: true
    });

    selectedButton.scrollIntoView({
        block: "nearest",
        inline: "nearest"
    });
}


// ========================
// NAVIGATION À LA SOURIS
// ========================

endingMenu.querySelectorAll(
    ".ending-menu-button"
).forEach(function (button) {

    button.addEventListener(
        "mouseenter",
        function () {

            if (button.disabled || transitioning) {
                return;
            }

            const options = getEndingOptions();

            const index = options.indexOf(button);

            if (index !== -1) {

                selectEndingOption(index);

            }
        }
    );

    button.addEventListener(
        "focus",
        function () {

            const options = getEndingOptions();

            const index = options.indexOf(button);

            if (index !== -1) {

                selectedEndingOption = index;

                endingMenu.querySelectorAll(
                    ".ending-menu-button"
                ).forEach(function (item) {

                    item.classList.toggle(
                        "selected",
                        item === button
                    );

                });
            }
        }
    );
});


// ========================
// NAVIGATION AU CLAVIER
// ========================

document.addEventListener(
    "keydown",
    function (event) {

        if (
            endingScreen.hidden ||
            endingMenu.hidden ||
            transitioning ||
            contactModal.open ||
            projectsModal.open
        ) {
            return;
        }

        const key = event.key.toLowerCase();

        // Sélection vers le bas.

        if (
            key === "arrowdown" ||
            key === "s"
        ) {

            event.preventDefault();

            selectEndingOption(
                selectedEndingOption + 1
            );
        }

        // Sélection vers le haut.

        if (
            key === "arrowup" ||
            key === "z"
        ) {

            event.preventDefault();

            selectEndingOption(
                selectedEndingOption - 1
            );
        }

        // Validation.

        if (
            key === "e" ||
            key === "enter"
        ) {

            event.preventDefault();

            if (event.repeat) {
                return;
            }

            const options = getEndingOptions();

            const selectedButton =
                options[selectedEndingOption];

            if (selectedButton) {

                selectedButton.click();

            }
        }
    }
);


// ========================
// BOUTON ME CONTACTER
// ========================

endingContactButton.addEventListener(
    "click",
    function () {

        if (transitioning) {
            return;
        }

        contactModal.showModal();

    }
);


// Fermeture du formulaire.

closeContactButton.addEventListener(
    "click",
    function () {

        contactModal.close();

    }
);


contactModal.addEventListener(
    "close",
    function () {

        selectEndingOption(
            getEndingOptions().indexOf(
                endingContactButton
            )
        );

    }
);


// ========================
// CONFIGURATION EMAILJS
// ========================

const EMAILJS_PUBLIC_KEY = "55bKYBqs6xCJDVbml";

const EMAILJS_SERVICE_ID = "service_digitalresume";

const EMAILJS_TEMPLATE_ID = "template_1awd2yj";


// ========================
// FORMULAIRE DE CONTACT
// ========================

const contactSubmitButton =
    document.getElementById("contact-submit");

let contactSending = false;

contactForm.addEventListener(
    "submit",
    async function (event) {

        event.preventDefault();

        if (contactSending) {
            return;
        }

        contactSending = true;

        contactSubmitButton.disabled = true;

        contactSubmitButton.textContent =
            "ENVOI EN COURS...";

        contactStatus.style.color = "#304b66";

        contactStatus.textContent =
            "Transmission de votre message...";

        try {

            // Envoi du formulaire via EmailJS.

            await emailjs.sendForm(
                EMAILJS_SERVICE_ID,
                EMAILJS_TEMPLATE_ID,
                contactForm,
                {
                    publicKey: EMAILJS_PUBLIC_KEY
                }
            );

            // Confirmation de l'envoi.

            contactStatus.style.color = "#278447";

            contactStatus.textContent =
                "MESSAGE ENVOYÉ ! " +
                "L'aventure ne fait que commencer...";

            contactForm.reset();

            console.log("Message envoyé avec succès.");

        } catch (error) {

            // Gestion des erreurs.

            contactStatus.style.color = "#b83232";

            contactStatus.textContent =
                "Le message n'a pas pu être envoyé. " +
                "Veuillez réessayer.";

            console.error(
                "Erreur EmailJS :",
                error
            );

        } finally {

            contactSending = false;

            contactSubmitButton.disabled = false;

            contactSubmitButton.innerHTML =
                '<span class="menu-cursor">▶</span> ' +
                'ENVOYER LE MESSAGE';

        }
    }
);


// ========================
// BOUTON MES PROJETS
// ========================

endingProjectsButton.addEventListener(
    "click",
    function () {

        if (transitioning) {
            return;
        }

        projectsModal.showModal();

    }
);


// Fermeture du journal des projets.

closeProjectsButton.addEventListener(
    "click",
    function () {

        projectsModal.close();

    }
);


projectsModal.addEventListener(
    "close",
    function () {

        selectEndingOption(
            getEndingOptions().indexOf(
                endingProjectsButton
            )
        );

    }
);


// ========================
// LIENS EXTERNES
// ========================

// À compléter avec tes véritables liens.

const portfolioLinks = {

    github: "https://github.com/Phil2778",

    linkedin: "https://www.linkedin.com/in/philipine-langarel-2a9032252/",

    cv: "documents/CV%20Philipine.pdf",

    projects: {

        "digital-resume": "",

        "chronosphere": "",

        "job-board": "",

        "footstep": ""

    }

};


// ========================
// OUVERTURE DES LIENS
// ========================

function configureExternalLink(button, url) {

    if (!url) {

        button.disabled = true;

        return;
    }

    button.disabled = false;

    button.addEventListener(
        "click",
        function () {

            window.open(
                url,
                "_blank",
                "noopener,noreferrer"
            );

        }
    );
}


// LinkedIn.

configureExternalLink(

    endingLinkedinButton,

    portfolioLinks.linkedin

);

// GitHub.

const endingGithubButton =
    document.getElementById("ending-github-button");

configureExternalLink(

    endingGithubButton,

    portfolioLinks.github

);


// CV classique.

configureExternalLink(

    endingCvButton,

    portfolioLinks.cv

);


// Liens vers les projets.

document.querySelectorAll(
    ".project-link"
).forEach(function (button) {

    const projectName = button.dataset.project;

    const projectUrl =
        portfolioLinks.projects[projectName];

    configureExternalLink(
        button,
        projectUrl
    );

});


// ========================
// REJOUER L'AVENTURE
// ========================

endingReplayButton.addEventListener(
    "click",
    function () {

        if (transitioning) {
            return;
        }

        restartAdventure();

    }
);


function restartAdventure() {

    // Réinitialisation des quêtes de Paris.

    parisQuests.forEach(function (quest) {

        quest.visited = false;

    });

    // Réinitialisation des quêtes de Nice.

    niceQuests.forEach(function (quest) {

        quest.visited = false;

    });

    // Réinitialisation des variables.

    gameCompleted = false;
    gameStarted = false;
    transitioning = false;

    dialogueOpen = false;
    activeQuest = null;
    nearQuest = null;

    dialoguePage = 0;
    currentDialogues = [];
    lockedDialogue = false;

    selectedEndingOption = 0;

    clearKeys();

    // Fermeture des fenêtres éventuelles.

    if (contactModal.open) {
        contactModal.close();
    }

    if (projectsModal.open) {
        projectsModal.close();
    }

    // Réinitialisation de la cinématique.

    endingScreen.classList.remove(

        "active",
        "character-visible",
        "victory",
        "title-visible",
        "menu-visible"

    );

    endingFlash.classList.remove("active");

    endingFlash.hidden = true;
    endingScreen.hidden = true;
    endingMenu.hidden = true;

    endingParticles.innerHTML = "";

    endingPlayer.src = "images/1.png";

    endingMenu.querySelectorAll(
        ".ending-menu-button"
    ).forEach(function (button) {

        button.classList.remove("selected");

    });

    // Réinitialisation du jeu.

    gameScreen.classList.remove(
        "transitioning",
        "dialogue-open"
    );

    dialogueBox.style.display = "none";
    interactionMessage.style.display = "none";
    questArrow.style.display = "none";

    gameScreen.style.display = "none";

    // Retour à l'écran d'accueil.

    startScreen.style.display = "flex";

    startButton.focus();
}


// =================================
// MODE DEBUG — TEST DE LA CINÉMATIQUE
// =================================

const DEBUG_ENDING = true;


// Touche F — Lancer directement la fin du jeu.

document.addEventListener(
    "keydown",
    function (event) {

        if (
            DEBUG_ENDING &&
            event.key.toLowerCase() === "f" &&
            !event.repeat &&
            gameStarted &&
            !dialogueOpen &&
            !profileOpen &&
            !transitioning &&
            !gameCompleted
        ) {

            event.preventDefault();

            showEndingScreen();

        }
    }
);