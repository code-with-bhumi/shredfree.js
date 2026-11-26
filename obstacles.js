/** Procedural world: hash-based static obstacles, roaming hazards and their sprites. */
const CELL = 104;
/** Half-extents (w,h) of ground footprint and the jump height (z) needed to clear each type. */
const TYPES = {
  pine: { w: 9, h: 6, z: 60 }, dead: { w: 8, h: 6, z: 52 }, rock: { w: 14, h: 7, z: 22 },
  mogul: { w: 18, h: 8, z: 14 }, ramp: { w: 24, h: 8, z: 6 }, dog: { w: 9, h: 6, z: 18 }, board: { w: 9, h: 6, z: 24 },
};

/** Deterministic 2D hash -> [0,1). Lets us generate an endless world without storing it. */
function hash(a, b) {
  let h = (Math.imul(a | 0, 374761393) + Math.imul(b | 0, 668265263)) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

class World {
  constructor() { this.reset(); }

  reset() { this.dyn = []; this.used = new Set(); this.spawnT = 3; this.n = 0; }

  /** The static obstacle (or null) belonging to grid cell (cx, cy). */
  cell(cx, cy) {
    if (cy < 4 || hash(cx, cy) > Math.min(0.5, 0.22 + cy / 1400)) return null;
    const r = hash(cx + 977, cy + 31);
    const type = r < 0.34 ? 'pine' : r < 0.44 ? 'dead' : r < 0.6 ? 'rock' : r < 0.87 ? 'mogul' : 'ramp';
    return { id: cx + ',' + cy, type, x: cx * CELL + hash(cx + 5, cy + 9) * CELL, y: cy * CELL + hash(cx + 11, cy + 3) * CELL };
  }

  /** Spawn and move dogs / beginner snowboarders. */
  update(dt, camX, camY, W, H, dist) {
    this.spawnT -= dt;
    if (dist > 250 && this.spawnT <= 0) {
      this.spawnT = 2 + Math.random() * 3;
      const dir = Math.random() < 0.5 ? -1 : 1, dog = Math.random() < 0.5;
      this.dyn.push({ id: 'd' + this.n++, type: dog ? 'dog' : 'board', dir, x: camX - dir * (W / 2 + 40),
        y: camY + H * 0.5 + Math.random() * H * 0.45, vx: dir * (dog ? 135 : 100), vy: dog ? 15 : 70 });
    }
    for (const d of this.dyn) { d.x += d.vx * dt; d.y += d.vy * dt; }
    this.dyn = this.dyn.filter(d => Math.abs(d.x - camX) < W / 2 + 120 && d.y > camY - 100);
  }

  /** All drawable obstacles inside the viewport. */
  visible(camX, camY, W, H) {
    const out = [], x0 = Math.floor((camX - W / 2 - 60) / CELL), x1 = Math.floor((camX + W / 2 + 60) / CELL);
    const y0 = Math.floor((camY - 20) / CELL), y1 = Math.floor((camY + H + 80) / CELL);
    for (let cx = x0; cx <= x1; cx++) for (let cy = y0; cy <= y1; cy++) { const o = this.cell(cx, cy); if (o) out.push(o); }
    return out.concat(this.dyn);
  }

  /** First obstacle overlapping the player, or null. Each obstacle only triggers once. */
  hit(p) {
    const cx = Math.floor(p.x / CELL), cy = Math.floor(p.y / CELL), list = this.dyn.slice();
    for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) { const o = this.cell(cx + i, cy + j); if (o) list.push(o); }
    for (const o of list) {
      const t = TYPES[o.type];
      if (this.used.has(o.id) || Math.abs(p.x - o.x) > t.w + 6 || Math.abs(p.y - o.y) > t.h + 4) continue;
      if (o.type === 'ramp' ? p.z < 6 : p.z < t.z) return o;
    }
    return null;
  }

  /** Sparse snow speckles so the scrolling is visible on the white slope. */
  drawGround(ctx, camX, camY, W, H) {
    ctx.fillStyle = '#c4d8ee';
    const x0 = Math.floor((camX - W / 2) / CELL), x1 = Math.floor((camX + W / 2) / CELL);
    for (let cx = x0; cx <= x1; cx++) for (let cy = Math.floor(camY / CELL); cy <= Math.floor((camY + H) / CELL); cy++)
      for (let k = 0; k < 3; k++)
        ctx.fillRect(Math.round(cx * CELL + hash(cx + k, cy * 3) * CELL - camX + W / 2), Math.round(cy * CELL + hash(cx, cy + k * 7) * CELL - camY), 4, 2);
  }
}

const tri = (ctx, x1, y1, x2, y2, x3, y3) => { ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.lineTo(x3, y3); ctx.fill(); };

/** Draw an obstacle sprite with its ground point at (x, y). */
function drawItem(ctx, o, x, y, t) {
  x = Math.round(x); y = Math.round(y);
  switch (o.type) {
    case 'pine':
      ctx.fillStyle = '#5a3a22'; ctx.fillRect(x - 3, y - 9, 6, 9);
      for (let i = 0; i < 3; i++) {
        const top = y - 60 + i * 15, w = 12 + i * 5;
        ctx.fillStyle = '#1d6b45'; tri(ctx, x, top, x - w, top + 26, x + w, top + 26);
        ctx.fillStyle = '#eef6ff'; tri(ctx, x, top, x - 5, top + 9, x + 5, top + 9);
      }
      break;
    case 'dead':
      ctx.fillStyle = '#6b5a4a'; ctx.fillRect(x - 3, y - 46, 6, 46);
      ctx.fillRect(x - 15, y - 36, 12, 3); ctx.fillRect(x - 15, y - 44, 3, 10); ctx.fillRect(x + 3, y - 28, 13, 3); ctx.fillRect(x + 13, y - 38, 3, 12);
      ctx.fillStyle = '#eef6ff'; ctx.fillRect(x - 3, y - 46, 6, 3);
      break;
    case 'rock':
      ctx.fillStyle = '#6f7480'; tri(ctx, x - 14, y, x - 4, y - 18, x + 14, y);
      ctx.fillStyle = '#9097a3'; tri(ctx, x - 4, y - 18, x + 6, y - 12, x - 9, y - 4);
      ctx.fillStyle = '#eef6ff'; ctx.fillRect(x - 5, y - 19, 7, 3);
      break;
    case 'mogul':
      ctx.fillStyle = '#b4cbe6'; ctx.beginPath(); ctx.ellipse(x, y - 3, 20, 8, 0, 0, 7); ctx.fill();
      ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.ellipse(x - 2, y - 6, 15, 5, 0, 0, 7); ctx.fill();
      break;
    case 'ramp': {
      const c = ['#ff3d8b', '#ff5b1f', '#ffd23f', '#19c3b1', '#4a7bff'];
      ctx.fillStyle = '#0e0c12'; ctx.fillRect(x - 25, y - 1, 50, 3);
      c.forEach((col, i) => { ctx.fillStyle = col; ctx.fillRect(x - 24, y - 16 + i * 3, 48, 3); });
      break;
    }
    case 'dog': {
      const f = o.dir, leg = Math.sin(t * 20) * 2;
      ctx.fillStyle = '#8a5a2b'; ctx.fillRect(x - 8, y - 11, 16, 7);
      ctx.fillRect(x + f * 8 - 3, y - 15, 7, 7); ctx.fillRect(x - f * 10 - 1, y - 14, 3, 5);
      ctx.fillStyle = '#0e0c12'; ctx.fillRect(x + f * 11 - 1, y - 12, 2, 2);
      ctx.fillStyle = '#5c3a1b'; ctx.fillRect(x - 7, y - 4, 3, 4 + leg / 2); ctx.fillRect(x + 4, y - 4, 3, 4 - leg / 2);
      break;
    }
    case 'board':
      ctx.fillStyle = '#19c3b1'; ctx.fillRect(x - 11, y - 3, 22, 4);
      ctx.fillStyle = '#4a7bff'; ctx.fillRect(x - 4, y - 18, 8, 13);
      ctx.fillStyle = '#f1c9a0'; ctx.fillRect(x - 3, y - 25, 6, 6);
      ctx.fillStyle = '#ffd23f'; ctx.fillRect(x - 3, y - 26, 6, 3);
      break;
  }
}
