/** Skier physics, state machine and sprite. */
const BASE_SPEED = 430, TUCK_SPEED = 610, MAX_ANGLE = 0.7, GRAVITY = 1400, JUMP_VZ = 380;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

class Player {
  constructor() { this.on = () => {}; this.reset(); }

  /** Reset to the start line. */
  reset() {
    Object.assign(this, { x: 0, y: 0, z: 0, vz: 0, heading: 0, speed: 0, tuck: false, state: 'ski', crashT: 0,
      airTime: 0, tricked: false, spinning: false, spin: 0, style: 0, trail: [], lastTrail: 0 });
  }

  /**
   * Advance one frame.
   * @param {number} dt seconds
   * @param {{left:number,right:number,down:boolean,jump:boolean,target:?number}} inp
   */
  update(dt, inp) {
    if (this.state === 'crashed') {
      this.crashT -= dt;
      if (this.crashT <= 0) { this.state = 'ski'; this.speed = 0; this.heading = 0; }
      return;
    }
    if (this.state !== 'ski') return;

    // Steering: keys nudge heading, pointer eases toward a target heading.
    if (inp.target != null) this.heading += clamp(inp.target - this.heading, -5 * dt, 5 * dt);
    else this.heading += (inp.right - inp.left) * 3.2 * dt;
    this.tuck = inp.down;
    if (this.tuck) this.heading -= clamp(this.heading, -6 * dt, 6 * dt);
    this.heading = clamp(this.heading, -2, 2);

    const ang = this.heading * MAX_ANGLE * 0.57;
    let target = BASE_SPEED * Math.pow(Math.cos(ang), 1.6);
    if (this.tuck && Math.abs(this.heading) < 0.6) target = TUCK_SPEED;
    const rate = this.speed < target ? 280 : 520;
    if (this.z <= 0) this.speed += clamp(target - this.speed, -rate * dt, rate * dt);

    // Jump + airborne physics
    if (inp.jump && this.z <= 0) this.launch(JUMP_VZ, true);
    if (this.z > 0 || this.vz > 0) {
      if (this.tuck && !this.tricked) { this.tricked = true; this.spinning = true; this.spin = 0; this.style += 150; this.on('trick', 150); }
      this.vz -= GRAVITY * dt; this.z += this.vz * dt; this.airTime += dt;
      if (this.spinning) { this.spin += dt * 2.4; if (this.spin >= 1) { this.spinning = false; this.spin = 0; } }
      if (this.z <= 0) {
        this.z = 0; this.vz = 0; this.spinning = false;
        if (this.airTime > 0.35) { const b = Math.floor(this.airTime * 100); this.style += b; this.on('land', b); }
      }
    }

    this.x += Math.sin(ang) * this.speed * dt;
    this.y += Math.cos(ang) * this.speed * dt;
    if (this.z <= 0 && this.y - this.lastTrail > 5) {
      this.lastTrail = this.y; this.trail.push([this.x - 3, this.y], [this.x + 3, this.y]);
      if (this.trail.length > 500) this.trail.splice(0, 2);
    }
  }

  /** Leave the ground with the given vertical velocity (ramps use a big one). */
  launch(vz, silent = false) {
    this.z = 0.01; this.vz = vz; this.airTime = 0; this.tricked = false;
    if (silent) this.on('jump');
  }

  /** Wipe out and sit in the snow for a moment. */
  crash() { this.state = 'crashed'; this.crashT = 1.3; this.speed = 0; this.z = 0; this.vz = 0; this.spinning = false; this.on('crash'); }

  /** Draw at screen position (sx, sy = ground contact point). */
  draw(ctx, sx, sy, t) {
    if (this.state === 'eaten') return;
    ctx.fillStyle = 'rgba(40,60,110,.3)';
    ctx.beginPath(); ctx.ellipse(sx, sy, Math.max(4, 11 - this.z / 14), 4, 0, 0, 7); ctx.fill();
    const by = sy - this.z;
    if (this.state === 'crashed') {
      ctx.fillStyle = '#ff5b1f'; ctx.fillRect(sx - 12, by - 8, 20, 8);
      ctx.fillStyle = '#f1c9a0'; ctx.fillRect(sx + 8, by - 10, 8, 8);
      ctx.fillStyle = '#19c3b1'; ctx.fillRect(sx + 8, by - 12, 8, 3);
      ctx.strokeStyle = '#ff5b1f'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(sx - 20, by - 14); ctx.lineTo(sx - 4, by - 22); ctx.moveTo(sx - 18, by + 2); ctx.lineTo(sx + 2, by + 8); ctx.stroke();
      ctx.fillStyle = '#ffd23f';
      for (let i = 0; i < 3; i++) { const a = t * 6 + i * 2.1; ctx.fillRect(sx + 4 + Math.cos(a) * 14, by - 24 + Math.sin(a) * 4, 3, 3); }
      return;
    }
    const ang = this.heading * MAX_ANGLE * 0.57, dx = Math.sin(ang), dy = Math.cos(ang), k = this.tuck ? 6 : 0;
    ctx.save();
    if (this.spinning) { ctx.translate(sx, by - 10); ctx.rotate(this.spin * Math.PI * 2); ctx.translate(-sx, -(by - 10)); }
    ctx.strokeStyle = '#ff5b1f'; ctx.lineWidth = 3; ctx.lineCap = 'square';
    for (const s of [-3, 3]) {
      ctx.beginPath();
      ctx.moveTo(sx + dy * s - dx * 11, by - dx * s - dy * 11 + 1);
      ctx.lineTo(sx + dy * s + dx * 11, by - dx * s + dy * 11 + 1);
      ctx.stroke();
    }
    ctx.fillStyle = '#26232d'; ctx.fillRect(sx - 4 + dx * 2, by - 9 + k / 2, 8, 9 - k / 2);
    ctx.fillStyle = '#ff3d8b'; ctx.fillRect(sx - 5 + dx * 3, by - 21 + k, 10, 13 - k / 2);
    ctx.fillStyle = '#f1c9a0'; ctx.fillRect(sx - 4 + dx * 3, by - 29 + k + 1, 8, 8);
    ctx.fillStyle = '#19c3b1'; ctx.fillRect(sx - 4 + dx * 3, by - 30 + k + 1, 8, 3);
    if (!this.tuck) { ctx.strokeStyle = '#6b6556'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(sx - 6, by - 14); ctx.lineTo(sx - 9, by); ctx.moveTo(sx + 6, by - 14); ctx.lineTo(sx + 9, by); ctx.stroke(); }
    ctx.restore();
  }
}
