/**
 * AI Algorithm 2 — Circle Strafe 3D (Player 1)
 * Framerate-independent using Date.now().
 * Strategy: maintain medium distance, circle-strafe, turret tracks independently.
 * Gun pitch: auto-aimed by engine. Limits: up 40°, down 10°.
 */
const _alg2 = {
  strafeDir: 1,
  strafeUntil: 0,
  evadeUntil: 0,
  evadeDir: 1,
  lastCheckTime: 0,
  lastCheckX: 0,
  lastCheckZ: 0,
  wasForward: false,
};

function ai2Update(info) {
  const a = { forward: false, backward: false, left: false, right: false,
              turretLeft: false, turretRight: false, fire: false };
  if (info.self.dead) {
    _alg2.evadeUntil = 0;
    _alg2.lastCheckTime = 0;
    return a;
  }

  const now = Date.now();
  const { angleH, distance } = info.enemy;
  const turretDeg = info.self.turretAngle;
  const aimError = angleH - turretDeg;

  // --- Turret always tracks enemy ---
  if (aimError > 2)       a.turretRight = true;
  else if (aimError < -2) a.turretLeft  = true;

  // --- Stuck detection (every 1.5s, time-based) ---
  if (_alg2.lastCheckTime === 0) {
    _alg2.lastCheckTime = now;
    _alg2.lastCheckX = info.self.x;
    _alg2.lastCheckZ = info.self.z;
  }
  if (now - _alg2.lastCheckTime > 1500) {
    const traveled = Math.hypot(info.self.x - _alg2.lastCheckX,
                                info.self.z - _alg2.lastCheckZ);
    if (_alg2.wasForward && traveled < 2.5) {
      _alg2.evadeDir = angleH >= 0 ? 1 : -1;
      _alg2.evadeUntil = now + 1800;
    }
    _alg2.lastCheckTime = now;
    _alg2.lastCheckX = info.self.x;
    _alg2.lastCheckZ = info.self.z;
    _alg2.wasForward = false;
  }

  // --- Evasion mode ---
  if (now < _alg2.evadeUntil) {
    a.backward = true;
    if (_alg2.evadeDir > 0) a.right = true; else a.left = true;
    if (Math.abs(aimError) < 12 && distance < 70) a.fire = true;
    return a;
  }

  // --- Distance management ---
  const IDEAL_MIN = 28;
  const IDEAL_MAX = 55;

  if (distance < IDEAL_MIN) {
    a.backward = true;
  } else if (distance > IDEAL_MAX) {
    if (Math.abs(angleH) < 65) { a.forward = true; _alg2.wasForward = true; }
  } else {
    if (Math.abs(angleH) < 65) { a.forward = true; _alg2.wasForward = true; }
  }

  // --- Circle strafe: keep enemy at ~30° offset ---
  if (now > _alg2.strafeUntil) {
    _alg2.strafeDir *= -1;
    _alg2.strafeUntil = now + 2000 + Math.random() * 1000;
  }
  const TARGET_ANGLE = 30 * _alg2.strafeDir;
  const angleDiff = angleH - TARGET_ANGLE;
  if (angleDiff > 5) a.right = true;
  else if (angleDiff < -5) a.left = true;

  // --- Fire when aimed ---
  const hitAngle = distance > 3
    ? Math.asin(Math.min(1, 3.5 / distance)) * 180 / Math.PI
    : 15;
  const fireThresh = Math.min(12, Math.max(4, hitAngle));
  if (Math.abs(aimError) < fireThresh && distance < 90) a.fire = true;

  // --- Reacquire if enemy is behind ---
  if (Math.abs(angleH) > 120) {
    a.left = angleH < 0;
    a.right = angleH >= 0;
    a.forward = true;
    a.backward = false;
    _alg2.wasForward = true;
  }

  return a;
}
