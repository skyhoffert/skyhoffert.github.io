/*
Stands in for the netimga server, so that the game can be played alone.
It answers the same messages, but the original server code is lost, so the flying is a new version.
*/

function SoloServer(reply)
{
    const VIEW = 128;       // size of the screen, which the ship is always at the middle of
    const STAR_TILE = 256;  // the stars repeat after this distance
    const TILES = 3;
    const WORLD = STAR_TILE * 2 * TILES; // stars move at half speed, so this brings back the same view
    const NUM_STARS = 26;
    const THRUST = 0.08;
    const DRAG = 0.985;
    const BOT_ROWS = 4;     // the other ships are spread over a grid of this many rows and columns
    const BOT_JITTER = 50;  // how far a circle can be from the middle of its square
    const BOT_TURN = 0.25;  // radians per tick
    const BOT_MAX_SPEED = 1.2;  // per tick, where the player can reach about 5
    const BOT_MOVE_MIN = 15000; // ms before a ship picks a new point to circle
    const BOT_MOVE_MAX = 40000;

    let ship = {x: WORLD/2, y: WORLD/2, vx: 0, vy: 0, rot: Math.PI/2, size: 3};

    // Copies of the tile on every side make space look endless.
    let stars = [];
    for (let i = 0; i < NUM_STARS; i++)
    {
        const x = Math.floor(Math.random() * STAR_TILE);
        const y = Math.floor(Math.random() * STAR_TILE);
        const size = Math.random() < 0.2 ? 2 : 1;
        for (let dx = -STAR_TILE; dx <= STAR_TILE * TILES; dx += STAR_TILE)
        {
            for (let dy = -STAR_TILE; dy <= STAR_TILE * TILES; dy += STAR_TILE)
            {
                stars.push({x: x + dx, y: y + dy, size: size});
            }
        }
    }

    // Other ships, each flying circles around its own point, far from the rest.
    let bots = [];
    for (let i = 0; i < BOT_ROWS * BOT_ROWS; i++)
    {
        const radius = 22 + Math.random() * 35;
        const ang = Math.random() * Math.PI * 2;
        const square = WORLD / BOT_ROWS;
        let b = {
            homeX: (i % BOT_ROWS + 0.5) * square, homeY: (Math.floor(i / BOT_ROWS) + 0.5) * square,
            radius: radius,
            dir: Math.random() < 0.5 ? 1 : -1,
            // Any faster and the thruster couldn't hold the turn.
            speed: Math.min(Math.sqrt(THRUST * radius) * (0.4 + Math.random() * 0.3), BOT_MAX_SPEED * 0.8),
            burning: false,
        };
        PickCenter(b);
        b.ship = {x: b.cx + radius * Math.cos(ang), y: b.cy + radius * Math.sin(ang), vx: 0, vy: 0,
            rot: Math.random() * Math.PI * 2, size: 3};
        bots.push(b);
    }

    // Ships stay in their own square, so that they never bunch up.
    function PickCenter(b)
    {
        b.cx = b.homeX + (Math.random() * 2 - 1) * BOT_JITTER;
        b.cy = b.homeY + (Math.random() * 2 - 1) * BOT_JITTER;
        b.moveAt = Date.now() + BOT_MOVE_MIN + Math.random() * (BOT_MOVE_MAX - BOT_MOVE_MIN);
    }

    // Every ship moves like this: thrust pushes it the way it points, and it drifts otherwise.
    function Fly(s, thrusting)
    {
        if (thrusting)
        {
            s.vx += THRUST * Math.cos(s.rot);
            s.vy -= THRUST * Math.sin(s.rot);
        }
        s.vx *= DRAG;
        s.vy *= DRAG;
        s.x += s.vx;
        s.y += s.vy;
    }

    // Drift until too far off course, then turn and burn until back on it.
    function FlyBot(b)
    {
        if (Date.now() > b.moveAt) { PickCenter(b); }

        const s = b.ship;
        const dist = Math.hypot(s.x - b.cx, s.y - b.cy) || 1;
        const outX = (s.x - b.cx) / dist;
        const outY = (s.y - b.cy) / dist;
        const fix = (b.radius - dist) * 0.04;

        // The velocity that follows the circle, or heads for it from further away.
        let wantX = -outY * b.dir * b.speed + outX * fix;
        let wantY = outX * b.dir * b.speed + outY * fix;
        const slow = Math.min(1, BOT_MAX_SPEED * 0.8 / Math.hypot(wantX, wantY));
        wantX *= slow;
        wantY *= slow;

        const ex = wantX - s.vx;
        const ey = wantY - s.vy;
        const err = Math.hypot(ex, ey);
        if (err > 0.35) { b.burning = true; }
        else if (err < 0.08) { b.burning = false; }

        let aimed = false;
        if (b.burning)
        {
            const turn = Math.atan2(-ey, ex) - s.rot;
            const shortest = Math.atan2(Math.sin(turn), Math.cos(turn));
            s.rot += Math.max(-BOT_TURN, Math.min(BOT_TURN, shortest));
            aimed = Math.abs(shortest) < 0.5;
        }
        Fly(s, aimed);

        const over = Math.hypot(s.vx, s.vy) / BOT_MAX_SPEED;
        if (over > 1)
        {
            s.vx /= over;
            s.vy /= over;
        }
    }

    // The world repeats, so give the copy of a ship that is nearest to the player.
    function Nearest(v, player)
    {
        const d = (((v - player + WORLD/2) % WORLD) + WORLD) % WORLD;
        return player + d - WORLD/2;
    }

    function Send(obj) { reply({data: JSON.stringify(obj)}); }

    function Tick(msg)
    {
        const dx = msg.mouseX - VIEW/2;
        const dy = msg.mouseY - VIEW/2;
        const thrusting = msg.mouseDown && (dx !== 0 || dy !== 0);
        if (thrusting) { ship.rot = Math.atan2(-dy, dx); }
        Fly(ship, thrusting);
        ship.x = (ship.x + WORLD) % WORLD;
        ship.y = (ship.y + WORLD) % WORLD;

        // The player is always the first ship.
        let players = [ship];
        for (let i = 0; i < bots.length; i++)
        {
            FlyBot(bots[i]);
            const s = bots[i].ship;
            players.push({x: Nearest(s.x, ship.x), y: Nearest(s.y, ship.y), rot: s.rot, size: s.size});
        }

        Send({type: "tock", timeSent: msg.timeSent, players: players});
    }

    this.send = function (data)
    {
        const msg = JSON.parse(data);
        if (msg.type === "connect") { Send({type: "connected", clientNum: 0}); }
        else if (msg.type === "getStars") { Send({type: "giveStars", stars: stars}); }
        else if (msg.type === "tick") { Tick(msg); }
    };
}
