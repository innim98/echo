'use strict';

const http = require('http');
const { WebSocketServer } = require('ws');
const { Game, TERRAIN_SIZE } = require('./engine');

const PORT = 15001;
const TICK_MS = 50; // 20 ticks/s

// --- Room management ---
const rooms = new Map();

function getOrCreateRoom(name) {
  if (!rooms.has(name)) {
    rooms.set(name, {
      game: new Game(),
      players: [],     // [{ws, playerId}]
      spectators: [],  // [ws]
      interval: null,
    });
  }
  return rooms.get(name);
}

// Create default room
getOrCreateRoom('1');

// --- Dashboard HTML ---
const DASHBOARD_HTML = `<!DOCTYPE html>
<html lang="ko">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Tank Battle — Spectator</title>
<style>
  * { margin: 0; padding: 0; box-sizing: border-box; }
  body { background: #1a1a2e; color: #e0e0e0; font-family: 'Segoe UI', sans-serif; display: flex; flex-direction: column; align-items: center; min-height: 100vh; padding: 20px; }
  h1 { font-size: 1.4em; margin-bottom: 12px; color: #00d4ff; }
  #status-bar { display: flex; gap: 20px; align-items: center; margin-bottom: 16px; font-size: 0.95em; }
  .badge { padding: 4px 12px; border-radius: 12px; font-weight: bold; font-size: 0.85em; }
  .badge-waiting { background: #555; color: #ccc; }
  .badge-playing { background: #00c853; color: #000; }
  .badge-gameover { background: #ff5252; color: #fff; }
  #scoreboard { display: flex; align-items: center; gap: 16px; margin-bottom: 16px; font-size: 1.1em; }
  .player-score { display: flex; align-items: center; gap: 8px; }
  .player-label { font-weight: bold; }
  .p1-color { color: #4fc3f7; }
  .p2-color { color: #ef5350; }
  .dots { display: flex; gap: 4px; }
  .dot { width: 14px; height: 14px; border-radius: 50%; border: 2px solid #555; }
  .dot.filled-p1 { background: #4fc3f7; border-color: #4fc3f7; }
  .dot.filled-p2 { background: #ef5350; border-color: #ef5350; }
  .vs { font-weight: bold; color: #888; font-size: 0.9em; }
  #canvas-wrap { position: relative; margin-bottom: 16px; }
  canvas { background: #2d2d44; border: 2px solid #444; border-radius: 8px; }
  #event-log { width: 420px; max-height: 160px; overflow-y: auto; background: #16213e; border: 1px solid #333; border-radius: 8px; padding: 8px 12px; font-size: 0.82em; font-family: monospace; }
  .log-entry { padding: 2px 0; border-bottom: 1px solid #222; }
  .log-hit { color: #ffd740; }
  .log-gameover { color: #ff5252; font-weight: bold; }
  .log-start { color: #00c853; }
  .log-info { color: #888; }
  #overlay { position: absolute; top: 0; left: 0; width: 100%; height: 100%; display: flex; align-items: center; justify-content: center; pointer-events: none; }
  #overlay-text { font-size: 1.4em; font-weight: bold; color: #fff; text-shadow: 0 0 10px rgba(0,0,0,0.8); text-align: center; line-height: 1.6; }
</style>
</head>
<body>
<h1>Tank Battle — Spectator Dashboard</h1>
<div id="status-bar">
  <span>Room <b>1</b></span>
  <span id="state-badge" class="badge badge-waiting">WAITING</span>
  <span id="player-count">Players: 0/2</span>
</div>
<div id="scoreboard">
  <div class="player-score">
    <span class="player-label p1-color">P1</span>
    <div class="dots" id="dots-p1"></div>
  </div>
  <span class="vs">VS</span>
  <div class="player-score">
    <div class="dots" id="dots-p2"></div>
    <span class="player-label p2-color">P2</span>
  </div>
</div>
<div id="canvas-wrap">
  <canvas id="arena" width="420" height="420"></canvas>
  <div id="overlay"><div id="overlay-text">Waiting for players...</div></div>
</div>
<div id="event-log" id="log"></div>

<script>
const MAP = 200;
const CANVAS = 420;
const S = CANVAS / MAP; // scale
const WIN_SCORE = 5;

const canvas = document.getElementById('arena');
const ctx = canvas.getContext('2d');
const stateBadge = document.getElementById('state-badge');
const playerCount = document.getElementById('player-count');
const dotsP1 = document.getElementById('dots-p1');
const dotsP2 = document.getElementById('dots-p2');
const overlay = document.getElementById('overlay-text');
const logEl = document.getElementById('event-log');

let gameState = null;
let scores = [0, 0];
let roomState = 'WAITING';

function initDots() {
  dotsP1.innerHTML = '';
  dotsP2.innerHTML = '';
  for (let i = 0; i < WIN_SCORE; i++) {
    const d1 = document.createElement('div');
    d1.className = 'dot';
    d1.id = 'dp1-' + i;
    dotsP1.appendChild(d1);
    const d2 = document.createElement('div');
    d2.className = 'dot';
    d2.id = 'dp2-' + i;
    dotsP2.appendChild(d2);
  }
}
initDots();

function updateDots() {
  for (let i = 0; i < WIN_SCORE; i++) {
    const d1 = document.getElementById('dp1-' + i);
    const d2 = document.getElementById('dp2-' + i);
    if (d1) d1.className = i < scores[0] ? 'dot filled-p1' : 'dot';
    if (d2) d2.className = i < scores[1] ? 'dot filled-p2' : 'dot';
  }
}

function updateBadge(state) {
  roomState = state;
  stateBadge.textContent = state;
  stateBadge.className = 'badge badge-' + state.toLowerCase();
}

function addLog(cls, text) {
  const div = document.createElement('div');
  div.className = 'log-entry ' + cls;
  const now = new Date();
  const ts = now.toLocaleTimeString();
  div.textContent = '[' + ts + '] ' + text;
  logEl.prepend(div);
  // Keep max 50 entries
  while (logEl.children.length > 50) logEl.removeChild(logEl.lastChild);
}

// --- Canvas drawing ---
function toCanvas(x, z) {
  // Game coords: x,z in [-100,100] → canvas [0, CANVAS]
  return { cx: (x + MAP / 2) * S, cy: (MAP / 2 - z) * S };
}

function drawArena() {
  ctx.clearRect(0, 0, CANVAS, CANVAS);

  // Grid
  ctx.strokeStyle = '#3a3a55';
  ctx.lineWidth = 0.5;
  for (let i = 0; i <= MAP; i += 20) {
    const p = i * S;
    ctx.beginPath(); ctx.moveTo(p, 0); ctx.lineTo(p, CANVAS); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(0, p); ctx.lineTo(CANVAS, p); ctx.stroke();
  }

  // Border
  ctx.strokeStyle = '#666';
  ctx.lineWidth = 2;
  ctx.strokeRect(0, 0, CANVAS, CANVAS);

  if (!gameState) return;

  // Bullets
  if (gameState.bullets) {
    gameState.bullets.forEach(b => {
      const { cx, cy } = toCanvas(b.x, b.z);
      ctx.fillStyle = b.owner === 1 ? '#81d4fa' : '#ff8a80';
      ctx.beginPath();
      ctx.arc(cx, cy, 3, 0, Math.PI * 2);
      ctx.fill();
    });
  }

  // Tanks
  if (gameState.tanks) {
    gameState.tanks.forEach(t => {
      if (t.dead) return;
      const { cx, cy } = toCanvas(t.x, t.z);
      const color = t.id === 1 ? '#4fc3f7' : '#ef5350';
      const alpha = t.invincible ? 0.4 : 1;

      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.translate(cx, cy);

      // Body (rotate: game angle → canvas, -angle because canvas Y is flipped)
      ctx.rotate(-t.angle);
      ctx.fillStyle = color;
      ctx.fillRect(-8, -10, 16, 20);
      // Direction indicator (front)
      ctx.fillStyle = '#fff';
      ctx.fillRect(-3, -12, 6, 4);
      ctx.rotate(t.angle); // undo body rotation

      // Turret (body angle + turret offset)
      const turretAngle = -(t.angle + t.turretAngle);
      ctx.rotate(turretAngle);
      ctx.strokeStyle = '#fff';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(0, -16);
      ctx.stroke();
      // Turret circle
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.arc(0, 0, 5, 0, Math.PI * 2);
      ctx.fill();

      ctx.restore();

      // Player label
      ctx.fillStyle = color;
      ctx.font = 'bold 11px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('P' + t.id, cx, cy - 18);
    });
  }
}

// --- WebSocket ---
function connect() {
  const proto = location.protocol === 'https:' ? 'wss:' : 'ws:';
  const ws = new WebSocket(proto + '//' + location.host);

  ws.onopen = () => {
    ws.send(JSON.stringify({ type: 'spectate', room: '1' }));
    addLog('log-info', 'Connected to server');
  };

  ws.onmessage = (e) => {
    const msg = JSON.parse(e.data);

    if (msg.type === 'room_info') {
      playerCount.textContent = 'Players: ' + msg.players + '/2';
      updateBadge(msg.state);
      if (msg.scores) { scores = msg.scores; updateDots(); }
      if (msg.state === 'WAITING') {
        overlay.textContent = msg.players === 0 ? 'Waiting for players...' : 'Waiting for opponent... (' + msg.players + '/2)';
        overlay.parentElement.style.display = 'flex';
        gameState = null;
        drawArena();
      }
    }

    if (msg.type === 'start') {
      updateBadge('PLAYING');
      overlay.parentElement.style.display = 'none';
      scores = [0, 0];
      updateDots();
      addLog('log-start', 'Game started!');
    }

    if (msg.type === 'state') {
      gameState = msg;
      if (msg.tanks) {
        scores = msg.tanks.map(t => t.score);
        updateDots();
      }
      drawArena();
    }

    if (msg.type === 'hit') {
      if (msg.scores) { scores = msg.scores; updateDots(); }
      addLog('log-hit', 'P' + msg.shooter + ' hit P' + msg.target + '  [' + scores.join(' - ') + ']');
    }

    if (msg.type === 'gameover') {
      if (msg.scores) { scores = msg.scores; updateDots(); }
      updateBadge('GAME_OVER');
      let result = '';
      if (msg.winner === 0) {
        result = 'Draw';
        if (msg.reason === 'stalemate') result += ' (Stalemate)';
        if (msg.reason === 'disconnect') result += ' (Disconnect)';
      } else {
        result = 'P' + msg.winner + ' Wins!';
      }
      overlay.innerHTML = result + '<br><span style="font-size:0.6em;color:#aaa">Waiting for next game...</span>';
      overlay.parentElement.style.display = 'flex';
      addLog('log-gameover', 'Game Over — ' + result + '  [' + scores.join(' - ') + ']');

      // Re-connect after delay to pick up next game
      setTimeout(() => {
        ws.close();
      }, 2000);
    }
  };

  ws.onclose = () => {
    addLog('log-info', 'Disconnected. Reconnecting...');
    setTimeout(connect, 1500);
  };
}

connect();
</script>
</body>
</html>`;

// --- HTTP + WebSocket server ---
const httpServer = http.createServer((req, res) => {
  if (req.url === '/api/rooms') {
    const roomList = [];
    for (const [name, room] of rooms) {
      roomList.push({ room: name, players: room.players.length, state: room.game.state });
    }
    res.writeHead(200, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ status: 'ok', port: PORT, rooms: roomList }));
    return;
  }

  res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
  res.end(DASHBOARD_HTML);
});
httpServer.listen(PORT);

const wss = new WebSocketServer({ server: httpServer });
console.log(`Tank Battle server listening on http://localhost:${PORT}`);

wss.on('connection', (ws) => {
  let playerRoom = null;
  let playerId = null;
  let spectatorRoom = null;

  ws.on('message', (raw) => {
    let msg;
    try { msg = JSON.parse(raw); } catch { return; }

    if (msg.type === 'spectate') {
      const roomName = msg.room || '1';
      const room = rooms.get(roomName);
      if (!room) return;
      spectatorRoom = roomName;
      room.spectators.push(ws);
      // Send current state immediately
      ws.send(JSON.stringify({
        type: 'room_info',
        room: roomName,
        players: room.players.length,
        state: room.game.state,
        scores: getScores(room),
      }));
      if (room.game.state === 'PLAYING') {
        ws.send(JSON.stringify({ type: 'start' }));
        ws.send(JSON.stringify({ type: 'state', ...room.game.getState() }));
      }
      return;
    }

    if (msg.type === 'join') {
      const roomName = msg.room || '1';
      const room = getOrCreateRoom(roomName);

      if (room.players.length >= 2) {
        ws.send(JSON.stringify({ type: 'error', message: 'Room is full' }));
        return;
      }

      playerId = room.players.length + 1;
      playerRoom = roomName;
      room.players.push({ ws, playerId });
      room.game.addTank(playerId);

      ws.send(JSON.stringify({ type: 'joined', room: roomName, playerId }));
      ws.send(JSON.stringify({ type: 'map', size: TERRAIN_SIZE }));

      console.log(`Player ${playerId} joined room "${roomName}"`);

      // Notify spectators of player count change
      room.spectators.forEach(s => {
        if (s.readyState === 1) s.send(JSON.stringify({
          type: 'room_info', room: roomName,
          players: room.players.length, state: room.game.state,
          scores: getScores(room),
        }));
      });

      // Start game when 2 players join
      if (room.players.length === 2) {
        startRoom(room, roomName);
      }
    }

    if (msg.type === 'action' && playerRoom) {
      const room = rooms.get(playerRoom);
      if (!room) return;
      const tank = room.game.tanks[playerId - 1];
      if (tank) {
        tank.input = {
          forward: !!msg.forward,
          backward: !!msg.backward,
          left: !!msg.left,
          right: !!msg.right,
          turretLeft: !!msg.turretLeft,
          turretRight: !!msg.turretRight,
          fire: !!msg.fire,
        };
      }
    }
  });

  ws.on('close', () => {
    // Remove spectator
    if (spectatorRoom) {
      const sRoom = rooms.get(spectatorRoom);
      if (sRoom) sRoom.spectators = sRoom.spectators.filter(s => s !== ws);
    }
    if (!playerRoom) return;
    const room = rooms.get(playerRoom);
    if (!room) return;
    room.players = room.players.filter(p => p.ws !== ws);
    console.log(`Player ${playerId} left room "${playerRoom}"`);

    // Stop game if a player leaves
    if (room.interval) {
      clearInterval(room.interval);
      room.interval = null;
      // Notify remaining player
      broadcast(room, { type: 'gameover', winner: 0, scores: getScores(room), reason: 'disconnect' });
      console.log(`Room "${playerRoom}" game stopped (player disconnect)`);
      rooms.delete(playerRoom);
      // Re-create default room
      if (playerRoom === '1') getOrCreateRoom('1');
    }
  });
});

function startRoom(room, roomName) {
  room.game.start();
  console.log(`Room "${roomName}" game started!`);

  // Notify both players
  room.players.forEach(p => {
    p.ws.send(JSON.stringify({ type: 'start', playerId: p.playerId }));
  });

  // Game callbacks
  room.game.onHit = (shooter, target) => {
    broadcast(room, {
      type: 'hit',
      shooter: shooter.id,
      target: target.id,
      scores: getScores(room),
    });
    console.log(`  Hit! P${shooter.id} → P${target.id}  [${getScores(room)}]`);
  };

  room.game.onGameOver = (winner, scores, reason) => {
    broadcast(room, { type: 'gameover', winner, scores, reason });
    console.log(`  Game Over! Winner: ${winner || 'none'} (${reason})  [${scores}]`);

    if (room.interval) {
      clearInterval(room.interval);
      room.interval = null;
    }

    // Clean up room after game over
    room.players.forEach(p => p.ws.close());
    rooms.delete(roomName);
    // Re-create default room
    if (roomName === '1') getOrCreateRoom('1');
  };

  // Game loop
  room.interval = setInterval(() => {
    const dt = TICK_MS / 1000;
    room.game.tick(dt);

    if (room.game.state === 'PLAYING') {
      const state = room.game.getState();
      broadcast(room, { type: 'state', ...state });
    }
  }, TICK_MS);
}

function broadcast(room, msg) {
  const data = JSON.stringify(msg);
  room.players.forEach(p => {
    if (p.ws.readyState === 1) p.ws.send(data);
  });
  room.spectators.forEach(ws => {
    if (ws.readyState === 1) ws.send(data);
  });
}

function getScores(room) {
  return room.game.tanks.map(t => t ? t.score : 0);
}
