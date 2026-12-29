// controls.js: On-screen controls. Kept out of page.js, which pack.sh generates from src/.

const STEP_MS = 400;
const CREATURES_PER_ADD = 400; // Most land badly or starve, so start with a crowd.

const bar = document.getElementById("bar");
const btn_run = document.getElementById("btn_run");
let running = true;
let started = false;

function InWorld() { return G_stage instanceof GameStage; }

function AddCreatures() {
    if (InWorld() == false) { return; }
    for (let i = 0; i < CREATURES_PER_ADD; i++) { G_stage.KeyDown("KeyC"); }
}

function Step() {
    if (InWorld()) { G_stage.KeyDown("KeyN"); }
}

// Fit the whole world into the space below the control bar.
function FitWorld() {
    let top = bar.offsetHeight;
    let scale = Math.min(WIDTH / G_stage.width, (HEIGHT - top) / G_stage.height);
    G_content.scale.set(scale);
    G_content.position.set((WIDTH - G_stage.width * scale) / 2,
        top + (HEIGHT - top - G_stage.height * scale) / 2);
}

btn_run.addEventListener("click", function () {
    running = !running;
    btn_run.textContent = running ? "Pause" : "Run";
});
document.getElementById("btn_step").addEventListener("click", Step);
document.getElementById("btn_add").addEventListener("click", AddCreatures);

app.ticker.add(() => {
    // Skip the keyboard-only menu and go straight to the world.
    if (started == false && G_stage instanceof MainMenu) {
        G_stage.active = false;
        G_actions.push("load debug");
        started = true;
    } else if (started && InWorld() && G_stage.seeded != true) {
        G_stage.seeded = true;
        FitWorld();
        AddCreatures();
    }
    if (InWorld()) {
        document.getElementById("count").textContent = Object.keys(G_stage.creatures).length + " creatures";
    }
});

setInterval(function () { if (running) { Step(); } }, STEP_MS);
