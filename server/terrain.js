'use strict';

// Multi-octave sin-based noise (same as index.html)
function noise2D(x, z) {
  let v = 0;
  v += Math.sin(x * 0.05 + z * 0.03) * 5;
  v += Math.sin(x * 0.1 - z * 0.07 + 1.3) * 3;
  v += Math.sin(x * 0.02 + z * 0.08 + 2.7) * 7;
  v += Math.sin(x * 0.15 + z * 0.12 + 0.5) * 1.5;
  v += Math.sin(x * 0.08 - z * 0.05 + 4.1) * 2;
  return v;
}

function getHeight(x, z) {
  return noise2D(x, z);
}

function getNormal(x, z) {
  const d = 1;
  const hL = getHeight(x - d, z);
  const hR = getHeight(x + d, z);
  const hF = getHeight(x, z - d);
  const hB = getHeight(x, z + d);
  // Cross product of (2d, hR-hL, 0) x (0, hB-hF, 2d)
  const nx = hL - hR;
  const ny = 2 * d;
  const nz = hF - hB;
  const len = Math.sqrt(nx * nx + ny * ny + nz * nz);
  return { x: nx / len, y: ny / len, z: nz / len };
}

function getSlopeAngle(x, z) {
  const n = getNormal(x, z);
  return n.y; // cos of slope angle
}

module.exports = { noise2D, getHeight, getNormal, getSlopeAngle };
