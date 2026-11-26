/** The Abominable Snowman: chases, eats, or gives up. */
const SPEED = 500;

class Yeti {
  constructor() { this.reset(); }

  reset() { Object.assign(this, { active: false, mode: 'idle', x: 0, y: 0, speed: 0, t: 0, eatT: 0, leaveT: 0 }); }

  /** Spawn just above the top edge of the screen. */
  start(player, camY) {
    Object.assign(this, { active: true, mode: 'chase', x: player.x + (Math.random() < 0.5 ? -160 : 160), y: camY - 140, speed: 300, t: 0 });
  }

  /** Stop chasing and wander back uphill. */
  leave() { this.mode = 'leave'; this.leaveT = 0; }

  /** @returns {?string} 'caught' when he grabs the player, 'done' when the meal is over. */
  update(dt, p) {
    this.t += dt;
    if (this.mode === 'chase') {
      this.speed = Math.min(SPEED, this.speed + 400 * dt);
      const dx = p.x - this.x;
      this.x += Math.sign(dx) * Math.min(Math.abs(dx) * 4, 330) * dt;
      this.y += this.speed * dt;
      if (Math.abs(p.x - this.x) < 22 && Math.abs(p.y - this.y) < 26 && p.z < 40) {
        this.mode = 'eating'; this.eatT = 0; this.x = p.x; this.y = p.y + 1;
        return 'caught';
      }
    } else if (this.mode === 'eating') {
      this.eatT += dt;
      if (this.eatT > 2.4) return 'done';
    } else if (this.mode === 'leave') {
      this.y -= 320 * dt; this.leaveT += dt;
      if (this.leaveT > 2) this.active = false;
    }
    return null;
  }

  /** Draw with ground point at (sx, sy). */
  draw(ctx, sx, sy) {
    const eating = this.mode === 'eating', sw = Math.sin(this.t * 12);
    ctx.save(); ctx.translate(Math.round(sx), Math.round(sy)); ctx.scale(1.3, 1.3);
    ctx.fillStyle = 'rgba(40,60,110,.3)'; ctx.beginPath(); ctx.ellipse(0, 0, 16, 5, 0, 0, 7); ctx.fill();
    ctx.fillStyle = '#cfe6f5';
    ctx.fillRect(-9, -8 + (eating ? 0 : sw * 2), 7, 8); ctx.fillRect(2, -8 - (eating ? 0 : sw * 2), 7, 8);
    ctx.fillStyle = '#f4fbff'; ctx.fillRect(-12, -34, 24, 28);
    ctx.fillStyle = '#cfe6f5'; ctx.fillRect(-12, -12, 24, 4);
    const a = eating ? -6 : sw * 5;
    ctx.fillStyle = '#f4fbff'; ctx.fillRect(-21, -36 + a, 9, 20); ctx.fillRect(12, -36 - a, 9, 20);
    ctx.fillStyle = '#1b1b2f'; ctx.fillRect(-21, -18 + a, 9, 3); ctx.fillRect(12, -18 - a, 9, 3);
    ctx.fillStyle = '#f4fbff'; ctx.fillRect(-10, -48, 20, 15);
    ctx.fillStyle = '#1b1b2f'; ctx.fillRect(-6, -44, 4, 4); ctx.fillRect(2, -44, 4, 4); ctx.fillRect(-7, -47, 14, 2);
    const open = eating ? 3 + Math.abs(Math.sin(this.t * 14)) * 6 : 4;
    ctx.fillStyle = '#b3122c'; ctx.fillRect(-6, -38, 12, open);
    ctx.fillStyle = '#fff'; ctx.fillRect(-5, -38, 3, 2); ctx.fillRect(2, -38, 3, 2);
    ctx.restore();
    if (eating) { ctx.fillStyle = '#ff3d8b'; ctx.font = '700 22px Impact, sans-serif'; ctx.textAlign = 'center'; ctx.fillText('CHOMP!', sx, sy - 80 - (this.eatT % 0.5) * 20); }
  }
}
