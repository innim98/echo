/**
 * AI Algorithm 2 — Aggressive Rusher 3D (Node.js module)
 * Strategy: always close distance, rotate around terrain,
 * fire aggressively at close range.
 */
module.exports = function createAI() {
  const _alg2 = {
    evadeUntil: 0,
    evadeDir: 1,
    lastCheckTime: 0,
    lastCheckX: 0,
    lastCheckZ: 0,
    wasForward: false,
    navUntil: 0,
    navDir: 1,
    navAttempts: 0,
  };

  return function ai2Update(info) {
    const a = { forward: false, backward: false, left: false, right: false,
                turretLeft: false, turretRight: false, fire: false };
    if (info.self.dead) {
      _alg2.evadeUntil = 0;
      _alg2.lastCheckTime = 0;
      _alg2.navUntil = 0;
      _alg2.navAttempts = 0;
      return a;
    }

    const now = Date.now();
    const { angleH, distance } = info.enemy;
    const turretDeg = info.self.turretAngle;
    const aimError = angleH - turretDeg;

    // --- Turret always tracks enemy ---
    if (aimError > 1)       a.turretRight = true;
    else if (aimError < -1) a.turretLeft  = true;

    // --- Adaptive fire threshold ---
    const hitAngle = distance > 3
      ? Math.asin(Math.min(1, 3.5 / distance)) * 180 / Math.PI : 15;
    const fireThresh = Math.min(14, Math.max(4, hitAngle));
    if (Math.abs(aimError) < fireThresh && distance < 90) a.fire = true;

    // --- Stuck detection (every 1.2s) ---
    if (_alg2.lastCheckTime === 0) {
      _alg2.lastCheckTime = now;
      _alg2.lastCheckX = info.self.x;
      _alg2.lastCheckZ = info.self.z;
    }
    if (now - _alg2.lastCheckTime > 1200) {
      const traveled = Math.hypot(info.self.x - _alg2.lastCheckX,
                                  info.self.z - _alg2.lastCheckZ);
      if (_alg2.wasForward && traveled < 2.0) {
        _alg2.navAttempts++;
        _alg2.navDir = (_alg2.navAttempts % 2 === 0) ? 1 : -1;
        _alg2.navUntil = now + 1200 + _alg2.navAttempts * 200;
        if (_alg2.navAttempts > 4) {
          _alg2.evadeUntil = now + 2000;
          _alg2.evadeDir = _alg2.navDir;
          _alg2.navAttempts = 0;
        }
      } else if (traveled > 4.0) {
        _alg2.navAttempts = 0;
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

    // --- Obstacle navigation mode ---
    if (now < _alg2.navUntil) {
      if (angleH > 10)       a.right = true;
      else if (angleH < -10) a.left  = true;
      a.forward = true;
      _alg2.wasForward = true;
      if (_alg2.navDir > 0) a.right = true; else a.left = true;
      return a;
    }

    // --- Normal: body rotation ---
    if      (angleH >  22) a.right = true;
    else if (angleH < -22) a.left  = true;
    else if (angleH >   5) a.right = true;
    else if (angleH <  -5) a.left  = true;

    // --- Movement: always close distance ---
    if (distance < 12) {
      a.backward = true;
    } else {
      if (Math.abs(angleH) < 85) {
        a.forward = true;
        _alg2.wasForward = true;
      } else {
        a.forward = true;
        _alg2.wasForward = true;
      }
    }

    return a;
  };
};
