(() => {
  'use strict';

  const canvas = document.getElementById('game-canvas');
  const ctx = canvas.getContext('2d');

  // UI elements
  const hud = document.getElementById('hud');
  const hudScore = document.getElementById('hud-score');
  const hudBest = document.getElementById('hud-best');
  const hudRemaining = document.getElementById('hud-remaining');
  const hudCombo = document.getElementById('hud-combo');
  const hudPhase = document.getElementById('hud-phase');
  const hudDrift = document.getElementById('hud-drift');
  const pips = Array.from(document.querySelectorAll('.pip'));
  const muteBtn = document.getElementById('mute-btn');
  const homeBtn = document.getElementById('home-btn');
  const levelPills = Array.from(document.querySelectorAll('.level-pill'));
  const titleOverlay = document.getElementById('title-overlay');
  const howOverlay = document.getElementById('how-overlay');
  const controlsOverlay = document.getElementById('controls-overlay');
  const gameoverOverlay = document.getElementById('gameover-overlay');
  const startBtn = document.getElementById('start-btn');
  const howBtn = document.getElementById('how-btn');
  const controlsBtn = document.getElementById('controls-btn');
  const restartBtn = document.getElementById('restart-btn');
  const resultHomeBtn = document.getElementById('result-home-btn');
  const nextLevelBtn = document.getElementById('next-level-btn');
  const level2Overlay = document.getElementById('level2-overlay');
  const startLevel2Btn = document.getElementById('start-level2-btn');
  const level2HomeBtn = document.getElementById('level2-home-btn');
  const level3Overlay = document.getElementById('level3-overlay');
  const startLevel3Btn = document.getElementById('start-level3-btn');
  const level3HomeBtn = document.getElementById('level3-home-btn');
  const level4Overlay = document.getElementById('level4-overlay');
  const startLevel4Btn = document.getElementById('start-level4-btn');
  const level4HomeBtn = document.getElementById('level4-home-btn');
  const level5Overlay = document.getElementById('level5-overlay');
  const startLevel5Btn = document.getElementById('start-level5-btn');
  const level5HomeBtn = document.getElementById('level5-home-btn');
  const resultEyebrow = document.getElementById('result-eyebrow');
  const resultTitle = document.getElementById('result-title');
  const homeBest = document.getElementById('home-best');
  const modalCloseButtons = Array.from(document.querySelectorAll('.modal-close'));
  const finalScore = document.getElementById('final-score');
  const finalBest = document.getElementById('final-best');
  const finalCombo = document.getElementById('final-combo');
  const finalError = document.getElementById('final-error');
  const toastEl = document.getElementById('toast');

  const STORAGE_KEY = 'eclipse_micrometer_best_v1';

  const LEVEL_1_LABEL = 'Level 1 – Observatory Tutorial';
  const LEVEL_1_TARGET_SCORE = 4000;
  const LEVEL_2_LABEL = 'Level 2 – Lunar Alignment';
  const LEVEL_2_TARGET_SCORE = 2500;
  const LEVEL_3_LABEL = 'Level 3 – Solar Resonance';
  const LEVEL_3_TARGET_SCORE = 3200;
  const LEVEL_4_LABEL = 'Level 4 – Eclipse Storm';
  const LEVEL_4_TARGET_SCORE = 4000;
  const LEVEL_5_LABEL = 'Level 5 – Celestial Convergence';
  const LEVEL_5_TARGET_SCORE = 5000;

  function getTargetScoreForLevel(lvl) {
    if (lvl === 2) return LEVEL_2_TARGET_SCORE;
    if (lvl === 3) return LEVEL_3_TARGET_SCORE;
    if (lvl === 4) return LEVEL_4_TARGET_SCORE;
    if (lvl === 5) return LEVEL_5_TARGET_SCORE;
    return LEVEL_1_TARGET_SCORE;
  }

  // Internal difficulty progression (labels removed from UI)
  const PHASES = [
    { minScore: 0, speed: 0.72, driftAmp: 0.14, moonScale: 0.96 },
    { minScore: 600, speed: 0.92, driftAmp: 0.24, moonScale: 0.88 },
    { minScore: 1500, speed: 1.14, driftAmp: 0.34, moonScale: 0.92 },
    { minScore: 2800, speed: 1.38, driftAmp: 0.42, moonScale: 0.84 },
  ];

  // State
  let currentLevel = 1; // 1 = Observatory Tutorial, 2 = Lunar Alignment
  let width = 0;
  let height = 0;
  let dpr = 1;
  let cx = 0;
  let cy = 0;
  let baseRadius = 120;

  let mode = 'title'; // 'title' | 'playing' | 'gameover'
  let score = 0;
  let bestScore = Number(localStorage.getItem(STORAGE_KEY) || 0);
  let combo = 1;
  let bestCombo = 1;
  let integrity = 3;
  let measurements = 0;
  let totalErrorUm = 0;
  let phaseIndex = 0;

  let elapsed = 0;
  let hitstopTimer = 0;
  let shakeMag = 0;
  let flashAlpha = 0;
  let flashColor = '#fff3c4';
  let toastTimer = 0;

  // Player micrometer reticle
  const reticle = {
    x: 0,
    y: 0,
    targetX: 0,
    targetY: 0,
    angle: -Math.PI / 2,
    radius: 120,
    pulse: 0,
    snapGlow: 0,
  };

  // Current eclipse transit
  const transit = {
    angle: 0,
    progress: 0, // -1.35 to +1.35, 0 = totality
    speed: 0.72,
    sunRadius: 88,
    moonRadius: 84,
    trackLen: 260,
    locked: false,
    lockTimer: 0,
    offsetY: 0,
  };

  // Level 2 – Lunar Alignment state
  const lunar = {
    x: 0,
    y: 0,
    r: 44,
    t: 0,
    speed: 1.18,
    lockCooldown: 0,
  };

  // Level 3 – Solar Resonance state
  const solar = {
    x: 0,
    y: 0,
    r: 38,
    t: 0,
    speed: 1.42,
    lockCooldown: 0,
    flareAngle: 0,
  };

  // Level 4 – Eclipse Storm state
  const storm = {
    x: 0,
    y: 0,
    r: 34,
    t: 0,
    speed: 1.62,
    lockCooldown: 0,
    flareAngle: 0,
    streaks: [],
  };

  // Level 5 – Celestial Convergence state
  const convergence = {
    x: 0,
    y: 0,
    sunX: 0,
    sunY: 0,
    moonX: 0,
    moonY: 0,
    r: 30,
    t: 0,
    speed: 1.82,
    lockCooldown: 0,
    ringAngle: 0,
  };

  // Stars & particles & floating callouts
  let stars = [];
  let particles = [];
  let callouts = [];
  let ripples = [];

  // Keyboard support
  const keys = { left: false, right: false, up: false, down: false };

  // Audio
  let audioCtx = null;
  let muted = false;

  function ensureAudio() {
    if (muted) return null;
    if (!audioCtx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (AC) audioCtx = new AC();
    }
    if (audioCtx && audioCtx.state === 'suspended') {
      audioCtx.resume().catch(() => {});
    }
    return audioCtx;
  }

  function playTone(freq, duration, type = 'sine', gainPeak = 0.09, slideTo = null) {
    const ac = ensureAudio();
    if (!ac) return;
    const now = ac.currentTime;
    const osc = ac.createOscillator();
    const gain = ac.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (slideTo !== null) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(40, slideTo), now + duration);
    }
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(gainPeak, now + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    osc.connect(gain);
    gain.connect(ac.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  function playSound(kind) {
    if (muted) return;
    if (kind === 'perfect') {
      playTone(587.33, 0.34, 'triangle', 0.11);
      playTone(880, 0.42, 'sine', 0.09);
      playTone(1174.66, 0.55, 'sine', 0.06);
    } else if (kind === 'good') {
      playTone(440, 0.22, 'triangle', 0.09, 554.37);
    } else if (kind === 'ok') {
      playTone(329.63, 0.18, 'sine', 0.07, 293.66);
    } else if (kind === 'miss') {
      playTone(155, 0.32, 'sawtooth', 0.075, 78);
    } else if (kind === 'start') {
      playTone(392, 0.18, 'triangle', 0.07, 523.25);
    }
  }

  function resize() {
    width = window.innerWidth;
    height = window.innerHeight;
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.floor(width * dpr);
    canvas.height = Math.floor(height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    cx = width / 2;
    cy = height / 2;
    baseRadius = Math.max(76, Math.min(width, height) * 0.175);
    transit.sunRadius = baseRadius * 0.72;
    transit.trackLen = Math.max(190, Math.min(width, height) * 0.42);
    if (reticle.x === 0 && reticle.y === 0) {
      reticle.x = reticle.targetX = cx;
      reticle.y = reticle.targetY = cy;
    }
    initStars();
  }

  function initStars() {
    const count = Math.min(180, Math.floor((width * height) / 7200));
    stars = [];
    for (let i = 0; i < count; i++) {
      stars.push({
        x: Math.random() * width,
        y: Math.random() * height,
        r: Math.random() * 1.45 + 0.35,
        a: Math.random() * 0.65 + 0.2,
        twinkle: Math.random() * Math.PI * 2,
        speed: Math.random() * 1.4 + 0.4,
      });
    }
  }

  function showToast(text) {
    toastEl.textContent = text;
    toastEl.classList.add('show');
    toastTimer = 1.7;
  }

  function spawnParticles(x, y, count, color, speedMin = 60, speedMax = 260) {
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const sp = speedMin + Math.random() * (speedMax - speedMin);
      particles.push({
        x,
        y,
        vx: Math.cos(a) * sp,
        vy: Math.sin(a) * sp,
        r: 1.5 + Math.random() * 2.8,
        life: 0.45 + Math.random() * 0.45,
        maxLife: 0.9,
        color,
      });
    }
  }

  function spawnCallout(x, y, text, sub, color) {
    callouts.push({
      x,
      y,
      text,
      sub,
      color,
      life: 1.15,
      maxLife: 1.15,
    });
  }

  function spawnRipple(x, y, color, radiusStart, radiusEnd) {
    ripples.push({
      x,
      y,
      color,
      r: radiusStart,
      targetR: radiusEnd,
      life: 0.55,
      maxLife: 0.55,
    });
  }

  function updateHUD() {
    const target = getTargetScoreForLevel(currentLevel);
    const remaining = Math.max(0, target - score);
    hudScore.textContent = String(score);
    hudBest.textContent = String(target);
    if (hudRemaining) hudRemaining.textContent = String(remaining);
    hudCombo.textContent = `x${combo}`;
    hudPhase.textContent = currentLevel === 5
      ? LEVEL_5_LABEL
      : (currentLevel === 4
        ? LEVEL_4_LABEL
        : (currentLevel === 3
          ? LEVEL_3_LABEL
          : (currentLevel === 2 ? LEVEL_2_LABEL : LEVEL_1_LABEL)));
    pips.forEach((pip, i) => {
      pip.classList.toggle('lost', i >= integrity);
    });
  }

  function currentPhase() {
    let idx = 0;
    for (let i = 0; i < PHASES.length; i++) {
      if (score >= PHASES[i].minScore) idx = i;
    }
    return idx;
  }

  function spawnTransit() {
    const p = PHASES[phaseIndex];
    const dirAngle = phaseIndex === 0
      ? (Math.random() < 0.5 ? 0 : Math.PI)
      : Math.random() * Math.PI * 2;
    transit.angle = dirAngle;
    transit.progress = -1.32;
    transit.speed = p.speed * (0.94 + Math.random() * 0.16);
    transit.sunRadius = baseRadius * 0.72;
    transit.moonRadius = transit.sunRadius * p.moonScale;
    transit.locked = false;
    transit.lockTimer = 0;
    transit.offsetY = (Math.random() * 2 - 1) * baseRadius * p.driftAmp;
  }

  function getMoonPos() {
    const dist = transit.progress * transit.trackLen;
    const cos = Math.cos(transit.angle);
    const sin = Math.sin(transit.angle);
    const px = -sin * transit.offsetY;
    const py = cos * transit.offsetY;
    return {
      x: cx + cos * dist + px,
      y: cy + sin * dist + py,
    };
  }

  function getCurrentDriftUm() {
    const moon = getMoonPos();
    const moonToSun = Math.hypot(moon.x - cx, moon.y - cy);
    const reticleToSun = Math.hypot(reticle.x - cx, reticle.y - cy);
    const combinedPx = moonToSun * 0.78 + reticleToSun * 0.35;
    return Math.round((combinedPx / Math.max(1, baseRadius)) * 1000) / 10;
  }

  function startGame() {
    ensureAudio();
    playSound('start');
    currentLevel = 1;
    mode = 'playing';
    score = 0;
    combo = 1;
    bestCombo = 1;
    integrity = 3;
    measurements = 0;
    totalErrorUm = 0;
    phaseIndex = 0;
    particles = [];
    callouts = [];
    ripples = [];
    reticle.targetX = cx;
    reticle.targetY = cy;
    titleOverlay.classList.add('hidden');
    howOverlay.classList.add('hidden');
    controlsOverlay.classList.add('hidden');
    gameoverOverlay.classList.add('hidden');
    if (level2Overlay) level2Overlay.classList.add('hidden');
    if (level3Overlay) level3Overlay.classList.add('hidden');
    if (level4Overlay) level4Overlay.classList.add('hidden');
    if (level5Overlay) level5Overlay.classList.add('hidden');
    hud.classList.remove('hidden');
    spawnTransit();
    updateHUD();
    showToast('SNAP AT TOTALITY');
  }

  function startLevel2() {
    ensureAudio();
    playSound('start');
    currentLevel = 2;
    mode = 'playing';
    score = 0;
    combo = 1;
    bestCombo = 1;
    integrity = 3;
    measurements = 0;
    totalErrorUm = 0;
    particles = [];
    callouts = [];
    ripples = [];
    lunar.t = 0;
    lunar.speed = 1.18;
    lunar.r = Math.max(32, Math.min(46, baseRadius * 0.36));
    lunar.x = cx;
    lunar.y = cy;
    lunar.lockCooldown = 0;
    reticle.targetX = cx;
    reticle.targetY = cy;
    titleOverlay.classList.add('hidden');
    howOverlay.classList.add('hidden');
    controlsOverlay.classList.add('hidden');
    gameoverOverlay.classList.add('hidden');
    if (level2Overlay) level2Overlay.classList.add('hidden');
    if (level3Overlay) level3Overlay.classList.add('hidden');
    if (level4Overlay) level4Overlay.classList.add('hidden');
    if (level5Overlay) level5Overlay.classList.add('hidden');
    hud.classList.remove('hidden');
    updateHUD();
    showToast('ALIGN RETICLE WITH MOON');
  }

  function startLevel3() {
    ensureAudio();
    playSound('start');
    currentLevel = 3;
    mode = 'playing';
    score = 0;
    combo = 1;
    bestCombo = 1;
    integrity = 3;
    measurements = 0;
    totalErrorUm = 0;
    particles = [];
    callouts = [];
    ripples = [];
    solar.t = 0;
    solar.speed = 1.42;
    solar.r = Math.max(28, Math.min(40, baseRadius * 0.31));
    solar.x = cx;
    solar.y = cy;
    solar.lockCooldown = 0;
    solar.flareAngle = 0;
    reticle.targetX = cx;
    reticle.targetY = cy;
    titleOverlay.classList.add('hidden');
    howOverlay.classList.add('hidden');
    controlsOverlay.classList.add('hidden');
    gameoverOverlay.classList.add('hidden');
    if (level2Overlay) level2Overlay.classList.add('hidden');
    if (level3Overlay) level3Overlay.classList.add('hidden');
    if (level4Overlay) level4Overlay.classList.add('hidden');
    if (level5Overlay) level5Overlay.classList.add('hidden');
    hud.classList.remove('hidden');
    updateHUD();
    showToast('LOCK ONTO THE SOLAR CORE');
  }

  function startLevel4() {
    ensureAudio();
    playSound('start');
    currentLevel = 4;
    mode = 'playing';
    score = 0;
    combo = 1;
    bestCombo = 1;
    integrity = 3;
    measurements = 0;
    totalErrorUm = 0;
    particles = [];
    callouts = [];
    ripples = [];
    storm.t = 0;
    storm.speed = 1.62;
    storm.r = Math.max(26, Math.min(36, baseRadius * 0.28));
    storm.x = cx;
    storm.y = cy;
    storm.lockCooldown = 0;
    storm.flareAngle = 0;
    storm.streaks = [];
    for (let i = 0; i < 14; i++) {
      storm.streaks.push({
        x: Math.random() * width,
        y: Math.random() * height,
        len: 90 + Math.random() * 140,
        sp: 340 + Math.random() * 320,
        alpha: 0.2 + Math.random() * 0.35,
      });
    }
    reticle.targetX = cx;
    reticle.targetY = cy;
    titleOverlay.classList.add('hidden');
    howOverlay.classList.add('hidden');
    controlsOverlay.classList.add('hidden');
    gameoverOverlay.classList.add('hidden');
    if (level2Overlay) level2Overlay.classList.add('hidden');
    if (level3Overlay) level3Overlay.classList.add('hidden');
    if (level4Overlay) level4Overlay.classList.add('hidden');
    if (level5Overlay) level5Overlay.classList.add('hidden');
    hud.classList.remove('hidden');
    updateHUD();
    showToast('LOCK ONTO THE ECLIPSE STORM');
  }

  function startLevel5() {
    ensureAudio();
    playSound('start');
    currentLevel = 5;
    mode = 'playing';
    score = 0;
    combo = 1;
    bestCombo = 1;
    integrity = 3;
    measurements = 0;
    totalErrorUm = 0;
    particles = [];
    callouts = [];
    ripples = [];
    convergence.t = 0;
    convergence.speed = 1.82;
    convergence.r = Math.max(24, Math.min(32, baseRadius * 0.25));
    convergence.x = cx;
    convergence.y = cy;
    convergence.sunX = cx - 80;
    convergence.sunY = cy;
    convergence.moonX = cx + 80;
    convergence.moonY = cy;
    convergence.lockCooldown = 0;
    convergence.ringAngle = 0;
    reticle.targetX = cx;
    reticle.targetY = cy;
    titleOverlay.classList.add('hidden');
    howOverlay.classList.add('hidden');
    controlsOverlay.classList.add('hidden');
    gameoverOverlay.classList.add('hidden');
    if (level2Overlay) level2Overlay.classList.add('hidden');
    if (level3Overlay) level3Overlay.classList.add('hidden');
    if (level4Overlay) level4Overlay.classList.add('hidden');
    if (level5Overlay) level5Overlay.classList.add('hidden');
    hud.classList.remove('hidden');
    showInGameHomeBtn();
    updateHUD();
    showToast('ALIGN WITH THE CONVERGENCE');
  }

  function endGame(completed = false) {
    mode = 'gameover';
    if (score > bestScore) {
      bestScore = score;
      localStorage.setItem(STORAGE_KEY, String(bestScore));
    }
    const avgErr = measurements > 0 ? (totalErrorUm / measurements).toFixed(1) : '0.0';
    finalScore.textContent = String(score);
    finalBest.textContent = String(bestScore);
    finalCombo.textContent = `x${bestCombo}`;
    finalError.textContent = `${avgErr} µm`;

    const lvlLabel = currentLevel === 5
      ? 'Level 5'
      : (currentLevel === 4
        ? 'Level 4'
        : (currentLevel === 3 ? 'Level 3' : (currentLevel === 2 ? 'Level 2' : 'Level 1')));
    if (completed) {
      resultEyebrow.textContent = currentLevel === 5
        ? 'GAME COMPLETED!'
        : (currentLevel === 4
          ? 'ECLIPSE STORM CONQUERED'
          : (currentLevel === 3
            ? 'SOLAR RESONANCE COMPLETE'
            : (currentLevel === 2 ? 'LUNAR ALIGNMENT COMPLETE' : 'TUTORIAL COMPLETE')));
      resultTitle.innerHTML = `${lvlLabel} <span>Completed</span>`;
      if (currentLevel === 5) {
        nextLevelBtn.classList.add('hidden');
        restartBtn.classList.remove('hidden');
        restartBtn.textContent = 'Play Again';
        if (resultHomeBtn) resultHomeBtn.classList.remove('hidden');
      } else {
        nextLevelBtn.classList.remove('hidden');
        restartBtn.classList.add('hidden');
        if (resultHomeBtn) resultHomeBtn.classList.add('hidden');
      }
    } else {
      resultEyebrow.textContent = 'CALIBRATION LOST';
      resultTitle.innerHTML = `${lvlLabel} <span>Failed</span>`;
      nextLevelBtn.classList.add('hidden');
      restartBtn.classList.remove('hidden');
      if (resultHomeBtn) resultHomeBtn.classList.add('hidden');
      restartBtn.textContent = currentLevel === 5
        ? 'Retry Level 5'
        : (currentLevel === 4
          ? 'Retry Level 4'
          : (currentLevel === 3
            ? 'Retry Level 3'
            : (currentLevel === 2 ? 'Retry Level 2' : 'Retry Level')));
    }

    hud.classList.add('hidden');
    gameoverOverlay.classList.remove('hidden');
  }

  function registerMiss(reason, x, y) {
    integrity -= 1;
    combo = 1;
    shakeMag = 10;
    flashAlpha = 0.24;
    flashColor = '#ff6b7a';
    playSound('miss');
    spawnRipple(x, y, '#ff6b7a', transit.sunRadius * 0.6, transit.sunRadius * 2.1);
    spawnCallout(x, y - 16, reason, 'INTEGRITY -1', '#ff6b7a');
    updateHUD();

    if (integrity <= 0) {
      transit.locked = true;
      transit.lockTimer = 0.45;
      setTimeout(() => {
        if (mode === 'playing' && integrity <= 0) endGame();
      }, 420);
    } else {
      transit.locked = true;
      transit.lockTimer = 0.42;
    }
  }

  function attemptLunarSnap() {
    if (mode !== 'playing' || lunar.lockCooldown > 0) return;
    ensureAudio();

    const distPx = Math.hypot(reticle.x - lunar.x, reticle.y - lunar.y);
    const errorUm = Math.round((distPx / Math.max(1, lunar.r)) * 28 * 10) / 10;
    measurements += 1;
    totalErrorUm += errorUm;
    reticle.snapGlow = 1;
    lunar.lockCooldown = 0.28;

    if (distPx <= lunar.r * 0.62) {
      const gained = Math.round(240 * combo);
      score += gained;
      combo = Math.min(12, combo + 1);
      bestCombo = Math.max(bestCombo, combo);
      hitstopTimer = 0.05;
      shakeMag = 6;
      flashAlpha = 0.24;
      flashColor = '#cfe8ff';
      playSound('perfect');
      spawnParticles(lunar.x, lunar.y, 28, '#cfe8ff', 80, 290);
      spawnParticles(lunar.x, lunar.y, 16, '#5ef2ff', 50, 200);
      spawnRipple(lunar.x, lunar.y, '#5ef2ff', lunar.r * 0.8, lunar.r * 2.5);
      spawnCallout(lunar.x, lunar.y - lunar.r - 10, 'LUNAR LOCK', `${errorUm.toFixed(1)} µm · +${gained}`, '#5ef2ff');
    } else if (distPx <= lunar.r * 1.15) {
      const gained = Math.round(135 * combo);
      score += gained;
      combo = Math.min(12, combo + 1);
      bestCombo = Math.max(bestCombo, combo);
      shakeMag = 3;
      playSound('good');
      spawnParticles(lunar.x, lunar.y, 14, '#5ef2ff', 50, 170);
      spawnRipple(lunar.x, lunar.y, '#d6e0ff', lunar.r * 0.7, lunar.r * 1.9);
      spawnCallout(lunar.x, lunar.y - lunar.r - 10, 'ALIGNED', `${errorUm.toFixed(1)} µm · +${gained}`, '#cfe8ff');
    } else if (distPx <= lunar.r * 1.85) {
      const gained = 40;
      score += gained;
      combo = 1;
      playSound('ok');
      spawnCallout(reticle.x, reticle.y - 20, 'GRAZE', `${errorUm.toFixed(1)} µm · +${gained}`, '#d6e0ff');
    } else {
      integrity -= 1;
      combo = 1;
      shakeMag = 9;
      flashAlpha = 0.22;
      flashColor = '#ff6b7a';
      playSound('miss');
      spawnRipple(reticle.x, reticle.y, '#ff6b7a', 18, 86);
      spawnCallout(reticle.x, reticle.y - 16, `OFF BY ${errorUm.toFixed(1)} µm`, 'INTEGRITY -1', '#ff6b7a');
      updateHUD();
      if (integrity <= 0) {
        setTimeout(() => {
          if (mode === 'playing' && integrity <= 0) endGame(false);
        }, 380);
      }
      return;
    }

    if (score > bestScore) {
      bestScore = score;
      localStorage.setItem(STORAGE_KEY, String(bestScore));
    }
    updateHUD();

    if (score >= LEVEL_2_TARGET_SCORE) {
      setTimeout(() => {
        if (mode === 'playing' && currentLevel === 2) endGame(true);
      }, 420);
    }
  }

  function attemptSolarSnap() {
    if (mode !== 'playing' || solar.lockCooldown > 0) return;
    ensureAudio();

    const distPx = Math.hypot(reticle.x - solar.x, reticle.y - solar.y);
    const errorUm = Math.round((distPx / Math.max(1, solar.r)) * 28 * 10) / 10;
    measurements += 1;
    totalErrorUm += errorUm;
    reticle.snapGlow = 1;
    solar.lockCooldown = 0.26;

    if (distPx <= solar.r * 0.58) {
      const gained = Math.round(280 * combo);
      score += gained;
      combo = Math.min(12, combo + 1);
      bestCombo = Math.max(bestCombo, combo);
      hitstopTimer = 0.05;
      shakeMag = 7;
      flashAlpha = 0.26;
      flashColor = '#ffe6a3';
      playSound('perfect');
      spawnParticles(solar.x, solar.y, 30, '#f4c96b', 90, 310);
      spawnParticles(solar.x, solar.y, 16, '#ff8e3c', 60, 220);
      spawnRipple(solar.x, solar.y, '#f4c96b', solar.r * 0.85, solar.r * 2.6);
      spawnCallout(solar.x, solar.y - solar.r - 12, 'RESONANCE', `${errorUm.toFixed(1)} µm · +${gained}`, '#f4c96b');
    } else if (distPx <= solar.r * 1.08) {
      const gained = Math.round(150 * combo);
      score += gained;
      combo = Math.min(12, combo + 1);
      bestCombo = Math.max(bestCombo, combo);
      shakeMag = 4;
      playSound('good');
      spawnParticles(solar.x, solar.y, 16, '#ffad4d', 55, 180);
      spawnRipple(solar.x, solar.y, '#ffad4d', solar.r * 0.7, solar.r * 2.0);
      spawnCallout(solar.x, solar.y - solar.r - 12, 'ALIGNED', `${errorUm.toFixed(1)} µm · +${gained}`, '#ffe08a');
    } else if (distPx <= solar.r * 1.72) {
      const gained = 45;
      score += gained;
      combo = 1;
      playSound('ok');
      spawnCallout(reticle.x, reticle.y - 20, 'CORONA', `${errorUm.toFixed(1)} µm · +${gained}`, '#d6e0ff');
    } else {
      integrity -= 1;
      combo = 1;
      shakeMag = 10;
      flashAlpha = 0.24;
      flashColor = '#ff6b7a';
      playSound('miss');
      spawnRipple(reticle.x, reticle.y, '#ff6b7a', 18, 90);
      spawnCallout(reticle.x, reticle.y - 16, `OFF BY ${errorUm.toFixed(1)} µm`, 'INTEGRITY -1', '#ff6b7a');
      updateHUD();
      if (integrity <= 0) {
        setTimeout(() => {
          if (mode === 'playing' && integrity <= 0) endGame(false);
        }, 380);
      }
      return;
    }

    if (score > bestScore) {
      bestScore = score;
      localStorage.setItem(STORAGE_KEY, String(bestScore));
    }
    updateHUD();

    if (score >= LEVEL_3_TARGET_SCORE) {
      setTimeout(() => {
        if (mode === 'playing' && currentLevel === 3) endGame(true);
      }, 420);
    }
  }

  function attemptStormSnap() {
    if (mode !== 'playing' || storm.lockCooldown > 0) return;
    ensureAudio();

    const distPx = Math.hypot(reticle.x - storm.x, reticle.y - storm.y);
    const errorUm = Math.round((distPx / Math.max(1, storm.r)) * 28 * 10) / 10;
    measurements += 1;
    totalErrorUm += errorUm;
    reticle.snapGlow = 1;
    storm.lockCooldown = 0.24;

    if (distPx <= storm.r * 0.56) {
      const gained = Math.round(320 * combo);
      score += gained;
      combo = Math.min(12, combo + 1);
      bestCombo = Math.max(bestCombo, combo);
      hitstopTimer = 0.055;
      shakeMag = 8;
      flashAlpha = 0.28;
      flashColor = '#ffe4fa';
      playSound('perfect');
      spawnParticles(storm.x, storm.y, 32, '#f4c96b', 100, 330);
      spawnParticles(storm.x, storm.y, 20, '#c084fc', 70, 250);
      spawnRipple(storm.x, storm.y, '#c084fc', storm.r * 0.85, storm.r * 2.8);
      spawnCallout(storm.x, storm.y - storm.r - 12, 'STORM LOCK', `${errorUm.toFixed(1)} µm · +${gained}`, '#f4c96b');
    } else if (distPx <= storm.r * 1.05) {
      const gained = Math.round(175 * combo);
      score += gained;
      combo = Math.min(12, combo + 1);
      bestCombo = Math.max(bestCombo, combo);
      shakeMag = 4;
      playSound('good');
      spawnParticles(storm.x, storm.y, 18, '#c084fc', 60, 200);
      spawnRipple(storm.x, storm.y, '#f4c96b', storm.r * 0.7, storm.r * 2.1);
      spawnCallout(storm.x, storm.y - storm.r - 12, 'ALIGNED', `${errorUm.toFixed(1)} µm · +${gained}`, '#e5c1ff');
    } else if (distPx <= storm.r * 1.65) {
      const gained = 50;
      score += gained;
      combo = 1;
      playSound('ok');
      spawnCallout(reticle.x, reticle.y - 20, 'CORONA', `${errorUm.toFixed(1)} µm · +${gained}`, '#d6e0ff');
    } else {
      integrity -= 1;
      combo = 1;
      shakeMag = 11;
      flashAlpha = 0.26;
      flashColor = '#ff6b7a';
      playSound('miss');
      spawnRipple(reticle.x, reticle.y, '#ff6b7a', 18, 96);
      spawnCallout(reticle.x, reticle.y - 16, `OFF BY ${errorUm.toFixed(1)} µm`, 'INTEGRITY -1', '#ff6b7a');
      updateHUD();
      if (integrity <= 0) {
        setTimeout(() => {
          if (mode === 'playing' && integrity <= 0) endGame(false);
        }, 380);
      }
      return;
    }

    if (score > bestScore) {
      bestScore = score;
      localStorage.setItem(STORAGE_KEY, String(bestScore));
    }
    updateHUD();

    if (score >= LEVEL_4_TARGET_SCORE) {
      setTimeout(() => {
        if (mode === 'playing' && currentLevel === 4) endGame(true);
      }, 420);
    }
  }

  function attemptConvergenceSnap() {
    if (mode !== 'playing' || convergence.lockCooldown > 0) return;
    ensureAudio();

    const distPx = Math.hypot(reticle.x - convergence.x, reticle.y - convergence.y);
    const errorUm = Math.round((distPx / Math.max(1, convergence.r)) * 28 * 10) / 10;
    measurements += 1;
    totalErrorUm += errorUm;
    reticle.snapGlow = 1;
    convergence.lockCooldown = 0.22;

    if (distPx <= convergence.r * 0.55) {
      const gained = Math.round(360 * combo);
      score += gained;
      combo = Math.min(12, combo + 1);
      bestCombo = Math.max(bestCombo, combo);
      hitstopTimer = 0.06;
      shakeMag = 9;
      flashAlpha = 0.3;
      flashColor = '#e6f9ff';
      playSound('perfect');
      spawnParticles(convergence.x, convergence.y, 36, '#f4c96b', 110, 350);
      spawnParticles(convergence.x, convergence.y, 24, '#5ef2ff', 80, 270);
      spawnRipple(convergence.x, convergence.y, '#5ef2ff', convergence.r * 0.85, convergence.r * 3.1);
      spawnCallout(convergence.x, convergence.y - convergence.r - 12, 'CONVERGENCE', `${errorUm.toFixed(1)} µm · +${gained}`, '#f4c96b');
    } else if (distPx <= convergence.r * 1.02) {
      const gained = Math.round(195 * combo);
      score += gained;
      combo = Math.min(12, combo + 1);
      bestCombo = Math.max(bestCombo, combo);
      shakeMag = 5;
      playSound('good');
      spawnParticles(convergence.x, convergence.y, 18, '#5ef2ff', 65, 210);
      spawnRipple(convergence.x, convergence.y, '#f4c96b', convergence.r * 0.7, convergence.r * 2.2);
      spawnCallout(convergence.x, convergence.y - convergence.r - 12, 'ALIGNED', `${errorUm.toFixed(1)} µm · +${gained}`, '#5ef2ff');
    } else if (distPx <= convergence.r * 1.58) {
      const gained = 55;
      score += gained;
      combo = 1;
      playSound('ok');
      spawnCallout(reticle.x, reticle.y - 20, 'ENERGY EDGE', `${errorUm.toFixed(1)} µm · +${gained}`, '#d6e0ff');
    } else {
      integrity -= 1;
      combo = 1;
      shakeMag = 12;
      flashAlpha = 0.28;
      flashColor = '#ff6b7a';
      playSound('miss');
      spawnRipple(reticle.x, reticle.y, '#ff6b7a', 18, 102);
      spawnCallout(reticle.x, reticle.y - 16, `OFF BY ${errorUm.toFixed(1)} µm`, 'INTEGRITY -1', '#ff6b7a');
      updateHUD();
      if (integrity <= 0) {
        setTimeout(() => {
          if (mode === 'playing' && integrity <= 0) endGame(false);
        }, 380);
      }
      return;
    }

    if (score > bestScore) {
      bestScore = score;
      localStorage.setItem(STORAGE_KEY, String(bestScore));
    }
    updateHUD();

    if (score >= LEVEL_5_TARGET_SCORE) {
      setTimeout(() => {
        if (mode === 'playing' && currentLevel === 5) endGame(true);
      }, 420);
    }
  }

  function attemptSnap() {
    if (currentLevel === 5) {
      attemptConvergenceSnap();
      return;
    }
    if (currentLevel === 4) {
      attemptStormSnap();
      return;
    }
    if (currentLevel === 3) {
      attemptSolarSnap();
      return;
    }
    if (currentLevel === 2) {
      attemptLunarSnap();
      return;
    }
    if (mode !== 'playing' || transit.locked) return;
    ensureAudio();

    const moon = getMoonPos();
    const errorUm = getCurrentDriftUm();
    measurements += 1;
    totalErrorUm += errorUm;
    reticle.snapGlow = 1;

    transit.locked = true;
    transit.lockTimer = 0.48;

    if (errorUm <= 16) {
      const gained = Math.round((200 - errorUm * 3) * combo);
      score += gained;
      combo = Math.min(12, combo + 1);
      bestCombo = Math.max(bestCombo, combo);
      hitstopTimer = 0.065;
      shakeMag = 7;
      flashAlpha = 0.32;
      flashColor = '#fff3c4';
      playSound('perfect');
      spawnParticles(cx, cy, 34, '#f4c96b', 90, 320);
      spawnParticles(cx, cy, 18, '#5ef2ff', 60, 220);
      spawnRipple(cx, cy, '#f4c96b', transit.sunRadius * 0.85, transit.sunRadius * 2.8);
      spawnCallout(cx, cy - 28, 'TOTALITY', `${errorUm.toFixed(1)} µm · +${gained}`, '#f4c96b');
    } else if (errorUm <= 38) {
      const gained = Math.round((120 - errorUm * 1.4) * combo);
      score += gained;
      combo = Math.min(12, combo + 1);
      bestCombo = Math.max(bestCombo, combo);
      shakeMag = 4;
      flashAlpha = 0.14;
      flashColor = '#5ef2ff';
      playSound('good');
      spawnParticles(moon.x, moon.y, 16, '#5ef2ff', 60, 200);
      spawnRipple(moon.x, moon.y, '#5ef2ff', transit.sunRadius * 0.7, transit.sunRadius * 2.0);
      spawnCallout(cx, cy - 28, 'ALIGNED', `${errorUm.toFixed(1)} µm · +${gained}`, '#5ef2ff');
    } else if (errorUm <= 68) {
      const gained = 35;
      score += gained;
      combo = 1;
      playSound('ok');
      spawnRipple(moon.x, moon.y, '#d6e0ff', transit.sunRadius * 0.7, transit.sunRadius * 1.6);
      spawnCallout(cx, cy - 28, 'PENUMBRA', `${errorUm.toFixed(1)} µm · +${gained}`, '#d6e0ff');
    } else {
      registerMiss(`OFF BY ${errorUm.toFixed(1)} µm`, moon.x, moon.y);
      return;
    }

    if (score > bestScore) {
      bestScore = score;
      localStorage.setItem(STORAGE_KEY, String(bestScore));
    }

    const nextPhase = currentPhase();
    if (nextPhase > phaseIndex) {
      phaseIndex = nextPhase;
    }
    updateHUD();

    if (score >= LEVEL_1_TARGET_SCORE) {
      setTimeout(() => {
        if (mode === 'playing') endGame(true);
      }, 420);
    }
  }

  function update(dt) {
    elapsed += dt;

    if (toastTimer > 0) {
      toastTimer -= dt;
      if (toastTimer <= 0) toastEl.classList.remove('show');
    }

    if (hitstopTimer > 0) {
      hitstopTimer -= dt;
      return;
    }

    // Keyboard reticle nudge
    const moveSpeed = currentLevel === 5
      ? 440
      : (currentLevel === 4
        ? 420
        : (currentLevel === 3 ? 400 : (currentLevel === 2 ? 380 : 340)));
    if (keys.left) reticle.targetX -= moveSpeed * dt;
    if (keys.right) reticle.targetX += moveSpeed * dt;
    if (keys.up) reticle.targetY -= moveSpeed * dt;
    if (keys.down) reticle.targetY += moveSpeed * dt;

    const maxOff = (currentLevel === 2 || currentLevel === 3 || currentLevel === 4 || currentLevel === 5)
      ? Math.min(width, height) * 0.45
      : baseRadius * 1.4;
    reticle.targetX = Math.max(cx - maxOff, Math.min(cx + maxOff, reticle.targetX));
    reticle.targetY = Math.max(cy - maxOff, Math.min(cy + maxOff, reticle.targetY));

    const ease = 1 - Math.exp(-14 * dt);
    reticle.x += (reticle.targetX - reticle.x) * ease;
    reticle.y += (reticle.targetY - reticle.y) * ease;
    reticle.pulse += dt * 2.2;
    reticle.snapGlow = Math.max(0, reticle.snapGlow - dt * 2.8);

    shakeMag = Math.max(0, shakeMag - dt * 28);
    flashAlpha = Math.max(0, flashAlpha - dt * 1.15);

    if (mode === 'title') {
      // Gentle ambient eclipse loop behind title card
      transit.angle = 0.25;
      transit.offsetY = 0;
      transit.progress = Math.sin(elapsed * 0.45) * 0.85;
      transit.sunRadius = baseRadius * 0.78;
      transit.moonRadius = transit.sunRadius * 0.96;
    } else if (mode === 'playing' && currentLevel === 5) {
      // Counter-orbiting Sun & Moon with fast dynamic convergence point
      const speedBoost = 1 + Math.min(0.95, score / 5000);
      convergence.t += dt * convergence.speed * speedBoost;
      convergence.ringAngle += dt * 2.4;
      convergence.lockCooldown = Math.max(0, convergence.lockCooldown - dt);

      const ampX = Math.min(width * 0.34, baseRadius * 2.3);
      const ampY = Math.min(height * 0.25, baseRadius * 1.55);
      convergence.x = cx + Math.sin(convergence.t * 1.55) * ampX;
      convergence.y = cy - baseRadius * 0.08 + Math.cos(convergence.t * 2.45) * ampY;

      const orbitR = convergence.r * 2.6 + Math.sin(convergence.t * 2.2) * (convergence.r * 0.65);
      convergence.sunX = convergence.x + Math.cos(convergence.ringAngle * 0.9) * orbitR;
      convergence.sunY = convergence.y + Math.sin(convergence.ringAngle * 0.9) * orbitR;
      convergence.moonX = convergence.x - Math.cos(convergence.ringAngle * 0.9) * orbitR;
      convergence.moonY = convergence.y - Math.sin(convergence.ringAngle * 0.9) * orbitR;

      const distPx = Math.hypot(reticle.x - convergence.x, reticle.y - convergence.y);
      const drift = Math.round((distPx / Math.max(1, convergence.r)) * 28 * 10) / 10;
      hudDrift.textContent = `${drift.toFixed(1)} µm`;
      if (distPx <= convergence.r * 0.55) hudDrift.style.color = '#f4c96b';
      else if (distPx <= convergence.r * 1.02) hudDrift.style.color = '#5ef2ff';
      else hudDrift.style.color = '#d6e0ff';
    } else if (mode === 'playing' && currentLevel === 4) {
      // Dynamic moving eclipse + sweeping cosmic storm streaks
      const speedBoost = 1 + Math.min(0.85, score / 4200);
      storm.t += dt * storm.speed * speedBoost;
      storm.flareAngle += dt * 2.1;
      storm.lockCooldown = Math.max(0, storm.lockCooldown - dt);
      const ampX = Math.min(width * 0.36, baseRadius * 2.45);
      const ampY = Math.min(height * 0.27, baseRadius * 1.65);
      storm.x = cx + Math.sin(storm.t * 1.45) * ampX;
      storm.y = cy - baseRadius * 0.08 + Math.sin(storm.t * 2.38) * ampY;

      for (const s of storm.streaks) {
        s.x += s.sp * dt;
        s.y -= s.sp * 0.32 * dt;
        if (s.x - s.len > width + 40 || s.y < -40) {
          s.x = -s.len - Math.random() * 140;
          s.y = Math.random() * (height + 160);
        }
      }

      const distPx = Math.hypot(reticle.x - storm.x, reticle.y - storm.y);
      const drift = Math.round((distPx / Math.max(1, storm.r)) * 28 * 10) / 10;
      hudDrift.textContent = `${drift.toFixed(1)} µm`;
      if (distPx <= storm.r * 0.56) hudDrift.style.color = '#f4c96b';
      else if (distPx <= storm.r * 1.05) hudDrift.style.color = '#c084fc';
      else hudDrift.style.color = '#d6e0ff';
    } else if (mode === 'playing' && currentLevel === 3) {
      // Faster, dynamic solar orbit for Level 3
      const speedBoost = 1 + Math.min(0.75, score / 3400);
      solar.t += dt * solar.speed * speedBoost;
      solar.flareAngle += dt * 1.65;
      solar.lockCooldown = Math.max(0, solar.lockCooldown - dt);
      const ampX = Math.min(width * 0.34, baseRadius * 2.35);
      const ampY = Math.min(height * 0.25, baseRadius * 1.55);
      solar.x = cx + Math.sin(solar.t * 1.32) * ampX;
      solar.y = cy - baseRadius * 0.1 + Math.cos(solar.t * 2.18) * ampY;

      const distPx = Math.hypot(reticle.x - solar.x, reticle.y - solar.y);
      const drift = Math.round((distPx / Math.max(1, solar.r)) * 28 * 10) / 10;
      hudDrift.textContent = `${drift.toFixed(1)} µm`;
      if (distPx <= solar.r * 0.58) hudDrift.style.color = '#f4c96b';
      else if (distPx <= solar.r * 1.08) hudDrift.style.color = '#ffad4d';
      else hudDrift.style.color = '#d6e0ff';
    } else if (mode === 'playing' && currentLevel === 2) {
      // Slightly harder moving moon on a smooth lissajous orbit
      const speedBoost = 1 + Math.min(0.65, score / 3200);
      lunar.t += dt * lunar.speed * speedBoost;
      lunar.lockCooldown = Math.max(0, lunar.lockCooldown - dt);
      const ampX = Math.min(width * 0.31, baseRadius * 2.15);
      const ampY = Math.min(height * 0.22, baseRadius * 1.38);
      lunar.x = cx + Math.sin(lunar.t * 1.15) * ampX;
      lunar.y = cy - baseRadius * 0.12 + Math.sin(lunar.t * 2.05) * ampY;

      const distPx = Math.hypot(reticle.x - lunar.x, reticle.y - lunar.y);
      const drift = Math.round((distPx / Math.max(1, lunar.r)) * 28 * 10) / 10;
      hudDrift.textContent = `${drift.toFixed(1)} µm`;
      if (distPx <= lunar.r * 0.62) hudDrift.style.color = '#f4c96b';
      else if (distPx <= lunar.r * 1.15) hudDrift.style.color = '#5ef2ff';
      else hudDrift.style.color = '#d6e0ff';
    } else if (mode === 'playing') {
      if (transit.locked) {
        transit.lockTimer -= dt;
        if (transit.lockTimer <= 0 && integrity > 0) {
          spawnTransit();
        }
      } else {
        transit.progress += transit.speed * dt;
        if (transit.progress > 1.36) {
          registerMiss('TRANSIT MISSED', cx, cy);
        }
      }
      const drift = getCurrentDriftUm();
      hudDrift.textContent = `${drift.toFixed(1)} µm`;
      if (drift <= 16) hudDrift.style.color = '#f4c96b';
      else if (drift <= 38) hudDrift.style.color = '#5ef2ff';
      else hudDrift.style.color = '#d6e0ff';
    }

    // Particles
    for (let i = particles.length - 1; i >= 0; i--) {
      const p = particles[i];
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vx *= 0.96;
      p.vy *= 0.96;
      p.life -= dt;
      if (p.life <= 0) particles.splice(i, 1);
    }

    // Ripples
    for (let i = ripples.length - 1; i >= 0; i--) {
      const r = ripples[i];
      r.life -= dt;
      const t = 1 - Math.max(0, r.life / r.maxLife);
      r.r = r.r + (r.targetR - r.r) * (dt * 6 + t * 0.04);
      if (r.life <= 0) ripples.splice(i, 1);
    }

    // Callouts
    for (let i = callouts.length - 1; i >= 0; i--) {
      const c = callouts[i];
      c.y -= 38 * dt;
      c.life -= dt;
      if (c.life <= 0) callouts.splice(i, 1);
    }
  }

  function drawStars() {
    for (const s of stars) {
      const tw = 0.65 + 0.35 * Math.sin(elapsed * s.speed + s.twinkle);
      ctx.fillStyle = `rgba(225, 236, 255, ${(s.a * tw).toFixed(3)})`;
      ctx.beginPath();
      ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  function drawObservatoryScene() {
    if (mode !== 'playing') return;

    const w = width;
    const h = height;
    const floorY = h * 0.78;
    const balconyY = h * 0.62;
    const bridgeY = h * 0.69;
    const balconyW = Math.min(220, w * 0.19);
    const walkwayHalfW = Math.min(210, w * 0.21);

    ctx.save();

    // Subtle dome shell arches framing the sky slit
    const domeR = Math.max(w, h) * 0.62;
    ctx.strokeStyle = 'rgba(244, 201, 107, 0.12)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(cx, h * 0.92, domeR, Math.PI * 1.08, Math.PI * 1.92);
    ctx.stroke();

    // Curved interior dome ribs
    ctx.strokeStyle = 'rgba(94, 242, 255, 0.06)';
    ctx.lineWidth = 1.25;
    for (let i = -2; i <= 2; i++) {
      if (i === 0) continue;
      ctx.beginPath();
      ctx.moveTo(cx + i * (w * 0.2), h * 0.95);
      ctx.quadraticCurveTo(cx + i * (w * 0.16), h * 0.35, cx + i * (w * 0.06), -20);
      ctx.stroke();
    }

    // Left & Right dome side walls
    ctx.fillStyle = 'rgba(7, 10, 20, 0.86)';
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(w * 0.14, 0);
    ctx.quadraticCurveTo(w * 0.04, h * 0.42, w * 0.06, h);
    ctx.lineTo(0, h);
    ctx.closePath();
    ctx.fill();

    ctx.beginPath();
    ctx.moveTo(w, 0);
    ctx.lineTo(w * 0.86, 0);
    ctx.quadraticCurveTo(w * 0.96, h * 0.42, w * 0.94, h);
    ctx.lineTo(w, h);
    ctx.closePath();
    ctx.fill();

    // Left & Right Dome Balconies
    const drawBalcony = (isLeft) => {
      const x0 = isLeft ? 0 : w - balconyW;
      const edgeX = isLeft ? balconyW : w - balconyW;

      // Under-structure
      ctx.fillStyle = 'rgba(10, 14, 28, 0.94)';
      ctx.beginPath();
      ctx.moveTo(x0, balconyY);
      ctx.lineTo(edgeX, balconyY);
      ctx.lineTo(isLeft ? edgeX - 28 : edgeX + 28, balconyY + 26);
      ctx.lineTo(x0, balconyY + 42);
      ctx.closePath();
      ctx.fill();

      // Gold deck trim
      ctx.strokeStyle = 'rgba(244, 201, 107, 0.45)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(x0, balconyY);
      ctx.lineTo(edgeX, balconyY);
      ctx.stroke();

      // Balcony railing & balusters
      const railY = balconyY - 22;
      ctx.strokeStyle = 'rgba(244, 201, 107, 0.34)';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(x0, railY);
      ctx.lineTo(edgeX, railY);
      ctx.stroke();

      const step = 18;
      ctx.strokeStyle = 'rgba(244, 201, 107, 0.2)';
      ctx.lineWidth = 1;
      for (let rx = x0 + 10; rx <= edgeX - 4; rx += step) {
        ctx.beginPath();
        ctx.moveTo(rx, railY);
        ctx.lineTo(rx, balconyY);
        ctx.stroke();
      }

      // Warm observatory lantern on balcony corner
      const lx = isLeft ? edgeX - 8 : edgeX + 8;
      const ly = railY - 4;
      const lg = ctx.createRadialGradient(lx, ly, 1, lx, ly, 34);
      lg.addColorStop(0, 'rgba(255, 224, 150, 0.72)');
      lg.addColorStop(0.35, 'rgba(244, 184, 72, 0.24)');
      lg.addColorStop(1, 'rgba(244, 184, 72, 0)');
      ctx.fillStyle = lg;
      ctx.beginPath();
      ctx.arc(lx, ly, 34, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ffe9a8';
      ctx.beginPath();
      ctx.arc(lx, ly, 2.6, 0, Math.PI * 2);
      ctx.fill();
    };

    drawBalcony(true);
    drawBalcony(false);

    // Narrow bridge platforms connecting balconies to central walkway
    const drawBridge = (xStart, yStart, xEnd, yEnd) => {
      // Support cables
      ctx.strokeStyle = 'rgba(94, 242, 255, 0.2)';
      ctx.lineWidth = 1;
      for (let i = 1; i <= 3; i++) {
        const t = i / 4;
        const bx = xStart + (xEnd - xStart) * t;
        const by = yStart + (yEnd - yStart) * t;
        ctx.beginPath();
        ctx.moveTo(bx, by - 4);
        ctx.lineTo(bx, by - 36);
        ctx.stroke();
      }

      // Upper catwalk curve cable
      ctx.strokeStyle = 'rgba(244, 201, 107, 0.28)';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(xStart, yStart - 16);
      ctx.quadraticCurveTo((xStart + xEnd) / 2, Math.min(yStart, yEnd) - 2, xEnd, yEnd - 16);
      ctx.stroke();

      // Narrow bridge deck
      ctx.strokeStyle = '#0c1324';
      ctx.lineWidth = 10;
      ctx.beginPath();
      ctx.moveTo(xStart, yStart);
      ctx.lineTo(xEnd, yEnd);
      ctx.stroke();

      ctx.strokeStyle = 'rgba(244, 201, 107, 0.48)';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.moveTo(xStart, yStart - 4);
      ctx.lineTo(xEnd, yEnd - 4);
      ctx.stroke();

      ctx.strokeStyle = 'rgba(94, 242, 255, 0.22)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(xStart, yStart + 4);
      ctx.lineTo(xEnd, yEnd + 4);
      ctx.stroke();
    };

    const walkLeft = cx - walkwayHalfW;
    const walkRight = cx + walkwayHalfW;
    drawBridge(balconyW - 6, balconyY + 6, walkLeft + 4, bridgeY + 12);
    drawBridge(w - balconyW + 6, balconyY + 6, walkRight - 4, bridgeY + 12);

    // Central walkway platform
    ctx.fillStyle = 'rgba(9, 13, 26, 0.96)';
    ctx.fillRect(walkLeft, floorY, walkwayHalfW * 2, 24);

    // Under-walkway truss beams
    ctx.strokeStyle = 'rgba(244, 201, 107, 0.16)';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(walkLeft + 18, floorY + 24);
    ctx.lineTo(walkLeft + 18, h);
    ctx.moveTo(walkRight - 18, floorY + 24);
    ctx.lineTo(walkRight - 18, h);
    ctx.stroke();

    // Diagonal truss struts
    ctx.beginPath();
    ctx.moveTo(walkLeft + 18, floorY + 24);
    ctx.lineTo(cx, floorY + 62);
    ctx.lineTo(walkRight - 18, floorY + 24);
    ctx.stroke();

    // Central walkway glowing deck edge
    ctx.strokeStyle = 'rgba(244, 201, 107, 0.56)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(walkLeft, floorY);
    ctx.lineTo(walkRight, floorY);
    ctx.stroke();

    // Walkway side railings
    ctx.strokeStyle = 'rgba(94, 242, 255, 0.28)';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(walkLeft, floorY - 18);
    ctx.lineTo(walkRight, floorY - 18);
    ctx.stroke();

    for (let x = walkLeft; x <= walkRight; x += 28) {
      ctx.strokeStyle = 'rgba(244, 201, 107, 0.2)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(x, floorY - 18);
      ctx.lineTo(x, floorY);
      ctx.stroke();
    }

    // Grounded subtle deck reflection under the Sun
    const refl = ctx.createRadialGradient(cx, floorY, 6, cx, floorY, walkwayHalfW * 0.9);
    refl.addColorStop(0, 'rgba(244, 201, 107, 0.16)');
    refl.addColorStop(1, 'rgba(244, 201, 107, 0)');
    ctx.fillStyle = refl;
    ctx.fillRect(walkLeft, floorY - 6, walkwayHalfW * 2, 18);

    ctx.restore();
  }

  function drawInstrumentRing() {
    const outerR = baseRadius * 1.48;
    const innerR = baseRadius * 1.24;

    ctx.save();
    ctx.translate(cx, cy);

    // Subtle transit axis guide line
    ctx.save();
    ctx.rotate(transit.angle);
    ctx.strokeStyle = 'rgba(244, 201, 107, 0.14)';
    ctx.lineWidth = 1;
    ctx.setLineDash([6, 8]);
    ctx.beginPath();
    ctx.moveTo(-transit.trackLen * 1.25, transit.offsetY);
    ctx.lineTo(transit.trackLen * 1.25, transit.offsetY);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.restore();

    // Outer engraved degree ring
    ctx.strokeStyle = 'rgba(244, 201, 107, 0.22)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.arc(0, 0, outerR, 0, Math.PI * 2);
    ctx.stroke();

    ctx.strokeStyle = 'rgba(94, 242, 255, 0.14)';
    ctx.beginPath();
    ctx.arc(0, 0, innerR, 0, Math.PI * 2);
    ctx.stroke();

    // Vernier tick marks
    const ticks = 72;
    for (let i = 0; i < ticks; i++) {
      const a = (i / ticks) * Math.PI * 2 + elapsed * 0.02;
      const major = i % 6 === 0;
      const len = major ? 12 : 5;
      ctx.strokeStyle = major ? 'rgba(244, 201, 107, 0.5)' : 'rgba(244, 201, 107, 0.2)';
      ctx.lineWidth = major ? 1.4 : 1;
      ctx.beginPath();
      ctx.moveTo(Math.cos(a) * outerR, Math.sin(a) * outerR);
      ctx.lineTo(Math.cos(a) * (outerR - len), Math.sin(a) * (outerR - len));
      ctx.stroke();
    }

    ctx.restore();
  }

  function drawConvergenceTarget() {
    const { x, y, sunX, sunY, moonX, moonY, r, ringAngle } = convergence;
    const dist = Math.hypot(reticle.x - x, reticle.y - y);
    const aligned = Math.max(0, 1 - dist / (r * 1.65));

    // Cosmic energy beam linking Sun and Moon through the convergence core
    ctx.save();
    const beam = ctx.createLinearGradient(sunX, sunY, moonX, moonY);
    beam.addColorStop(0, 'rgba(255, 206, 98, 0.72)');
    beam.addColorStop(0.5, 'rgba(94, 242, 255, 0.85)');
    beam.addColorStop(1, 'rgba(182, 214, 255, 0.72)');
    ctx.strokeStyle = beam;
    ctx.lineWidth = 2.5 + aligned * 2.5;
    ctx.beginPath();
    ctx.moveTo(sunX, sunY);
    ctx.lineTo(moonX, moonY);
    ctx.stroke();

    // Orbiting Sun
    const sGrad = ctx.createRadialGradient(sunX - 4, sunY - 4, 2, sunX, sunY, r * 0.95);
    sGrad.addColorStop(0, '#fffdf0');
    sGrad.addColorStop(0.5, '#ffe07d');
    sGrad.addColorStop(1, '#d96b1f');
    ctx.fillStyle = sGrad;
    ctx.beginPath();
    ctx.arc(sunX, sunY, r * 0.78, 0, Math.PI * 2);
    ctx.fill();

    // Orbiting Moon
    const mGrad = ctx.createRadialGradient(moonX - 4, moonY - 4, 2, moonX, moonY, r * 0.85);
    mGrad.addColorStop(0, '#f5f9ff');
    mGrad.addColorStop(0.55, '#bdd0eb');
    mGrad.addColorStop(1, '#4c6288');
    ctx.fillStyle = mGrad;
    ctx.beginPath();
    ctx.arc(moonX, moonY, r * 0.68, 0, Math.PI * 2);
    ctx.fill();

    // Convergence energy core
    ctx.translate(x, y);
    const aura = ctx.createRadialGradient(0, 0, 2, 0, 0, r * (2.6 + aligned * 0.7));
    aura.addColorStop(0, `rgba(255, 255, 255, ${(0.75 + aligned * 0.25).toFixed(3)})`);
    aura.addColorStop(0.35, `rgba(94, 242, 255, ${(0.45 + aligned * 0.25).toFixed(3)})`);
    aura.addColorStop(0.68, `rgba(244, 201, 107, ${(0.22 + aligned * 0.16).toFixed(3)})`);
    aura.addColorStop(1, 'rgba(5, 7, 14, 0)');
    ctx.fillStyle = aura;
    ctx.beginPath();
    ctx.arc(0, 0, r * (2.6 + aligned * 0.7), 0, Math.PI * 2);
    ctx.fill();

    // Rotating cosmic rings
    ctx.strokeStyle = aligned > 0.6 ? '#f4c96b' : 'rgba(94, 242, 255, 0.72)';
    ctx.lineWidth = aligned > 0.6 ? 2.6 : 1.5;
    ctx.save();
    ctx.rotate(ringAngle);
    ctx.setLineDash([8, 6]);
    ctx.beginPath();
    ctx.arc(0, 0, r + 10, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.restore();

    // Core dot
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(0, 0, 5, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }

  function drawEclipseStormTarget() {
    // Cosmic storm streaks
    ctx.save();
    for (const s of storm.streaks) {
      const grad = ctx.createLinearGradient(s.x, s.y, s.x - s.len, s.y + s.len * 0.32);
      grad.addColorStop(0, `rgba(255, 224, 150, ${s.alpha.toFixed(3)})`);
      grad.addColorStop(0.5, `rgba(180, 120, 255, ${(s.alpha * 0.7).toFixed(3)})`);
      grad.addColorStop(1, 'rgba(94, 242, 255, 0)');
      ctx.strokeStyle = grad;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(s.x, s.y);
      ctx.lineTo(s.x - s.len, s.y + s.len * 0.32);
      ctx.stroke();
    }
    ctx.restore();

    const { x, y, r, flareAngle } = storm;
    const dist = Math.hypot(reticle.x - x, reticle.y - y);
    const aligned = Math.max(0, 1 - dist / (r * 1.7));

    ctx.save();
    ctx.translate(x, y);

    // Stormy corona aura
    const halo = ctx.createRadialGradient(0, 0, r * 0.55, 0, 0, r * (2.7 + aligned * 0.65));
    halo.addColorStop(0, `rgba(255, 228, 168, ${(0.62 + aligned * 0.28).toFixed(3)})`);
    halo.addColorStop(0.4, `rgba(255, 118, 88, ${(0.32 + aligned * 0.2).toFixed(3)})`);
    halo.addColorStop(0.7, `rgba(164, 96, 255, ${(0.18 + aligned * 0.14).toFixed(3)})`);
    halo.addColorStop(1, 'rgba(5, 7, 14, 0)');
    ctx.fillStyle = halo;
    ctx.beginPath();
    ctx.arc(0, 0, r * (2.7 + aligned * 0.65), 0, Math.PI * 2);
    ctx.fill();

    // Bright corona ring
    ctx.strokeStyle = aligned > 0.6 ? '#fff2c2' : 'rgba(255, 214, 128, 0.85)';
    ctx.lineWidth = 3 + aligned * 2;
    ctx.beginPath();
    ctx.arc(0, 0, r + 2, 0, Math.PI * 2);
    ctx.stroke();

    // Eclipse dark lunar core
    const core = ctx.createRadialGradient(-r * 0.2, -r * 0.2, r * 0.1, 0, 0, r);
    core.addColorStop(0, '#1c1834');
    core.addColorStop(0.75, '#070512');
    core.addColorStop(1, '#020206');
    ctx.fillStyle = core;
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.fill();

    // Orbiting diamond-ring glint
    const dx = Math.cos(flareAngle) * (r + 2);
    const dy = Math.sin(flareAngle) * (r + 2);
    const dg = ctx.createRadialGradient(dx, dy, 1, dx, dy, 22);
    dg.addColorStop(0, 'rgba(255, 255, 255, 0.96)');
    dg.addColorStop(0.4, 'rgba(244, 201, 107, 0.58)');
    dg.addColorStop(1, 'rgba(192, 132, 252, 0)');
    ctx.fillStyle = dg;
    ctx.beginPath();
    ctx.arc(dx, dy, 22, 0, Math.PI * 2);
    ctx.fill();

    // Lock-on dashed ring
    ctx.strokeStyle = aligned > 0.6 ? '#f4c96b' : 'rgba(192, 132, 252, 0.62)';
    ctx.lineWidth = aligned > 0.6 ? 2.4 : 1.4;
    ctx.setLineDash([6, 5]);
    ctx.beginPath();
    ctx.arc(0, 0, r + 12, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);

    ctx.restore();
  }

  function drawSolarTarget() {
    const { x, y, r, flareAngle } = solar;
    const dist = Math.hypot(reticle.x - x, reticle.y - y);
    const aligned = Math.max(0, 1 - dist / (r * 1.75));

    ctx.save();
    ctx.translate(x, y);

    // Outer corona glow
    const halo = ctx.createRadialGradient(0, 0, r * 0.45, 0, 0, r * (2.6 + aligned * 0.6));
    halo.addColorStop(0, `rgba(255, 224, 130, ${(0.52 + aligned * 0.3).toFixed(3)})`);
    halo.addColorStop(0.45, `rgba(244, 132, 42, ${(0.24 + aligned * 0.2).toFixed(3)})`);
    halo.addColorStop(1, 'rgba(5, 7, 14, 0)');
    ctx.fillStyle = halo;
    ctx.beginPath();
    ctx.arc(0, 0, r * (2.6 + aligned * 0.6), 0, Math.PI * 2);
    ctx.fill();

    // Animated solar flare rays
    const flareCount = 8;
    for (let i = 0; i < flareCount; i++) {
      const a = flareAngle + (i / flareCount) * Math.PI * 2;
      const pulse = 1 + 0.22 * Math.sin(elapsed * 5 + i * 1.7);
      const len = r * (1.42 + 0.25 * pulse);
      ctx.save();
      ctx.rotate(a);
      const fg = ctx.createLinearGradient(r * 0.6, 0, len, 0);
      fg.addColorStop(0, 'rgba(255, 222, 128, 0.72)');
      fg.addColorStop(0.55, 'rgba(244, 126, 36, 0.32)');
      fg.addColorStop(1, 'rgba(244, 126, 36, 0)');
      ctx.fillStyle = fg;
      ctx.beginPath();
      ctx.moveTo(r * 0.55, -r * 0.22);
      ctx.quadraticCurveTo(len * 0.75, 0, len, 0);
      ctx.quadraticCurveTo(len * 0.75, 0, r * 0.55, r * 0.22);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }

    // Sun core
    const body = ctx.createRadialGradient(-r * 0.2, -r * 0.2, r * 0.1, 0, 0, r);
    body.addColorStop(0, '#fffdf2');
    body.addColorStop(0.45, '#ffe07d');
    body.addColorStop(0.82, '#f49b2f');
    body.addColorStop(1, '#c84f14');
    ctx.fillStyle = body;
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.fill();

    // Resonance lock ring
    ctx.strokeStyle = aligned > 0.62 ? '#f4c96b' : 'rgba(255, 173, 77, 0.55)';
    ctx.lineWidth = aligned > 0.62 ? 2.6 : 1.4;
    ctx.setLineDash([7, 5]);
    ctx.beginPath();
    ctx.arc(0, 0, r + 11, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);

    ctx.restore();
  }

  function drawLunarTarget() {
    const { x, y, r } = lunar;
    const dist = Math.hypot(reticle.x - x, reticle.y - y);
    const aligned = Math.max(0, 1 - dist / (r * 1.8));

    // Soft silver-cyan lunar halo
    const halo = ctx.createRadialGradient(x, y, r * 0.5, x, y, r * (2.1 + aligned * 0.5));
    halo.addColorStop(0, `rgba(214, 234, 255, ${(0.34 + aligned * 0.28).toFixed(3)})`);
    halo.addColorStop(0.5, `rgba(94, 242, 255, ${(0.14 + aligned * 0.16).toFixed(3)})`);
    halo.addColorStop(1, 'rgba(5, 7, 14, 0)');
    ctx.fillStyle = halo;
    ctx.beginPath();
    ctx.arc(x, y, r * (2.1 + aligned * 0.5), 0, Math.PI * 2);
    ctx.fill();

    // Moon body
    const body = ctx.createRadialGradient(x - r * 0.3, y - r * 0.3, r * 0.12, x, y, r);
    body.addColorStop(0, '#f5f9ff');
    body.addColorStop(0.55, '#c2d4ee');
    body.addColorStop(1, '#506488');
    ctx.fillStyle = body;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();

    // Subtle craters
    ctx.fillStyle = 'rgba(58, 76, 108, 0.36)';
    ctx.beginPath();
    ctx.arc(x - r * 0.26, y - r * 0.18, r * 0.2, 0, Math.PI * 2);
    ctx.arc(x + r * 0.28, y + r * 0.16, r * 0.14, 0, Math.PI * 2);
    ctx.arc(x - r * 0.12, y + r * 0.32, r * 0.1, 0, Math.PI * 2);
    ctx.fill();

    // Lock-on ring indicator
    ctx.strokeStyle = aligned > 0.65 ? '#f4c96b' : 'rgba(94, 242, 255, 0.48)';
    ctx.lineWidth = aligned > 0.65 ? 2.4 : 1.4;
    ctx.setLineDash([6, 6]);
    ctx.beginPath();
    ctx.arc(x, y, r + 10, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
  }

  function drawSunAndMoon() {
    const sr = transit.sunRadius;
    const moon = getMoonPos();
    const mr = transit.moonRadius;
    const dist = Math.hypot(moon.x - cx, moon.y - cy);
    const totality = Math.max(0, 1 - dist / (sr * 1.2));

    // Corona glow
    const corona = ctx.createRadialGradient(cx, cy, sr * 0.72, cx, cy, sr * (2.15 + totality * 0.5));
    corona.addColorStop(0, `rgba(255, 242, 198, ${(0.58 + totality * 0.32).toFixed(3)})`);
    corona.addColorStop(0.28, `rgba(244, 184, 72, ${(0.36 + totality * 0.25).toFixed(3)})`);
    corona.addColorStop(0.6, `rgba(217, 118, 38, ${(0.1 + totality * 0.1).toFixed(3)})`);
    corona.addColorStop(1, 'rgba(5, 7, 14, 0)');
    ctx.fillStyle = corona;
    ctx.beginPath();
    ctx.arc(cx, cy, sr * (2.2 + totality * 0.5), 0, Math.PI * 2);
    ctx.fill();

    // Sun disc
    const sunGrad = ctx.createRadialGradient(cx - sr * 0.2, cy - sr * 0.2, sr * 0.1, cx, cy, sr);
    sunGrad.addColorStop(0, '#fffdf0');
    sunGrad.addColorStop(0.55, '#ffe394');
    sunGrad.addColorStop(1, '#f0a63a');
    ctx.fillStyle = sunGrad;
    ctx.beginPath();
    ctx.arc(cx, cy, sr, 0, Math.PI * 2);
    ctx.fill();

    // Moon disc
    ctx.save();
    const moonGrad = ctx.createRadialGradient(moon.x - mr * 0.25, moon.y - mr * 0.25, mr * 0.1, moon.x, moon.y, mr);
    moonGrad.addColorStop(0, '#182036');
    moonGrad.addColorStop(0.85, '#070a14');
    moonGrad.addColorStop(1, '#04060d');
    ctx.fillStyle = moonGrad;
    ctx.beginPath();
    ctx.arc(moon.x, moon.y, mr, 0, Math.PI * 2);
    ctx.fill();

    // Crisp rim light on moon during approach
    ctx.strokeStyle = `rgba(255, 232, 166, ${(0.18 + totality * 0.65).toFixed(3)})`;
    ctx.lineWidth = 1.5 + totality * 2;
    ctx.beginPath();
    ctx.arc(moon.x, moon.y, mr, 0, Math.PI * 2);
    ctx.stroke();

    // Subtle diamond ring flare at near-totality
    if (totality > 0.78) {
      const flareAlpha = (totality - 0.78) / 0.22;
      const fa = Math.atan2(moon.y - cy, moon.x - cx) + Math.PI;
      const fx = cx + Math.cos(fa) * sr;
      const fy = cy + Math.sin(fa) * sr;
      const fg = ctx.createRadialGradient(fx, fy, 1, fx, fy, 34 * flareAlpha + 12);
      fg.addColorStop(0, `rgba(255, 255, 255, ${(flareAlpha * 0.95).toFixed(3)})`);
      fg.addColorStop(0.35, `rgba(244, 201, 107, ${(flareAlpha * 0.55).toFixed(3)})`);
      fg.addColorStop(1, 'rgba(244, 201, 107, 0)');
      ctx.fillStyle = fg;
      ctx.beginPath();
      ctx.arc(fx, fy, 34 * flareAlpha + 12, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  function drawReticle() {
    if (mode === 'title') return;

    const r = transit.sunRadius * 1.08 + Math.sin(reticle.pulse) * 2.5;
    const x = reticle.x;
    const y = reticle.y;
    const glow = reticle.snapGlow;

    ctx.save();
    ctx.translate(x, y);

    // Crosshair lines
    ctx.strokeStyle = glow > 0
      ? `rgba(244, 201, 107, ${0.55 + glow * 0.4})`
      : 'rgba(94, 242, 255, 0.48)';
    ctx.lineWidth = 1.25;
    const gap = r * 0.68;
    const ext = r * 1.28;
    ctx.beginPath();
    ctx.moveTo(-ext, 0); ctx.lineTo(-gap, 0);
    ctx.moveTo(gap, 0); ctx.lineTo(ext, 0);
    ctx.moveTo(0, -ext); ctx.lineTo(0, -gap);
    ctx.moveTo(0, gap); ctx.lineTo(0, ext);
    ctx.stroke();

    // Four vernier caliper arcs
    ctx.strokeStyle = glow > 0 ? '#f4c96b' : '#5ef2ff';
    ctx.lineWidth = 2 + glow * 2;
    for (let i = 0; i < 4; i++) {
      const start = i * (Math.PI / 2) + 0.24;
      const end = start + 1.08;
      ctx.beginPath();
      ctx.arc(0, 0, r, start, end);
      ctx.stroke();
    }

    // Center micrometer dot
    ctx.fillStyle = glow > 0 ? '#f4c96b' : '#5ef2ff';
    ctx.beginPath();
    ctx.arc(0, 0, 2.5, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }

  function drawEffects() {
    for (const r of ripples) {
      const a = Math.max(0, r.life / r.maxLife);
      ctx.strokeStyle = r.color;
      ctx.globalAlpha = a * 0.7;
      ctx.lineWidth = 2.5 * a;
      ctx.beginPath();
      ctx.arc(r.x, r.y, r.r, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;

    for (const p of particles) {
      const a = Math.max(0, p.life / p.maxLife);
      ctx.fillStyle = p.color;
      ctx.globalAlpha = a;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;

    for (const c of callouts) {
      const a = Math.max(0, c.life / c.maxLife);
      ctx.save();
      ctx.globalAlpha = a;
      ctx.textAlign = 'center';
      ctx.font = '700 18px Georgia, serif';
      ctx.fillStyle = c.color;
      ctx.fillText(c.text, c.x, c.y);
      ctx.font = '600 11px ui-monospace, Consolas, monospace';
      ctx.fillStyle = 'rgba(238, 243, 255, 0.9)';
      ctx.fillText(c.sub, c.x, c.y + 17);
      ctx.restore();
    }
  }

  function render() {
    ctx.save();
    if (shakeMag > 0.2) {
      ctx.translate(
        (Math.random() * 2 - 1) * shakeMag,
        (Math.random() * 2 - 1) * shakeMag
      );
    }

    ctx.clearRect(-20, -20, width + 40, height + 40);
    drawStars();
    drawObservatoryScene();
    if (mode === 'playing' && currentLevel === 5) {
      drawConvergenceTarget();
    } else if (mode === 'playing' && currentLevel === 4) {
      drawEclipseStormTarget();
    } else if (mode === 'playing' && currentLevel === 3) {
      drawSolarTarget();
    } else if (mode === 'playing' && currentLevel === 2) {
      drawLunarTarget();
    } else {
      drawInstrumentRing();
      drawSunAndMoon();
    }
    drawReticle();
    drawEffects();

    if (flashAlpha > 0.01) {
      ctx.fillStyle = flashColor;
      ctx.globalAlpha = flashAlpha;
      ctx.fillRect(0, 0, width, height);
      ctx.globalAlpha = 1;
    }

    ctx.restore();
  }

  let lastTime = performance.now();
  function loop(now) {
    const dt = Math.min(0.05, Math.max(0, (now - lastTime) / 1000));
    lastTime = now;
    update(dt);
    render();
    requestAnimationFrame(loop);
  }

  // Event listeners
  window.addEventListener('resize', resize);

  canvas.addEventListener('pointermove', (e) => {
    const rect = canvas.getBoundingClientRect();
    reticle.targetX = e.clientX - rect.left;
    reticle.targetY = e.clientY - rect.top;
  });

  canvas.addEventListener('pointerdown', (e) => {
    const rect = canvas.getBoundingClientRect();
    reticle.targetX = e.clientX - rect.left;
    reticle.targetY = e.clientY - rect.top;
    if (mode === 'playing') attemptSnap();
  });

  window.addEventListener('keydown', (e) => {
    if (e.code === 'ArrowLeft' || e.code === 'KeyA') keys.left = true;
    if (e.code === 'ArrowRight' || e.code === 'KeyD') keys.right = true;
    if (e.code === 'ArrowUp' || e.code === 'KeyW') keys.up = true;
    if (e.code === 'ArrowDown' || e.code === 'KeyS') keys.down = true;
    if (e.code === 'Space' || e.code === 'Enter') {
      if (mode === 'playing') {
        e.preventDefault();
        attemptSnap();
      } else if (e.code === 'Enter') {
        startGame();
      }
    }
  });

  window.addEventListener('keyup', (e) => {
    if (e.code === 'ArrowLeft' || e.code === 'KeyA') keys.left = false;
    if (e.code === 'ArrowRight' || e.code === 'KeyD') keys.right = false;
    if (e.code === 'ArrowUp' || e.code === 'KeyW') keys.up = false;
    if (e.code === 'ArrowDown' || e.code === 'KeyS') keys.down = false;
  });

  function closeModals() {
    howOverlay.classList.add('hidden');
    controlsOverlay.classList.add('hidden');
    if (mode === 'title') titleOverlay.classList.remove('hidden');
  }

  function goHome() {
    mode = 'title';
    score = 0;
    combo = 1;
    integrity = 3;
    titleOverlay.classList.remove('hidden');
    howOverlay.classList.add('hidden');
    controlsOverlay.classList.add('hidden');
    gameoverOverlay.classList.add('hidden');
    if (level2Overlay) level2Overlay.classList.add('hidden');
    if (level3Overlay) level3Overlay.classList.add('hidden');
    if (level4Overlay) level4Overlay.classList.add('hidden');
    if (level5Overlay) level5Overlay.classList.add('hidden');
    hud.classList.add('hidden');
    if (homeBtn) homeBtn.classList.add('hidden');
    if (homeBest) homeBest.textContent = String(bestScore);
  }

  function showInGameHomeBtn() {
    if (homeBtn) homeBtn.classList.remove('hidden');
  }

  startBtn.addEventListener('click', () => {
    startGame();
    showInGameHomeBtn();
  });
  restartBtn.addEventListener('click', () => {
    if (currentLevel === 5) startLevel5();
    else if (currentLevel === 4) startLevel4();
    else if (currentLevel === 3) startLevel3();
    else if (currentLevel === 2) startLevel2();
    else startGame();
    showInGameHomeBtn();
  });

  if (homeBtn) homeBtn.addEventListener('click', goHome);
  if (resultHomeBtn) resultHomeBtn.addEventListener('click', goHome);

  levelPills.forEach((pill) => {
    pill.addEventListener('click', () => {
      const lvl = Number(pill.dataset.level || 1);
      score = 0;
      combo = 1;
      integrity = 3;
      if (lvl === 1) {
        startGame();
        showInGameHomeBtn();
      } else if (lvl === 2) {
        startLevel2();
        showInGameHomeBtn();
      } else if (lvl === 3) {
        startLevel3();
        showInGameHomeBtn();
      } else if (lvl === 4) {
        startLevel4();
        showInGameHomeBtn();
      } else if (lvl === 5) {
        titleOverlay.classList.add('hidden');
        level5Overlay.classList.remove('hidden');
        if (homeBtn) homeBtn.classList.add('hidden');
      }
    });
  });
  nextLevelBtn.addEventListener('click', () => {
    if (currentLevel === 1) {
      gameoverOverlay.classList.add('hidden');
      level2Overlay.classList.remove('hidden');
    } else if (currentLevel === 2) {
      gameoverOverlay.classList.add('hidden');
      level3Overlay.classList.remove('hidden');
    } else if (currentLevel === 3) {
      gameoverOverlay.classList.add('hidden');
      level4Overlay.classList.remove('hidden');
    } else {
      gameoverOverlay.classList.add('hidden');
      level5Overlay.classList.remove('hidden');
    }
  });

  startLevel2Btn.addEventListener('click', startLevel2);

  startLevel3Btn.addEventListener('click', startLevel3);

  startLevel4Btn.addEventListener('click', startLevel4);

  startLevel5Btn.addEventListener('click', startLevel5);

  level5HomeBtn.addEventListener('click', () => {
    level5Overlay.classList.add('hidden');
    mode = 'title';
    titleOverlay.classList.remove('hidden');
  });

  level4HomeBtn.addEventListener('click', () => {
    level4Overlay.classList.add('hidden');
    mode = 'title';
    titleOverlay.classList.remove('hidden');
  });

  level3HomeBtn.addEventListener('click', () => {
    level3Overlay.classList.add('hidden');
    mode = 'title';
    titleOverlay.classList.remove('hidden');
  });

  level2HomeBtn.addEventListener('click', () => {
    level2Overlay.classList.add('hidden');
    mode = 'title';
    titleOverlay.classList.remove('hidden');
  });

  howBtn.addEventListener('click', () => {
    titleOverlay.classList.add('hidden');
    howOverlay.classList.remove('hidden');
  });

  controlsBtn.addEventListener('click', () => {
    titleOverlay.classList.add('hidden');
    controlsOverlay.classList.remove('hidden');
  });

  modalCloseButtons.forEach((btn) => {
    btn.addEventListener('click', closeModals);
  });

  window.addEventListener('keydown', (e) => {
    if (e.code === 'Escape') closeModals();
  });

  muteBtn.addEventListener('click', () => {
    muted = !muted;
    muteBtn.textContent = muted ? 'SFX OFF' : 'SFX ON';
  });

  // Boot
  resize();
  hudBest.textContent = String(bestScore);
  if (homeBest) homeBest.textContent = String(bestScore);
  requestAnimationFrame(loop);
})();
