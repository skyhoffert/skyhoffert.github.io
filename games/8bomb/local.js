// Sky Hoffert
// Single player 8Bomb.

class Load_LocalPlay {
    constructor() {
        this._arcval = 0;
        this._arcval2 = 0;

        this._elapsed = 0;

        this._loadpc = 0;

        this._fading = false;
        this._fade_pc = 1;
        this.active = true;
    }

    Destroy() {}

    MouseMove(x, y) {}
    MouseDown(x, y, b) {}
    Key(k, d) {}

    Tick(dT) {
        if (!this.active) { return; }

        this._elapsed += dT;
        this._arcval = Math.cos(this._elapsed / 600) * Math.PI*2;
        this._arcval2 = Math.cos(this._elapsed / 850) * Math.PI*2;

        if (this._loadpc >= 1) {
            this._fading = true;
        }

        if (this._fading) {
            this._fade_pc -= 0.01;
            if (this._fade_pc <= 0) {
                stage_actions.push("play start");
                this.active = false;
            }
        }

        if (loading_stage.Loaded()) {
            this._loadpc = 1;
        }
    }

    Draw() {
        if (!this.active) { return; }

        ui_graphics_1.lineStyle(0);
        ui_graphics_1.beginFill(0x000000, this._fade_pc);
        ui_graphics_1.drawRect(COVER.x, COVER.y, COVER.width, COVER.height);
        ui_graphics_1.endFill();

        ui_graphics_1.beginFill(color_scheme.title, this._fade_pc**4);
        ui_graphics_1.drawCircle(WIDTH/2, HEIGHT/2, 50);
        ui_graphics_1.endFill();

        ui_graphics_1.lineStyle(20, color_scheme.text, this._fade_pc**4);
        const v0 = Math.max(this._arcval, this._arcval2);
        const v1 = Math.min(this._arcval, this._arcval2);
        ui_graphics_1.arc(WIDTH/2, HEIGHT/2, 50, v0, v1, true);
    }
}

class UI_Game extends UI_Menu {
    constructor() {
        super("");
        app.renderer.backgroundColor = MAP_COLORS[play_opts.map].bg;
        this._fade = 0;
        this._fade_alpha = 0.5;

        this._time_text = this._AddText("", 40, 30, 0xffffff, "center");
        this._power_text = this._AddText("Power-up ready: E", 75, 20, 0xffd866, "center");
        this._power_text.visible = false;
        this._died_text = this._AddText("WASTED", HEIGHT/2 - 25, 80, 0xff3333, "center");
        this._died_text.visible = false;
        this._score_text = this._AddText("", HEIGHT/2 + 40, 26, 0xffffff, "center");
        this._score_text.visible = false;

        this._btn_width = 400;
        this._btn_height = 140;
        this._btn_rad = 20;
        this._btn_fs = 30;
        this._buttons.push(new UI_Button(
            WIDTH/2, HEIGHT/2 - this._btn_height - 20, this._btn_width, this._btn_height,
            this._btn_rad, "Resume", this._btn_fs, "resume", false));
        this._buttons.push(new UI_Button(
            WIDTH/2, HEIGHT/2 + this._btn_height + 20, this._btn_width, this._btn_height,
            this._btn_rad, "Main Menu", this._btn_fs, "open main-menu", false));
        
        this._selected_button = 0;
        this._buttons[this._selected_button].Select();
        
        this._button_transitions = {
            0: {S:1},
            1: {N:0},
        };

        // The menu is showing, either because the game is paused or because it is over.
        this.open = false;
        this.over = false;
    }

    _AddText(s, y, size, fill, align) {
        const t = new PIXI.Text(s, {fontFamily:"monospace", fontSize:size, fill:fill, align:align,
            fontWeight:"bold", dropShadow:true, dropShadowDistance:2, dropShadowColor:0x000000});
        t.position.set(WIDTH/2, y);
        t.anchor.set(0.5);
        ui.addChild(t);
        this._texts.push(t);
        return t;
    }

    Tick(dT) {
        super.Tick(dT);

        if (this.open) {
            this._fade = Math.min(this._fade + 0.05, this._fade_alpha);
        } else {
            this._fade = Math.max(this._fade - 0.05, 0);
        }
    }

    SetTime(ms) {
        const s = Seconds(ms);
        if (this._time_text.text !== s) { this._time_text.text = s; }
    }

    SetPowerup(ready) { this._power_text.visible = ready; }

    Toggle() {
        this.open = !this.open;

        this._Select(0);
        for (let i = 0; i < this._buttons.length; i++) {
            if (this.open) {
                this._buttons[i].Activate();
            } else {
                this._buttons[i].Deactivate();
            }
        }
    }

    GameOver(ms, best) {
        this.over = true;
        this._buttons[0].SetText("Play Again");
        this._buttons[0]._action = "play load";
        this._died_text.visible = true;
        this._score_text.text = "You lasted " + Seconds(ms) +
            (ms >= best ? " - your best yet!" : ". Your best is " + Seconds(best) + ".");
        this._score_text.visible = true;
        this._power_text.visible = false;
        if (!this.open) { this.Toggle(); }
    }

    Draw() {
        super.Draw();

        if (this._fade <= 0) { return; }

        fore_graphics.lineStyle(0);
        fore_graphics.beginFill(0x000000, this._fade);
        fore_graphics.drawRect(COVER.x - WIDTH/2, COVER.y - HEIGHT/2, COVER.width, COVER.height);
        fore_graphics.endFill();
    }
}

function Seconds(ms) { return (Math.floor(ms / 100) / 10).toFixed(1) + " s"; }

// The best time is kept in this browser only, for each combination of options.
function BestTime(ms) {
    const key = "8bomb-best-" + play_opts.gravity + "-" + play_opts.bomb_factor;
    let best = ms;
    try {
        best = Math.max(ms, parseFloat(window.localStorage.getItem(key)) || 0);
        window.localStorage.setItem(key, best);
    } catch (err) {
        // Storage can be turned off. The game doesn't need it.
    }
    return best;
}

const MAX_PEBBLES = 400;

class LocalPlay {
    constructor() {
        this._server = StartServer();
        engine_local.world.gravity.y = GravityOf(play_opts.gravity);

        this._objs = {};
        this._gfx = [];

        this._connected = false;
        this._loaded = textures_cache.loaded;
        this._started = false;
        this._time = 0; // ms survived

        this._clientID = "";
        this._objID = ""; // object id of player's userball

        this._ui = new UI_Game();

        this._ids_to_apply_tex = [];

        if (!this._loaded) {
            const loader = new PIXI.Loader();
            loader.add("balls", "gfx/ball_spritesheet.png");
            loader.add("explosion", "gfx/explosion_spritesheet.png");
            loader.add("bombs", "gfx/bomb_spritesheet.png");
            loader.add("powerups", "gfx/powerup_spritesheet.png");
            loader.add("ground", "gfx/ground.png");
            loader.load((loader, resources) => {
                textures_cache.ball_sprites = resources.balls.texture;
                textures_cache.explosion_sprites = resources.explosion.texture;
                textures_cache.bomb_sprites = resources.bombs.texture;
                textures_cache.powerup_sprites = resources.powerups.texture;
                textures_cache.ground = resources.ground.texture;
                textures_cache.loaded = true;
                this._loaded = true;
            });
        }
    }

    _Send(type, spec) {
        spec.cID = this._clientID;
        this._server.ClientSend(JSON.stringify({type: type, reqID: GenRequestID(6), spec: spec}));
    }

    _ClearWorld() {
        while (this._gfx.length > 0) {
            this._gfx[0].Destroy();
            this._gfx.splice(0, 1);
        }

        for (let k in this._objs) {
            this._objs[k].Destroy();
            delete this._objs[k];
        }
    }

    _HandleNetwork() {
        while (this._server.ClientHasData()) {
            const rxp = JSON.parse(this._server.ClientRecv());

            if (rxp.type === "open-response") {
                this._clientID = rxp.spec.cID;
                this._Send("connect", {color: RandomColor(), texture_num: Math.floor(Math.random() * 3)});
            } else if (rxp.type === "connect-response") {
                this._connected = true;
                play_opts.gulx = rxp.spec.gulx;
                play_opts.guly = rxp.spec.guly;
                play_opts.gw = rxp.spec.gw;
                play_opts.gh = rxp.spec.gh;
                this._Send("getobjid", {});
            } else if (rxp.type === "getobjid-response") {
                this._objID = rxp.spec.objID;
            } else if (rxp.type === "8B") {
                if (rxp.spec.a === "aur") {
                    this._UpdateObjs(rxp.spec.s);
                } else if (rxp.spec.a === "cw") {
                    this._ClearWorld();
                } else if (rxp.spec.a === "ex") {
                    // AddExplosion takes the size of the bomb, which is a fifth of its blast.
                    this.AddExplosion(rxp.spec.x, rxp.spec.y, rxp.spec.r/5);
                } else if (rxp.spec.a === "yd") {
                    this._objs[rxp.spec.i].Destroy();
                    this._ui.GameOver(this._time, BestTime(this._time));
                }
            }
        }
    }

    _UpdateObjs(specs) {
        for (let i = 0; i < specs.length; i++) {
            const o = specs[i];
            if (o.a === "u") {
                if (!(o.i in this._objs)) {
                    if (o.t === "w") {
                        this._objs[o.i] = new Draw_Wall(o.s.x, o.s.y, o.s.w, o.s.h);
                    } else if (o.t === "g") {
                        this._objs[o.i] = new Draw_GroundElement(o.s.x, o.s.y, o.s.w, o.s.h);
                    } else if (o.t === "b") {
                        this._objs[o.i] = new Draw_Bomb(o.s.x, o.s.y, o.s.r, o.s.c);
                    } else if (o.t === "u") {
                        this._objs[o.i] = new Draw_UserBall(o.s.x, o.s.y, o.s.r, o.s.c, o.s.tn);
                    } else if (o.t === "bs") {
                        this._objs[o.i] = new Draw_BombSpawner();
                    } else if (o.t === "m") {
                        this._objs[o.i] = new Draw_Magma(o.s.x, o.s.y, o.s.w, o.s.h);
                    } else if (o.t === "p") {
                        this._objs[o.i] = new Draw_Powerup(o.s.x, o.s.y, o.s.r, o.s.tn);
                    }
                    this._ids_to_apply_tex.push(o.i);
                }

                // Update all objects.
                if (o.t === "w" || o.t === "g" || o.t === "m") {
                    this._objs[o.i].Update(o.s.x, o.s.y);
                } else if (o.t === "b" || o.t === "u" || o.t === "p") {
                    this._objs[o.i].Update(o.s.x, o.s.y, o.s.vx, o.s.vy, o.s.va, o.s.a);
                }

                if (o.i === this._objID && !this._ui.over) {
                    this._ui.SetPowerup(o.s.pu);
                }
            } else if (o.a === "r" && o.i in this._objs) {
                const obj = this._objs[o.i];
                // Bombs that fell off the bottom are removed without a bang.
                if (obj.type === "b" && obj.y < HEIGHT/2 + 100) {
                    this.AddExplosion(obj.x, obj.y, obj.radius);
                }
                obj.Destroy();
                delete this._objs[o.i];
            }
        }
    }

    // Called once the loading screen has faded out.
    Start() {
        this._started = true;
        this._Send("admin", {action: "start"});
    }

    Resume() { this._ui.Toggle(); }

    // Nothing moves while the player has the game paused. It carries on behind the game over menu.
    Paused() { return this._ui.open && !this._ui.over; }

    AddExplosion(x, y, r) {
        this._gfx.push(new Draw_BombExplosion(x, y, r*5));

        // Pebbles are slow to simulate, so skip them when there are plenty about.
        let pebbles = 0;
        for (let i = 0; i < this._gfx.length; i++) {
            if (this._gfx[i] instanceof Draw_Pebbles) { pebbles += this._gfx[i].Count(); }
        }
        if (pebbles < MAX_PEBBLES) { this._gfx.push(new Draw_Pebbles(x, y, r*5)); }
    }

    AddPebbles(x, y, m) {
        this._gfx.push(new Draw_Pebbles(x, y, m));
    }

    Destroy() {
        this._ui.Destroy();
        this._ClearWorld();
    }

    Tick(dT) {
        this._ui.Tick(dT);

        // Wait for the textures, so that bombs can't go off before they can be drawn.
        if (!this._loaded || this.Paused()) { return; }

        this._server.Step(dT);
        this._HandleNetwork();

        while (this._ids_to_apply_tex.length > 0) {
            const id = this._ids_to_apply_tex.shift();
            // Some objects are added and removed in the same update.
            if (this._objs[id]) { this._objs[id].ApplyTexture(); }
        }

        for (let k in this._objs) {
            this._objs[k].Tick(dT);
        }

        if (this._started && !this._ui.over) {
            this._time += dT;
            this._ui.SetTime(this._time);
        }

        for (let i = 0; i < this._gfx.length; i++) {
            this._gfx[i].Tick(dT);
            if (this._gfx[i].active === false) {
                this._gfx[i].Destroy();
                this._gfx.splice(i, 1);
                i--;
            }
        }
    }

    Loaded() { return this._connected && this._loaded; }

    MouseMove(x, y) {
        if (this._ui.open) { this._ui.MouseMove(x, y); }
    }

    MouseDown(x, y, b) {
        if (this._ui.open) { this._ui.MouseDown(x, y, b); }
    }

    Key(k, d) {
        if (d && k === "r") {
            stage_actions.push("play load");
            return;
        }

        if (d && k === "Escape") {
            if (!this._ui.over) { this._ui.Toggle(); }
            return;
        }

        // Letting go of a key always counts, so that nothing sticks after a pause.
        if (this._ui.open && d) {
            this._ui.Key(k, d);
            return;
        }

        const key = {"ArrowLeft":"a", "ArrowRight":"d", "ArrowUp":" ", "w":" "}[k] || k;
        if (key === "a" || key === "d" || key === " " || key === "e") {
            this._Send("input", {type: "key", key: key, down: d});
        }
    }

    Draw() {
        for (let k in this._objs) {
            this._objs[k].Draw();
        }

        for (let i = 0; i < this._gfx.length; i++) {
            this._gfx[i].Draw();
        }

        this._ui.Draw();
    }
}
