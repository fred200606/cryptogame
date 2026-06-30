const CANDLE_COUNT = 28;
const BASE_PRICE = 43200;
let candles = [], score = 0, streak = 0, bestStreak = 0;
let total = 0, wins = 0, waiting = false;
let history = [];

/* ── candle generator ── */
function mkCandle(prev) {
  const vol = prev * (0.003 + Math.random() * 0.013);
  const open = prev;
  const dir = Math.random() > 0.48 ? 1 : -1;
  const body = vol * (0.25 + Math.random() * 0.75);
  const close = open + dir * body;
  const high = Math.max(open, close) + Math.random() * vol * 0.6;
  const low  = Math.min(open, close) - Math.random() * vol * 0.6;
  const volume = 80 + Math.random() * 920;
  return { open, close, high, low, volume };
}

function init() {
  candles = [];
  let p = BASE_PRICE + (Math.random() - 0.5) * 5000;
  for (let i = 0; i < CANDLE_COUNT; i++) {
    const c = mkCandle(p); candles.push(c); p = c.close;
  }
}

/* ── draw chart ── */
function draw(showAll = false) {
  const cv = document.getElementById('chart');
  const wrap = cv.parentElement;
  const W = wrap.clientWidth - 40;
  const H = 220;
  cv.width = W; cv.height = H;
  const ctx = cv.getContext('2d');

  const visible = showAll ? candles : candles.slice(0, -1);
  const pending = !showAll ? candles[candles.length - 1] : null;

  const all = [...visible];
  if (pending) all.push(pending);
  const hi = Math.max(...all.map(c => c.high));
  const lo = Math.min(...all.map(c => c.low));
  const pad = (hi - lo) * 0.12;
  const top = hi + pad, bot = lo - pad;

  function py(p) { return H - ((p - bot) / (top - bot)) * H; }

  const N = CANDLE_COUNT;
  const cw = (W - 20) / N;
  const bw = Math.max(2, cw * 0.55);

  /* grid lines */
  ctx.setLineDash([2, 4]);
  ctx.strokeStyle = 'rgba(255,255,255,0.05)';
  ctx.lineWidth = 1;
  for (let i = 1; i < 4; i++) {
    const y = H * i / 4;
    ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke();
  }
  ctx.setLineDash([]);

  /* price labels on left */
  ctx.fillStyle = 'rgba(255,255,255,0.2)';
  ctx.font = '9px Space Mono, monospace';
  for (let i = 0; i <= 3; i++) {
    const y = H * i / 3;
    const p = top - (top - bot) * (i / 3);
    ctx.fillText('$' + Math.round(p).toLocaleString(), 4, y + 9);
  }

  /* candles */
  visible.forEach((c, i) => {
    const x = 10 + i * cw + cw / 2;
    const green = c.close >= c.open;
    const col = green ? '#00d68f' : '#ff4d6d';
    ctx.strokeStyle = col; ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.moveTo(x, py(c.high)); ctx.lineTo(x, py(c.low)); ctx.stroke();
    ctx.fillStyle = col;
    const t = py(Math.max(c.open, c.close));
    const b = py(Math.min(c.open, c.close));
    ctx.fillRect(x - bw / 2, t, bw, Math.max(1.5, b - t));
  });

  /* pending candle */
  if (pending) {
    const i = visible.length;
    const x = 10 + i * cw + cw / 2;
    ctx.strokeStyle = 'rgba(124,106,255,0.4)';
    ctx.lineWidth = 2; ctx.setLineDash([3, 3]);
    ctx.strokeRect(x - bw / 2, 10, bw, H - 20);
    ctx.setLineDash([]);
    ctx.fillStyle = 'rgba(124,106,255,0.1)';
    ctx.fillRect(x - bw / 2, 10, bw, H - 20);
    ctx.fillStyle = 'rgba(124,106,255,0.8)';
    ctx.font = 'bold 18px Space Mono, monospace';
    ctx.textAlign = 'center';
    ctx.fillText('?', x, H / 2 + 5);
    ctx.textAlign = 'left';
  }

  /* price header */
  const last = candles[candles.length - (showAll ? 1 : 2)];
  const priceEl = document.getElementById('price-main');
  const changeEl = document.getElementById('price-change');
  priceEl.textContent = '$' + Math.round(last.close).toLocaleString();
  const pct = ((last.close - candles[0].open) / candles[0].open * 100).toFixed(2);
  changeEl.textContent = (pct >= 0 ? '+' : '') + pct + '%';
  changeEl.className = 'price-change ' + (pct >= 0 ? 'up' : 'dn');

  /* volume */
  const volRow = document.getElementById('vol-row');
  volRow.innerHTML = '';
  const src = showAll ? candles : candles.slice(0, -1);
  const maxV = Math.max(...src.map(c => c.volume));
  src.forEach((c, i) => {
    const bar = document.createElement('div');
    bar.className = 'vol-bar';
    bar.style.height = Math.max(3, (c.volume / maxV) * 28) + 'px';
    bar.style.background = c.close >= c.open ? '#00d68f' : '#ff4d6d';
    volRow.appendChild(bar);
  });
}

/* ── pips ── */
function updatePips() {
  const row = document.getElementById('pip-row');
  row.innerHTML = '';
  history.slice(-12).forEach(w => {
    const pip = document.createElement('div');
    pip.className = 'pip ' + (w ? 'win' : 'lose');
    row.appendChild(pip);
  });
}

/* ── stats ── */
function updateStats() {
  document.getElementById('score').textContent = score.toLocaleString();
  const streakEl = document.getElementById('streak');
  streakEl.textContent = streak;
  if (streak >= 3) {
    streakEl.style.color = 'var(--green)';
    streakEl.style.textShadow = '0 0 10px rgba(0,255,255,0.6)';
  } else if (streak === 0) {
    streakEl.style.color = 'var(--text-muted)';
    streakEl.style.textShadow = 'none';
  } else {
    streakEl.style.color = 'var(--accent)';
    streakEl.style.textShadow = '0 0 8px rgba(255,102,0,0.5)';
  }
  document.getElementById('best-streak').textContent = bestStreak;
  document.getElementById('accuracy').textContent =
    total === 0 ? '—' : Math.round(wins / total * 100) + '%';
  document.getElementById('wl-text').textContent = wins + 'W / ' + (total - wins) + 'L';
}

/* ── toast ── */
function toast(msg, ms = 1800) {
  const t = document.getElementById('toast');
  t.textContent = msg; t.classList.add('show');
  setTimeout(() => t.classList.remove('show'), ms);
}

/* ── guess ── */
function guess(color) {
  if (waiting) return;
  waiting = true;
  document.getElementById('btn-green').disabled = true;
  document.getElementById('btn-red').disabled = true;

  const last = candles[candles.length - 1];
  const isGreen = last.close >= last.open;
  const correct = (color === 'green' && isGreen) || (color === 'red' && !isGreen);

  total++;
  const fb = document.getElementById('feedback');

  if (correct) {
    wins++; streak++;
    if (streak > bestStreak) bestStreak = streak;
    const pts = 10 + Math.min(streak - 1, 8) * 5;
    score += pts;
    history.push(true);
    fb.className = 'win';
    fb.innerHTML = `
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"/></svg>
      <span>Correct! The candle was ${isGreen ? 'green' : 'red'}.</span>
      <span class="pts-badge">+${pts} pts${streak > 1 ? ' · ' + streak + '× streak' : ''}</span>`;
    if (streak === 3) toast('🔥 3 in a row!');
    if (streak === 5) toast('⚡ 5 streak — on fire!');
    if (streak === 10) toast('🏆 10 streak — legendary!');
  } else {
    streak = 0; history.push(false);
    fb.className = 'lose';
    fb.innerHTML = `
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
      <span>Wrong — it was ${isGreen ? 'green' : 'red'}.</span>`;
  }

  updateStats(); updatePips(); draw(true);
  document.getElementById('next-btn').style.display = 'block';
}

/* ── next round ── */
function nextRound() {
  waiting = false;
  document.getElementById('next-btn').style.display = 'none';
  document.getElementById('feedback').className = 'idle';
  document.getElementById('feedback').innerHTML = '';
  document.getElementById('btn-green').disabled = false;
  document.getElementById('btn-red').disabled = false;
  const last = candles[candles.length - 1];
  candles.shift();
  candles.push(mkCandle(last.close));
  draw(false);
}

/* ── keyboard ── */
document.addEventListener('keydown', e => {
  if (waiting) { if (e.key === 'Enter' || e.key === ' ') nextRound(); return; }
  if (e.key === 'ArrowUp' || e.key === 'g' || e.key === 'G') guess('green');
  if (e.key === 'ArrowDown' || e.key === 'r' || e.key === 'R') guess('red');
});

window.addEventListener('resize', () => draw(waiting));

/* ── FLAPPY BIRD GAME ── */
let flappyBestScore = localStorage.getItem('flappyBestScore') || 0;
let flappyGameState = {
  bird: { x: 60, y: 150, width: 20, height: 20, velocity: 0, gravity: 0.4, jump: -8 },
  pipes: [],
  score: 0,
  gameRunning: false,
  gameOver: false,
  pipeGap: 100,
  pipeWidth: 40,
  pipeSpacing: 140
};

function toggleFlappyBird() {
  const modal = document.getElementById('flappy-modal');
  modal.classList.toggle('active');
  if (modal.classList.contains('active')) {
    startFlappyGame();
  }
}

function startFlappyGame() {
  const canvas = document.getElementById('flappy-canvas');
  const ctx = canvas.getContext('2d');
  canvas.width = 320;
  canvas.height = 500;

  flappyGameState.bird = { x: 60, y: 150, width: 20, height: 20, velocity: 0, gravity: 0.4, jump: -8 };
  flappyGameState.pipes = [];
  flappyGameState.score = 0;
  flappyGameState.gameRunning = true;
  flappyGameState.gameOver = false;

  let pipeTimer = 0;

  function drawBird() {
    ctx.fillStyle = '#00d68f';
    ctx.beginPath();
    ctx.arc(flappyGameState.bird.x + 10, flappyGameState.bird.y + 10, 10, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#00d68f';
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.fillStyle = '#fff';
    ctx.beginPath();
    ctx.arc(flappyGameState.bird.x + 14, flappyGameState.bird.y + 8, 3, 0, Math.PI * 2);
    ctx.fill();
  }

  function drawPipes() {
    ctx.fillStyle = '#ff4d6d';
    flappyGameState.pipes.forEach(pipe => {
      ctx.fillRect(pipe.x, 0, flappyGameState.pipeWidth, pipe.topHeight);
      ctx.fillRect(pipe.x, pipe.topHeight + flappyGameState.pipeGap, flappyGameState.pipeWidth, canvas.height - pipe.topHeight - flappyGameState.pipeGap);
      ctx.strokeStyle = '#ff4d6d';
      ctx.lineWidth = 2;
      ctx.strokeRect(pipe.x, 0, flappyGameState.pipeWidth, pipe.topHeight);
      ctx.strokeRect(pipe.x, pipe.topHeight + flappyGameState.pipeGap, flappyGameState.pipeWidth, canvas.height - pipe.topHeight - flappyGameState.pipeGap);
    });
  }

  function updateBird() {
    flappyGameState.bird.velocity += flappyGameState.bird.gravity;
    flappyGameState.bird.y += flappyGameState.bird.velocity;

    if (flappyGameState.bird.y + 20 > canvas.height || flappyGameState.bird.y < 0) {
      endFlappyGame();
    }
  }

  function updatePipes() {
    flappyGameState.pipes.forEach(pipe => {
      pipe.x -= 4;
    });

    flappyGameState.pipes = flappyGameState.pipes.filter(pipe => pipe.x > -flappyGameState.pipeWidth);

    pipeTimer++;
    if (pipeTimer > flappyGameState.pipeSpacing) {
      const topHeight = Math.random() * (canvas.height - flappyGameState.pipeGap - 40) + 20;
      flappyGameState.pipes.push({ x: canvas.width, topHeight });
      pipeTimer = 0;
    }
  }

  function checkCollision() {
    flappyGameState.pipes.forEach(pipe => {
      if (
        flappyGameState.bird.x + 20 > pipe.x &&
        flappyGameState.bird.x < pipe.x + flappyGameState.pipeWidth
      ) {
        if (
          flappyGameState.bird.y < pipe.topHeight ||
          flappyGameState.bird.y + 20 > pipe.topHeight + flappyGameState.pipeGap
        ) {
          endFlappyGame();
        } else if (pipe.scored === undefined) {
          pipe.scored = true;
          flappyGameState.score++;
          document.getElementById('flappy-score').textContent = flappyGameState.score;
        }
      }
    });
  }

  function drawBackground() {
    const gradient = ctx.createLinearGradient(0, 0, 0, canvas.height);
    gradient.addColorStop(0, 'rgba(10,10,26,0.6)');
    gradient.addColorStop(1, 'rgba(15,17,32,0.6)');
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, canvas.width, canvas.height);
  }

  function gameLoop() {
    drawBackground();
    drawBird();
    drawPipes();
    updateBird();
    updatePipes();
    checkCollision();

    if (flappyGameState.gameRunning) {
      requestAnimationFrame(gameLoop);
    }
  }

  function flappyJump() {
    if (!flappyGameState.gameOver) {
      flappyGameState.bird.velocity = flappyGameState.bird.jump;
    }
  }

  function endFlappyGame() {
    flappyGameState.gameRunning = false;
    flappyGameState.gameOver = true;

    if (flappyGameState.score > flappyBestScore) {
      flappyBestScore = flappyGameState.score;
      localStorage.setItem('flappyBestScore', flappyBestScore);
      document.getElementById('flappy-best').textContent = flappyBestScore;
    }

    ctx.fillStyle = 'rgba(255,77,109,0.3)';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.fillStyle = '#ff4d6d';
    ctx.font = 'bold 32px Space Mono, monospace';
    ctx.textAlign = 'center';
    ctx.fillText('GAME OVER', canvas.width / 2, canvas.height / 2 - 30);
    ctx.font = '16px Space Mono, monospace';
    ctx.fillText('Score: ' + flappyGameState.score, canvas.width / 2, canvas.height / 2 + 20);
    ctx.fillText('Click to play again', canvas.width / 2, canvas.height / 2 + 50);
  }

  canvas.addEventListener('click', () => {
    if (flappyGameState.gameOver) {
      startFlappyGame();
    } else {
      flappyJump();
    }
  });

  document.addEventListener('keydown', (e) => {
    if (document.getElementById('flappy-modal').classList.contains('active')) {
      if (e.key === ' ' || e.code === 'Space') {
        e.preventDefault();
        if (flappyGameState.gameOver) {
          startFlappyGame();
        } else {
          flappyJump();
        }
      }
    }
  });

  document.getElementById('flappy-score').textContent = 0;
  document.getElementById('flappy-best').textContent = flappyBestScore;
  gameLoop();
}

/* ── start ── */
init(); draw(false); updateStats(); updatePips();
