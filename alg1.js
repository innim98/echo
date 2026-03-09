/**
 * AI Algorithm 1 — Precision Hunter 3D (Player 2)
 * Framerate-independent using Date.now().
 * Strategy: charge to close range, strafe to dodge, fire when aimed.
 * Gun pitch: auto-aimed by engine. Limits: up 40°, down 10°.
 */
const _alg1 = {
  evadeUntil: 0,
  evadeDir: 1,
  lastCheckTime: 0,
  lastCheckX: 0,
  lastCheckZ: 0,
  strafeDir: 1,
  strafeUntil: 0,
  wasForward: false,
};

function aiUpdate(info) {
  const a = { forward: false, backward: false, left: false, right: false,
              turretLeft: false, turretRight: false, fire: false };
  if (info.self.dead) {
    _alg1.evadeUntil = 0;
    _alg1.lastCheckTime = 0;
    return a;
  }

  const now = Date.now();
  const { angleH, distance } = info.enemy;
  const turretDeg = info.self.turretAngle; // degrees, +right
  const aimError = angleH - turretDeg;

  // --- Turret always tracks enemy ---
  if (aimError > 1)       a.turretRight = true;
  else if (aimError < -1) a.turretLeft  = true;

  // --- Stuck detection (every 1.5s, time-based) ---
  if (_alg1.lastCheckTime === 0) {
    _alg1.lastCheckTime = now;
    _alg1.lastCheckX = info.self.x;
    _alg1.lastCheckZ = info.self.z;
  }
  if (now - _alg1.lastCheckTime > 1500) {
    const traveled = Math.hypot(info.self.x - _alg1.lastCheckX,
                                info.self.z - _alg1.lastCheckZ);
    if (_alg1.wasForward && traveled < 2.5) {
      // Tried to move but barely went anywhere → stuck
      _alg1.evadeDir = angleH >= 0 ? 1 : -1;
      _alg1.evadeUntil = now + 1800;
    }
    _alg1.lastCheckTime = now;
    _alg1.lastCheckX = info.self.x;
    _alg1.lastCheckZ = info.self.z;
    _alg1.wasForward = false;
  }

  // --- Evasion mode ---
  if (now < _alg1.evadeUntil) {
    a.backward = true;
    if (_alg1.evadeDir > 0) a.right = true; else a.left = true;
    if (Math.abs(aimError) < 12 && distance < 70) a.fire = true;
    return a;
  }

  // --- Body rotation: keep enemy in turret arc (±20°) ---
  if      (angleH >  22) a.right = true;
  else if (angleH < -22) a.left  = true;
  else if (angleH >   5) a.right = true;
  else if (angleH <  -5) a.left  = true;

  // --- Adaptive fire threshold ---
  const hitAngle = distance > 3
    ? Math.asin(Math.min(1, 3.5 / distance)) * 180 / Math.PI
    : 15;
  const fireThresh = Math.min(13, Math.max(4, hitAngle));
  if (Math.abs(aimError) < fireThresh && distance < 90) a.fire = true;

  // --- Movement by range ---
  if (distance > 45) {
    // Far: charge straight at enemy
    if (Math.abs(angleH) < 80) { a.forward = true; _alg1.wasForward = true; }
  } else if (distance > 14) {
    // Medium: strafe + fight
    if (now > _alg1.strafeUntil) {
      _alg1.strafeDir *= -1;
      _alg1.strafeUntil = now + 1500 + Math.random() * 1000;
    }
    if (Math.abs(angleH) < 65) { a.forward = true; _alg1.wasForward = true; }
    if (_alg1.strafeDir > 0) a.right = true; else a.left = true;
  } else {
    // Too close: back off + strafe to keep angular variety
    a.backward = true;
    if (_alg1.strafeDir > 0) a.right = true; else a.left = true;
  }

  return a;
}
