'use strict';

const terrain = require('./terrain');

// --- Constants (same as index.html) ---
const TERRAIN_SIZE = 200;
const MAX_SLOPE = Math.cos(35 * Math.PI / 180);
const TANK_SPEED = 15;
const TANK_ROT_SPEED = Math.PI / 2;       // 90 deg/s
const TURRET_YAW_SPEED = Math.PI / 4;     // 45 deg/s
const TURRET_YAW_MAX = 20 * Math.PI / 180;
const GUN_PITCH_SPEED = Math.PI / 6;      // 30 deg/s
const GUN_PITCH_UP = 40 * Math.PI / 180;
const GUN_PITCH_DOWN = 10 * Math.PI / 180;
const BULLET_SPEED = 80;
const FIRE_COOLDOWN = 1.5;
const MAX_BULLETS = 3;
const RESPAWN_DELAY = 2;
const INVINCIBLE_TIME = 1;
const WIN_SCORE = 5;
const STALEMATE_TIMEOUT = 45;

// --- Tank ---
class Tank {
  constructor(id, x, z, angle) {
    this.id = id;
    this.x = x;
    this.z = z;
    this.angle = angle;
    this.turretAngle = 0;
    this.gunPitch = 0;
    this.score = 0;
    this.cooldown = 0;
    this.dead = false;
    this.deadTimer = 0;
    this.invincible = false;
    this.invincibleTimer = 0;
    this.bullets = [];
    this.input = {};
  }

  getY() {
    return terrain.getHeight(this.x, this.z);
  }
}

// --- Update tank with input ---
function updateTank(tank, enemy, dt) {
  if (tank.dead) {
    tank.deadTimer -= dt;
    if (tank.deadTimer <= 0) {
      tank.dead = false;
      tank.invincible = true;
      tank.invincibleTimer = INVINCIBLE_TIME;
      // Respawn random position
      for (let i = 0; i < 50; i++) {
        const rx = (Math.random() - 0.5) * TERRAIN_SIZE * 0.7;
        const rz = (Math.random() - 0.5) * TERRAIN_SIZE * 0.7;
        const distToOther = Math.hypot(rx - enemy.x, rz - enemy.z);
        if (distToOther > 30 && terrain.getSlopeAngle(rx, rz) >= MAX_SLOPE) {
          tank.x = rx;
          tank.z = rz;
          break;
        }
      }
      tank.angle = Math.random() * Math.PI * 2;
    }
    return;
  }

  if (tank.invincible) {
    tank.invincibleTimer -= dt;
    if (tank.invincibleTimer <= 0) {
      tank.invincible = false;
    }
  }

  const input = tank.input;

  // Body rotation
  if (input.left) tank.angle -= TANK_ROT_SPEED * dt;
  if (input.right) tank.angle += TANK_ROT_SPEED * dt;

  // Movement
  let move = 0;
  if (input.forward) move = 1;
  if (input.backward) move = -1;
  if (move !== 0) {
    const nx = tank.x + Math.sin(tank.angle) * TANK_SPEED * move * dt;
    const nz = tank.z + Math.cos(tank.angle) * TANK_SPEED * move * dt;
    const half = TERRAIN_SIZE / 2 - 5;
    if (Math.abs(nx) < half && Math.abs(nz) < half && terrain.getSlopeAngle(nx, nz) >= MAX_SLOPE) {
      tank.x = nx;
      tank.z = nz;
    }
  }

  // Turret rotation
  if (input.turretLeft) tank.turretAngle = Math.max(-TURRET_YAW_MAX, tank.turretAngle - TURRET_YAW_SPEED * dt);
  if (input.turretRight) tank.turretAngle = Math.min(TURRET_YAW_MAX, tank.turretAngle + TURRET_YAW_SPEED * dt);

  // Auto gun pitch toward enemy
  const enemyDy = terrain.getHeight(enemy.x, enemy.z) - terrain.getHeight(tank.x, tank.z);
  const enemyDist = Math.hypot(enemy.x - tank.x, enemy.z - tank.z);
  const targetPitch = -Math.atan2(enemyDy, enemyDist);
  const pitchDiff = targetPitch - tank.gunPitch;
  if (Math.abs(pitchDiff) > 0.01) {
    tank.gunPitch += Math.sign(pitchDiff) * Math.min(GUN_PITCH_SPEED * dt, Math.abs(pitchDiff));
  }
  tank.gunPitch = Math.max(-GUN_PITCH_UP, Math.min(GUN_PITCH_DOWN, tank.gunPitch));

  // Fire
  tank.cooldown = Math.max(0, tank.cooldown - dt);
  if (input.fire && tank.cooldown <= 0 && tank.bullets.length < MAX_BULLETS) {
    fireBullet(tank);
    tank.cooldown = FIRE_COOLDOWN;
  }
}

// --- Bullet firing (pure trig) ---
function fireBullet(tank) {
  const combinedAngle = tank.angle + tank.turretAngle;
  const dx = Math.sin(combinedAngle) * Math.cos(tank.gunPitch);
  const dy = -Math.sin(tank.gunPitch);
  const dz = Math.cos(combinedAngle) * Math.cos(tank.gunPitch);

  // Tip position: terrain height + body(0.8) + turret pivot(0.5+0.4=0.9) + gun pivot offset(0.5) ≈ tipY offset 1.9
  // Tip forward offset along gun direction: ~3.5 units
  const tankY = terrain.getHeight(tank.x, tank.z);
  const tipX = tank.x + Math.sin(combinedAngle) * 3.5;
  const tipY = tankY + 1.9 + dy * 3.5;
  const tipZ = tank.z + Math.cos(combinedAngle) * 3.5;

  tank.bullets.push({
    x: tipX, y: tipY, z: tipZ,
    dx, dy, dz,
    owner: tank.id,
  });
}

// --- Bullet update ---
function updateBullets(shooter, target, dt, game) {
  for (let i = shooter.bullets.length - 1; i >= 0; i--) {
    const b = shooter.bullets[i];
    b.x += b.dx * BULLET_SPEED * dt;
    b.y += b.dy * BULLET_SPEED * dt;
    b.z += b.dz * BULLET_SPEED * dt;

    const half = TERRAIN_SIZE / 2;

    // Out of bounds
    if (Math.abs(b.x) > half || Math.abs(b.z) > half || b.y > 100 || b.y < -10) {
      shooter.bullets.splice(i, 1);
      continue;
    }

    // Terrain hit
    const th = terrain.getHeight(b.x, b.z);
    if (b.y <= th) {
      shooter.bullets.splice(i, 1);
      continue;
    }

    // Target hit (bounding sphere)
    if (!target.dead && !target.invincible) {
      const dist = Math.hypot(b.x - target.x, b.z - target.z);
      const targetY = terrain.getHeight(target.x, target.z) + 1.2;
      const dy = b.y - targetY;
      if (dist < 3 && Math.abs(dy) < 2.5) {
        shooter.score++;
        shooter.bullets.splice(i, 1);
        target.dead = true;
        target.deadTimer = RESPAWN_DELAY;
        // Clear target bullets on death
        target.bullets = [];

        // Notify game of hit
        if (game) game._onHit(shooter, target);

        if (shooter.score >= WIN_SCORE) {
          if (game) game._onWin(shooter);
        }
        continue;
      }
    }
  }
}

// --- Game state machine ---
class Game {
  constructor() {
    this.state = 'WAITING'; // WAITING → PLAYING → GAME_OVER
    this.tanks = [null, null];
    this.gameTime = 0;
    this.lastScoreSum = 0;
    this.lastScoreTime = 0;
    this.winner = null;
    this.winReason = null;
    this.onHit = null;     // callback(shooter, target)
    this.onGameOver = null; // callback(winner, scores, reason)
  }

  addTank(playerId) {
    const spawns = [
      { x: -40, z: 0, angle: 0 },
      { x: 40, z: 0, angle: Math.PI },
    ];
    const s = spawns[playerId - 1];
    const tank = new Tank(playerId, s.x, s.z, s.angle);
    this.tanks[playerId - 1] = tank;
    return tank;
  }

  start() {
    this.state = 'PLAYING';
    this.gameTime = 0;
    this.lastScoreSum = 0;
    this.lastScoreTime = 0;
    this.winner = null;
    this.winReason = null;
  }

  tick(dt) {
    if (this.state !== 'PLAYING') return;

    this.gameTime += dt;
    const t1 = this.tanks[0];
    const t2 = this.tanks[1];

    updateTank(t1, t2, dt);
    updateTank(t2, t1, dt);
    updateBullets(t1, t2, dt, this);
    updateBullets(t2, t1, dt, this);

    // Stalemate detection
    const scoreSum = t1.score + t2.score;
    if (scoreSum !== this.lastScoreSum) {
      this.lastScoreSum = scoreSum;
      this.lastScoreTime = this.gameTime;
    } else if (this.gameTime - this.lastScoreTime > STALEMATE_TIMEOUT && this.gameTime > STALEMATE_TIMEOUT) {
      this.winner = 0;
      this.winReason = 'stalemate';
      this.state = 'GAME_OVER';
      if (this.onGameOver) this.onGameOver(0, [t1.score, t2.score], 'stalemate');
    }
  }

  _onHit(shooter, target) {
    if (this.onHit) this.onHit(shooter, target);
  }

  _onWin(shooter) {
    this.winner = shooter.id;
    this.winReason = 'win';
    this.state = 'GAME_OVER';
    const t1 = this.tanks[0];
    const t2 = this.tanks[1];
    if (this.onGameOver) this.onGameOver(shooter.id, [t1.score, t2.score], 'win');
  }

  getState() {
    return {
      gameTime: Math.round(this.gameTime * 100) / 100,
      gameState: this.state,
      tanks: this.tanks.map(t => ({
        id: t.id,
        x: Math.round(t.x * 100) / 100,
        y: Math.round(t.getY() * 100) / 100,
        z: Math.round(t.z * 100) / 100,
        angle: Math.round(t.angle * 1000) / 1000,
        turretAngle: Math.round(t.turretAngle * 1000) / 1000,
        gunPitch: Math.round(t.gunPitch * 1000) / 1000,
        score: t.score,
        cooldown: Math.round(t.cooldown * 100) / 100,
        dead: t.dead,
        invincible: t.invincible,
      })),
      bullets: this.tanks.flatMap(t =>
        t.bullets.map(b => ({
          x: Math.round(b.x * 100) / 100,
          y: Math.round(b.y * 100) / 100,
          z: Math.round(b.z * 100) / 100,
          dx: Math.round(b.dx * 1000) / 1000,
          dy: Math.round(b.dy * 1000) / 1000,
          dz: Math.round(b.dz * 1000) / 1000,
          owner: b.owner,
        }))
      ),
    };
  }
}

module.exports = { Game, TERRAIN_SIZE };
