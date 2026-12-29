// Sky Hoffert
// Main file for 8Bomb, the single player version of 8Bomb.io.

///////////////////////////////////////////////////////////////////////////////////////////////////
// Setup //////////////////////////////////////////////////////////////////////////////////////////

// Everything is laid out on a stage of this size, which is then scaled to fit the window.
const WIDTH = 1280;
const HEIGHT = 760;
// Big enough to cover the whole window, whatever its shape.
const COVER = new PIXI.Rectangle(-WIDTH*4, -HEIGHT*4, WIDTH*9, HEIGHT*9);

const COLORS = {
    GRAND_CANYON: {
        name: "Grand Canyon",
        bg: 0x3D232B,
        fill: 0x663E3B,
        title: 0xD28B3D,
        text: 0xDAC376,
        misc: 0xB1B637,
    },
    KODIAK: {
        name: "Kodiak",
        bg: 0x59B8BF,
        fill: 0xE3E0E2,
        title: 0xF4E7DD,
        text: 0xF2B0A2,
        misc: 0xF6A889,
    },
    PORTLAND: {
        name: "Portland",
        bg: 0x301D31,
        fill: 0xAC373E,
        title: 0xF37D61,
        text: 0xEE9651,
        misc: 0xA7C3B2,
    },
};
const MAP_COLORS = {
    Kansas: {
        name: "Kansas",
        bg: 0x176B7D,
        wall: 0x389276,
        ground: 0x9D8E3A,
        bomb: 0xCE8F36,
        magma: 0xF05B52,
    }
};
const BOMB_COLORS = {
    Dynamite: {
        main: 0xF05B52,
    }
};
let color_scheme = COLORS.GRAND_CANYON;

PIXI.settings.SCALE_MODE = PIXI.SCALE_MODES.NEAREST;

const app = new PIXI.Application({
    width: window.innerWidth,
    height: window.innerHeight,
    backgroundColor: color_scheme.bg,
    resolution: window.devicePixelRatio || 1,
    autoDensity: true,
    antialias: true,
});

document.body.insertBefore(app.view, document.body.firstChild);

let prev_tick = window.performance.now();

let textures_cache = {
    loaded: false,
    ball_sprites: null,
    explosion_sprites: null,
    bomb_sprites: null,
    powerup_sprites: null,
    ground: null,
};

const RAD_TO_DEG = 57.296;
const MAX_TICK = 100; // ms

// Stage elements go in stage, with (0, 0) at the middle of the window.
const stage = new PIXI.Container();
stage.position.set(WIDTH/2, HEIGHT/2);
app.stage.addChild(stage);
const stage_graphics = new PIXI.Graphics();
stage.addChild(stage_graphics);

// Drawn over the stage, but under the UI.
const fore_graphics = new PIXI.Graphics();
fore_graphics.position.set(WIDTH/2, HEIGHT/2);
app.stage.addChild(fore_graphics);

// UI elements go in the UI.
const ui = new PIXI.Container();
app.stage.addChild(ui);
const ui_graphics_1 = new PIXI.Graphics();
ui.addChild(ui_graphics_1);
const ui_graphics_2 = new PIXI.Graphics();
ui.addChild(ui_graphics_2);

let keys = {};

let stage_actions = [];

let play_opts = {
    map: "Kansas",
    gravity: 1,
    bomb_factor: 1,
    gulx: 0,
    guly: 0,
    gw: 0,
    gh: 0,
};

let loading_stage = null;

let engine_local = Engine.create();

// Setup //////////////////////////////////////////////////////////////////////////////////////////
///////////////////////////////////////////////////////////////////////////////////////////////////
// Functions //////////////////////////////////////////////////////////////////////////////////////

function Resize() {
    app.renderer.resize(window.innerWidth, window.innerHeight);
    const s = Math.min(window.innerWidth / WIDTH, window.innerHeight / HEIGHT);
    app.stage.scale.set(s);
    app.stage.position.set((window.innerWidth - WIDTH*s)/2, (window.innerHeight - HEIGHT*s)/2);
}

function Tick() {
    const now = window.performance.now();
    // The browser stops drawing hidden tabs. Don't try to catch up on return.
    const dT = Math.min(now - prev_tick, MAX_TICK);
    prev_tick = now;

    const world = loading_stage || ui_menu;
    if (world instanceof LocalPlay && !world.Paused()) {
        Engine.update(engine_local, dT);
    }

    while (stage_actions.length > 0) {
        CommenceStageAction(stage_actions.shift());
    }

    // Ticking
    ui_menu.Tick(dT);
    if (loading_stage) { loading_stage.Tick(dT); }

    // Drawing
    ui_graphics_1.clear();
    ui_graphics_2.clear();
    stage_graphics.clear();
    fore_graphics.clear();

    if (loading_stage) { loading_stage.Draw(); }
    ui_menu.Draw();

    document.getElementById("touch").className =
        ui_menu instanceof LocalPlay && !ui_menu._ui.open ? "playing" : "";
}

function CommenceStageAction(a) {
    const lines = a.split(";");

    for (let i = 0; i < lines.length; i++) {
        const tok = lines[i].trim().split(" ");

        if (tok[0] === "open") {
            ui_menu.Destroy();

            if (tok[1] === "main-menu") {
                ui_menu = new UI_MainMenu();
            } else if (tok[1] === "settings") {
                ui_menu = new UI_Settings();
            } else if (tok[1] === "about") {
                ui_menu = new UI_About();
            } else if (tok[1] === "local-play") {
                ui_menu = new UI_LocalPlay();
            }
        } else if (tok[0] === "leave") {
            window.location.href = "../";
        } else if (tok[0] === "submenu") {
            if (tok[1] === "open") {
                ui_menu.OpenSubmenu(parseInt(tok[2]));
            } else if (tok[1] === "close") {
                ui_menu.CloseSubmenu(parseInt(tok[2]));
            }
        } else if (tok[0] === "color-scheme") {
            UpdateColorScheme(tok[1]);
        } else if (tok[0] === "radio") {
            ui_menu.ActivateRadioButton(parseInt(tok[1]), parseInt(tok[2]));
        } else if (tok[0] === "play") {
            if (tok[1] === "fade") {
                ui_menu.FadeOut("play load");
            } else if (tok[1] === "load") {
                ui_menu.Destroy();
                loading_stage = new LocalPlay();
                ui_menu = new Load_LocalPlay();
            } else if (tok[1] === "start") {
                ui_menu.Destroy();
                ui_menu = loading_stage;
                loading_stage = null;
                ui_menu.Start();
            }
        } else if (tok[0] === "gravity") {
            play_opts.gravity = ["low", "medium", "high"].indexOf(tok[1]);
        } else if (tok[0] === "bomb-factor") {
            play_opts.bomb_factor = ["low", "medium", "high"].indexOf(tok[1]);
        } else if (tok[0] === "resume") {
            ui_menu.Resume();
        }
    }
}

function UpdateColorScheme(c) {
    color_scheme = COLORS[c];
    app.renderer.backgroundColor = color_scheme.bg;
    ui_menu.UpdateColorScheme();
}

function PressKey(k, d) {
    // Don't repeat a key that is being held down.
    if (d === (keys[k] === true)) { return; }
    keys[k] = d;
    ui_menu.Key(k, d);
}

function ReleaseKeys() {
    for (let k in keys) { PressKey(k, false); }
}

function OnPointer(evt, down) {
    const p = app.stage.toLocal(new PIXI.Point(evt.clientX, evt.clientY));
    ui_menu.MouseMove(p.x, p.y);
    if (down) { ui_menu.MouseDown(p.x, p.y, evt.button); }
}

// Functions //////////////////////////////////////////////////////////////////////////////////////
///////////////////////////////////////////////////////////////////////////////////////////////////
// Stage //////////////////////////////////////////////////////////////////////////////////////////

let ui_menu = new UI_MainMenu();

Resize();
app.ticker.add(Tick);

// Stage //////////////////////////////////////////////////////////////////////////////////////////
///////////////////////////////////////////////////////////////////////////////////////////////////
// Events /////////////////////////////////////////////////////////////////////////////////////////

function KeyName(evt) { return evt.key.length === 1 ? evt.key.toLowerCase() : evt.key; }

document.addEventListener("keydown", function (evt) {
    if (evt.ctrlKey || evt.altKey || evt.metaKey) { return; }
    if (evt.key === " " || evt.key.startsWith("Arrow")) { evt.preventDefault(); }
    PressKey(KeyName(evt), true);
}, false);

document.addEventListener("keyup", function (evt) { PressKey(KeyName(evt), false); }, false);

window.addEventListener("blur", ReleaseKeys, false);
window.addEventListener("resize", Resize, false);

app.view.addEventListener("pointermove", function (evt) { OnPointer(evt, false); }, false);
app.view.addEventListener("pointerdown", function (evt) { OnPointer(evt, true); }, false);

document.querySelectorAll("#touch button").forEach(function (b) {
    const press = function (d) {
        return function (evt) {
            evt.preventDefault();
            PressKey(b.dataset.key, d);
        };
    };
    b.addEventListener("pointerdown", press(true), false);
    b.addEventListener("pointerup", press(false), false);
    b.addEventListener("pointercancel", press(false), false);
    b.addEventListener("contextmenu", function (evt) { evt.preventDefault(); }, false);
});

// Events /////////////////////////////////////////////////////////////////////////////////////////
///////////////////////////////////////////////////////////////////////////////////////////////////
