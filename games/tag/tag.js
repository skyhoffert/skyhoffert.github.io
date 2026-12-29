//
// Tag.js
// Simple tag online game.
//

const WIDTH = 960;
const HEIGHT = 720;
const GAME_WIDTH = 720;
const GAME_BG = "#222222";
const MENU_BG = "#181818";
const VERSION = "v0.3";
const VALID_KEYS = ["a", "d", "w", "s", " ", "1", "2", "7", "8", "9"];

// Address of the multiplayer server. It is no longer running, so this is empty and the game is solo.
var IP = "";
var PORT = "5016";

var canvas = document.getElementById("canvas");
var context = canvas.getContext("2d");
canvas.width = WIDTH;
canvas.height = HEIGHT;
canvas.style.width = "min(100vw, 133.33vh)";

var players = [];
var walls = [];
var others = [];
var numIt = [];
var portalAng = 0;
var chat = [];

context.fillStyle = MENU_BG;
context.fillRect(GAME_WIDTH, 0, WIDTH-GAME_WIDTH, HEIGHT);

function DrawMenu() {
    context.fillStyle = MENU_BG;
    context.fillRect(GAME_WIDTH, 0, WIDTH-GAME_WIDTH, HEIGHT);
    
    context.font = "18px Verdana";
    context.fillStyle = players[clientNum].color;
    context.fillText("You are "+players[clientNum].name+".", GAME_WIDTH+8, 80);
    
    context.font = "12px Verdana";
    context.fillStyle = "white";
    context.fillText(solo ? "solo" : ""+ping+" ms", GAME_WIDTH+4, HEIGHT-10);

    if (solo) {
        context.fillStyle = "#dbcd32";
        context.fillText("The multiplayer server is no longer", GAME_WIDTH+8, 115);
        context.fillText("running, so you have the room to", GAME_WIDTH+8, 131);
        context.fillText("yourself. Have a bounce around!", GAME_WIDTH+8, 147);
    }
    
    context.fillStyle = "white";
    context.font = "bold 36px Verdana";
    context.fillText("Tag", GAME_WIDTH+8, 40);
    context.font = "12px Verdana";
    context.fillStyle = "#669988";
    context.fillText(VERSION, WIDTH-30, HEIGHT-10);

    context.font = "14px Verdana";
    context.fillStyle = "white";
    context.fillText("Lobby Actions:", GAME_WIDTH+8, 220);
    context.fillText("1: New Round", GAME_WIDTH+16, 240);
    context.fillText("2: Reset Lobby", GAME_WIDTH+16, 260);
    context.fillText("Chat:", GAME_WIDTH+8, 285);

    context.strokeStyle = "white";
    context.beginPath();
    context.moveTo(GAME_WIDTH, 270);
    context.lineTo(WIDTH, 270);
    context.closePath();
    context.stroke();
    context.beginPath();
    context.moveTo(GAME_WIDTH, 600);
    context.lineTo(WIDTH, 600);
    context.closePath();
    context.stroke();
    context.beginPath();
    context.moveTo(GAME_WIDTH, 613);
    context.lineTo(WIDTH, 613);
    context.closePath();
    context.stroke();

    context.fillStyle = "white";
    context.font = "11px Verdana";
    for (let i = chat.length-1; i >= 0; i--) {
        if ((chat.length-i)*12 > 300) { break; }
        context.fillText(chat[i], GAME_WIDTH+8, 600-(chat.length-i)*12);
    }
    context.fillText("7: gg", GAME_WIDTH+8, 610);
    context.fillText("8: rip", GAME_WIDTH+98, 610);
    context.fillText("9: ez", GAME_WIDTH+188, 610);

    context.font = "12px Verdana";
    context.fillText("a: Move Left        d: Move Right", GAME_WIDTH+8, 634);
    context.fillText("Space: Jump", GAME_WIDTH+8, 646);
    context.fillText("w: Second Jump", GAME_WIDTH+8, 658);
    context.fillText("s: Fast Fall", GAME_WIDTH+8, 670);
}

function DrawStaticMenu() {
}

DrawStaticMenu();

function DrawPlayer(p) {
    if (p.it) {
        context.fillStyle = "white";
        context.beginPath();
        context.arc(p.x, p.y, p.r*5/4, 0, 2*Math.PI);
        context.closePath();
        context.fill();
    }

    context.fillStyle = p.color;
    context.beginPath();
    context.arc(p.x, p.y, p.r, 0, 2*Math.PI);
    context.closePath();
    context.fill();
    
    if (p.hasFastFall) {
        context.strokeStyle = "black";
        context.beginPath();
        context.moveTo(p.x - p.r, p.y+2);
        context.lineTo(p.x + p.r, p.y+2);
        context.closePath();
        context.stroke();
    }
    if (p.hasDoubleJump) {
        context.strokeStyle = "black";
        context.beginPath();
        context.moveTo(p.x - p.r, p.y-2);
        context.lineTo(p.x + p.r, p.y-2);
        context.closePath();
        context.stroke();
    }

    context.font = "9px Verdana";
    let nw = context.measureText(p.name).width;
    context.fillStyle = "white";
    context.fillText(p.name, p.x - nw/2, p.y-p.r-2);
}

function DrawOthers() {
    for (let i = 0; i < others.length; i++) {
        let o = others[i];
        if (o.type === "mvwall") {
            context.fillStyle = "white";
            context.fillRect(o.x - o.width/2, o.y - o.height/2, o.width, o.height);
        } else if (o.type === "portal" && o.active === true) {
            context.fillStyle = "#ccffaa";
            context.beginPath();
            context.arc(o.x, o.y, o.r, 0, 2*Math.PI);
            context.closePath();
            context.fill();
            context.lineWidth = 4;
            context.strokeStyle = "#3db1ff";
            context.beginPath();
            let A = 2/3;
            context.moveTo(o.x + o.r*A * Math.cos(portalAng),
                o.y + o.r*A * Math.sin(portalAng));
            context.lineTo(o.x + o.r*A * Math.cos(portalAng + Math.PI*2/3),
                o.y + o.r*A * Math.sin(portalAng + Math.PI*2/3));
            context.lineTo(o.x + o.r*A * Math.cos(portalAng - Math.PI*2/3),
                o.y + o.r*A * Math.sin(portalAng - Math.PI*2/3));
            context.closePath();
            context.stroke();

            context.beginPath();
            context.arc(o.x2, o.y2, o.r, 0, 2*Math.PI);
            context.closePath();
            context.fill();
            context.strokeStyle = "#3db1ff";
            context.beginPath();
            context.moveTo(o.x2 + o.r*A * Math.cos(-portalAng),
                o.y2 + o.r*A * Math.sin(-portalAng));
            context.lineTo(o.x2 + o.r*A * Math.cos(-portalAng + Math.PI*2/3),
                o.y2 + o.r*A * Math.sin(-portalAng + Math.PI*2/3));
            context.lineTo(o.x2 + o.r*A * Math.cos(-portalAng - Math.PI*2/3),
                o.y2 + o.r*A * Math.sin(-portalAng - Math.PI*2/3));
            context.closePath();
            context.stroke();
            context.lineWidth = 1;

            portalAng += 0.08;
            if (portalAng > 6.28) {
                portalAng -= 6.28;
            }
        }
    }
}

function DrawPlayers() {
    for (let i = 0; i < players.length; i++) {
        if (!players[i].active){ continue; }

        DrawPlayer(players[i]);
    }
}

function DrawWalls() {
    context.fillStyle = "white";
    for (let i = 0; i < walls.length; i++) {
        let w = walls[i];
        context.fillRect(w.x - w.width/2, w.y - w.height/2, w.width, w.height);
    }
}

function Draw() {
    context.fillStyle = GAME_BG;
    context.fillRect(0, 0, GAME_WIDTH, HEIGHT);

    DrawWalls();

    DrawOthers();

    DrawPlayers();
    
    DrawMenu();
}

function Update() {
    if (ws.readyState === WebSocket.OPEN && clientNum !== -1) {
        // Resetting the lobby removes everyone. Alone, just walk back in.
        if (solo && Date.now() - lastTock > 500) {
            lastTock = Date.now();
            ws.send(JSON.stringify({"type": "connect"}));
        }
        ws.send(JSON.stringify({type:"tick", timeSent:Date.now(), keys:keys, clientNum:clientNum}));
    }
}

const UR = 30;
var wsConnected = false;
var clientNum = -1;
var pingCounter = 0;
var pingTotal = 0;
var ping = 0;
var solo = false;
var lastTock = Date.now();
var keys = {a:false, d:false};
var ws = null;

// Runs the backend in this page. This stands in for the WebSocket, and calls the backend directly.
function SoloSocket() {
    let backendGets = null;
    let toPage = {
        on: function (name, f) { if (name === "message") { backendGets = f; } },
        send: function (msg) { OnMessage({data: msg}); },
    };
    TagServer({on: function (name, f) { f(toPage); }});

    this.readyState = WebSocket.OPEN;
    this.send = function (msg) { backendGets(msg); };
}

function PlaySolo() {
    solo = true;
    ws = new SoloSocket();
    ws.send(JSON.stringify({"type": "connect"}));
}

function OnMessage(message) {
    let obj = JSON.parse(message.data);
    
    switch (obj.type) {
        case "connected":
            wsConnected = true;
            clientNum = obj.clientNum;
            walls = obj.walls;
            console.log("Successfully connected as client " + clientNum + ".");
            break;
        case "tock":
            lastTock = Date.now();
            if (pingCounter === UR) {
                ping = Math.round(pingTotal / pingCounter);
                pingTotal = 0;
                pingCounter = 0;
            } else {
                pingCounter++;
                let curPing = (Date.now() - obj.timeSent);
                pingTotal += curPing;
            }
            players = obj.players;
            if (obj.numIt.length !== numIt.length) {
                numIt = [];
                for (let i = 0; i < obj.numIt.length; i++) {
                    numIt.push(obj.numIt[i]);
                }
            }
            others = obj.others;
            if (obj.newChats) {
                for (let i = 0; i < obj.newChats.length; i++) {
                    chat.push(obj.newChats[i]);
                }
            }
            Draw();
            break;
        default:
            console.log("Unknown message type.");
            console.log(obj);
            break;
    }
}

if (IP === "") {
    PlaySolo();
} else {
    ws = new WebSocket("ws://"+IP+":"+PORT);
    ws.onopen = function () { ws.send(JSON.stringify({"type": "connect"})); };
    ws.onmessage = OnMessage;
    ws.onerror = function () { if (!wsConnected) { PlaySolo(); } };
}

setInterval(Update, 1000/UR);

window.onbeforeunload = function () {
    if (ws) {
        ws.send(JSON.stringify({"type": "disconnect", "clientNum": clientNum}));
    }
}

document.addEventListener("keydown", function (evt) {
    if (ws.readyState === WebSocket.OPEN && VALID_KEYS.includes(evt.key)) {
        keys[evt.key] = true;
    }
});

document.addEventListener("keyup", function (evt) {
    if (ws.readyState === WebSocket.OPEN && VALID_KEYS.includes(evt.key)) {
        keys[evt.key] = false;
    }
});
