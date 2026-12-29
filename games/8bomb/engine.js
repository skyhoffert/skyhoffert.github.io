// Sky Hoffert
// Module used for the engine in 8Bomb.io.
// Shared by the game simulation (server.js) and the drawing side.

const Engine = Matter.Engine;
const World = Matter.World;
const Bodies = Matter.Bodies;
const Body = Matter.Body;

function GenRequestID(n) {
    return Math.round((Math.pow(36, n + 1) - Math.random() * Math.pow(36, n))).toString(36).slice(1);
}

function Sigs(n, dig=3) {
    return Math.round(n * Math.pow(10, dig)) / Math.pow(10, dig);
}

function RandomColor() {
	return '#'+(Math.random() * 0xFFFFFF << 0).toString(16).padStart(6, '0');
}

function DarkenColor(c) {
    return (c & 0xfefefe) >> 1;
}

function NewBomb(x, y, r) {
    const b = Bodies.circle(x, y, r, 6);
    b.restitution = 0.1;
    return b;
}

function NewPowerup(x, y, s) {
    const p = Bodies.polygon(x, y, 3, s);
    return p;
}

// Gravity settings: 0=low, 1=medium, 2=high.
function GravityOf(type) {
    return type === 0 ? 0.05 : type === 1 ? 0.2 : 0.5;
}
