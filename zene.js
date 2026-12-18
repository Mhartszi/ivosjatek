// =========================================================================
// ALÁFESTŐ ZENE MOTOR (T-19 & T-21) – zene.js
// Web Audio API mintapontos (gapless) A / B / C loop váltogatás
// =========================================================================
(function () {
  const MUSIC_TRACKS = [
    'audio/ivosjatek_a.wav',
    'audio/ivosjatek_b.wav'
    // Ha elkészül a C verzió, csak vedd ki a kommentet az alábbi sor elől:
    // ,'audio/ivosjatek_c.wav'
  ];

  const STORAGE_MUSIC_ENABLED = 'ivosjatek_music_enabled_v1';
  const STORAGE_MUSIC_VOLUME = 'ivosjatek_music_volume_v1';
  const DUCK_MULTIPLIER = 0.22; // Bomba ketyegése alatt 22%-ra halkul
  const IS_EMBEDDED = window.self !== window.top;

  let enabled = localStorage.getItem(STORAGE_MUSIC_ENABLED) !== 'false';
  let volume = parseFloat(localStorage.getItem(STORAGE_MUSIC_VOLUME));
  if (Number.isNaN(volume) || volume < 0 || volume > 1) volume = 0.35;

  // =========================================================================
  // A) BEÁGYAZOTT MÓD (Buszozás / Kerék / Bomba az index.html overlay-ben)
  // =========================================================================
  if (IS_EMBEDDED) {
    function sendToParent(payload) {
      try {
        window.parent.postMessage(payload, '*');
      } catch (_) {}
    }

    function ensureSubpageMusicButton() {
      if (document.getElementById('music-toggle-btn')) return;
      const target = document.querySelector('.top-bar-right') || document.querySelector('.top-bar');
      if (!target) return;

      const btn = document.createElement('button');
      btn.type = 'button';
      btn.id = 'music-toggle-btn';
      btn.className = 'btn-icon';
      btn.setAttribute('aria-label', 'Aláfestő zene ki- vagy bekapcsolása');
      btn.style.cssText =
        'background:#1a1d27;border:1px solid #2e3446;color:#f3f4f6;width:36px;height:34px;' +
        'border-radius:999px;display:inline-flex;align-items:center;justify-content:center;' +
        'font-size:0.98rem;line-height:1;cursor:pointer;flex-shrink:0;';

      if (target.classList.contains('top-bar-right')) {
        target.insertBefore(btn, target.firstChild);
      } else {
        target.appendChild(btn);
      }
    }

    function syncEmbeddedUI() {
      const topBtnEl = document.getElementById('music-toggle-btn');
      if (topBtnEl) {
        topBtnEl.textContent = enabled ? '🎵' : '🔇';
        topBtnEl.classList.toggle('muted', !enabled);
        topBtnEl.style.opacity = enabled ? '1' : '0.55';
        topBtnEl.title = enabled ? 'Aláfestő zene kikapcsolása' : 'Aláfestő zene bekapcsolása';
      }
    }

    function bindEmbedded() {
      ensureSubpageMusicButton();
      const topBtnEl = document.getElementById('music-toggle-btn');
      if (topBtnEl) {
        topBtnEl.addEventListener('click', () => sendToParent({ type: 'MUSIC_TOGGLE' }));
      }
      syncEmbeddedUI();
      sendToParent({ type: 'MUSIC_GET_STATE' });
    }

    document.addEventListener('click', e => {
      const link = e.target && e.target.closest ? e.target.closest('a[href]') : null;
      if (!link) return;
      const href = (link.getAttribute('href') || '').trim();
      if (href === 'index.html' || href === './index.html' || href.endsWith('/index.html')) {
        e.preventDefault();
        sendToParent({ type: 'CLOSE_SUBGAME' });
      }
    });

    window.addEventListener('message', e => {
      if (!e.data || e.data.type !== 'MUSIC_STATE') return;
      enabled = Boolean(e.data.enabled);
      if (typeof e.data.volume === 'number') volume = e.data.volume;
      syncEmbeddedUI();
    });

    window.BGMusic = {
      start: () => sendToParent({ type: 'MUSIC_START' }),
      stop: () => sendToParent({ type: 'MUSIC_SET_ENABLED', enabled: false }),
      toggle: () => sendToParent({ type: 'MUSIC_TOGGLE' }),
      setEnabled: val => sendToParent({ type: 'MUSIC_SET_ENABLED', enabled: Boolean(val) }),
      setVolume: val => sendToParent({ type: 'MUSIC_SET_VOLUME', volume: Number(val) }),
      setDuck: ducked => sendToParent({ type: 'MUSIC_DUCK', ducked: Boolean(ducked) }),
      tryAutoStart: () => sendToParent({ type: 'MUSIC_START' }),
      syncUI: syncEmbeddedUI
    };

    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', bindEmbedded);
    } else {
      bindEmbedded();
    }
    return;
  }

  // =========================================================================
  // B) FŐOLDALI (VAGY ÖNÁLLÓ) MÓD – Web Audio API hézagmentes több-sávos loop
  // =========================================================================
  let isDucked = false;
  let wantPlaying = false;
  let isPlaying = false;
  let wasPlayingBeforeHide = false;

  let audioCtx = null;
  let masterGain = null;
  let webAudioFailed = false;

  // Sávok állapota
  const rawBuffers = new Array(MUSIC_TRACKS.length).fill(null);
  const decodedBuffers = new Array(MUSIC_TRACKS.length).fill(null);
  const fetchingFlags = new Array(MUSIC_TRACKS.length).fill(false);
  const decodingFlags = new Array(MUSIC_TRACKS.length).fill(false);

  // Ütemezett Web Audio csomópontok (lookahead scheduler)
  let scheduledNodes = [];
  let nextStartTime = 0;
  let lastTrackIndex = -1;
  let schedulerTimer = null;

  // HTML5 Audio fallback (ha pl. file:// protokollról nyitod meg)
  let htmlAudio = null;
  let htmlTrackIndex = 0;

  function canUseWebAudio() {
    const isHttp = location.protocol === 'http:' || location.protocol === 'https:';
    const hasCtx = Boolean(window.AudioContext || window.webkitAudioContext);
    return isHttp && hasCtx && !webAudioFailed;
  }

  function getTargetVolume() {
    return Math.max(0, Math.min(1, volume * (isDucked ? DUCK_MULTIPLIER : 1)));
  }

  function ensureAudioCtx() {
    if (!audioCtx) {
      const Ctx = window.AudioContext || window.webkitAudioContext;
      audioCtx = new Ctx();
      masterGain = audioCtx.createGain();
      masterGain.gain.setValueAtTime(getTargetVolume(), audioCtx.currentTime);
      masterGain.connect(audioCtx.destination);
    }
    return audioCtx;
  }

  function applyVolume(smooth = true) {
    const target = getTargetVolume();
    if (masterGain && audioCtx) {
      const now = audioCtx.currentTime;
      masterGain.gain.cancelScheduledValues(now);
      masterGain.gain.setValueAtTime(masterGain.gain.value, now);
      if (smooth) {
        masterGain.gain.linearRampToValueAtTime(target, now + 0.25);
      } else {
        masterGain.gain.setValueAtTime(target, now);
      }
    }
    if (htmlAudio) {
      htmlAudio.volume = target;
    }
  }

  function getReadyIndices() {
    const ready = [];
    for (let i = 0; i < decodedBuffers.length; i++) {
      if (decodedBuffers[i]) ready.push(i);
    }
    return ready;
  }

  function pickNextTrackIndex() {
    const ready = getReadyIndices();
    if (ready.length === 0) return -1;
    if (ready.length === 1) return ready[0];

    // Soha ne játssza le ugyanazt kétszer egymás után
    const candidates = ready.filter(i => i !== lastTrackIndex);
    return candidates[Math.floor(Math.random() * candidates.length)];
  }

  function scheduleTrack(trackIdx, startTime, fadeIn = false) {
    const buffer = decodedBuffers[trackIdx];
    if (!buffer || !audioCtx || !masterGain) return;

    const source = audioCtx.createBufferSource();
    source.buffer = buffer;

    const nodeGain = audioCtx.createGain();
    if (fadeIn) {
      nodeGain.gain.setValueAtTime(0.0001, startTime);
      nodeGain.gain.linearRampToValueAtTime(1, startTime + 0.35);
    } else {
      nodeGain.gain.setValueAtTime(1, startTime);
    }

    source.connect(nodeGain);
    nodeGain.connect(masterGain);
    source.start(startTime);

    const entry = { source, nodeGain, endTime: startTime + buffer.duration };
    scheduledNodes.push(entry);

    source.onended = () => {
      scheduledNodes = scheduledNodes.filter(n => n !== entry);
      try { source.disconnect(); } catch (_) {}
      try { nodeGain.disconnect(); } catch (_) {}
    };

    lastTrackIndex = trackIdx;
    nextStartTime = startTime + buffer.duration;
  }

  function schedulerTick() {
    if (!isPlaying || !wantPlaying || !enabled || document.hidden) return;
    if (!audioCtx || audioCtx.state !== 'running') return;

    // 2.5 másodperccel a jelenlegi sáv vége előtt pontosan beütemezi a következőt
    const lookahead = 2.5;
    if (nextStartTime - audioCtx.currentTime < lookahead) {
      const nextIdx = pickNextTrackIndex();
      if (nextIdx !== -1) {
        const startAt = Math.max(audioCtx.currentTime + 0.02, nextStartTime);
        scheduleTrack(nextIdx, startAt, false);
      }
    }
  }

  function actuallyStartScheduler() {
    if (!wantPlaying || !enabled || document.hidden) return;
    if (!audioCtx || audioCtx.state !== 'running') return;

    const firstIdx = pickNextTrackIndex();
    if (firstIdx === -1) return;

    stopWebAudioNodes(false);

    const now = audioCtx.currentTime + 0.03;
    scheduleTrack(firstIdx, now, true);

    isPlaying = true;
    applyVolume(false);
    syncUI();

    if (schedulerTimer) clearInterval(schedulerTimer);
    schedulerTimer = setInterval(schedulerTick, 500);
  }

  function startWebAudio() {
    if (!wantPlaying || !enabled || document.hidden) return;
    ensureAudioCtx();
    if (audioCtx.state === 'suspended') {
      audioCtx.resume().then(() => {
        if (audioCtx.state === 'running' && !isPlaying) {
          actuallyStartScheduler();
        }
      }).catch(() => {});
      return;
    }
    actuallyStartScheduler();
  }

  function stopWebAudioNodes(fade = true) {
    if (schedulerTimer) {
      clearInterval(schedulerTimer);
      schedulerTimer = null;
    }
    const nodesToStop = scheduledNodes.slice();
    scheduledNodes = [];
    isPlaying = false;
    nextStartTime = 0;

    if (nodesToStop.length === 0) return;

    const now = audioCtx ? audioCtx.currentTime : 0;
    nodesToStop.forEach(({ source, nodeGain }) => {
      if (fade && audioCtx && nodeGain) {
        try {
          nodeGain.gain.cancelScheduledValues(now);
          nodeGain.gain.setValueAtTime(nodeGain.gain.value, now);
          nodeGain.gain.linearRampToValueAtTime(0.0001, now + 0.22);
        } catch (_) {}
        setTimeout(() => {
          try { source.stop(); } catch (_) {}
          try { source.disconnect(); } catch (_) {}
        }, 240);
      } else {
        try { source.stop(); } catch (_) {}
        try { source.disconnect(); } catch (_) {}
      }
    });
  }

  function decodeTrack(idx) {
    if (!rawBuffers[idx] || decodedBuffers[idx] || decodingFlags[idx]) return;
    ensureAudioCtx();
    decodingFlags[idx] = true;

    audioCtx.decodeAudioData(rawBuffers[idx].slice(0))
      .then(decoded => {
        decodedBuffers[idx] = decoded;
        rawBuffers[idx] = null;
        decodingFlags[idx] = false;
        if (wantPlaying && enabled && !document.hidden && !isPlaying) {
          startWebAudio();
        }
      })
      .catch(() => {
        decodingFlags[idx] = false;
        // Ha egyetlen sáv sem dekódolható, átáll HTML5 fallbackre
        if (getReadyIndices().length === 0 && !fetchingFlags.some(Boolean) && !decodingFlags.some(Boolean)) {
          webAudioFailed = true;
          if (wantPlaying && enabled && !document.hidden) startHtmlAudio();
        }
      });
  }

  function preloadAllTracks() {
    if (!canUseWebAudio()) return;

    MUSIC_TRACKS.forEach((src, idx) => {
      if (rawBuffers[idx] || decodedBuffers[idx] || fetchingFlags[idx]) return;
      fetchingFlags[idx] = true;

      fetch(src)
        .then(res => {
          if (!res.ok) throw new Error('HTTP ' + res.status);
          return res.arrayBuffer();
        })
        .then(arr => {
          rawBuffers[idx] = arr;
          fetchingFlags[idx] = false;
          if (wantPlaying && enabled && !document.hidden) {
            decodeTrack(idx);
          }
        })
        .catch(() => {
          fetchingFlags[idx] = false;
          if (getReadyIndices().length === 0 && !rawBuffers.some(Boolean) && !fetchingFlags.some(Boolean)) {
            webAudioFailed = true;
            if (wantPlaying && enabled && !document.hidden) startHtmlAudio();
          }
        });
    });
  }

  function startHtmlAudio() {
    if (!wantPlaying || !enabled || document.hidden) return;
    if (!htmlAudio) {
      htmlAudio = new Audio(MUSIC_TRACKS[htmlTrackIndex]);
      htmlAudio.preload = 'auto';
      htmlAudio.addEventListener('ended', () => {
        if (!wantPlaying || !enabled) return;
        htmlTrackIndex = (htmlTrackIndex + 1) % MUSIC_TRACKS.length;
        htmlAudio.src = MUSIC_TRACKS[htmlTrackIndex];
        htmlAudio.volume = getTargetVolume();
        htmlAudio.play().catch(() => {});
      });
    }
    htmlAudio.volume = getTargetVolume();
    const playPromise = htmlAudio.play();
    if (playPromise && typeof playPromise.then === 'function') {
      playPromise
        .then(() => {
          isPlaying = true;
          syncUI();
        })
        .catch(() => {
          isPlaying = false;
        });
    } else {
      isPlaying = true;
      syncUI();
    }
  }

  function stopHtmlAudio() {
    if (htmlAudio) {
      htmlAudio.pause();
    }
    isPlaying = false;
  }

  function start() {
    if (!enabled) return;
    wantPlaying = true;

    if (canUseWebAudio()) {
      ensureAudioCtx();
      if (audioCtx.state === 'suspended') {
        audioCtx.resume().then(() => {
          if (audioCtx.state === 'running' && wantPlaying && enabled && !isPlaying && getReadyIndices().length > 0) {
            actuallyStartScheduler();
          }
        }).catch(() => {});
      }

      // Minden már letöltött sáv dekódolása
      rawBuffers.forEach((buf, idx) => {
        if (buf && !decodedBuffers[idx]) decodeTrack(idx);
      });

      if (isPlaying) {
        applyVolume(true);
        syncUI();
        return;
      }
      if (getReadyIndices().length > 0) {
        startWebAudio();
        return;
      }
      preloadAllTracks();
    } else {
      if (isPlaying && htmlAudio && !htmlAudio.paused) {
        applyVolume(true);
        syncUI();
        return;
      }
      startHtmlAudio();
    }
  }

  function stop() {
    wantPlaying = false;
    stopWebAudioNodes(true);
    stopHtmlAudio();
    syncUI();
  }

  function setEnabled(nextState) {
    enabled = Boolean(nextState);
    localStorage.setItem(STORAGE_MUSIC_ENABLED, String(enabled));
    if (enabled) {
      start();
    } else {
      stop();
    }
    syncUI();
  }

  function toggle() {
    setEnabled(!enabled);
  }

  function setVolume(val) {
    const parsed = Math.max(0, Math.min(1, Number(val)));
    if (Number.isNaN(parsed)) return;
    volume = parsed;
    localStorage.setItem(STORAGE_MUSIC_VOLUME, String(volume));
    applyVolume(false);
    syncUI();
  }

  function setDuck(ducked) {
    isDucked = Boolean(ducked);
    applyVolume(true);
  }

  function tryAutoStart() {
    if (enabled) start();
  }

  function notifySubgameFrame() {
    const frame = document.getElementById('subgame-frame');
    if (frame && frame.contentWindow) {
      try {
        frame.contentWindow.postMessage({ type: 'MUSIC_STATE', enabled, volume }, '*');
      } catch (_) {}
    }
  }

  function syncUI() {
    const toggleEl = document.getElementById('music-toggle');
    const metaEl = document.getElementById('music-meta');
    const volRowEl = document.getElementById('music-volume-row');
    const sliderEl = document.getElementById('music-volume');
    const valEl = document.getElementById('music-volume-val');
    const topBtnEl = document.getElementById('music-toggle-btn');

    const pct = Math.round(volume * 100);
    if (toggleEl) toggleEl.checked = enabled;
    if (metaEl) metaEl.textContent = enabled ? `Bekapcsolva (${pct}%) · Bomba alatt lehalkul` : 'Kikapcsolva';
    if (volRowEl) volRowEl.classList.toggle('hidden', !enabled);
    if (sliderEl && document.activeElement !== sliderEl) sliderEl.value = String(pct);
    if (valEl) valEl.textContent = `${pct}%`;
    if (topBtnEl) {
      topBtnEl.textContent = enabled ? '🎵' : '🔇';
      topBtnEl.classList.toggle('muted', !enabled);
      topBtnEl.style.opacity = enabled ? '1' : '0.55';
      topBtnEl.title = enabled ? 'Aláfestő zene kikapcsolása' : 'Aláfestő zene bekapcsolása';
    }
    notifySubgameFrame();
  }

  function bindUI() {
    const toggleEl = document.getElementById('music-toggle');
    const sliderEl = document.getElementById('music-volume');
    const topBtnEl = document.getElementById('music-toggle-btn');

    if (toggleEl) {
      toggleEl.addEventListener('change', e => setEnabled(e.target.checked));
    }
    if (sliderEl) {
      sliderEl.addEventListener('input', e => {
        setVolume(Number(e.target.value) / 100);
        if (enabled && !isPlaying) start();
      });
    }
    if (topBtnEl) {
      topBtnEl.addEventListener('click', toggle);
    }
    syncUI();

    if (enabled) {
      preloadAllTracks();
      start();
    }
  }

  window.addEventListener('message', e => {
    const d = e.data;
    if (!d || typeof d.type !== 'string') return;
    if (d.type === 'MUSIC_GET_STATE') notifySubgameFrame();
    else if (d.type === 'MUSIC_TOGGLE') toggle();
    else if (d.type === 'MUSIC_START') tryAutoStart();
    else if (d.type === 'MUSIC_SET_ENABLED') setEnabled(d.enabled);
    else if (d.type === 'MUSIC_SET_VOLUME') setVolume(d.volume);
    else if (d.type === 'MUSIC_DUCK') setDuck(d.ducked);
  });

  function handleUserGesture(e) {
    if (!enabled || isPlaying) return;
    if (e && e.target && e.target.closest) {
      if (e.target.closest('#music-toggle') || e.target.closest('#music-toggle-btn') || e.target.closest('.music-toggle-label')) {
        return;
      }
    }
    start();
  }

  ['pointerdown', 'click', 'keydown'].forEach(evt => {
    document.addEventListener(evt, handleUserGesture, { passive: true });
  });

  document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
      wasPlayingBeforeHide = wantPlaying && enabled;
      if (audioCtx && audioCtx.state === 'running') {
        audioCtx.suspend().catch(() => {});
      }
      if (htmlAudio && !htmlAudio.paused) {
        htmlAudio.pause();
      }
    } else if (wasPlayingBeforeHide && enabled) {
      if (audioCtx && audioCtx.state === 'suspended') {
        audioCtx.resume().then(() => {
          if (!isPlaying && getReadyIndices().length > 0) actuallyStartScheduler();
        }).catch(() => {});
      } else if (htmlAudio && htmlAudio.paused) {
        htmlAudio.play().catch(() => {});
      } else if (!isPlaying) {
        start();
      }
    }
  });

  window.BGMusic = { start, stop, toggle, setEnabled, setVolume, setDuck, tryAutoStart, syncUI };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', bindUI);
  } else {
    bindUI();
  }
})();