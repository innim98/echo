'use strict';

const WebSocket = require('ws');
const path = require('path');

// --- Parse args ---
const args = process.argv.slice(2);
let room = '1';
let aiPath = '../alg1_bot.js';

for (let i = 0; i < args.length; i++) {
  if (args[i] === '--room' && args[i + 1]) room = args[++i];
  if (args[i] === '--ai' && args[i + 1]) aiPath = args[++i];
}

// --- Load AI module ---
const resolved = path.resolve(__dirname, aiPath);
const createAI = require(resolved);
const aiFunc = createAI();
console.log(`AI loaded: ${resolved}`);

// --- Connect ---
const SERVER = process.env.SERVER || 'ws://localhost:15001';
const ws = new WebSocket(SERVER);

let myId = null;
let mapSize = 200;

ws.on('open', () => {
  console.log(`Connected to ${SERVER}`);
  ws.send(JSON.stringify({ type: 'join', room }));
});

ws.on('message', (raw) => {
  const msg = JSON.parse(raw);

  switch (msg.type) {
    case 'joined':
      myId = msg.playerId;
      console.log(`Joined room "${msg.room}" as Player ${myId}`);
      break;

    case 'map':
      mapSize = msg.size;
      break;

    case 'start':
      console.log(`Game started! I am Player ${msg.playerId}`);
      break;

    case 'state': {
      if (!myId) break;
      const me = msg.tanks.find(t => t.id === myId);
      const enemy = msg.tanks.find(t => t.id !== myId);
      if (!me || !enemy) break;

      // Build info object matching what the AI expects
      const enemyDx = enemy.x - me.x;
      const enemyDz = enemy.z - me.z;
      const enemyDist = Math.hypot(enemyDx, enemyDz);
      const enemyWorldAngle = Math.atan2(enemyDx, enemyDz);
      let angleH = (enemyWorldAngle - me.angle) * 180 / Math.PI;
      while (angleH > 180) angleH -= 360;
      while (angleH < -180) angleH += 360;

      const enemyDy = enemy.y - me.y;
      const angleV = Math.atan2(enemyDy, enemyDist) * 180 / Math.PI;

      const info = {
        map: { size: mapSize },
        self: {
          x: me.x, y: me.y, z: me.z,
          angle: me.angle,
          turretAngle: me.turretAngle * 180 / Math.PI,
          gunPitch: me.gunPitch * 180 / Math.PI,
          cooldown: me.cooldown,
          dead: me.dead,
        },
        enemy: {
          x: enemy.x, y: enemy.y, z: enemy.z,
          distance: enemyDist,
          angleH,
          angleV,
        },
      };

      const actions = aiFunc(info);
      ws.send(JSON.stringify({ type: 'action', ...actions }));
      break;
    }

    case 'hit':
      console.log(`  Hit! P${msg.shooter} → P${msg.target}  [${msg.scores}]`);
      break;

    case 'gameover':
      if (msg.winner === myId) {
        console.log(`\n*** I WON! (${msg.reason}) ***  Score: ${msg.scores}`);
      } else if (msg.winner === 0) {
        console.log(`\n*** STALEMATE ***  Score: ${msg.scores}`);
      } else {
        console.log(`\n*** I LOST (${msg.reason}) ***  Score: ${msg.scores}`);
      }
      process.exit(0);
      break;

    case 'error':
      console.error(`Server error: ${msg.message}`);
      break;
  }
});

ws.on('close', () => {
  console.log('Disconnected from server');
  process.exit(0);
});

ws.on('error', (err) => {
  console.error('Connection error:', err.message);
  process.exit(1);
});
