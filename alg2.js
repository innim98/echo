/**
 * AI Algorithm 2 for Tank 1 — Circle Strafe & Hit-and-Run
 * Input:  info { map, self, stats }
 * Output: { forward, backward, left, right, fire }
 *
 * Strategy: maintain medium range, orbit around enemy, fire from the side
 */
const _alg2State = { strafeDir: 1, switchTimer: 0 };

function ai2Update(info) {
  const actions = { forward: false, backward: false, left: false, right: false, fire: false };

  if (info.self.dead) {
    _alg2State.switchTimer = 0;
    return actions;
  }

  const { wallDist, enemyAngle, enemyDist } = info.stats;

  // Track strafe direction switch timer
  _alg2State.switchTimer = Math.max(0, _alg2State.switchTimer - 1/60);

  // 1. Wall avoidance — back up and turn away
  if (wallDist < 60) {
    actions.backward = true;
    actions.right = _alg2State.strafeDir > 0;
    actions.left = _alg2State.strafeDir <= 0;
    return actions;
  }

  // 2. Distance management
  const IDEAL_MIN = 200;
  const IDEAL_MAX = 350;

  if (enemyDist < IDEAL_MIN) {
    // Too close — back away
    actions.backward = true;
  } else if (enemyDist > IDEAL_MAX) {
    // Too far — approach, but at an angle
    if (Math.abs(enemyAngle) < 60) {
      actions.forward = true;
    }
  } else {
    // In sweet spot — strafe forward to orbit
    if (wallDist > 80) {
      actions.forward = true;
    }
  }

  // 3. Circle strafe — keep enemy at ~40° to the side
  const TARGET_ANGLE = 40 * _alg2State.strafeDir;
  const angleDiff = enemyAngle - TARGET_ANGLE;

  if (angleDiff > 5) {
    actions.right = true;
  } else if (angleDiff < -5) {
    actions.left = true;
  }

  // 4. Fire when aimed (within ±10°) — then switch strafe direction
  if (Math.abs(enemyAngle) <= 10) {
    actions.fire = true;

    // Hit-and-run: switch orbit direction after firing
    if (_alg2State.switchTimer <= 0) {
      _alg2State.strafeDir *= -1;
      _alg2State.switchTimer = 1.5; // don't switch again for 1.5s
    }
  }

  // 5. If enemy is behind (>120°), turn aggressively to reacquire
  if (Math.abs(enemyAngle) > 120) {
    actions.left = enemyAngle < 0;
    actions.right = enemyAngle >= 0;
    actions.forward = wallDist > 80;
  }

  return actions;
}
