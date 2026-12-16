const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const ts = require('typescript');

/** Execute the real frame/collision loop; only React, Canvas drawing and audio are mocked. */
function createGame() {
  const refs = [], effects = [], uiUpdates = [];
  const sounds = [], walletUpdates = [], aimDots = [];
  const frames = new Map(), cleanups = [], storage = new Map(), cache = new Map();
  let now = 0, nextFrame = 0, inputOptions;
  const context = new Proxy({
    arc(x, y, radius) { if (radius === 2.6 && y > 550) aimDots.push({ x, y }); },
  }, { get: (target, key) => target[key] ?? (() => {}) });
  const canvas = { getContext: () => context };
  const react = {
    useRef: value => { const ref = { current: refs.length === 0 ? canvas : value }; refs.push(ref); return ref; },
    useState: initial => [typeof initial === 'function' ? initial() : initial, value => uiUpdates.push(value)],
    useCallback: fn => fn,
    useEffect: fn => effects.push(fn),
  };
  const input = { state: { current: { x: 0, y: 0, pointerX: null, firing: false } }, reset: () => {} };
  const document = { hidden: false, body: { classList: { add() {}, remove() {} } } };
  const modules = {
    react: { __esModule: true, default: react, ...react },
    'react/jsx-runtime': { jsx: () => ({}), jsxs: () => ({}) },
    'lucide-react': new Proxy({}, { get: () => () => null }),
  };
  function load(filename) {
    if (cache.has(filename)) return cache.get(filename);
    const exports = {};
    cache.set(filename, exports);
    const code = ts.transpileModule(fs.readFileSync(filename, 'utf8'), {
      compilerOptions: { module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.ReactJSX, target: ts.ScriptTarget.ES2020 },
    }).outputText;
    vm.runInNewContext(code, {
      exports, document, performance: { now: () => now },
      requestAnimationFrame: callback => { frames.set(++nextFrame, callback); return nextFrame; },
      cancelAnimationFrame: id => frames.delete(id),
      localStorage: { getItem: key => storage.get(key) ?? null, setItem: (key, value) => storage.set(key, value) },
      require: name => {
        if (name in modules) return modules[name];
        if (name.endsWith('/audio')) return { soundManager: new Proxy({}, { get: (_, fn) => (...args) => sounds.push([fn, ...args]) }) };
        if (name.endsWith('/haptics')) return { arcadeHaptic() {} };
        if (name.endsWith('/useArcadeInput')) return { useArcadeInput: options => { inputOptions = options; return input; } };
        const base = path.resolve(path.dirname(filename), name);
        return load(fs.existsSync(base + '.ts') ? base + '.ts' : base + '.tsx');
      },
    }, { filename });
    return exports;
  }
  const { NeonBrickBreaker } = load(path.resolve('src/components/NeonBrickBreaker.tsx'));
  const { progression } = load(path.resolve('src/utils/progression.ts'));
  const { createBossForWave } = load(path.resolve('src/utils/waves.ts'));
  const scores = [];
  NeonBrickBreaker({
    settings: progression.getData().settings, isObscured: false,
    onScoreUpdate: score => scores.push(score), onHighScoreUpdate() {}, onShardsUpdate: amount => walletUpdates.push(amount),
    onOpenShop() {}, onOpenLeaderboard() {}, onTriggerAchievementToast() {},
  });
  effects.forEach(effect => { const cleanup = effect(); if (typeof cleanup === 'function') cleanups.push(cleanup); });
  const state = refs.find(ref => ref.current?.paddle)?.current;
  const obscured = refs.find(ref => typeof ref.current === 'boolean');
  return {
    state, storage, progression, document, obscured, scores, uiUpdates,
    controls: input.state.current, sounds, walletUpdates, aimDots,
    boss: () => createBossForWave(5, 640),
    action: action => inputOptions.onAction(action),
    step(ms = 1000 / 60) {
      aimDots.length = 0;
      now += ms;
      const scheduled = [...frames.values()]; frames.clear();
      assert.equal(scheduled.length, 1, 'exactly one frame must be scheduled');
      scheduled[0](now);
    },
    unmount: () => cleanups.forEach(cleanup => cleanup()),
    frameCount: () => frames.size,
  };
}

test('Overdrive ends on next wave, restart and life loss, restoring the correct music and HUD', () => {
  const game = createGame(), s = game.state;
  function activate() {
    game.action('fire');
    s.overdriveMeter = 100;
    game.action('overdrive');
    assert.ok(s.isOverdriveActive && s.overdriveTimer > 0 && s.balls[0].isPlasma);
  }
  function assertReady(intensity) {
    assert.equal(s.gameState, 'READY');
    assert.equal(s.overdriveTimer, 0);
    assert.equal(s.isOverdriveActive, false);
    assert.equal(s.balls[0].isPlasma, false);
    assert.equal(game.uiUpdates.filter(value => value?.overdrive !== undefined).at(-1).overdrive, 0);
    assert.deepEqual(game.sounds.filter(([key]) => key === 'setBgmIntensity').at(-1), ['setBgmIntensity', intensity]);
  }
  activate();
  s.bricks = [];
  game.step();
  assert.equal(s.gameState, 'WAVE_TRANSITION');
  for (let i = 0; i < 125; i++) game.step();
  assert.equal(s.wave, 2);
  assertReady('normal');
  activate();
  game.action('restart');
  assert.equal(s.wave, 1);
  assertReady('normal');
  activate();
  s.balls = [];
  game.step();
  assertReady('normal');
  s.wave = 5;
  s.boss = game.boss();
  activate();
  s.boss.laserX = s.paddle.x + 10;
  s.boss.laserFiringTimer = 1;
  game.step();
  assertReady('boss');
});

test('READY tracks axes and pointer, keeps the ball attached and launches along its drawn dots', () => {
  const game = createGame(), s = game.state, ball = s.balls[0];
  const initialX = s.paddle.x;
  game.controls.x = -1;
  game.controls.firing = true; // Held fire from the preceding wave cannot launch the next one.
  for (let i = 0; i < 8; i++) game.step();
  assert.ok(s.paddle.x < initialX);
  assert.equal(ball.x, s.paddle.x + s.paddle.width / 2);
  assert.equal(ball.y, s.paddle.y - ball.radius - 2);
  const leftDx = ball.dx;
  game.controls.x = 0;
  game.controls.pointerX = 1;
  for (let i = 0; i < 8; i++) game.step();
  assert.equal(s.paddle.x + s.paddle.width, 640 - 12);
  assert.equal(s.gameState, 'READY');
  assert.equal(ball.attachedToPaddle, true);
  assert.equal(ball.x, s.paddle.x + s.paddle.width / 2);
  assert.notEqual(ball.dx, leftDx);
  assert.ok(game.aimDots.length >= 5);
  const { x, y, dx, dy } = ball;
  assert.ok(dy < 0 && Math.abs(Math.hypot(dx, dy) - ball.speed) < 1e-9);
  for (const dot of game.aimDots) {
    assert.ok(dot.y < y && Math.abs((dot.x - x) * dy - (dot.y - y) * dx) < 1e-8);
  }
  game.action('fire');
  game.step();
  assert.equal(s.gameState, 'PLAYING');
  assert.equal(ball.attachedToPaddle, false);
  assert.equal(ball.x, x + dx);
  assert.equal(ball.y, y + dy);
  assert.equal(game.aimDots.length, 0);
});

test('wall, ceiling, shield node, Guardian, normal and phased brick rebounds keep speed and minimum vertical travel', () => {
  const game = createGame(), s = game.state;
  game.action('fire');
  function check(x, y, dx, dy, signY, signX) {
    s.hitStopTimer = 0;
    const ball = { x, y, dx, dy, speed: Math.hypot(dx, dy), radius: 7, trail: [], color: '#fff' };
    s.balls = [ball];
    game.step();
    assert.equal(Math.sign(ball.dx), signX);
    assert.equal(Math.sign(ball.dy), signY);
    assert.equal(Math.abs(ball.dy), Math.max(1.4, ball.speed * 0.22));
    assert.ok(Math.abs(Math.hypot(ball.dx, ball.dy) - ball.speed) < 1e-9);
  }
  check(20, 440, -10, -0.1, -1, 1);
  check(250, 19, 6, -0.05, 1, 1);
  s.bricks = [{ id: 'target', type: 'armored', hitsRequired: 3, currentHits: 0, x: 250, y: 400, width: 50, height: 24 }];
  check(240, 412, 6, 0.1, 1, -1);
  s.bricks[0].isPhased = true;
  check(240, 412, 6, -0.1, -1, -1);
  check(265, 396, 6, 0, -1, 1);
  s.boss = game.boss();
  s.boss.vx = 0;
  s.boss.shieldNodes[0].angle = -1.5 / 60;
  check(438, 217.5, -6, 0, 1, 1);
  assert.equal(s.boss.shieldNodes[0].hp, 10);
  s.boss.shieldNodes = [];
  check(230, 220, 6, 0, 1, -1);
});

test('final life deposits the Run Bonus once, separately from caught coins, and restart allows a new award', () => {
  const game = createGame(), s = game.state;
  const startingBalance = game.progression.getData().shards;
  game.action('fire');
  s.score = 12999; s.wave = 3; s.maxCombo = 14; s.lives = 1;
  s.shards = [{ x: 320, y: s.paddle.y, vx: 0, vy: 0, value: 2 }];
  s.bossHazards = [1, 2].map(id => ({ id, x: 320, y: s.paddle.y, radius: 9, vx: 0, vy: 0, color: '#fff' }));
  s.balls = [];
  for (let i = 0; i < 30; i++) game.step();
  assert.equal(s.gameState, 'GAMEOVER');
  assert.equal(s.runShards, 2);
  const total = startingBalance + 2 + 12 + 10 + 6;
  assert.deepEqual(game.walletUpdates, [startingBalance + 2, total]);
  assert.equal(JSON.parse(game.storage.get('pocket_neon_save_v2')).shards, total);
  assert.ok(game.uiUpdates.some(value => value?.bonus === 28 && value.maxCombo === 14));
  game.action('restart');
  game.action('fire');
  s.lives = 1; s.score = 1000; s.balls = [];
  game.step();
  assert.equal(game.progression.getData().shards, total + 1);
});

test('combo sounds play once at each milestone through 25x', () => {
  const game = createGame(), s = game.state;
  game.action('fire');
  s.bricks = Array.from({ length: 30 }, (_, id) => ({
    id, x: 100, y: 110, width: 50, height: 20, type: 'normal', hitsRequired: 1, currentHits: 0, scoreValue: 100,
  }));
  s.lasers = s.bricks.map(({ id }) => ({ id, x: 120, y: 120, speedY: 0 }));
  game.step();
  assert.deepEqual(game.sounds.filter(([key]) => key === 'playCombo').map(([, count]) => count), [5, 10, 15, 20, 25]);
});

test('boss defeat advances an empty escort arena and includes the full bonus in the saved high score', () => {
  const game = createGame(), s = game.state;
  s.gameState = 'PLAYING'; s.wave = 5; s.score = 40000; s.bricks = [];
  s.boss = game.boss(); s.boss.hp = 0;
  game.step();
  assert.equal(s.boss, null);
  assert.equal(s.gameState, 'WAVE_TRANSITION');
  assert.equal(s.score, 51000);
  assert.equal(game.progression.getData().highScore, 51000);
  assert.equal(JSON.parse(game.storage.get('pocket_neon_save_v2')).highScore, 51000);
  const awarded = s.score;
  game.step();
  assert.equal(s.score, awarded, 'completion awards only once');
});

test('boss laser and overlapping hazards cannot consume multiple lives or persist into respawn', () => {
  const game = createGame(), s = game.state;
  s.gameState = 'PLAYING'; s.wave = 5; s.boss = game.boss();
  s.boss.laserX = s.paddle.x + s.paddle.width / 2;
  s.boss.laserFiringTimer = 1.2; s.boss.laserWarningTimer = 3; s.boss.attackCooldown = 0;
  s.bossHazards = [1, 2, 3].map(id => ({ id, x: s.paddle.x, y: s.paddle.y, radius: 9, vx: 0, vy: 0, color: '#fff' }));
  game.step();
  assert.equal(s.lives, 2); assert.equal(s.gameState, 'READY');
  assert.equal(s.boss.laserFiringTimer, 0); assert.equal(s.bossHazards.length, 0);
  game.action('fire');
  for (let i = 0; i < 15; i++) game.step();
  assert.equal(s.lives, 2);
});

test('multiple hazard orb overlaps do not crash or cause repeated same-frame deaths', () => {
  const game = createGame(), s = game.state;
  s.gameState = 'PLAYING';
  s.bossHazards = [1, 2, 3].map(id => ({ id, x: s.paddle.x + 5, y: s.paddle.y, radius: 9, vx: 0, vy: 0, color: '#fff' }));
  game.step();
  assert.equal(s.lives, 2); assert.equal(s.gameState, 'READY');
  assert.equal(s.bossHazards.length, 0);
});

test('wave countdown freezes under menus and hidden tabs, resumes, and cannot outlive restart or unmount', () => {
  const game = createGame(), s = game.state;
  s.gameState = 'PLAYING'; s.bricks = []; game.step();
  assert.equal(s.waveTransitionRemaining, 2);
  for (let i = 0; i < 65; i++) game.step();
  assert.equal(game.uiUpdates.includes(1), true, 'countdown text updates to one second');
  const remaining = s.waveTransitionRemaining;
  game.obscured.current = true;
  for (let i = 0; i < 150; i++) game.step();
  assert.equal(s.waveTransitionRemaining, remaining); assert.equal(s.wave, 1);
  game.obscured.current = false; game.document.hidden = true; game.step(5000);
  assert.equal(s.waveTransitionRemaining, remaining);
  game.document.hidden = false;
  for (let i = 0; i < 60; i++) game.step();
  assert.equal(s.wave, 2); assert.equal(s.gameState, 'READY');
  s.gameState = 'WAVE_TRANSITION'; s.waveTransitionRemaining = .02;
  game.action('restart'); game.step(50);
  assert.equal(s.wave, 1); assert.equal(s.waveTransitionRemaining, 0);
  game.unmount(); assert.equal(game.frameCount(), 0);
});

test('mid-run chassis selection stays queued until a new run', () => {
  const game = createGame(), s = game.state;
  game.progression.addShards(1000); game.progression.unlockChassis('titan');
  s.gameState = 'WAVE_TRANSITION'; s.waveTransitionRemaining = .01;
  game.step();
  assert.equal(s.paddle.chassis, 'vanguard'); assert.equal(s.paddle.baseWidth, 110);
  game.action('restart');
  assert.equal(s.paddle.chassis, 'titan'); assert.equal(s.paddle.baseWidth, 135); assert.equal(s.lives, 4);
  assert.equal(game.scores.at(-1), 0, 'new run clears cabinet score immediately');
});

test('boss-first clears still require escort bricks, then transition when the final brick is shot', () => {
  const game = createGame(), s = game.state;
  s.gameState = 'PLAYING'; s.wave = 5; s.boss = game.boss(); s.boss.hp = 0;
  s.bricks = [{ id: 'escort', x: 200, y: 200, width: 60, height: 20, type: 'normal', hitsRequired: 1, currentHits: 0, color: '#fff', glowColor: '#fff', scoreValue: 100 }];
  game.step();
  assert.equal(s.boss, null); assert.equal(s.gameState, 'PLAYING');
  s.lasers = [{ id: 'last-shot', x: 210, y: 210, width: 5, height: 16, speedY: 0, color: '#fff' }];
  for (let i = 0; i < 10; i++) game.step();
  assert.equal(s.bricks.length, 0); assert.equal(s.gameState, 'WAVE_TRANSITION');
  assert.equal(s.score, 11100);
});

test('pause and resume preserve an in-progress wave countdown', () => {
  const game = createGame(), s = game.state;
  s.gameState = 'PLAYING'; s.bricks = []; game.step();
  game.action('pause'); assert.equal(s.gameState, 'PAUSED');
  for (let i = 0; i < 130; i++) game.step();
  assert.equal(s.waveTransitionRemaining, 2);
  game.action('pause'); assert.equal(s.gameState, 'WAVE_TRANSITION');
  for (let i = 0; i < 125; i++) game.step();
  assert.equal(s.wave, 2); assert.equal(s.gameState, 'READY');
});

test('ball movement and buff timers stay consistent at 30, 60 and 120 Hz', () => {
  const results = [30, 60, 120].map(rate => {
    const game = createGame(), s = game.state;
    s.gameState = 'PLAYING'; s.powerUpTimers.laser = 4;
    s.balls = [{ id: 'probe', x: 200, y: 400, dx: 1, dy: 0, speed: 1, radius: 7, color: '#fff', attachedToPaddle: false, trail: [] }];
    for (let i = 0; i < rate; i++) game.step(1000 / rate);
    return { x: s.balls[0].x, timer: s.powerUpTimers.laser };
  });
  for (const result of results) {
    assert.equal(result.x, 260);
    assert.ok(Math.abs(result.timer - 3) < .0001);
  }
});

test('buff countdown publication does not trigger a React state change every simulation tick', () => {
  const game = createGame(), s = game.state;
  s.gameState = 'PLAYING';
  for (let i = 0; i < 60; i++) game.step();
  const buffUpdates = game.uiUpdates.filter(value => value && typeof value === 'object' && 'laser' in value && 'overdrive' in value);
  assert.equal(buffUpdates.length, 2, 'initialization and first publication only; unchanged timers do not publish');
});

test('Angkor Wat wave generates temple relics whose destruction triggers Angkor Blessing overdrive charge', () => {
  const game = createGame(), s = game.state;
  const relic = s.bricks.find(b => b.type === 'templeRelic');
  assert.ok(relic, 'Wave 1 Angkor Wat formation includes Sacred Temple Relic bricks');
  s.gameState = 'PLAYING';
  s.bricks = [relic];
  s.lasers = [{ id: 'relic-shot', x: relic.x + relic.width / 2, y: relic.y + relic.height / 2, width: 5, height: 16, speedY: 0, color: '#fff' }];
  game.step();
  assert.equal(s.relicsAwakened, 1);
  assert.ok(s.overdriveMeter >= 22, 'Temple Relic awards normal +18 Angkor Blessing overdrive charge');
});

test('boss laser telegraph tracks center, locks position for final 0.55s, and fires on the exact telegraphed column', () => {
  const game = createGame(), s = game.state;
  s.gameState = 'PLAYING';
  s.wave = 5;
  s.bricks = [];
  s.boss = game.boss();
  s.boss.x = 120;
  s.boss.vx = 2;
  s.boss.laserWarningTimer = 1.0;
  s.boss.laserFiringTimer = 0;
  s.boss.attackCooldown = 99;
  s.paddle.x = 500; // Keep paddle safely away from beam

  // Step while tracking (> 0.55s): boss moves and laserX tracks boss center.
  for (let i = 0; i < 20; i++) game.step();
  assert.ok(s.boss.x > 120, 'boss still moves before lock-on window');
  assert.equal(s.boss.laserX, s.boss.x + s.boss.width / 2, 'warning tracks boss center');

  // Enter lock-on window (<= 0.55s): boss stops moving and holds locked column until fire.
  for (let i = 0; i < 10; i++) game.step();
  const lockedX = s.boss.x;
  const lockedLaserX = s.boss.laserX;
  assert.equal(lockedLaserX, lockedX + s.boss.width / 2);

  // Advance through the rest of lock-on and into firing.
  for (let i = 0; i < 40; i++) game.step();
  assert.ok(s.boss.laserFiringTimer > 0, 'boss beam is firing');
  assert.equal(s.boss.x, lockedX, 'boss stays locked during lock-on and beam fire');
  assert.equal(s.boss.laserX, lockedLaserX, 'lethal beam matches telegraphed column');
});

test('Emergency Barrier upgrade tiers grant 1 charge per tier plus chassis bonus and shield pickups add charges', () => {
  const game = createGame();
  game.progression.addShards(5000);
  game.progression.upgradeTier('emergencyBarrier');
  game.progression.upgradeTier('emergencyBarrier');
  game.progression.upgradeTier('emergencyBarrier'); // LV 3
  game.progression.unlockChassis('garuda'); // hasBarrierShield: true (+1 bonus)

  game.action('restart');
  const s = game.state;
  assert.equal(s.barrierCharges, 4, 'LV 3 barrier + Garuda chassis yields 4 charges');
  assert.equal(s.barrierFloorActive, true);

  s.gameState = 'PLAYING';
  s.boss = null;
  // Drop ball 4 times: each should bounce and consume 1 charge without losing a life.
  for (let expectedLeft = 3; expectedLeft >= 0; expectedLeft--) {
    s.balls = [{ id: `b-${expectedLeft}`, x: 320, y: 730, dx: 0, dy: 5, speed: 5, radius: 7, color: '#fff', attachedToPaddle: false, trail: [] }];
    game.step();
    assert.equal(s.barrierCharges, expectedLeft);
    assert.equal(s.lives, 4, 'barrier save preserves lives');
  }
  assert.equal(s.barrierFloorActive, false, 'floor deactivates once charges hit 0');

  // Catching a shield power-up grants +1 charge and re-enables the barrier floor.
  s.powerUps = [{ id: 'pw-shield', x: s.paddle.x + s.paddle.width / 2, y: s.paddle.y, width: 30, height: 18, speedY: 0, type: 'shield', color: '#38bdf8' }];
  game.step();
  assert.equal(s.barrierCharges, 1);
  assert.equal(s.barrierFloorActive, true);
});

test('boss body, shield nodes, and phased bricks separate the ball cleanly without multi-frame trapping', () => {
  const game = createGame(), s = game.state;
  s.gameState = 'PLAYING';
  s.wave = 5;
  s.boss = game.boss();
  s.boss.vx = 0;
  s.boss.attackCooldown = 99;
  s.boss.laserWarningTimer = 99;
  const startHp = s.boss.hp;

  // Hit boss from the left side moving right into its hitbox.
  s.balls = [{
    id: 'side-boss', x: s.boss.x - 2, y: s.boss.y + s.boss.height / 2,
    dx: 4, dy: 0, speed: 4, radius: 7, color: '#fff', attachedToPaddle: false, trail: [],
  }];
  game.step();
  assert.equal(s.boss.hp, startHp - 4, 'boss takes single hit');
  assert.ok(s.balls[0].x <= s.boss.x - s.balls[0].radius, 'ball separated outside boss left edge');
  assert.ok(s.balls[0].dx < 0, 'ball bounced away horizontally');

  // Reset hit-stop from boss impact before testing phased brick separation.
  s.hitStopTimer = 0;
  s.boss = null;
  s.bricks = [{
    id: 'phased-1', x: 300, y: 300, width: 50, height: 22, type: 'phase',
    hitsRequired: 1, currentHits: 0, color: '#38bdf8', glowColor: '#38bdf8', scoreValue: 350,
    isPhased: true, phaseTimer: 0,
  }];
  s.balls = [{
    id: 'side-phase', x: 296, y: 311, dx: 4, dy: 0, speed: 4, radius: 7,
    color: '#fff', attachedToPaddle: false, trail: [],
  }];
  game.step();
  assert.equal(s.bricks[0].currentHits, 0, 'phased brick takes no damage');
  assert.ok(s.balls[0].x <= 300 - s.balls[0].radius, 'ball separated outside phased brick');
  assert.ok(s.balls[0].dx < 0, 'ball bounced horizontally off phased brick side');
});

test('power-up catch hitbox is centered on pw.x and matches rendered capsule bounds', () => {
  const game = createGame(), s = game.state;
  s.gameState = 'PLAYING';
  s.paddle.x = 200;
  s.paddle.width = 110; // paddle spans [200, 310]
  s.bricks = [{ id: 'keep-playing', x: 50, y: 120, width: 40, height: 20, type: 'normal', hitsRequired: 1, currentHits: 0, color: '#fff', glowColor: '#fff', scoreValue: 100 }];
  s.balls = [{ id: 'keep-alive', x: 320, y: 400, dx: 0, dy: -2, speed: 2, radius: 7, color: '#fff', attachedToPaddle: false, trail: [] }];

  // Capsule centered at 330 (rendered [315, 345]) is outside paddle [200, 310] — must NOT catch.
  // Dist from paddle center (255) to 330 is 75 > magnetRadius (60), so no magnet pull.
  s.powerUps = [{ id: 'miss', x: 330, y: s.paddle.y, width: 30, height: 18, speedY: 0, type: 'widePaddle', color: '#39ff14' }];
  game.step();
  assert.equal(s.powerUps.length, 1, 'capsule outside right paddle edge is not caught');

  // Capsule centered at 190 (rendered [175, 205]) overlaps paddle left edge (200) — MUST catch!
  // Dist from paddle center (255) to 190 is 65 > magnetRadius (60), so catch is purely from centered hitbox.
  s.powerUps = [{ id: 'hit-left', x: 190, y: s.paddle.y, width: 30, height: 18, speedY: 0, type: 'widePaddle', color: '#39ff14' }];
  game.step();
  assert.equal(s.powerUps.length, 0, 'capsule overlapping left edge via centered half-width is caught');
  assert.ok(s.powerUpTimers.widePaddle > 0, 'widePaddle buff activated');
});

test('wave formations, gold carriers, and bosses maintain top HUD clearance', () => {
  const game = createGame(), s = game.state;
  const minWave1Y = Math.min(...s.bricks.map(b => b.y));
  assert.ok(minWave1Y >= 100, `Wave 1 bricks start at y=${minWave1Y} (>= 100) below HUD`);

  // Check Boss wave clearance
  const boss = game.boss();
  assert.ok(boss.y >= 185, `Wave 5 boss spawns at y=${boss.y} (>= 185) below Boss HP bar & HUD`);
});

function createInput(isReady = () => false) {
  const listeners = {};
  const dispatched = [];
  const react = {
    useRef: value => ({ current: value }),
    useState: initial => [typeof initial === 'function' ? initial() : initial, () => {}],
    useCallback: fn => fn,
    useEffect: fn => fn(),
  };
  const code = ts.transpileModule(fs.readFileSync(path.resolve('src/hooks/useArcadeInput.ts'), 'utf8'), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 },
  }).outputText;
  class FakeHTMLElement {
    constructor(tag) { this.tag = tag; }
    closest(sel) { return sel.split(',').some(s => s.trim() === this.tag) ? this : null; }
  }
  const exports = {};
  vm.runInNewContext(code, {
    exports,
    HTMLElement: FakeHTMLElement,
    performance: { now: () => 0 },
    matchMedia: () => ({ matches: false }),
    window: {
      addEventListener: (type, fn) => { listeners[type] = fn; },
      removeEventListener: () => {},
    },
    document: { hidden: false, addEventListener: () => {}, removeEventListener: () => {} },
    require: name => {
      if (name === 'react') return { __esModule: true, default: react, ...react };
      if (name.endsWith('/haptics')) return { arcadeHaptic() {} };
      throw new Error(`unexpected require: ${name}`);
    },
  }, { filename: 'useArcadeInput.ts' });

  const input = exports.useArcadeInput({
    enabled: true,
    isReady,
    onAction: a => dispatched.push(a),
    onInterrupt: () => {},
  });
  return { input, listeners, dispatched, FakeHTMLElement };
}

test('READY touch drags aim without firing, taps launch on release, and gameplay touches fire immediately', () => {
  let ready = true;
  const { input, dispatched } = createInput(() => ready);
  const target = {
    getBoundingClientRect: () => ({ left: 0, width: 320 }),
    setPointerCapture() {}, hasPointerCapture: () => true, releasePointerCapture() {},
  };
  const touch = x => ({ currentTarget: target, pointerType: 'touch', pointerId: 1, clientX: x, clientY: 200, preventDefault() {} });
  const canvas = input.canvasProps;
  canvas.onPointerDown(touch(100));
  canvas.onPointerMove(touch(240));
  assert.equal(input.state.current.pointerX, 0.75);
  canvas.onPointerUp(touch(240));
  assert.deepEqual(dispatched, []);
  canvas.onPointerDown(touch(200));
  assert.equal(input.state.current.pointerX, null);
  assert.deepEqual(dispatched, []);
  canvas.onPointerUp(touch(201));
  assert.deepEqual(dispatched, ['fire']);
  ready = false;
  canvas.onPointerDown(touch(80));
  assert.deepEqual(dispatched, ['fire', 'fire']);
  assert.equal(input.state.current.pointerX, 0.25);
});

test('Space key launches/fires instead of re-clicking focused cabinet buttons while active', () => {
  const { listeners, dispatched, FakeHTMLElement } = createInput();

  const buttonTarget = new FakeHTMLElement('button');
  let downPrevented = false;
  let upPrevented = false;
  listeners.keydown({ code: 'Space', repeat: false, target: buttonTarget, preventDefault() { downPrevented = true; } });
  listeners.keyup({ code: 'Space', target: buttonTarget, preventDefault() { upPrevented = true; } });
  assert.equal(downPrevented, true, 'Space keydown prevents native button click');
  assert.equal(upPrevented, true, 'Space keyup prevents native button activation');
  assert.deepEqual(dispatched, ['fire'], 'Space triggers gameplay fire instead of focused RESET/PAUSE button');

  const inputTarget = new FakeHTMLElement('input');
  let inputDownPrevented = false;
  let inputUpPrevented = false;
  listeners.keydown({ code: 'Space', repeat: false, target: inputTarget, preventDefault() { inputDownPrevented = true; } });
  listeners.keyup({ code: 'Space', target: inputTarget, preventDefault() { inputUpPrevented = true; } });
  assert.equal(inputDownPrevented, false, 'text inputs retain normal Space behavior');
  assert.equal(inputUpPrevented, false, 'text inputs retain normal Space keyup');
});
