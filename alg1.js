/**
 * AI Algorithm for Tank 2 — Precision Hunter v4
 * Input:  info { map, self, stats }
 * Output: { forward, backward, left, right, fire }
 *
 * Strategy: relentless chase + precision fire + wall bounce recovery
 */
const _alg1 = {
  lastX: 0, lastY: 0,
  stuckFrames: 0,
  evadeDir: 1,
  evadeFrames: 0,
  lastAngle: 0,
  spinFrames: 0,
};

function aiUpdate(info) {
  const actions = { forward: false, backward: false, left: false, right: false, fire: false };

  if (info.self.dead) {
    _alg1.stuckFrames = 0;
    _alg1.evadeFrames = 0;
    _alg1.spinFrames = 0;
    return actions;
  }

  const { wallDist, enemyAngle, enemyDist } = info.stats;
  const absAngle = Math.abs(enemyAngle);

  // --- Stuck detection ---
  const dx = info.self.x - _alg1.lastX;
  const dy = info.self.y - _alg1.lastY;
  const moved = Math.sqrt(dx * dx + dy * dy);
  _alg1.lastX = info.self.x;
  _alg1.lastY = info.self.y;

  if (moved < 0.3) _alg1.stuckFrames++;
  else _alg1.stuckFrames = Math.max(0, _alg1.stuckFrames - 1);

  // --- Spin detection (spinning without progress) ---
  const angleDelta = Math.abs(enemyAngle - _alg1.lastAngle);
  _alg1.lastAngle = enemyAngle;
  if (angleDelta < 1 && absAngle > 30) _alg1.spinFrames++;
  else _alg1.spinFrames = 0;

  if (_alg1.evadeFrames > 0) _alg1.evadeFrames--;

  // Break stuck/spin with evasion
  if (_alg1.stuckFrames > 25 || _alg1.spinFrames > 60) {
    _alg1.evadeDir *= -1;
    _alg1.stuckFrames = 0;
    _alg1.spinFrames = 0;
    _alg1.evadeFrames = 40;
  }

  if (_alg1.evadeFrames > 0) {
    actions.backward = true;
    if (_alg1.evadeDir > 0) actions.right = true;
    else actions.left = true;
    return actions;
  }

  // --- Wall: back up and turn toward enemy ---
  if (wallDist < 45) {
    actions.backward = true;
    if (enemyAngle >= 0) actions.right = true;
    else actions.left = true;
    return actions;
  }

  // --- Core: Aim + Chase + Fire ---

  // 1. Always rotate toward enemy (proportional steering)
  if (enemyAngle > 2) actions.right = true;
  else if (enemyAngle < -2) actions.left = true;

  // 2. Fire when well-aimed
  if (absAngle <= 12) {
    actions.fire = true;
  }

  // 3. Chase: move forward when facing enemy and wall is clear
  if (absAngle < 45 && wallDist > 55) {
    actions.forward = true;
  }

  // 4. When enemy is far, be aggressive
  if (enemyDist > 300 && absAngle < 60 && wallDist > 55) {
    actions.forward = true;
  }

  // 5. When enemy is very close, keep aiming but don't always rush
  if (enemyDist < 100 && absAngle > 30) {
    actions.forward = false; // stop and aim first
  }

  // 6. If enemy is behind, just turn (don't move)
  if (absAngle > 90) {
    actions.forward = false;
    actions.backward = false;
    actions.right = enemyAngle > 0;
    actions.left = enemyAngle <= 0;
  }

  return actions;
}
