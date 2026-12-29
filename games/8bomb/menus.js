// Sky Hoffert
// Menus for 8Bomb.

class UI_Button {
    constructor(x, y, w, h, r, t, fs, a, act=true, dd=false, ss=false) {
        this._x = x;
        this._y = y;
        this._width = w;
        this._height = h;
        this._corner_radius = r;
        this._text_str = t;
        this._font_size = fs;

        this._text = new PIXI.Text(this._text_str,
            {fontFamily:"monospace", fontSize:this._font_size, fill:color_scheme.text, align:"center"});
        this._text.position.set(this._x, this._y);
        this._text.anchor.set(0.5);
        ui.addChild(this._text);

        this._selected = false; // Selected highlights
        this._enabled = false; // Enabled is for "radio buttons"
        this._filled = true;

        this._action = a;

        this._bbox = new PIXI.Rectangle(this._x - this._width/2, this._y - this._height/2,
            this._width, this._height);

        this._select_alpha = 0;

        this._active = act;
        if (!this._active) {
            this._text.visible = false;
        }

        this._has_dropdown = dd;

        this._small_selection = ss;

        if (this._has_dropdown) {
            this._dd_pts = [
                this._x + this._width/2 - 30, this._y - 10,
                this._x + this._width/2 - 10, this._y - 10,
                this._x + this._width/2 - 20, this._y + 10,
            ];
            this._dd_poly = new PIXI.Polygon(this._dd_pts);
        }
    }

    Tick(dT) {
        if (this._selected && this._select_alpha < 1) {
            if (this._select_alpha < 0.01) {
                this._select_alpha = 0.01;
            }
            this._select_alpha *= 1.3;
            if (this._select_alpha > 1) {
                this._select_alpha = 1;
            }
        } else if (!this._selected && this._select_alpha > 0) {
            this._select_alpha *= 0.8;
            if (this._select_alpha < 0.01) {
                this._select_alpha = 0;
            }
        }
    }

    Contains(x, y) {
        if (!this._active) { return false; }

        return this._bbox.contains(x, y);
    }
    
    Destroy() {
        ui.removeChild(this._text);
    }

    Action() {
        stage_actions.push(this._action);
    }

    Select() { this._selected = true; }
    Deselect() { this._selected = false; }
    IsSelected() { return this._selected; }
    Enable() { this._enabled = true; }
    Disable() { this._enabled = false; }
    IsEnabled() { return this._enabled; }
    Activate() {
        this._text.visible = true;
        this._active = true;
    }
    Deactivate() {
        this._text.visible = false;
        this._active = false;
    }

    UpdateColorScheme() {
        this._text.style.fill = color_scheme.text;
    }

    SetText(t) {
        this._text.text = t;
        this._text.updateText();
    }

    SetTextAlpha(a) {
        this._text.alpha = a;
    }

    Draw() {
        if (!this._active) { return; }

        ui_graphics_1.lineStyle(0);
        if (this._filled) {
            ui_graphics_1.beginFill(DarkenColor(color_scheme.fill));
            ui_graphics_1.drawRoundedRect(this._x - this._width/2 + 10, this._y - this._height/2 + 10,
                this._width, this._height, this._corner_radius);
            ui_graphics_1.endFill();
        }

        let has_outline = false;
        if (this._enabled) {
            if (this._selected) {
                ui_graphics_2.lineStyle(6, color_scheme.title, this._select_alpha);
                has_outline = true;
            } else {
                ui_graphics_2.lineStyle(4, color_scheme.text, 1);
                has_outline = true;
            }
        } else {
            ui_graphics_2.lineStyle(6, color_scheme.title, this._select_alpha);
            has_outline = true;
        }

        if (has_outline) {
            if (this._small_selection) {
                const sel_ht = this._font_size + 8;
                ui_graphics_2.drawRoundedRect(this._x - this._width/2, this._y - sel_ht/2, 
                    this._width, sel_ht, this._corner_radius);
            } else {
                ui_graphics_2.drawRoundedRect(this._x - this._width/2, this._y - this._height/2, 
                    this._width, this._height, this._corner_radius);
            }
        }

        if (this._filled) {
            ui_graphics_1.beginFill(color_scheme.fill);
            ui_graphics_1.drawRoundedRect(this._x - this._width/2, this._y - this._height/2, 
                this._width, this._height, this._corner_radius);
            ui_graphics_1.endFill();
        }

        if (this._has_dropdown) {
            ui_graphics_1.lineStyle(0);
            ui_graphics_1.beginFill(color_scheme.text);
            ui_graphics_1.drawPolygon(this._dd_poly);
            ui_graphics_1.endFill();
        }
    }
}

class UI_Menu {
    constructor(s="NONE") {
        app.renderer.backgroundColor = color_scheme.bg;
        this._buttons = [];
        this._selected_button = -1;
        this._title_str = "NONE";
        this._KEY_TO_DIR = {"w":"N", "a":"W", "s":"S", "d":"E",
            "ArrowUp":"N", "ArrowLeft":"W", "ArrowDown":"S", "ArrowRight":"E"};
        this._button_transitions = {};
        this._submenus = [];
        this._texts = [];
        this._open_submenu = -1;
        this._radio_buttons = [];

        this._title_str = s;
        if (s === "NONE") {
            this._title_text = null;
        } else {
            this._title_text = new PIXI.Text(this._title_str,
                {fontFamily:"monospace", fontSize:100, fill:color_scheme.title, align:"center", fontWeight:"bold",
                dropShadow:true, dropShadowAngle:Math.PI/4, dropShadowBlur:3, dropShadowColor:(color_scheme.title & 0xfefefe) >> 1});
            this._title_text.position.set(WIDTH/2, 120);
            this._title_text.anchor.set(0.5);
            ui.addChild(this._title_text);
            this._texts.push(this._title_text);
        }

        this._fade_act = "none";
        this._fading = false;
        this._fade_pc = 0;
    }
    
    _Select(i) {
        this._buttons[this._selected_button].Deselect();
        this._selected_button = i;
        this._buttons[this._selected_button].Select();
    }
    
    Tick(dT) {
        for (let i = 0; i < this._buttons.length; i++) {
            this._buttons[i].Tick(dT);
        }

        if (this._fading) {
            if (this._fade_pc < 1) {
                this._fade_pc += 0.01;
                for (let i = 0; i < this._texts.length; i++) {
                    this._texts[i].alpha = 1 - this._fade_pc;
                }
                for (let i = 0; i < this._buttons.length; i++) {
                    this._buttons[i].SetTextAlpha(1 - this._fade_pc);
                }
            } else {
                this._fade_pc = 1;
                stage_actions.push(this._fade_act);
            }
        }
    }

    Key(k, d) {
        if (!d) { return; }
        if (this._fading) { return; }

        if (k in this._KEY_TO_DIR) {
            const dir = this._KEY_TO_DIR[k];
            if (dir in this._button_transitions[this._selected_button]) {
                this._Select(this._button_transitions[this._selected_button][dir]);
            }
        } else if (k === "Enter") {
            if (this._selected_button !== -1) {
                this._buttons[this._selected_button].Action();
            }
        }
    }

    MouseMove(x, y) {
        if (this._fading) { return; }

        if (this._open_submenu !== -1) {
            for (let i = 0; i < this._submenus[this._open_submenu].length; i++) {
                if (this._buttons[this._submenus[this._open_submenu][i]].Contains(x, y)) {
                    this._Select(this._submenus[this._open_submenu][i]);
                    return;
                }
            }
            return;
        }

        for (let i = 0; i < this._buttons.length; i++) {
            if (this._buttons[i].Contains(x, y)) {
                this._Select(i);
                return;
            }
        } 
    }

    MouseDown(x, y, b) {
        if (this._fading) { return; }

        if (this._buttons[this._selected_button].Contains(x, y)) {
            this._buttons[this._selected_button].Action();
        } else {
            if (this._open_submenu !== -1) {
                this.CloseSubmenu(this._open_submenu);
            }
        }
    }

    OpenSubmenu(idx) {
        for (let i = 0; i < this._submenus[idx].length; i++) {
            this._buttons[this._submenus[idx][i]].Activate();
        }
        this._Select(this._submenus[idx][0]);
        this._open_submenu = idx;
    }

    CloseSubmenu(idx) {
        for (let i = 0; i < this._submenus[idx].length; i++) {
            this._buttons[this._submenus[idx][i]].Deactivate();
        }
        this._Select(this._submenus[idx][0] - 1);
        this._open_submenu = -1;
    }

    UpdateColorScheme() {
        for (let i = 0; i < this._buttons.length; i++) {
            this._buttons[i].UpdateColorScheme();
        }
        for (let i = 0; i < this._texts.length; i++) {
            this._texts[i].style.fill = color_scheme.title;
            this._texts[i].style.dropShadowColor = DarkenColor(color_scheme.title);
        }
    }

    ActivateRadioButton(ri, bi) {
        const rbi = this._radio_buttons[ri];
        for (let i = 0; i < rbi.length; i++) {
            if (i === bi) {
                this._buttons[rbi[i]].Enable();
            } else {
                this._buttons[rbi[i]].Disable();
            }
        }
    }

    FadeOut(act) {
        this._fading = true;
        this._fade_act = act;
    }

    Destroy() {
        for (let i = 0; i < this._buttons.length; i++) {
            this._buttons[i].Destroy();
        }
        for (let i = 0; i < this._texts.length; i++) {
            ui.removeChild(this._texts[i]);
        }
    }

    Draw() {
        for (let i = 0; i < this._buttons.length; i++) {
            this._buttons[i].Draw();
        }

        if (this._fading) {
            ui_graphics_2.lineStyle(0);
            ui_graphics_2.beginFill(0x000000, this._fade_pc);
            ui_graphics_2.drawRect(COVER.x, COVER.y, COVER.width, COVER.height);
            ui_graphics_2.endFill();
        }
    }
}

class UI_MainMenu extends UI_Menu {
    constructor() {
        super("8Bomb");

        this._btn_width = 400;
        this._btn_height = 140;
        this._btn_rad = 20;
        this._btn_fs = 30;
        this._padding = 20;
        this._horizontal_offset = this._btn_width/2 + this._padding;
        this._vertical_offset = this._btn_height/2 + this._padding;

        this._buttons.push(new UI_Button(
            WIDTH/2 - this._horizontal_offset, HEIGHT/2 - this._vertical_offset, 
            this._btn_width, this._btn_height, this._btn_rad, "Play", this._btn_fs,
            "open local-play"));
        this._buttons.push(new UI_Button(
            WIDTH/2 - this._horizontal_offset, HEIGHT/2 + this._vertical_offset, 
            this._btn_width, this._btn_height, this._btn_rad, "More Games", this._btn_fs,
            "leave"));
        this._buttons.push(new UI_Button(
            WIDTH/2 + this._horizontal_offset, HEIGHT/2 - this._vertical_offset, 
            this._btn_width, this._btn_height, this._btn_rad, "Settings", this._btn_fs,
            "open settings"));
        this._buttons.push(new UI_Button(
            WIDTH/2 + this._horizontal_offset, HEIGHT/2 + this._vertical_offset, 
            this._btn_width, this._btn_height, this._btn_rad, "About", this._btn_fs,
            "open about"));

        this._selected_button = 0;
        this._buttons[this._selected_button].Select();

        this._button_transitions = {
            0: {E:2, S:1},
            1: {E:3, N:0},
            2: {W:0, S:3},
            3: {W:1, N:2},
        };
    }
}

class UI_Settings extends UI_Menu {
    constructor() {
        super("Settings");

        this._btn_width = 300;
        this._btn_height = 120;
        this._btn_rad = 20;
        this._btn_fs = 30;
        this._padding = 40;
        this._horizontal_offset = this._btn_width/2 + this._padding;
        this._vertical_offset = 120;

        // button 0.
        this._buttons.push(new UI_Button(
            this._horizontal_offset, this._vertical_offset, 
            this._btn_width, this._btn_height, this._btn_rad, "Back", this._btn_fs,
            "open main-menu"));
        
        // Color Scheme
        this._colors_text = new PIXI.Text("Color Scheme:",
            {fontFamily:"monospace", fontSize:40, fill:color_scheme.title, align:"right"});
        this._colors_text.position.set(WIDTH/2 - 10, 320);
        this._colors_text.anchor.set(1, 0.5);
        ui.addChild(this._colors_text);
        this._texts.push(this._colors_text);

        // button 1, dropdown 0.
        this._buttons.push(new UI_Button(
            WIDTH/2 + 200, 320, 350, 60, this._btn_rad, ""+color_scheme.name, this._btn_fs, "submenu open 0", true, true));
            
        // button 2, 3, and 4 (dropdown 0).
        this._buttons.push(new UI_Button(
            WIDTH/2 + 200, 360, 350, 70, this._btn_rad, "Grand Canyon", this._btn_fs, 
            "color-scheme GRAND_CANYON; submenu close 0", false, false, true));
        this._buttons.push(new UI_Button(
            WIDTH/2 + 200, 400, 350, 70, this._btn_rad, "Kodiak", this._btn_fs,
            "color-scheme KODIAK; submenu close 0", false, false, true));
        this._buttons.push(new UI_Button(
            WIDTH/2 + 200, 440, 350, 60, this._btn_rad, "Portland", this._btn_fs,
            "color-scheme PORTLAND; submenu close 0", false, false, false));

        this._selected_button = 0;
        this._buttons[this._selected_button].Select();

        this._button_transitions = {
            0: {S:1},
            1: {N:0}, // Dropdown 0
            2: {S:3},
            3: {N:2, S:4},
            4: {N:3},
        };

        this._submenus.push([2, 3, 4]);
    }

    CloseSubmenu(idx) {
        super.CloseSubmenu(idx);
        if (idx === 0) {
            this._buttons[1].SetText(""+color_scheme.name);
        }
    }
}

class UI_About extends UI_Menu {
    constructor() {
        super("About");

        this._btn_width = 300;
        this._btn_height = 120;
        this._btn_rad = 20;
        this._btn_fs = 30;
        this._padding = 40;
        this._horizontal_offset = this._btn_width/2 + this._padding;
        this._vertical_offset = 120;

        this._buttons.push(new UI_Button(
            this._horizontal_offset, this._vertical_offset, 
            this._btn_width, this._btn_height, this._btn_rad, "Back", this._btn_fs,
            "open main-menu"));
        this._about_str = "No circles were harmed in the making of this game.\n\n\
Roll away from the bombs and stay on the ground that is left for as long as you can. More and more bombs fall as time goes on, and every \
10 seconds one drops right on top of you.\n\n\
A or Left, D or Right: roll\nSpace, W or Up: jump\nE: use a power-up (sets off an explosion right below you)\n\
R: restart\nEsc: pause\n\n\
Designed and written by Sky Hoffert in 2020, using pixi.js, matter.js and fmath.js. It was an online \
multiplayer game, 8Bomb.io. This version runs in your browser with no server.";
        this._about_text = new PIXI.Text(this._about_str,
            {fontFamily:"monospace", fontSize:24, fill:color_scheme.text, align:"left",
            wordWrap:true, wordWrapWidth:WIDTH*0.8, lineHeight:32});
        this._about_text.position.set(WIDTH/2, 230);
        this._about_text.anchor.set(0.5, 0);
        ui.addChild(this._about_text);
        this._texts.push(this._about_text);

        this._selected_button = 0;
        this._buttons[this._selected_button].Select();

        this._button_transitions = {
            0: {},
        };
    }
}

class UI_LocalPlay extends UI_Menu {
    constructor() {
        super("Play");

        this._btn_width = 300;
        this._btn_height = 120;
        this._btn_rad = 20;
        this._btn_fs = 30;
        this._padding = 40;
        this._horizontal_offset = this._btn_width/2 + this._padding;
        this._vertical_offset = 120;

        // button 0 and 1: back and play.
        this._buttons.push(new UI_Button(
            this._horizontal_offset, this._vertical_offset, 
            this._btn_width, this._btn_height, this._btn_rad, "Back", this._btn_fs,
            "open main-menu"));
        this._buttons.push(new UI_Button(
            WIDTH - this._horizontal_offset, this._vertical_offset, 
            this._btn_width, this._btn_height, this._btn_rad, "Start", this._btn_fs,
            "play fade"));

        // Gravity selection.
        this._grav_text = new PIXI.Text("Gravity:",
            {fontFamily:"monospace", fontSize:40, fill:color_scheme.title, align:"right"});
        this._grav_text.position.set(WIDTH/2 - 80, 340);
        this._grav_text.anchor.set(1, 0.5);
        ui.addChild(this._grav_text);
        this._texts.push(this._grav_text);

        // button 2, 3, and 4 (radio 0).
        this._radio_buttons.push([2, 3, 4]);
        this._buttons.push(new UI_Button(
            WIDTH/2 + 25, 340, 130, 60, this._btn_rad, "Low", this._btn_fs - 6,
            "gravity low; radio 0 0"));
        this._buttons.push(new UI_Button(
            WIDTH/2 + 175, 340, 130, 60, this._btn_rad, "Medium", this._btn_fs - 6,
            "gravity medium; radio 0 1"));
        this._buttons.push(new UI_Button(
            WIDTH/2 + 325, 340, 130, 60, this._btn_rad, "High", this._btn_fs - 6,
            "gravity high; radio 0 2"));
        this._buttons[play_opts.gravity + 2].Enable();
            
        // Bomb factor selection.
        this._factor_text = new PIXI.Text("Bombs:",
            {fontFamily:"monospace", fontSize:40, fill:color_scheme.title, align:"right"});
        this._factor_text.position.set(WIDTH/2 - 80, 460);
        this._factor_text.anchor.set(1, 0.5);
        ui.addChild(this._factor_text);
        this._texts.push(this._factor_text);

        // button 5, 6, and 7 (radio 1).
        this._radio_buttons.push([5, 6, 7]);
        this._buttons.push(new UI_Button(
            WIDTH/2 + 25, 460, 130, 60, this._btn_rad, "Low", this._btn_fs - 6,
            "bomb-factor low; radio 1 0"));
        this._buttons.push(new UI_Button(
            WIDTH/2 + 175, 460, 130, 60, this._btn_rad, "Medium", this._btn_fs - 6,
            "bomb-factor medium; radio 1 1"));
        this._buttons.push(new UI_Button(
            WIDTH/2 + 325, 460, 130, 60, this._btn_rad, "High", this._btn_fs - 6,
            "bomb-factor high; radio 1 2"));
        this._buttons[play_opts.bomb_factor + 5].Enable();
        
        this._button_transitions = {
            0: {E:1, S:2},
            1: {W:0, S:4},
            2: {N:0, E:3, S:5},
            3: {N:0, W:2, E:4, S:6},
            4: {N:1, W:3, S:7},
            5: {N:2, E:6},
            6: {N:3, W:5, E:7},
            7: {N:4, W:6},
        };
        
        this._selected_button = 1;
        this._buttons[this._selected_button].Select();
    }
}
