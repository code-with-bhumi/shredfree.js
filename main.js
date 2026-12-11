/** Entry point: input, game states, HUD and the delta-time game loop. */




let W = 800, H = 520;
const PX_PER_M = 12, YETI_EVERY = 2000, YETI_SAFE = 500;
const $ = id => document.getElementById(id);
const canvas = $('game'), ctx = canvas.getContext('2d');

const sfx = new Sfx(), player = new Player(), world = new World(), yeti = new Yeti();
const keys = {}, ptr = { x: 0, y: 0, active: false };
let state = 'menu', jumpQ = false, camX = 0, camY = 0, nextYeti = YETI_EVERY, shake = 0, best = loadBest();

/* ---------- helpers ---------- */
function loadBest() { try { return +localStorage.getItem('shredfree.best') || 0; } catch { return 0; } }
function saveBest() { try { localStorage.setItem('shredfree.best', best); } catch { /* storage blocked */ } }
const cache = {};
function setText(id, v) { if (cache[id] !== v) { cache[id] = v; $(id).textContent = v; } }
function banner(text, color = '#ffd23f') {
  const b = $('banner'); b.textContent = text; b.style.color = color;
  b.classList.remove('pop'); void b.offsetWidth; b.classList.add('pop');
}
function show(id, on) { $(id).hidden = !on; }

/* ---------- player events ---------- */
player.on = (name, v) => {
  if (name === 'jump') sfx.jump();
  else if (name === 'crash') { sfx.crash(); shake = 0.3; banner('WIPEOUT', '#ff3d8b'); }
  else if (name === 'trick') { sfx.bonus(); banner('KICKFLIP +150', '#19c3b1'); }
  else if (name === 'land') { sfx.bonus(); banner('AIR +' + v); }
};

/* ---------- state control ---------- */
function startGame() {
  sfx.init();
  player.reset(); world.reset(); yeti.reset();
  nextYeti = YETI_EVERY; camX = 0; camY = -H * 0.3; state = 'play';
  ['ov-start', 'ov-pause', 'ov-over'].forEach(id => show(id, false));
  $('btn-start').blur();
}
function togglePause() {
  if (state === 'play') { state = 'paused'; show('ov-pause', true); }
  else if (state === 'paused') { state = 'play'; show('ov-pause', false); }
}
/** Exit: leave the current run and return to the start menu. */
function exitToMenu() {
  state = 'menu';
  show('ov-pause', false); show('ov-over', false); show('ov-start', true);
  player.reset(); world.reset(); yeti.reset(); camX = 0; camY = -H * 0.3;
}
function gameOver(eaten) {
  state = 'over';
  const d = Math.floor(player.y / PX_PER_M), total = d + player.style, record = total > best;
  if (record) { best = total; saveBest(); }
  $('over-title').textContent = eaten ? 'EATEN BY YETI' : 'RUN OVER';
  $('over-stats').textContent = `${d} m + ${player.style} style = ${total} pts${record ? '  NEW HIGH SCORE!' : ''}`;
  show('ov-pause', false); show('ov-over', true);
}

/* ---------- input ---------- */
const JUMP_KEYS = ['Space', 'ArrowUp', 'KeyW'];
addEventListener('keydown', e => {
  if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code)) e.preventDefault();
  if (e.code === 'KeyP' && !e.repeat) togglePause();
  if (JUMP_KEYS.includes(e.code) && !e.repeat) jumpQ = true;
  keys[e.code] = true; ptr.active = false; sfx.init();
});
addEventListener('keyup', e => { keys[e.code] = false; });
addEventListener('blur', () => { if (state === 'play') togglePause(); });
function setPtr(e) {
  const r = canvas.getBoundingClientRect();
  ptr.x = (e.clientX - r.left) * W / r.width; ptr.y = (e.clientY - r.top) * H / r.height;
  ptr.touch = e.pointerType === 'touch'; ptr.active = true;
}
canvas.addEventListener('pointermove', setPtr);
// Mouse click jumps; on touch screens the on-screen JUMP button does that instead.
canvas.addEventListener('pointerdown', e => { setPtr(e); if (!ptr.touch) jumpQ = true; sfx.init(); });
const endTouch = e => { if (e.pointerType === 'touch') ptr.active = false; };
canvas.addEventListener('pointerup', endTouch);
canvas.addEventListener('pointercancel', endTouch);
canvas.addEventListener('contextmenu', e => e.preventDefault());

// On-screen mobile buttons: TUCK is hold-to-boost, JUMP is a tap.
function holdButton(id, code) {
  const b = $(id);
  b.addEventListener('pointerdown', e => { e.preventDefault(); keys[code] = true; sfx.init(); b.classList.add('on'); });
  ['pointerup', 'pointercancel', 'pointerleave'].forEach(n => b.addEventListener(n, () => { keys[code] = false; b.classList.remove('on'); }));
}
holdButton('btn-tuck', 'KeyS');
$('btn-jump').addEventListener('pointerdown', e => { e.preventDefault(); jumpQ = true; sfx.init(); });
$('btn-start').onclick = startGame;
$('btn-again').onclick = startGame;
['btn-exit-top', 'btn-exit', 'btn-exit2'].forEach(id => { $(id).onclick = exitToMenu; });
$('btn-resume').onclick = togglePause;
$('btn-end').onclick = () => gameOver(false);
$('btn-pause').onclick = e => { togglePause(); e.currentTarget.blur(); };
$('btn-mute').onclick = e => {
  sfx.muted = !sfx.muted; e.currentTarget.textContent = sfx.muted ? 'Sound off' : 'Sound on';
  e.currentTarget.setAttribute('aria-pressed', sfx.muted); e.currentTarget.blur();
};

/* ---------- simulation ---------- */
function update(dt) {
  const left = keys.KeyA || keys.ArrowLeft, right = keys.KeyD || keys.ArrowRight;
  const inp = { left: +!!left, right: +!!right, down: !!(keys.KeyS || keys.ArrowDown), jump: jumpQ, target: null };
  jumpQ = false;
  if (ptr.active && !left && !right) {
    const dx = ptr.x - (player.x - camX + W / 2);
    inp.target = Math.abs(dx) < 16 ? 0 : Math.max(-2, Math.min(2, dx / 60));
    if (ptr.y > H * 0.84 && !ptr.touch) inp.down = true;
  }
  player.update(dt, inp);
  if (player.state === 'ski' && player.z <= 0 && player.speed > 120) sfx.carve(player.speed);

  camX += (player.x - camX) * Math.min(1, dt * 8);
  camY = player.y - H * 0.3;
  const dist = player.y / PX_PER_M;
  world.update(dt, camX, camY, W, H, dist);

  const o = player.state === 'ski' ? world.hit(player) : null;
  if (o) {
    world.used.add(o.id);
    if (o.type === 'mogul') { player.speed *= 0.55; sfx.bump(); }
    else if (o.type === 'ramp') { player.launch(720); player.style += 500; sfx.jump(); banner('RAMP! +500', '#ff5b1f'); }
    else player.crash();
  }

  if (!yeti.active && dist >= nextYeti) { yeti.start(player, camY); sfx.roar(); banner('THE YETI!', '#ff3d8b'); }
  if (yeti.active) {
    const r = yeti.update(dt, player);
    if (r === 'caught') { player.state = 'eaten'; sfx.roar(); sfx.chomp(); }
    else if (r === 'done') gameOver(true);
    else if (yeti.mode === 'chase' && dist >= nextYeti + YETI_SAFE) {
      yeti.leave(); player.style += 1000; nextYeti += YETI_EVERY; sfx.bonus(); banner('ESCAPED! +1000', '#19c3b1');
    }
  }
  shake = Math.max(0, shake - dt);
  updateHud();
}

function updateHud() {
  const d = Math.floor(player.y / PX_PER_M);
  setText('hud-dist', d + ' m');
  setText('hud-speed', (player.speed / PX_PER_M).toFixed(1) + ' m/s');
  setText('hud-style', String(player.style));
  setText('hud-best', String(Math.max(best, d + player.style)));
}

/* ---------- rendering ---------- */
function render(t) {
  ctx.fillStyle = '#eef6ff'; ctx.fillRect(0, 0, W, H);
  ctx.save();
  if (shake > 0) ctx.translate((Math.random() - 0.5) * 6, (Math.random() - 0.5) * 6);
  world.drawGround(ctx, camX, camY, W, H);
  ctx.fillStyle = '#b4c6dc';
  for (const [x, y] of player.trail) { const sy = y - camY; if (sy > -4 && sy < H) ctx.fillRect(Math.round(x - camX + W / 2), Math.round(sy), 2, 3); }

  const items = world.visible(camX, camY, W, H);
  items.push({ type: 'player', x: player.x, y: player.y });
  if (yeti.active) items.push({ type: 'yeti', x: yeti.x, y: yeti.y });
  items.sort((a, b) => a.y - b.y);
  for (const it of items) {
    const sx = it.x - camX + W / 2, sy = it.y - camY;
    if (it.type === 'player') player.draw(ctx, sx, sy, t);
    else if (it.type === 'yeti') yeti.draw(ctx, sx, sy);
    else drawItem(ctx, it, sx, sy, t);
  }
  ctx.restore();
}

/* ---------- main loop (dt-normalised so speed is refresh-rate independent) ---------- */
let last = performance.now();
function frame(now) {
  const dt = Math.min((now - last) / 1000, 0.05);
  last = now;
  if (state === 'play') update(dt);
  render(now / 1000);
  requestAnimationFrame(frame);
}
/** Keep the logical canvas matched to the window's aspect ratio (phones in portrait, wide desktops). */
function resize() {
  H = 520; W = Math.max(300, Math.min(1000, Math.round(H * innerWidth / innerHeight)));
  canvas.width = W; canvas.height = H; ctx.imageSmoothingEnabled = false;
}
addEventListener('resize', resize);
resize();
camY = -H * 0.3;
setText('hud-best', String(best));
requestAnimationFrame(frame);
