// Sky Hoffert
// Everything drawn in the 8Bomb world.

class Draw_Wall {
    constructor(x, y, w, h) {
        this.x = x;
        this.y = y;
        this.left = x - w/2;
        this.top = y - h/2;
        this.width = w;
        this.height = h;
        this.bottom = y + h/2;
        this.right = x + w/2;
        this.type = "w";

        this._body = Bodies.rectangle(this.x, this.y, this.width, this.height, {isStatic:true});
        this._body.collisionFilter.category = 2;
        this._body.collisionFilter.mask = 3;

        World.add(engine_local.world, [this._body]);
    }

    ApplyTexture() {}

    Tick(dT) {}

    Destroy() {
        World.remove(engine_local.world, [this._body]);
    }

    Update(x, y) {
        this.x = x;
        this.y = y;
    }

    Draw() {
        fore_graphics.lineStyle(0);
        fore_graphics.beginFill(MAP_COLORS[play_opts.map].wall);
        fore_graphics.drawRect(this.left, this.top, this.width, this.height);
        fore_graphics.endFill();
    }
}

class Draw_GroundElement {
    constructor(x, y, w, h) {
        this.x = x;
        this.y = y;
        this.width = w;
        this.height = h;
        this.left = x - w/2;
        this.right = x + w/2;
        this.top = y - h/2;
        this.bottom = y + h/2;
        this.type = "g";
        
        this._body = Bodies.rectangle(this.x, this.y, this.width, this.height, {isStatic:true});
        this._body.collisionFilter.category = 2;
        this._body.collisionFilter.mask = 7;

        World.add(engine_local.world, [this._body]);

        this._texture = null;
        this._sprite = null;
    }
    
    ApplyTexture() {
        const tcfx = textures_cache.ground.width / play_opts.gw;
        const tcfy = textures_cache.ground.height / play_opts.gh;
        this._texture = new PIXI.Texture(textures_cache.ground,
            new PIXI.Rectangle(Sigs((this.left - play_opts.gulx) * tcfx),
            Sigs((this.top - play_opts.guly) * tcfy), Sigs(this.width * tcfx), Sigs(this.height * tcfy)));
        this._sprite = new PIXI.Sprite(this._texture);
        this._sprite.width = this.width;
        this._sprite.height = this.height;
        this._sprite.position.set(this.x, this.y);
        this._sprite.anchor.set(0.5);
        stage.addChild(this._sprite);
    }

    Tick(dT) {}

    Destroy() {
        World.remove(engine_local.world, [this._body]);
        stage.removeChild(this._sprite);
    }

    Update(x, y) {
        this.x = x;
        this.y = y;
    }

    Draw() {
        stage_graphics.lineStyle(0);
        stage_graphics.beginFill(MAP_COLORS[play_opts.map].ground);
        stage_graphics.drawRect(this.left, this.top, this.width, this.height);
        stage_graphics.endFill();
    }
}

class Draw_UserBall {
    constructor(x, y, r, c, tn) {
        this.x = x;
        this.y = y;
        this.radius = r;
        this.color = PIXI.utils.string2hex(c);
        this.type = "u";
        
        this._body = Bodies.circle(this.x, this.y, this.radius, 12);
        this._body.restitution = 0.5;
        this._body.slop = 0.02;
        this._body.collisionFilter.category = 1;
        this._body.collisionFilter.mask = 3;
        World.add(engine_local.world, [this._body]);

        this._texture = null;
        this._texture_num = tn;
        this._tint = null;
        this._sprite = null;

        this._last_speed = 0;
        this._min_speed_for_pebbles = 1.5;
    }
    
    ApplyTexture() {
        this._texture = new PIXI.Texture(textures_cache.ball_sprites, 
            new PIXI.Rectangle(128*this._texture_num, 0, 128, 128));
        this._sprite = new PIXI.Sprite(this._texture);
        this._sprite.width = this.radius*2;
        this._sprite.height = this.radius*2;
        this._sprite.position.set(this.x, this.y);
        this._sprite.anchor.set(0.5);
        this._sprite.tint = this.color;
        stage.addChild(this._sprite);
    }

    Destroy() {
        World.remove(engine_local.world, [this._body]);

        if (this._sprite !== null) {
            stage.removeChild(this._sprite);
        }
    }

    Update(x, y, vx, vy, va, a) {
        this.x = x;
        this.y = y;
        Body.setPosition(this._body, {x:x, y:y});
        Body.setVelocity(this._body, {x:vx, y:vy});
        Body.setAngularVelocity(this._body, va);
        Body.setAngle(this._body, a);

        const new_speed = Math.abs(Math.hypot(vx, vy));
        const diff_speed = Math.abs(new_speed - this._last_speed);

        if (loading_stage === null && diff_speed > this._min_speed_for_pebbles) {
            ui_menu.AddPebbles(this.x, this.y + this.radius, diff_speed);
        }

        this._last_speed = new_speed;
    }

    Tick(dT) {
        this.x = this._body.position.x;
        this.y = this._body.position.y;

        if (this._sprite !== null) {
            this._sprite.position.set(this.x, this.y);
            this._sprite.angle = this._body.angle * RAD_TO_DEG;
        }
    }

    Draw() {}
}

class Draw_Bomb {
    constructor(x, y, r, c, tn=0) {
        this.x = x;
        this.y = y;
        this.radius = r;
        this.color = c;
        this.type = "b";

        this.active = true;

        this._body = NewBomb(this.x, this.y, this.radius);
        this._body.collisionFilter.category = 1;
        this._body.collisionFilter.mask = 3;
        World.add(engine_local.world, [this._body]);

        this._texture = null;
        this._texture_num = tn;
        this._tint = null;
        this._sprite = null;
    }
    
    ApplyTexture() {
        this._texture = new PIXI.Texture(textures_cache.bomb_sprites, 
            new PIXI.Rectangle(0, 128*this._texture_num, 128, 128));
        this._sprite = new PIXI.Sprite(this._texture);
        this._sprite.width = this.radius*2;
        this._sprite.height = this.radius*2;
        this._sprite.position.set(this.x, this.y);
        this._sprite.anchor.set(0.5);
        stage.addChild(this._sprite);
    }

    Destroy() {
        this.active = false;
        World.remove(engine_local.world, [this._body]);
        
        if (this._sprite !== null) {
            stage.removeChild(this._sprite);
        }
    }
    
    Update(x, y, vx, vy, va, a) {
        this.x = x;
        this.y = y;
        Body.setPosition(this._body, {x:x, y:y});
        Body.setVelocity(this._body, {x:vx, y:vy});
        Body.setAngularVelocity(this._body, va);
        Body.setAngle(this._body, a);
    }

    Tick(dT) {
        this.x = this._body.position.x;
        this.y = this._body.position.y;

        if (this._sprite !== null) {
            this._sprite.position.set(this.x, this.y);
            this._sprite.angle = this._body.angle * RAD_TO_DEG;
        }
    }

    Draw() {}
}

class Draw_Pebble {
    constructor(x, y, vx, vy, l) {
        this.x = x;
        this.y = y;
        this._life = l;
        this.color = DarkenColor(MAP_COLORS[play_opts.map].ground);
        
        this._body = Bodies.rectangle(this.x, this.y, 3, 3);
        this._body.collisionFilter.category = 4;
        this._body.collisionFilter.mask = 6;
        Body.setVelocity(this._body, {x:vx, y:vy});
        World.add(engine_local.world, this._body);

        this.active = true;
    }

    Destroy() {
        World.remove(engine_local.world, this._body);
    }

    Tick(dT) {
        if (this.active === false) { return; }

        this.x = this._body.position.x;
        this.y = this._body.position.y;

        this._life -= dT;
        if (this._life < 0) {
            this.active = false;
        }
    }

    Draw() {
        if (this.active === false) { return; }

        stage_graphics.lineStyle(0);
        stage_graphics.beginFill(this.color);
        stage_graphics.drawRect(this.x-1, this.y-1, 3, 3);
        stage_graphics.endFill();
    }
}

class Draw_Pebbles {
    constructor(x, y, m) {
        this.x = x;
        this.y = y;
        this._magnitude = m;

        this._pebbles = [];
        for (let i = 0; i < this._magnitude; i++) {
            const vx = (Math.random() - 0.5) * this._magnitude;
            const vy = -(Math.random() - 0.1) * this._magnitude;
            const life = Math.random() * 3000 + 2000;
            this._pebbles.push(new Draw_Pebble(this.x, this.y, vx, vy, life));
        }

        this.active = true;
    }

    ApplyTexture() {}

    Tick(dT) {
        if (this.active === false) { return; }

        let has_active = false;
        for (let i = 0; i < this._pebbles.length; i++) {
            this._pebbles[i].Tick(dT);
            if (this._pebbles[i].active === false) {
                this._pebbles[i].Destroy();
                this._pebbles.splice(i, 1);
                i--;
            } else {
                has_active = true;
            }
        }

        this.active = has_active;
    }

    Count() { return this._pebbles.length; }

    Destroy() {
        while (this._pebbles.length > 0) {
            this._pebbles[0].Destroy();
            this._pebbles.splice(0, 1);
        }
        this.active = false;
    }

    Draw() {
        if (this.active === false) { return; }
        for (let i = 0; i < this._pebbles.length; i++) {
            this._pebbles[i].Draw();
        }
    }
}

class Draw_BombExplosion {
    constructor(x, y, r, c=MAP_COLORS[play_opts.map].magma) {
        this.x = x;
        this.y = y;
        this.radius = r;
        this._alpha = 1;
        this._color = c;
        this.type = "e";

        this.active = true;

        this._sprite_textures = [];
        this._sprite = null;
        this.ApplyTexture();
    }
    
    ApplyTexture() {
        if (this._sprite !== null) { return; }

        for (let i = 0; i < 12; i++) {
            this._sprite_textures.push(new PIXI.Texture(textures_cache.explosion_sprites,
                new PIXI.Rectangle(128*i, 0, 128, 128)));
        }
        this._sprite = new PIXI.AnimatedSprite(this._sprite_textures);
        this._sprite.position.set(this.x, this.y);
        this._sprite.anchor.set(0.5);
        this._sprite.width = this.radius*2;
        this._sprite.height = this.radius*2;
        this._sprite.loop = false;
        this._sprite.animationSpeed = 0.2;
        this._sprite.play();
        stage.addChild(this._sprite);
    }

    Destroy() {
        stage.removeChild(this._sprite);
    }

    Tick(dT) {
        this.active = this._sprite.playing;
    }

    Draw() {}
}

class Draw_Magma {
    constructor(x, y, w, h) {
        this.x = x;
        this.y = y;
        this.width = w;
        this.height = h;
        this.left = x - w/2;
        this.right = x + w/2;
        this.top = y - h/2;
        this.bottom = y + h/2;
        this.type = "m";
    }
    
    ApplyTexture() {}

    Destroy() {}

    Update(x, y) {
        this.x = x;
        this.y = y;
    }

    Tick(dT) {}

    Draw() {
        fore_graphics.lineStyle(0);
        fore_graphics.beginFill(MAP_COLORS[play_opts.map].magma);
        fore_graphics.drawRect(this.left, this.top, this.width, this.height);
        fore_graphics.endFill();
    }
}

class Draw_Powerup {
    constructor(x, y, r, tn=0) {
        this.x = x;
        this.y = y;
        this.radius = r;
        this.color = tn === 0 ? 0xff0000 : 0xffffff;
        this.type = "p";

        this.active = true;

        this._body = NewPowerup(this.x, this.y, this.radius);
        this._body.collisionFilter.category = 1;
        this._body.collisionFilter.mask = 3;
        World.add(engine_local.world, [this._body]);

        this._texture = null;
        this._texture_num = tn;
        this._tint = this.color;
        this._sprite = null;
    }
    
    ApplyTexture() {
        this._texture = new PIXI.Texture(textures_cache.powerup_sprites,
            new PIXI.Rectangle(this._texture_num, 0, 128, 128));
        this._sprite = new PIXI.Sprite(this._texture);
        this._sprite.width = this.radius*3/2;
        this._sprite.height = this.radius*3/2;
        this._sprite.position.set(this.x, this.y);
        this._sprite.anchor.set(0.5);
        this._sprite.tint = this._tint;
        stage.addChild(this._sprite);
    }

    Destroy() {
        this.active = false;
        World.remove(engine_local.world, [this._body]);
        
        if (this._sprite !== null) {
            stage.removeChild(this._sprite);
        }
    }
    
    Update(x, y, vx, vy, va, a) {
        this.x = x;
        this.y = y;
        Body.setPosition(this._body, {x:x, y:y});
        Body.setVelocity(this._body, {x:vx, y:vy});
        Body.setAngularVelocity(this._body, va);
        Body.setAngle(this._body, a);
    }

    Tick(dT) {
        this.x = this._body.position.x;
        this.y = this._body.position.y;

        if (this._sprite !== null) {
            this._sprite.position.set(this.x, this.y);
            this._sprite.angle = this._body.angle * RAD_TO_DEG;
        }
    }

    Draw() {}
}

// DEBUG: placeholder class
class Draw_BombSpawner {
    constructor() {
        this.x = 0;
        this.y = 0;
        this.width = 0;
        this.height = 0;
        this.type = "bs";
    }
    ApplyTexture() {}
    Tick(dt) {}
    Destroy() {}
    Draw() {}
}
