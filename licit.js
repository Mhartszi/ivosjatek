(function () {
  const DEFAULT_BID_TOPICS = [
    'Sörmárkák',
    'Magyar városok',
    'Premier League focicsapatok',
    'Röviditalok vagy koktélok',
    'Autómárkák',
    'Gyorsétteremláncok',
    'Magyar zenekarok vagy előadók',
    'Európai fővárosok',
    'Világhírű focisták',
    'Videójátékok',
    'Magyar kaják',
    'Pizza feltétek',
    'Üdítők és energiaitalok',
    'Telefonos alkalmazások',
    'Országok, ahová elutaznál',
    'Sportágak',
    'Filmek vagy sorozatok',
    'Szuperhősök vagy filmes karakterek',
    'Kifogások késésre',
    'Híres magyar emberek',
    'Állatok, amiktől félnél élőben',
    'Zenei műfajok',
    'Édességek vagy csokimárkák',
    'Dolgok, amik egy házibuliban tuti vannak',
    'Ruhadarabok',
    'Gyümölcsök',
    'Iskolai tantárgyak',
    'Konyhai eszközök'
  ];

  // Stílusok automatikus beszúrása (a paklikártyához és a modalhoz is)
  const styleEl = document.createElement('style');
  styleEl.textContent = `
    :root { --accent-bid: #fb923c; }
    .btn-minigame-launch.bid-style { background: linear-gradient(135deg, #fb923c, #ea580c); color: #1f0d02; box-shadow: 0 10px 24px rgba(251, 146, 60, 0.34); }
    .game-card.cat-minigame.is-bid { border-color: var(--accent-bid); background: radial-gradient(circle at top, rgba(251, 146, 60, 0.18) 0%, var(--surface) 65%); box-shadow: 0 18px 44px rgba(251, 146, 60, 0.18); }
    .game-card.cat-minigame.is-bid .badge { color: #fdba74; background: rgba(251, 146, 60, 0.18); }
    .game-card.cat-minigame.is-bid .player-name { background: rgba(251, 146, 60, 0.22); border-color: var(--accent-bid); }

    .bid-topic-card { width: 100%; background: var(--bg); border: 2px solid rgba(251, 146, 60, 0.45); border-radius: 16px; padding: 14px 12px; display: flex; flex-direction: column; align-items: center; gap: 6px; }
    .bid-topic-label { font-size: 0.7rem; font-weight: 800; text-transform: uppercase; letter-spacing: 0.08em; color: #fdba74; }
    .bid-topic-text { font-size: 1.38rem; font-weight: 900; color: #fff; line-height: 1.25; }

    .bid-players-wrap { width: 100%; display: flex; flex-wrap: wrap; justify-content: center; gap: 6px; }
    .bid-player-pill { background: var(--bg); color: var(--text-muted); border: 1px solid var(--border); border-radius: 999px; padding: 6px 11px; font-size: 0.82rem; font-weight: 700; }
    .bid-player-pill.active { background: rgba(251, 146, 60, 0.22); border-color: var(--accent-bid); color: #fff; }

    .bid-stepper { width: 100%; background: var(--bg); border: 1px solid var(--border); border-radius: 14px; padding: 10px 14px; display: flex; align-items: center; justify-content: space-between; gap: 12px; }
    .bid-step-btn { width: 46px; height: 46px; border-radius: 12px; background: var(--surface-light); border: 1px solid var(--border); color: #fff; font-size: 1.4rem; font-weight: 800; display: inline-flex; align-items: center; justify-content: center; }
    .bid-step-btn:hover { border-color: var(--accent-bid); }
    .bid-step-val { display: flex; flex-direction: column; align-items: center; }
    .bid-step-num { font-size: 1.85rem; font-weight: 900; color: #fdba74; line-height: 1.05; }
    .bid-step-unit { font-size: 0.72rem; font-weight: 700; color: var(--text-muted); text-transform: uppercase; letter-spacing: 0.06em; }

    .bid-ring { width: 138px; height: 138px; border-radius: 50%; border: 4px solid var(--accent-bid); background: radial-gradient(circle, rgba(251, 146, 60, 0.18) 0%, rgba(15, 17, 23, 0.2) 72%); display: flex; flex-direction: column; align-items: center; justify-content: center; margin: 2px 0; transition: transform 0.08s ease-out, border-color 0.2s, box-shadow 0.2s; }
    .bid-ring.tick-pulse { transform: scale(1.07); box-shadow: 0 0 26px rgba(251, 146, 60, 0.45); }
    .bid-ring.urgent { border-color: var(--danger); background: radial-gradient(circle, rgba(239, 68, 68, 0.28) 0%, rgba(15, 17, 23, 0.2) 72%); box-shadow: 0 0 30px rgba(239, 68, 68, 0.55); }
    .bid-time { font-size: 2.55rem; font-weight: 900; font-variant-numeric: tabular-nums; line-height: 1; color: #fff; }
    .bid-progress-pill { background: var(--bg); border: 1px solid var(--border); border-radius: 999px; padding: 6px 14px; font-size: 0.92rem; font-weight: 800; color: #fdba74; }
    .bid-hit-row { width: 100%; display: flex; gap: 8px; }
    .bid-hit-btn { flex: 1; background: linear-gradient(135deg, #10b981, #059669); color: #052e16; font-size: 1.15rem; font-weight: 900; padding: 16px 14px; border-radius: 14px; box-shadow: 0 8px 20px rgba(16, 185, 129, 0.28); }
    .bid-undo-btn { background: var(--surface-light); color: var(--text-muted); border: 1px solid var(--border); padding: 0 14px; border-radius: 14px; font-size: 0.9rem; font-weight: 700; }
  `;
  document.head.appendChild(styleEl);

  let modalEl = null, cardEl = null;
  let topicQueue = [], currentTopic = '', selectedPlayer = '', targetBid = 6, currentHits = 0;
  let running = false, rafId = null, endTime = 0, lastSec = 15;
  let opts = {};

  function shuffleArr(arr) {
    const a = [...arr];
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  }

  function esc(str) {
    return (str || '').replace(/[&<>"']/g, m => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[m]);
  }

  function sound(type, key = '', param = 0) { if (typeof opts.playSound === 'function') opts.playSound(type, key, param); }
  function vibrate(pat) { if (typeof opts.triggerVibration === 'function') opts.triggerVibration(pat); }

  function ensureModal() {
    if (modalEl) return;
    const wrap = document.createElement('div');
    wrap.innerHTML = `
      <div class="event-modal hidden" id="bid-modal" role="dialog" aria-modal="true">
        <div class="event-modal-card" id="bid-modal-card" style="border-color: var(--accent-bid);">
          <div class="modal-top-row">
            <span class="event-pill" style="color: #fdba74; border-color: rgba(251, 146, 60, 0.5); background: rgba(251, 146, 60, 0.16);">📢 Licitálós kihívás</span>
            <button type="button" class="btn-ghost" id="bid-skip-btn" style="font-size: 0.78rem; padding: 4px 8px;">✕ Bezárás</button>
          </div>

          <div class="bid-topic-card">
            <span class="bid-topic-label">Téma (15 másodperc)</span>
            <div class="bid-topic-text" id="bid-topic-text">Sörmárkák</div>
          </div>

          <div id="bid-step-setup" style="width: 100%; display: flex; flex-direction: column; gap: 10px;">
            <p class="event-subtitle">Licitáljatok élőben, ki hányat tud mondani 15 mp alatt! Állítsátok be a nyertes licitet:</p>
            <div class="bid-players-wrap" id="bid-players-wrap"></div>
            <div class="bid-stepper">
              <button type="button" class="bid-step-btn" id="bid-minus-btn">−</button>
              <div class="bid-step-val">
                <span class="bid-step-num" id="bid-target-num">6</span>
                <span class="bid-step-unit">vállalt válasz</span>
              </div>
              <button type="button" class="bid-step-btn" id="bid-plus-btn">+</button>
            </div>
            <button type="button" class="btn-minigame-launch bid-style" id="bid-start-btn">⏱️ 15 mp indul! (Licit: 6)</button>
            <button type="button" class="btn-secondary" id="bid-reroll-btn" style="padding: 10px; width: 100%;">🎲 Másik téma</button>
          </div>

          <div id="bid-step-running" class="hidden" style="width: 100%; display: flex; flex-direction: column; align-items: center; gap: 10px;">
            <div class="mg-flash-player hidden" id="bid-active-player" style="color: #fdba74; border-color: rgba(251, 146, 60, 0.45); background: rgba(251, 146, 60, 0.14);"></div>
            <div class="bid-ring" id="bid-ring">
              <div class="bid-time" id="bid-time">15.0</div>
              <div class="mg-flash-unit">másodperc</div>
            </div>
            <div class="bid-progress-pill" id="bid-progress-pill">0 / 6 megvan</div>
            <div class="bid-hit-row">
              <button type="button" class="bid-undo-btn" id="bid-undo-hit-btn" title="Utolsó visszavonása">−1</button>
              <button type="button" class="bid-hit-btn" id="bid-hit-btn">✅ +1 Jó válasz</button>
            </div>
          </div>

          <div id="bid-step-result" class="hidden" style="width: 100%; display: flex; flex-direction: column; gap: 10px;">
            <div class="mg-result-box" id="bid-result-box"></div>
            <button type="button" class="btn-primary" id="bid-continue-btn">Vissza a kártyákhoz →</button>
          </div>
        </div>
      </div>
    `;
    modalEl = wrap.firstElementChild;
    document.body.appendChild(modalEl);
    cardEl = document.getElementById('bid-modal-card');

    document.getElementById('bid-skip-btn').addEventListener('click', () => {
      stopTimer();
      if (typeof opts.onClose === 'function') opts.onClose();
      else close();
    });
    document.getElementById('bid-reroll-btn').addEventListener('click', () => {
      if (running) return;
      drawTopic();
      sound('reroll');
      vibrate(10);
    });
    document.getElementById('bid-minus-btn').addEventListener('click', () => {
      if (targetBid > 3) { targetBid--; updateStepperUI(); sound('tick'); vibrate(8); }
    });
    document.getElementById('bid-plus-btn').addEventListener('click', () => {
      if (targetBid < 30) { targetBid++; updateStepperUI(); sound('tick'); vibrate(8); }
    });
    document.getElementById('bid-start-btn').addEventListener('click', startTimer);
    document.getElementById('bid-hit-btn').addEventListener('click', () => {
      if (!running) return;
      currentHits++;
      updateProgressUI();
      sound('tick');
      vibrate(12);
      if (currentHits >= targetBid) finishRound(true);
    });
    document.getElementById('bid-undo-hit-btn').addEventListener('click', () => {
      if (!running || currentHits <= 0) return;
      currentHits--;
      updateProgressUI();
      vibrate(8);
    });
    document.getElementById('bid-continue-btn').addEventListener('click', () => {
      if (typeof opts.onContinue === 'function') opts.onContinue();
      else close();
    });
  }

  function drawTopic() {
    const pool = (typeof BID_TOPICS !== 'undefined' && Array.isArray(BID_TOPICS) && BID_TOPICS.length)
      ? BID_TOPICS
      : DEFAULT_BID_TOPICS;
    if (!topicQueue.length) topicQueue = shuffleArr(pool);
    currentTopic = topicQueue.pop();
    document.getElementById('bid-topic-text').textContent = currentTopic;
  }

  function updateStepperUI() {
    document.getElementById('bid-target-num').textContent = String(targetBid);
    document.getElementById('bid-start-btn').textContent = `⏱️ 15 mp indul! (Licit: ${targetBid})`;
  }

  function updateProgressUI() {
    document.getElementById('bid-progress-pill').textContent = `${currentHits} / ${targetBid} megvan`;
  }

  function renderPlayers(list) {
    const wrap = document.getElementById('bid-players-wrap');
    if (!list || !list.length) {
      wrap.classList.add('hidden');
      wrap.innerHTML = '';
      return;
    }
    wrap.classList.remove('hidden');
    wrap.innerHTML = list.map(name =>
      `<button type="button" class="bid-player-pill ${selectedPlayer === name ? 'active' : ''}" data-p="${esc(name)}">${esc(name)}</button>`
    ).join('');
    wrap.querySelectorAll('.bid-player-pill').forEach(btn => {
      btn.addEventListener('click', () => {
        const name = btn.dataset.p;
        selectedPlayer = selectedPlayer === name ? '' : name;
        renderPlayers(list);
        sound('tick');
        vibrate(8);
      });
    });
  }

  function stopTimer() {
    running = false;
    if (rafId) { cancelAnimationFrame(rafId); rafId = null; }
    const ring = document.getElementById('bid-ring');
    if (ring) ring.classList.remove('tick-pulse', 'urgent');
  }

  function startTimer() {
    if (running) return;
    running = true;
    currentHits = 0;
    lastSec = 15;
    endTime = performance.now() + 15000;

    document.getElementById('bid-step-setup').classList.add('hidden');
    document.getElementById('bid-step-running').classList.remove('hidden');
    document.getElementById('bid-step-result').classList.add('hidden');

    const pBadge = document.getElementById('bid-active-player');
    if (selectedPlayer) {
      pBadge.textContent = `📢 Licitáló: ${selectedPlayer}`;
      pBadge.classList.remove('hidden');
    } else {
      pBadge.classList.add('hidden');
    }

    document.getElementById('bid-time').textContent = '15.0';
    updateProgressUI();
    sound('reroll');
    vibrate(15);

    const ring = document.getElementById('bid-ring');
    const timeEl = document.getElementById('bid-time');

    function step(now) {
      if (!running) return;
      const leftMs = Math.max(0, endTime - now);
      timeEl.textContent = (leftMs / 1000).toFixed(1);
      const sec = Math.ceil(leftMs / 1000);
      if (sec < lastSec && sec > 0) {
        lastSec = sec;
        if (sec <= 5) {
          sound('bomb_tick', '', 1 - sec / 5);
          vibrate(sec <= 3 ? 24 : 12);
          ring.classList.add('tick-pulse');
          setTimeout(() => ring.classList.remove('tick-pulse'), 100);
        }
      }
      if (leftMs <= 4000) ring.classList.add('urgent');
      if (leftMs <= 0) finishRound(false);
      else rafId = requestAnimationFrame(step);
    }
    rafId = requestAnimationFrame(step);
  }

  function finishRound(won) {
    stopTimer();
    if (typeof opts.onFinish === 'function') opts.onFinish(won);

    document.getElementById('bid-step-running').classList.add('hidden');
    document.getElementById('bid-step-result').classList.remove('hidden');

    const box = document.getElementById('bid-result-box');
    const who = selectedPlayer ? esc(selectedPlayer) : 'A licitáló';

    if (won) {
      sound('win');
      vibrate([45, 30, 75]);
      box.classList.remove('danger-zone');
      box.style.borderColor = 'var(--accent-custom)';
      box.innerHTML = `
        <div class="mg-result-title" style="color:var(--accent-custom);">🎉 SIKERÜLT! (${currentHits} / ${targetBid})</div>
        <div class="mg-result-sub" style="color:#fff;font-weight:700;">${who} hozta a vállalt licitet! Mindenki más iszik 2 kortyot!</div>
      `;
    } else {
      document.getElementById('bid-time').textContent = '0.0';
      sound('lose');
      vibrate([120, 50, 180]);
      box.classList.add('danger-zone');
      box.style.borderColor = 'var(--danger)';
      box.innerHTML = `
        <div class="mg-result-title" style="color:#fecaca;">⏰ BESÜLT A LICIT! (${currentHits} / ${targetBid})</div>
        <div class="mg-result-sub" style="color:#fff;font-weight:700;">Lejárt a 15 másodperc – ${who} iszik 2 rendes kortyot!</div>
      `;
    }
  }

  function open(options = {}) {
    ensureModal();
    stopTimer();
    opts = options || {};
    selectedPlayer = '';
    targetBid = 6;
    currentHits = 0;

    drawTopic();
    renderPlayers(opts.players || []);
    updateStepperUI();

    document.getElementById('bid-step-setup').classList.remove('hidden');
    document.getElementById('bid-step-running').classList.add('hidden');
    document.getElementById('bid-step-result').classList.add('hidden');
    document.getElementById('bid-continue-btn').textContent = opts.standalone
      ? '🔄 Új licitkör'
      : 'Vissza a kártyákhoz →';

    modalEl.classList.remove('hidden');
    cardEl.classList.remove('pop-in');
    void cardEl.offsetWidth;
    cardEl.classList.add('pop-in');
    sound('reroll');
    vibrate(15);
  }

  function close() {
    stopTimer();
    if (modalEl) modalEl.classList.add('hidden');
  }

  window.LicitGame = { open, close };
})();