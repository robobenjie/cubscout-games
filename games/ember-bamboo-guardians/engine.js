/* The rules live separately from the artwork so they are easy to change. */
(function (root) {
  'use strict';
  const WEAPONS = [
    { name: 'Bamboo Staff', damage: 1, range: 112, color: '#e4c07b', note: 'A trusty beginning.' },
    { name: 'Ironwood Staff', damage: 2, range: 128, color: '#acd0df', note: 'Twice the striking power.' },
    { name: 'Crescent Glaive', damage: 3, range: 147, color: '#bcf3e5', note: 'A wider, stronger sweep.' },
    { name: 'Jade Twin Blades', damage: 4, range: 155, color: '#68fbc7', note: 'A dazzling double strike.' },
    { name: 'Sunfire Spear', damage: 6, range: 183, color: '#ffcf70', note: 'Your legendary final weapon.' }
  ];
  const clamp = (n, a, b) => Math.max(a, Math.min(b, n));
  const distance = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
  class EmberGame {
    constructor(random = Math.random) { this.random = random; this.mode = 'title'; this.events = []; this.resetState(); }
    resetState() {
      this.player = { x: 720, y: 500, hp: 12, angle: -Math.PI / 2, invuln: 0, attack: 0, attackCooldown: 0, dash: 0, dashCooldown: 0, dx: 0, dy: -1, moving: false };
      this.wave = 1; this.score = 0; this.defeated = 0; this.weaponIndex = 0;
      this.chi = 1; this.enemies = []; this.effects = []; this.drops = [];
      this.waveDelay = 0; this.deathTimer = 0; this.elapsed = 0; this.events = [];
    }
    get weapon() { return WEAPONS[this.weaponIndex]; }
    emit(type, data = {}) { this.events.push({ type, ...data }); }
    start() { this.resetState(); this.mode = 'playing'; this.spawnWave(); this.emit('start'); }
    pause() { if (this.mode === 'playing') this.mode = 'paused'; else if (this.mode === 'paused') this.mode = 'playing'; }
    spawnWave() {
      const count = Math.min(3 + this.wave, 15);
      this.enemies = Array.from({ length: count }, (_, i) => {
        const angle = i / count * Math.PI * 2 + this.random() * .3;
        const hp = 2 + this.wave + Math.floor(this.wave / 4);
        return { id: i, x: 720 + Math.cos(angle) * 515, y: 485 + Math.sin(angle) * 235,
          hp, maxHp: hp, speed: 59 + Math.min(this.wave * 5, 65), radius: 35,
          phase: this.random() * 10, attackCooldown: .9 + this.random(), windup: 0,
          hit: 0, stun: 0, kx: 0, ky: 0, angle: 0, targetX: 0, targetY: 0 };
      });
      this.emit('wave', { wave: this.wave, count });
    }
    attack() {
      const p = this.player;
      if (this.mode !== 'playing' || p.attackCooldown > 0) return false;
      p.attackCooldown = .33; p.attack = .26;
      // Aim gently toward a nearby challenger, so keyboard combat feels fair.
      const nearby = this.enemies.filter(e => distance(e, p) < this.weapon.range + 35).sort((a, b) => distance(a, p) - distance(b, p));
      if (nearby.length) p.angle = Math.atan2(nearby[0].y - p.y, nearby[0].x - p.x);
      for (const e of this.enemies) {
        const d = distance(e, p);
        const angle = Math.atan2(e.y - p.y, e.x - p.x);
        const difference = Math.atan2(Math.sin(angle - p.angle), Math.cos(angle - p.angle));
        if (d < this.weapon.range && Math.abs(difference) < 1.48) this.hitEnemy(e, this.weapon.damage, 155);
      }
      this.emit('swing'); return true;
    }
    special() {
      if (this.mode !== 'playing' || this.chi < .999) return false;
      this.chi = 0; this.player.invuln = Math.max(this.player.invuln, .8);
      this.effects.push({ kind: 'storm', x: this.player.x, y: this.player.y, age: 0, life: .85 });
      for (const e of this.enemies) if (distance(e, this.player) < 345) this.hitEnemy(e, 7 + this.weapon.damage * 2, 370);
      this.emit('special'); return true;
    }
    dash(x = 0, y = 0) {
      const p = this.player;
      if (this.mode !== 'playing' || p.dashCooldown > 0) return false;
      const d = Math.hypot(x, y);
      p.dx = d > .1 ? x / d : Math.cos(p.angle); p.dy = d > .1 ? y / d : Math.sin(p.angle);
      p.dash = .2; p.dashCooldown = 1.15; p.invuln = Math.max(p.invuln, .32);
      this.emit('dash'); return true;
    }
    hitEnemy(e, damage, force) {
      if (e.hp <= 0) return;
      e.hp -= damage; e.hit = .18; e.stun = .3; e.windup = 0;
      const angle = Math.atan2(e.y - this.player.y, e.x - this.player.x);
      e.kx = Math.cos(angle) * force; e.ky = Math.sin(angle) * force;
      this.effects.push({ kind: 'hit', x: e.x, y: e.y - 48, age: 0, life: .35, damage });
      this.emit('hit', { x: e.x, y: e.y });
      if (e.hp <= 0) {
        this.defeated++; this.score += 100 * this.wave; this.chi = Math.min(1, this.chi + .085);
        this.effects.push({ kind: 'poof', x: e.x, y: e.y - 30, age: 0, life: .8 });
        if (this.defeated % 4 === 0) this.drops.push({ x: e.x, y: e.y, age: 0 });
        this.emit('defeat');
      }
    }
    damagePlayer() {
      const p = this.player;
      if (this.mode !== 'playing' || p.invuln > 0) return false;
      p.hp = Math.max(0, p.hp - 1); p.invuln = 1.15; this.emit('hurt');
      if (p.hp === 0) { this.mode = 'defeated'; this.deathTimer = 3; this.emit('gameover', { wave: this.wave, score: this.score }); }
      return true;
    }
    update(dt, input = {}) {
      if (this.mode === 'defeated') {
        this.deathTimer -= dt;
        if (this.deathTimer <= 0) this.start();
        return;
      }
      if (this.mode !== 'playing') return;
      dt = Math.min(dt, .05); this.elapsed += dt;
      const p = this.player;
      p.invuln = Math.max(0, p.invuln - dt); p.attack = Math.max(0, p.attack - dt);
      p.attackCooldown = Math.max(0, p.attackCooldown - dt); p.dashCooldown = Math.max(0, p.dashCooldown - dt);
      this.chi = Math.min(1, this.chi + dt / 10);
      let mx = input.x || 0, my = input.y || 0;
      const mag = Math.hypot(mx, my); if (mag > 1) { mx /= mag; my /= mag; }
      p.moving = mag > .08;
      if (p.moving && p.attack < .05) p.angle = Math.atan2(my, mx);
      if (p.dash > 0) { p.dash -= dt; mx = p.dx * 3.5; my = p.dy * 3.5; }
      p.x = clamp(p.x + mx * 238 * dt, 135, 1305); p.y = clamp(p.y + my * 238 * dt, 265, 760);
      if (input.attack) this.attack();
      for (const e of this.enemies) {
        if (e.hp <= 0) continue;
        e.hit = Math.max(0, e.hit - dt); e.stun = Math.max(0, e.stun - dt);
        e.attackCooldown = Math.max(0, e.attackCooldown - dt);
        e.x += e.kx * dt; e.y += e.ky * dt; e.kx *= Math.exp(-dt * 8); e.ky *= Math.exp(-dt * 8);
        const d = distance(e, p); e.angle = Math.atan2(p.y - e.y, p.x - e.x);
        if (e.windup > 0) {
          e.windup -= dt;
          if (e.windup <= 0) {
            this.effects.push({ kind: 'slam', x: e.targetX, y: e.targetY, age: 0, life: .35 });
            if (Math.hypot(p.x - e.targetX, p.y - e.targetY) < 88) this.damagePlayer();
            e.attackCooldown = 1.35;
          }
        } else if (e.stun <= 0) {
          if (d < 91 && e.attackCooldown <= 0) { e.windup = .72; e.targetX = p.x; e.targetY = p.y; }
          else if (d > 66) { e.x += Math.cos(e.angle) * e.speed * dt; e.y += Math.sin(e.angle) * e.speed * dt; }
        }
        e.x = clamp(e.x, 120, 1320); e.y = clamp(e.y, 255, 775);
      }
      // Soft separation prevents challengers from hiding inside each other.
      for (let i = 0; i < this.enemies.length; i++) for (let j = i + 1; j < this.enemies.length; j++) {
        const a = this.enemies[i], b = this.enemies[j]; if (a.hp <= 0 || b.hp <= 0) continue;
        const dx = a.x - b.x, dy = a.y - b.y, d = Math.hypot(dx, dy);
        if (d < 66 && d > .01) { const push = (66 - d) * .5; a.x += dx / d * push; a.y += dy / d * push; b.x -= dx / d * push; b.y -= dy / d * push; }
      }
      for (const drop of this.drops) {
        drop.age += dt;
        if (distance(drop, p) < 44) { p.hp = Math.min(12, p.hp + 2); drop.collected = true; this.emit('heal'); }
      }
      this.drops = this.drops.filter(d => !d.collected && d.age < 22);
      this.enemies = this.enemies.filter(e => e.hp > 0);
      this.effects.forEach(e => e.age += dt); this.effects = this.effects.filter(e => e.age < e.life);
      if (!this.enemies.length && !this.waveDelay) { this.waveDelay = 2.8; this.emit('clear', { nextWeapon: WEAPONS[Math.min(this.weaponIndex + 1, WEAPONS.length - 1)].name }); }
      if (this.waveDelay > 0) {
        this.waveDelay -= dt;
        if (this.waveDelay <= 0 && this.mode === 'playing') {
          this.waveDelay = 0; this.wave++;
          this.weaponIndex = Math.min(this.wave - 1, WEAPONS.length - 1);
          p.hp = Math.min(12, p.hp + 2); this.chi = 1;
          this.spawnWave(); this.emit('upgrade', { weapon: this.weapon.name });
        }
      }
    }
  }
  EmberGame.WEAPONS = WEAPONS;
  root.EmberGame = EmberGame;
  if (typeof module !== 'undefined' && module.exports) module.exports = EmberGame;
})(typeof globalThis !== 'undefined' ? globalThis : this);
