// =========================================================================
// ALÁFESTŐ ZENE MOTOR (T-19 & T-21) – zene.js
// Támogatja a főoldali folyamatos lejátszást és az iframe-es aloldalakat is
// =========================================================================
(function () {
  const MUSIC_SRC = 'audio/bg_loop.wav';
  const STORAGE_MUSIC_ENABLED = 'ivosjatek_music_enabled_v1';
  const STORAGE_MUSIC_VOLUME = 'ivosjatek_music_volume_v1';
  const DUCK_MULTIPLIER = 0.22; // Bomba ketyegése alatt 22%-ra halkul
  const IS_EMBEDDED = window.self !== window.top;

  let enabled = localStorage.getItem(STORAGE_MUSIC_ENABLED) !== 'false';
  let volume = parseFloat(localStorage.getItem(STORAGE_MUSIC_VOLUME));
  if (Number.isNaN(volume) || volume < 0 || volume > 1) volume = 0.35;

  // =========================================================================
  // A) BEÁGYAZOTT MÓD (Buszozás / Kerék / Bomba az index.html overlay-ben)
  // Nem indít új zenét, hanem a szülő index.html zenéjét vezérli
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

    // Az aloldali "← Vissza / Főmenü" (index.html) linkek bezárják az overlayt újratöltés nélkül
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
  // B) FŐOLDALI (VAGY ÖNÁLLÓ) MÓD – Web Audio API hézagmentes loop
  // =========================================================================
  let isDucked = false;
  let wantPlaying = false;
  let isPlaying = false;
  let wasPlayingBeforeHide = false;

  let audioCtx = null;
  let masterGain = null;
  let activeSource = null;
  let activeNodeGain = null;
  let rawArrayBuffer = null;
  let audioBuffer = null;
  let isFetching = false;
  let isDecoding = false;
  let webAudioFailed = false;

  let htmlAudio = null;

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

  function actuallyStartBufferSource() {
    if (!audioBuffer || !wantPlaying || !enabled || document.hidden) return;
    if (!audioCtx || audioCtx.state !== 'running') return;

    stopWebAudioNode(false);

    const source = audioCtx.createBufferSource();
    source.buffer = audioBuffer;
    source.loop = true;

    const nodeGain = audioCtx.createGain();
    const now = audioCtx.currentTime;
    nodeGain.gain.setValueAtTime(0.0001, now);
    nodeGain.gain.linearRampToValueAtTime(1, now + 0.35);

    source.connect(nodeGain);
    nodeGain.connect(masterGain);
    source.start(0);

    activeSource = source;
    activeNodeGain = nodeGain;
    isPlaying = true;
    applyVolume(false);
    syncUI();
  }

  function startWebAudioNode() {
    if (!audioBuffer || !wantPlaying || !enabled || document.hidden) return;
    ensureAudioCtx();
    if (audioCtx.state === 'suspended') {
      audioCtx.resume().then(() => {
        if (audioCtx.state === 'running' && !isPlaying) {
          actuallyStartBufferSource();
        }
      }).catch(() => {});
      return;
    }
    actuallyStartBufferSource();
  }

  function stopWebAudioNode(fade = true) {
    if (!activeSource) return;
    const oldSource = activeSource;
    const oldGain = activeNodeGain;
    activeSource = null;
    activeNodeGain = null;
    isPlaying = false;

    if (fade && audioCtx && oldGain) {
      const now = audioCtx.currentTime;
      oldGain.gain.cancelScheduledValues(now);
      oldGain.gain.setValueAtTime(oldGain.gain.value, now);
      oldGain.gain.linearRampToValueAtTime(0.0001, now + 0.22);
      setTimeout(() => {
        try { oldSource.stop(); } catch (_) {}
        try { oldSource.disconnect(); } catch (_) {}
      }, 240);
    } else {
      try { oldSource.stop(); } catch (_) {}
      try { oldSource.disconnect(); } catch (_) {}
    }
  }

  function preloadRawBuffer() {
    if (!canUseWebAudio() || rawArrayBuffer || audioBuffer || isFetching) return;
    isFetching = true;
    fetch(MUSIC_SRC)
      .then(res => {
        if (!res.ok) throw new Error('HTTP ' + res.status);
        return res.arrayBuffer();
      })
      .then(arr => {
        rawArrayBuffer = arr;
        isFetching = false;
        if (wantPlaying && enabled && !document.hidden) {
          decodeAndPlay();
        }
      })
      .catch(() => {
        webAudioFailed = true;
        isFetching = false;
        if (wantPlaying && enabled && !document.hidden) {
          startHtmlAudio();
        }
      });
  }

  function decodeAndPlay() {
    if (!rawArrayBuffer || isDecoding) return;
    ensureAudioCtx();
    isDecoding = true;
    audioCtx.decodeAudioData(rawArrayBuffer.slice(0))
      .then(decoded => {
        audioBuffer = decoded;
        rawArrayBuffer = null;
        isDecoding = false;
        if (wantPlaying && enabled && !document.hidden) {
          startWebAudioNode();
        }
      })
      .catch(() => {
        webAudioFailed = true;
        isDecoding = false;
        if (wantPlaying && enabled && !document.hidden) {
          startHtmlAudio();
        }
      });
  }

  function startHtmlAudio() {
    if (!wantPlaying || !enabled || document.hidden) return;
    if (!htmlAudio) {
      htmlAudio = new Audio(MUSIC_SRC);
      htmlAudio.loop = true;
      htmlAudio.preload = 'auto';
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
          if (audioCtx.state === 'running' && wantPlaying && enabled && !isPlaying && audioBuffer) {
            actuallyStartBufferSource();
          }
        }).catch(() => {});
      }

      if (isPlaying) {
        applyVolume(true);
        syncUI();
        return;
      }
      if (audioBuffer) {
        startWebAudioNode();
        return;
      }
      if (rawArrayBuffer) {
        decodeAndPlay();
        return;
      }
      preloadRawBuffer();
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
    stopWebAudioNode(true);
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
      preloadRawBuffer();
      start();
    }
  }

  // Beágyazott aloldalak üzeneteinek fogadása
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
          if (!isPlaying && audioBuffer) actuallyStartBufferSource();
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