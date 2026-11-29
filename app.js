(() => {
  'use strict';

  const STORAGE_KEY = 'mothers_day_card_v1';

  const DEFAULTS = {
    recipient: 'Для любимой мамы',
    badge: '29 НОЯБРЯ · ДЕНЬ МАТЕРИ',
    headline: 'С Днём Матери!',
    message:
      'Спасибо за бесконечное тепло, заботу и свет, которые согревают каждый день. Пусть в жизни всегда звучат радость, гармония, улыбки и сбываются самые нежные мечты!',
    signature: 'С бесконечной любовью ♥',
    palette: 'rainbow',
    shape: 'heart',
    autoMorph: true,
  };

  const PRESETS = {
    warm: 'Спасибо за бесконечное тепло, заботу и свет, которые согревают каждый день. Пусть в жизни всегда звучат радость, гармония, улыбки и сбываются самые нежные мечты!',
    gentle:
      'Мамочка, пусть каждый твой день переливается яркими красками счастья, нежности и уюта. Крепкого здоровья, душевного тепла и поводов для сияющей улыбки!',
    matrix:
      'Ты — главный источник тепла, любви и бесконечной поддержки в нашей вселенной. Пусть код каждого нового дня складывается только из счастья, здоровья и чудес! ♥ 100%',
    short:
      'С праздником, любимая мама! Пусть в сердце всегда цветёт весна, а рядом будут тепло, забота и счастье! ♥',
  };

  const RAIN_CHARS = '0123456789♥♡✿❀✦✧∞+*#%';
  const SCULPTURE_CHARS = '0123456789♥♡✿✦✧∞+*#';
  const BURST_CHARS = '♥♡✿✦✧∞0123456789*+';
  const SCRAMBLE_CHARS = '0123456789♥✦∞✿*+#%';
  const SHAPE_ORDER = ['heart', 'flower', 'infinity', 'star'];

  const PALETTES = {
    rainbow: {
      accents: ['#ff5ea8', '#ffb86c', '#5eead4', '#7aa2ff', '#d977ff'],
      headlineGrad:
        'linear-gradient(90deg, #ff7eb6 0%, #ffd180 22%, #7af7dc 45%, #88b2ff 68%, #e28cff 86%, #ff7eb6 100%)',
      hueAt: (t, nx, ny, seed) => (t * 44 + nx * 110 + ny * 80 + seed * 360) % 360,
      sat: 94,
      light: 64,
    },
    rose: {
      accents: ['#ff4e9b', '#ff8fb1', '#ffd180', '#f472b6', '#e28cff'],
      headlineGrad:
        'linear-gradient(90deg, #ff6aa9 0%, #ffb3c6 28%, #ffd68a 52%, #e899ff 78%, #ff6aa9 100%)',
      hueAt: (t, nx, ny, seed) => {
        const wave = Math.sin(t * 1.15 + nx * 2.4 + ny * 1.9 + seed * Math.PI * 2);
        return (332 + wave * 46 + 360) % 360;
      },
      sat: 92,
      light: 67,
    },
    cyber: {
      accents: ['#34d399', '#22d3ee', '#818cf8', '#e879f9', '#38bdf8'],
      headlineGrad:
        'linear-gradient(90deg, #4ade80 0%, #22d3ee 28%, #818cf8 56%, #f472b6 82%, #4ade80 100%)',
      hueAt: (t, nx, ny, seed) => {
        const wave = 0.5 + 0.5 * Math.sin(t * 1.3 + nx * 2.7 + ny * 1.8 + seed * Math.PI * 2);
        return 142 + wave * 165;
      },
      sat: 95,
      light: 62,
    },
    aurora: {
      accents: ['#2dd4bf', '#4ade80', '#a78bfa', '#f472b6', '#67e8f9'],
      headlineGrad:
        'linear-gradient(90deg, #5eead4 0%, #86efac 26%, #a78bfa 55%, #f9a8d4 82%, #5eead4 100%)',
      hueAt: (t, nx, ny, seed) => {
        const wave = 0.5 + 0.5 * Math.sin(t * 0.95 + nx * 2.2 - ny * 2.1 + seed * Math.PI * 2);
        return 136 + wave * 192;
      },
      sat: 88,
      light: 66,
    },
  };

  // DOM References
  const rainCanvas = document.getElementById('rainCanvas');
  const particleCanvas = document.getElementById('particleCanvas');
  const rainCtx = rainCanvas.getContext('2d');
  const pCtx = particleCanvas.getContext('2d');

  const greetingCard = document.getElementById('greetingCard');
  const dateBadgeEl = document.getElementById('dateBadge');
  const recipientPillEl = document.getElementById('recipientPill');
  const headlineEl = document.getElementById('headline');
  const messageEl = document.getElementById('message');
  const signatureEl = document.getElementById('signature');
  const hintLabelEl = document.getElementById('hintLabel');

  const controlsDock = document.getElementById('controlsDock');
  const showUiBtn = document.getElementById('showUiBtn');
  const hideUiBtn = document.getElementById('hideUiBtn');
  const autoMorphBtn = document.getElementById('autoMorphBtn');
  const replayBtn = document.getElementById('replayBtn');
  const customizeBtn = document.getElementById('customizeBtn');
  const soundBtn = document.getElementById('soundBtn');

  const shapeButtons = Array.from(document.querySelectorAll('[data-shape]'));
  const swatchButtons = Array.from(document.querySelectorAll('[data-palette]'));

  const customizerBackdrop = document.getElementById('customizerBackdrop');
  const customizerForm = document.getElementById('customizerForm');
  const closeModalBtn = document.getElementById('closeModalBtn');
  const resetTextBtn = document.getElementById('resetTextBtn');
  const presetButtons = Array.from(document.querySelectorAll('[data-preset]'));

  const inputRecipient = document.getElementById('inputRecipient');
  const inputBadge = document.getElementById('inputBadge');
  const inputHeadline = document.getElementById('inputHeadline');
  const inputMessage = document.getElementById('inputMessage');
  const inputSignature = document.getElementById('inputSignature');

  // Application State
  const state = loadState();
  let width = window.innerWidth;
  let height = window.innerHeight;
  let dpr = Math.min(window.devicePixelRatio || 1, 2);

  let currentTime = 0;
  let lastFrameMs = performance.now();
  let lastMorphTime = 0;
  let uiHidden = false;
  let soundEnabled = false;
  let hasClicked = false;

  const pointer = {
    x: -9999,
    y: -9999,
    active: false,
    lastTrailAt: 0,
  };

  let rainCols = [];
  let rainCellW = 18;
  let rainCellH = 20;
  let particles = [];
  let bursts = [];
  let targetCache = {};

  // Soft Web Audio Chime Engine
  const SoundEngine = {
    ctx: null,
    notes: [523.25, 587.33, 659.25, 783.99, 880.0, 1046.5],
    ensure() {
      if (!this.ctx) {
        const AudioCtx = window.AudioContext || window.webkitAudioContext;
        if (AudioCtx) this.ctx = new AudioCtx();
      }
      if (this.ctx && this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => {});
      }
    },
    playChime(count = 2) {
      if (!soundEnabled) return;
      try {
        this.ensure();
        if (!this.ctx) return;
        const now = this.ctx.currentTime;
        for (let i = 0; i < count; i++) {
          const osc = this.ctx.createOscillator();
          const gain = this.ctx.createGain();
          const freq = this.notes[Math.floor(Math.random() * this.notes.length)];
          osc.type = i % 2 === 0 ? 'sine' : 'triangle';
          osc.frequency.setValueAtTime(freq, now + i * 0.06);

          gain.gain.setValueAtTime(0.0001, now + i * 0.06);
          gain.gain.exponentialRampToValueAtTime(0.045, now + i * 0.06 + 0.03);
          gain.gain.exponentialRampToValueAtTime(0.0001, now + i * 0.06 + 0.75);

          osc.connect(gain);
          gain.connect(this.ctx.destination);
          osc.start(now + i * 0.06);
          osc.stop(now + i * 0.06 + 0.8);
        }
      } catch (_) {
        // Ignore audio restrictions silently
      }
    },
  };

  function randomChar(charset) {
    return charset[Math.floor(Math.random() * charset.length)];
  }

  function loadState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        return { ...DEFAULTS, ...parsed };
      }
    } catch (_) {
      // Fallback to defaults if storage unavailable
    }
    return { ...DEFAULTS };
  }

  function saveState() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch (_) {
      // Ignore quota / privacy mode errors
    }
  }

  // Color & Theme Helpers
  function getPalette() {
    return PALETTES[state.palette] || PALETTES.rainbow;
  }

  function applyPalette(paletteKey) {
    if (!PALETTES[paletteKey]) paletteKey = 'rainbow';
    state.palette = paletteKey;
    const pal = PALETTES[paletteKey];
    const rootStyle = document.documentElement.style;
    pal.accents.forEach((hex, idx) => {
      rootStyle.setProperty(`--accent-${idx + 1}`, hex);
    });
    headlineEl.style.backgroundImage = pal.headlineGrad;

    swatchButtons.forEach((btn) => {
      btn.classList.toggle('is-active', btn.dataset.palette === paletteKey);
    });
    saveState();
  }

  // Matrix Scramble-Decode Text Effect
  const activeScrambles = new WeakMap();

  function scrambleText(el, finalText, durationMs = 1100) {
    const prevId = activeScrambles.get(el);
    if (prevId) cancelAnimationFrame(prevId);

    const chars = Array.from(finalText);
    const start = performance.now();

    function tick(now) {
      const elapsed = now - start;
      const progress = Math.min(1, elapsed / durationMs);
      const lockedCount = Math.floor(progress * chars.length);

      let out = '';
      for (let i = 0; i < chars.length; i++) {
        const ch = chars[i];
        if (ch === ' ' || ch === '\n') {
          out += ch;
        } else if (i < lockedCount) {
          out += ch;
        } else {
          out += randomChar(SCRAMBLE_CHARS);
        }
      }
      el.textContent = out;

      if (progress < 1) {
        activeScrambles.set(el, requestAnimationFrame(tick));
      } else {
        el.textContent = finalText;
        activeScrambles.delete(el);
      }
    }

    activeScrambles.set(el, requestAnimationFrame(tick));
  }

  function renderTextContent(animate = true) {
    dateBadgeEl.textContent = state.badge || DEFAULTS.badge;
    const rec = (state.recipient || '').trim();
    recipientPillEl.textContent = rec;
    recipientPillEl.classList.toggle('is-empty', rec.length === 0);
    signatureEl.textContent = state.signature || '';

    if (animate) {
      scrambleText(headlineEl, state.headline, 1150);
      scrambleText(messageEl, state.message, 1350);
    } else {
      headlineEl.textContent = state.headline;
      messageEl.textContent = state.message;
    }
  }

  // Parametric Target Shape Generators (normalized around -1..1)
  function buildShapeTargets(shapeName, count) {
    const pts = new Array(count);

    if (shapeName === 'heart') {
      const outlineCount = Math.floor(count * 0.46);
      const fillCount = Math.floor(count * 0.9);
      const goldenAngle = Math.PI * (3 - Math.sqrt(5));

      for (let i = 0; i < count; i++) {
        let t;
        let rScale = 1;
        let role = 'fill';

        if (i < outlineCount) {
          t = (i / outlineCount) * Math.PI * 2;
          rScale = 0.96 + (Math.random() - 0.5) * 0.07;
          role = 'outline';
        } else if (i < fillCount) {
          const idx = i - outlineCount;
          const totalFill = fillCount - outlineCount;
          t = idx * goldenAngle;
          rScale = 0.16 + 0.78 * Math.sqrt((idx + 0.5) / totalFill);
          role = 'fill';
        } else {
          t = Math.random() * Math.PI * 2;
          rScale = 1.12 + Math.random() * 0.3;
          role = 'halo';
        }

        const sx = 16 * Math.pow(Math.sin(t), 3);
        const sy = -(
          13 * Math.cos(t) -
          5 * Math.cos(2 * t) -
          2 * Math.cos(3 * t) -
          Math.cos(4 * t)
        );
        pts[i] = {
          x: (sx / 17) * rScale,
          y: ((sy - 1.5) / 17) * rScale,
          role,
          phase: t,
          rScale,
        };
      }
      return pts;
    }

    if (shapeName === 'flower') {
      const coreEnd = Math.floor(count * 0.24);
      const outerEnd = Math.floor(count * 0.88);
      const goldenAngle = Math.PI * (3 - Math.sqrt(5));

      for (let i = 0; i < count; i++) {
        if (i < coreEnd) {
          const frac = (i + 0.5) / coreEnd;
          const r = 0.25 * Math.sqrt(frac);
          const theta = i * goldenAngle;
          pts[i] = {
            x: Math.cos(theta) * r,
            y: Math.sin(theta) * r,
            role: 'core',
            phase: theta,
            rScale: r,
          };
        } else if (i < outerEnd) {
          const idx = i - coreEnd;
          const total = outerEnd - coreEnd;
          const layer = idx % 2;
          const theta = (idx / total) * Math.PI * 2 * 3;
          const petalWave =
            layer === 0
              ? 0.3 + 0.72 * Math.pow(Math.abs(Math.sin(3 * theta)), 0.72)
              : 0.24 + 0.5 * Math.pow(Math.abs(Math.cos(3 * theta)), 0.85);
          const fill = 0.55 + 0.45 * Math.sqrt(Math.random());
          const r = petalWave * fill;
          pts[i] = {
            x: Math.cos(theta) * r,
            y: Math.sin(theta) * r,
            role: layer === 0 ? 'outline' : 'fill',
            phase: theta,
            rScale: r,
          };
        } else {
          const theta = Math.random() * Math.PI * 2;
          const r = 1.06 + Math.random() * 0.32;
          pts[i] = {
            x: Math.cos(theta) * r,
            y: Math.sin(theta) * r,
            role: 'halo',
            phase: theta,
            rScale: r,
          };
        }
      }
      return pts;
    }

    if (shapeName === 'infinity') {
      const ribbonEnd = Math.floor(count * 0.82);
      const heartCenterEnd = Math.floor(count * 0.93);
      for (let i = 0; i < count; i++) {
        if (i < ribbonEnd) {
          const t = (i / ribbonEnd) * Math.PI * 2;
          const denom = 1 + Math.sin(t) * Math.sin(t);
          const bx = Math.cos(t) / denom;
          const by = (Math.sin(t) * Math.cos(t)) / denom;
          const jitter = (Math.random() - 0.5) * 0.13;
          pts[i] = {
            x: bx * 1.18 + jitter,
            y: by * 1.45 + (Math.random() - 0.5) * 0.11,
            role: i % 3 === 0 ? 'outline' : 'fill',
            phase: t,
            rScale: 1,
          };
        } else if (i < heartCenterEnd) {
          const t = ((i - ribbonEnd) / (heartCenterEnd - ribbonEnd)) * Math.PI * 2;
          const sx = 16 * Math.pow(Math.sin(t), 3);
          const sy = -(13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t));
          pts[i] = {
            x: (sx / 17) * 0.24,
            y: (sy / 17) * 0.24,
            role: 'core',
            phase: t,
            rScale: 0.24,
          };
        } else {
          const theta = Math.random() * Math.PI * 2;
          const r = 1.08 + Math.random() * 0.28;
          pts[i] = {
            x: Math.cos(theta) * r * 1.15,
            y: Math.sin(theta) * r * 0.72,
            role: 'halo',
            phase: theta,
            rScale: r,
          };
        }
      }
      return pts;
    }

    // 'star' — radiant 5-pointed starburst + spiral halo
    const rayEnd = Math.floor(count * 0.68);
    for (let i = 0; i < count; i++) {
      if (i < rayEnd) {
        const arm = i % 5;
        const frac = (i / rayEnd) * 0.95 + 0.05;
        const baseAngle = (arm * Math.PI * 2) / 5 - Math.PI / 2;
        const spiralTwist = frac * 0.42;
        const angle = baseAngle + spiralTwist + (Math.random() - 0.5) * (0.28 * (1 - frac * 0.5));
        const r = 0.08 + frac * 0.98;
        pts[i] = {
          x: Math.cos(angle) * r,
          y: Math.sin(angle) * r,
          role: frac > 0.7 ? 'outline' : 'fill',
          phase: angle,
          rScale: r,
        };
      } else {
        const theta = (i / (count - rayEnd)) * Math.PI * 2 * 2;
        const r = 0.45 + 0.75 * Math.random();
        pts[i] = {
          x: Math.cos(theta) * r,
          y: Math.sin(theta) * r,
          role: 'halo',
          phase: theta,
          rScale: r,
        };
      }
    }
    return pts;
  }

  function initRain() {
    rainCellW = width < 640 ? 15 : 18;
    rainCellH = width < 640 ? 17 : 20;
    const cols = Math.ceil(width / rainCellW);
    const maxRows = Math.ceil(height / rainCellH) + 4;
    rainCols = [];

    for (let i = 0; i < cols; i++) {
      const startY = Math.random() * maxRows - 10;
      rainCols.push({
        y: startY,
        lastRow: Math.floor(startY) - 1,
        speed: 4.5 + Math.random() * 8.5,
        seed: Math.random(),
        sizeScale: 0.86 + Math.random() * 0.28,
      });
    }
  }

  function initParticles() {
    const desiredCount = Math.min(760, Math.max(380, Math.floor((width * height) / 1600)));
    targetCache = {};
    SHAPE_ORDER.forEach((shape) => {
      targetCache[shape] = buildShapeTargets(shape, desiredCount);
    });

    const initialTargets = targetCache[state.shape] || targetCache.heart;
    const oldParticles = particles;
    particles = new Array(desiredCount);

    for (let i = 0; i < desiredCount; i++) {
      const prev = oldParticles[i];
      const angle = Math.random() * Math.PI * 2;
      const spread = 120 + Math.random() * 220;
      particles[i] = {
        x: prev ? prev.x : width * 0.5 + Math.cos(angle) * spread,
        y: prev ? prev.y : height * 0.35 + Math.sin(angle) * spread,
        vx: prev ? prev.vx : (Math.random() - 0.5) * 40,
        vy: prev ? prev.vy : (Math.random() - 0.5) * 40,
        char: prev ? prev.char : randomChar(SCULPTURE_CHARS),
        nextSwapAt: Math.random() * 1.4,
        seed: Math.random(),
        baseSize: width < 640 ? 10 + Math.random() * 5 : 11 + Math.random() * 7,
        target: initialTargets[i],
      };
    }
  }

  function setShape(shapeName, fromUser = false) {
    if (!SHAPE_ORDER.includes(shapeName)) shapeName = 'heart';
    state.shape = shapeName;
    lastMorphTime = currentTime;

    if (!targetCache[shapeName]) {
      targetCache[shapeName] = buildShapeTargets(shapeName, particles.length);
    }
    const targets = targetCache[shapeName];
    for (let i = 0; i < particles.length; i++) {
      particles[i].target = targets[i];
      // Small outward impulse on morph for fluid swirl
      const impulseAngle = Math.random() * Math.PI * 2;
      particles[i].vx += Math.cos(impulseAngle) * 55;
      particles[i].vy += Math.sin(impulseAngle) * 55;
    }

    shapeButtons.forEach((btn) => {
      btn.classList.toggle('is-active', btn.dataset.shape === shapeName);
    });
    saveState();

    if (fromUser) {
      SoundEngine.playChime(2);
    }
  }

  function spawnBurst(x, y, count = 48) {
    for (let i = 0; i < count; i++) {
      const angle = (i / count) * Math.PI * 2 + (Math.random() - 0.5) * 0.35;
      const speed = 75 + Math.random() * 240;
      bursts.push({
        x,
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 25,
        life: 0,
        maxLife: 0.75 + Math.random() * 0.75,
        char: randomChar(BURST_CHARS),
        size: 12 + Math.random() * 11,
        seed: Math.random(),
      });
    }
  }

  function resizeCanvases() {
    width = window.innerWidth;
    height = window.innerHeight;
    dpr = Math.min(window.devicePixelRatio || 1, 2);

    [rainCanvas, particleCanvas].forEach((canvas) => {
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
    });

    rainCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
    pCtx.setTransform(dpr, 0, 0, dpr, 0, 0);

    initRain();
    initParticles();
  }

  // Compute safe sculpture anchor directly above the greeting card
  function getSculptureBounds() {
    const cardRect = greetingCard.getBoundingClientRect();
    const availTop = cardRect.top - 12;

    if (availTop >= 145) {
      const anchorX = width * 0.5;
      const anchorY = Math.max(76, availTop * 0.51);
      const scale = Math.min(width * 0.34, availTop * 0.42, 230);
      return { anchorX, anchorY, scale };
    }

    return {
      anchorX: width * 0.5,
      anchorY: height * 0.38,
      scale: Math.min(width, height) * 0.25,
    };
  }

  function renderRain(dt) {
    const pal = getPalette();
    const maxRows = Math.ceil(height / rainCellH) + 4;

    // Fade existing trails cleanly to zero alpha (prevents ghosting)
    rainCtx.globalCompositeOperation = 'destination-out';
    rainCtx.fillStyle = `rgba(0, 0, 0, ${Math.min(0.18, Math.max(0.04, dt * 4.2))})`;
    rainCtx.fillRect(0, 0, width, height);

    rainCtx.globalCompositeOperation = 'source-over';
    rainCtx.textAlign = 'center';
    rainCtx.textBaseline = 'middle';

    const baseFontSize = width < 640 ? 13 : 15;
    rainCtx.font = `600 ${baseFontSize}px "JetBrains Mono", Consolas, monospace`;

    for (let i = 0; i < rainCols.length; i++) {
      const col = rainCols[i];
      col.y += col.speed * dt;
      const currRow = Math.floor(col.y);

      const x = i * rainCellW + rainCellW * 0.5;
      const nx = x / Math.max(1, width);

      // Step through crossed integer rows cleanly regardless of refresh rate
      const stepStart = Math.max(currRow - 3, col.lastRow + 1);
      for (let r = stepStart; r <= currRow; r++) {
        if (r >= 0 && r <= maxRows) {
          const py = r * rainCellH;
          const ny = py / Math.max(1, height);
          const hue = pal.hueAt(currentTime, nx, ny, col.seed);

          // Luminous head glyph
          rainCtx.fillStyle = `hsla(${hue.toFixed(0)}, ${pal.sat}%, 88%, 0.92)`;
          rainCtx.fillText(randomChar(RAIN_CHARS), x, py);

          // Colored trail glyph directly above head
          if (r > 0) {
            rainCtx.fillStyle = `hsla(${hue.toFixed(0)}, ${pal.sat}%, ${pal.light}%, 0.78)`;
            rainCtx.fillText(randomChar(RAIN_CHARS), x, (r - 1) * rainCellH);
          }
        }
      }
      col.lastRow = currRow;

      // Occasional live twinkle in mid-stream
      if (Math.random() < 0.045) {
        const randRow = Math.max(0, currRow - 2 - Math.floor(Math.random() * 14));
        const py = randRow * rainCellH;
        if (py >= 0 && py < height) {
          const hue = pal.hueAt(currentTime, nx, py / height, col.seed);
          rainCtx.fillStyle = `hsla(${hue.toFixed(0)}, ${pal.sat}%, 72%, 0.55)`;
          rainCtx.fillText(randomChar(RAIN_CHARS), x, py);
        }
      }

      if (col.y > maxRows + 6) {
        col.y = -4 - Math.random() * 16;
        col.lastRow = Math.floor(col.y) - 1;
        col.speed = 4.5 + Math.random() * 8.5;
        col.seed = Math.random();
      }
    }
  }

  function renderParticles(dt) {
    const pal = getPalette();
    const { anchorX, anchorY, scale } = getSculptureBounds();

    pCtx.clearRect(0, 0, width, height);

    // Subtle atmospheric radial aura behind the symbol sculpture
    const auraHue1 = pal.hueAt(currentTime, 0.5, 0.35, 0.1);
    const auraHue2 = pal.hueAt(currentTime + 1.2, 0.6, 0.4, 0.5);
    const auraGrad = pCtx.createRadialGradient(
      anchorX,
      anchorY,
      scale * 0.08,
      anchorX,
      anchorY,
      scale * 1.48
    );
    auraGrad.addColorStop(0, `hsla(${auraHue1.toFixed(0)}, 90%, 60%, 0.16)`);
    auraGrad.addColorStop(0.55, `hsla(${auraHue2.toFixed(0)}, 85%, 52%, 0.07)`);
    auraGrad.addColorStop(1, 'hsla(0, 0%, 0%, 0)');
    pCtx.fillStyle = auraGrad;
    pCtx.fillRect(
      anchorX - scale * 1.6,
      anchorY - scale * 1.6,
      scale * 3.2,
      scale * 3.2
    );

    // Shape-specific gentle organic motion
    const beatRaw = Math.sin(currentTime * 2.35);
    const beatSecondary = Math.sin(currentTime * 2.35 - 0.55);
    const heartBeat =
      state.shape === 'heart'
        ? 1 + 0.052 * Math.pow(Math.max(0, beatRaw), 4) + 0.028 * Math.pow(Math.max(0, beatSecondary), 6)
        : 1 + 0.025 * Math.sin(currentTime * 1.8);

    const rotAngle =
      state.shape === 'flower'
        ? currentTime * 0.16
        : state.shape === 'star'
          ? currentTime * 0.22
          : 0;
    const cosR = Math.cos(rotAngle);
    const sinR = Math.sin(rotAngle);

    pCtx.globalCompositeOperation = 'lighter';
    pCtx.textAlign = 'center';
    pCtx.textBaseline = 'middle';

    const repulseRadius = 115;
    const repulseRadiusSq = repulseRadius * repulseRadius;

    for (let i = 0; i < particles.length; i++) {
      const p = particles[i];
      const tgt = p.target;

      // Rotate or pulse target dynamically
      let rx = tgt.x;
      let ry = tgt.y;

      if (state.shape === 'infinity' && tgt.role !== 'core' && tgt.role !== 'halo') {
        const flowT = tgt.phase + currentTime * 0.55;
        const denom = 1 + Math.sin(flowT) * Math.sin(flowT);
        rx = (Math.cos(flowT) / denom) * 1.18;
        ry = ((Math.sin(flowT) * Math.cos(flowT)) / denom) * 1.45;
      } else if (rotAngle !== 0) {
        const tx = rx * cosR - ry * sinR;
        const ty = rx * sinR + ry * cosR;
        rx = tx;
        ry = ty;
      }

      const driftX = Math.sin(currentTime * 1.7 + p.seed * 18) * 3.5;
      const driftY = Math.cos(currentTime * 1.5 + p.seed * 24) * 3.5;

      const destX = anchorX + rx * scale * heartBeat + driftX;
      const destY = anchorY + ry * scale * heartBeat + driftY;

      // Smooth spring attraction
      const spring = tgt.role === 'halo' ? 3.2 : 6.4;
      p.vx += (destX - p.x) * spring * dt;
      p.vy += (destY - p.y) * spring * dt;

      // Pointer repulsion wave
      let boostLight = 0;
      if (pointer.active) {
        const dx = p.x - pointer.x;
        const dy = p.y - pointer.y;
        const distSq = dx * dx + dy * dy;
        if (distSq < repulseRadiusSq && distSq > 0.01) {
          const dist = Math.sqrt(distSq);
          const force = (1 - dist / repulseRadius) * 680;
          const nx = dx / dist;
          const ny = dy / dist;
          // Radial push + subtle swirl
          p.vx += (nx * force - ny * force * 0.45) * dt;
          p.vy += (ny * force + nx * force * 0.45) * dt;
          boostLight = (1 - dist / repulseRadius) * 24;
        }
      }

      // Damping
      const damping = Math.exp(-5.4 * dt);
      p.vx *= damping;
      p.vy *= damping;

      p.x += p.vx * dt;
      p.y += p.vy * dt;

      // Periodic character mutation
      if (currentTime >= p.nextSwapAt) {
        p.char = randomChar(SCULPTURE_CHARS);
        p.nextSwapAt = currentTime + 0.35 + Math.random() * 1.35;
      }

      const nxNorm = p.x / Math.max(1, width);
      const nyNorm = p.y / Math.max(1, height);
      const hue = pal.hueAt(currentTime, nxNorm, nyNorm, p.seed * 0.35);

      const shimmer = 0.55 + 0.45 * Math.sin(currentTime * 3.4 + p.seed * 20);
      const alpha =
        tgt.role === 'halo'
          ? 0.38 + shimmer * 0.36
          : tgt.role === 'outline'
            ? 0.72 + shimmer * 0.28
            : 0.52 + shimmer * 0.36;

      const light = Math.min(92, pal.light + (tgt.role === 'outline' ? 10 : 0) + boostLight);
      const fontSize = Math.round(p.baseSize * (tgt.role === 'outline' ? 1.08 : 0.94));

      pCtx.font = `700 ${fontSize}px "JetBrains Mono", Consolas, monospace`;
      pCtx.fillStyle = `hsla(${hue.toFixed(0)}, ${pal.sat}%, ${light.toFixed(0)}%, ${alpha.toFixed(2)})`;
      pCtx.fillText(p.char, p.x, p.y);
    }

    // Update & render interactive firework / trail bursts
    for (let i = bursts.length - 1; i >= 0; i--) {
      const b = bursts[i];
      b.life += dt;
      if (b.life >= b.maxLife) {
        bursts.splice(i, 1);
        continue;
      }
      b.vy += 120 * dt;
      b.vx *= Math.exp(-1.6 * dt);
      b.vy *= Math.exp(-1.6 * dt);
      b.x += b.vx * dt;
      b.y += b.vy * dt;

      const tNorm = b.life / b.maxLife;
      const alpha = (1 - tNorm) * (1 - tNorm);
      const hue = pal.hueAt(currentTime + b.seed * 2, b.x / width, b.y / height, b.seed);
      const size = Math.max(9, Math.round(b.size * (1 - tNorm * 0.35)));

      pCtx.font = `700 ${size}px "JetBrains Mono", Consolas, monospace`;
      pCtx.fillStyle = `hsla(${hue.toFixed(0)}, 98%, 76%, ${alpha.toFixed(2)})`;
      pCtx.fillText(b.char, b.x, b.y);
    }

    pCtx.globalCompositeOperation = 'source-over';
  }

  function frame(now) {
    const dt = Math.min(0.05, Math.max(0.001, (now - lastFrameMs) / 1000));
    lastFrameMs = now;
    currentTime += dt;

    if (state.autoMorph && currentTime - lastMorphTime >= 9.5) {
      const nextIdx = (SHAPE_ORDER.indexOf(state.shape) + 1) % SHAPE_ORDER.length;
      setShape(SHAPE_ORDER[nextIdx], false);
    }

    renderRain(dt);
    renderParticles(dt);

    requestAnimationFrame(frame);
  }

  // Event Listeners & Controls
  shapeButtons.forEach((btn) => {
    btn.addEventListener('click', () => {
      setShape(btn.dataset.shape, true);
    });
  });

  autoMorphBtn.addEventListener('click', () => {
    state.autoMorph = !state.autoMorph;
    autoMorphBtn.classList.toggle('is-active', state.autoMorph);
    lastMorphTime = currentTime;
    saveState();
  });

  swatchButtons.forEach((btn) => {
    btn.addEventListener('click', () => {
      applyPalette(btn.dataset.palette);
      SoundEngine.playChime(2);
    });
  });

  replayBtn.addEventListener('click', () => {
    renderTextContent(true);
    const { anchorX, anchorY } = getSculptureBounds();
    spawnBurst(anchorX, anchorY, 56);
    SoundEngine.playChime(3);
  });

  soundBtn.addEventListener('click', () => {
    soundEnabled = !soundEnabled;
    soundBtn.classList.toggle('is-active', soundEnabled);
    soundBtn.textContent = soundEnabled ? '♪ Звук вкл' : '♪ Звук';
    if (soundEnabled) {
      SoundEngine.playChime(3);
    }
  });

  function setUiHidden(hidden) {
    uiHidden = hidden;
    controlsDock.classList.toggle('is-hidden', hidden);
    showUiBtn.classList.toggle('is-hidden', !hidden);
  }

  hideUiBtn.addEventListener('click', () => setUiHidden(true));
  showUiBtn.addEventListener('click', () => setUiHidden(false));

  // Pointer interactions on background/canvas
  particleCanvas.addEventListener('pointermove', (e) => {
    pointer.x = e.clientX;
    pointer.y = e.clientY;
    pointer.active = true;

    if (currentTime - pointer.lastTrailAt > 0.045) {
      pointer.lastTrailAt = currentTime;
      bursts.push({
        x: e.clientX + (Math.random() - 0.5) * 14,
        y: e.clientY + (Math.random() - 0.5) * 14,
        vx: (Math.random() - 0.5) * 38,
        vy: -20 - Math.random() * 35,
        life: 0,
        maxLife: 0.65,
        char: randomChar(BURST_CHARS),
        size: 12 + Math.random() * 5,
        seed: Math.random(),
      });
    }
  });

  particleCanvas.addEventListener('pointerleave', () => {
    pointer.active = false;
  });

  particleCanvas.addEventListener('pointerdown', (e) => {
    pointer.x = e.clientX;
    pointer.y = e.clientY;
    pointer.active = true;
    spawnBurst(e.clientX, e.clientY, 54);
    SoundEngine.playChime(3);

    if (!hasClicked) {
      hasClicked = true;
      hintLabelEl.classList.add('is-faded');
    }
  });

  // Modal Controls
  function openModal() {
    inputRecipient.value = state.recipient;
    inputBadge.value = state.badge;
    inputHeadline.value = state.headline;
    inputMessage.value = state.message;
    inputSignature.value = state.signature;
    customizerBackdrop.classList.remove('is-hidden');
    inputHeadline.focus();
  }

  function closeModal() {
    customizerBackdrop.classList.add('is-hidden');
  }

  customizeBtn.addEventListener('click', openModal);
  closeModalBtn.addEventListener('click', closeModal);
  customizerBackdrop.addEventListener('click', (e) => {
    if (e.target === customizerBackdrop) closeModal();
  });

  presetButtons.forEach((btn) => {
    btn.addEventListener('click', () => {
      const text = PRESETS[btn.dataset.preset];
      if (text) inputMessage.value = text;
    });
  });

  resetTextBtn.addEventListener('click', () => {
    inputRecipient.value = DEFAULTS.recipient;
    inputBadge.value = DEFAULTS.badge;
    inputHeadline.value = DEFAULTS.headline;
    inputMessage.value = DEFAULTS.message;
    inputSignature.value = DEFAULTS.signature;
  });

  customizerForm.addEventListener('submit', (e) => {
    e.preventDefault();
    state.recipient = inputRecipient.value.trim();
    state.badge = inputBadge.value.trim() || DEFAULTS.badge;
    state.headline = inputHeadline.value.trim() || DEFAULTS.headline;
    state.message = inputMessage.value.trim() || DEFAULTS.message;
    state.signature = inputSignature.value.trim();
    saveState();
    closeModal();
    renderTextContent(true);
    const { anchorX, anchorY } = getSculptureBounds();
    spawnBurst(anchorX, anchorY, 64);
    SoundEngine.playChime(3);
  });

  window.addEventListener('keydown', (e) => {
    const tag = document.activeElement && document.activeElement.tagName;
    if (e.key === 'Escape' && !customizerBackdrop.classList.contains('is-hidden')) {
      closeModal();
      return;
    }
    if (tag === 'INPUT' || tag === 'TEXTAREA') return;
    if (e.key.toLowerCase() === 'h' || e.key.toLowerCase() === 'р') {
      setUiHidden(!uiHidden);
    }
  });

  window.addEventListener('resize', resizeCanvases);

  // Initialize Everything
  autoMorphBtn.classList.toggle('is-active', state.autoMorph);
  applyPalette(state.palette);
  resizeCanvases();
  setShape(state.shape, false);
  renderTextContent(true);
  requestAnimationFrame((t) => {
    lastFrameMs = t;
    frame(t);
  });
})();
