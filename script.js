// @ts-check

/**
 * Experiencia Interactiva de Cumpleaños
 * Maneja: confeti en canvas, estrellas/corazones flotantes, música box (Web Audio API),
 * animaciones al hacer scroll, carta personalizable, galería interactiva y reloj de celebración.
 */

const STORAGE_KEY_LETTER = 'birthday_experience_letter_v1';
const STORAGE_KEY_PORTRAIT = 'birthday_experience_portrait_v1';
const STORAGE_KEY_MYSTERY = 'birthday_experience_mystery_letters_v1';

const DEFAULT_LETTER = {
  salutation: 'Querida persona especial,',
  author: 'Quien celebra tu alegría hoy',
  paragraphs: [
    'Hay días en el calendario que brillan con una luz distinta, y hoy es uno de ellos. Celebrar tu cumpleaños es agradecer por tu sonrisa, por la calidez con la que iluminas cada conversación y por todos los pequeños instantes que vuelves extraordinarios sin siquiera intentarlo.',
    'Deseo que este nuevo año de vida llegue colmado de mañanas tranquilas, proyectos que te hagan latir el corazón con entusiasmo, abrazos sinceros y motivos infinitos para reír hasta que duela la cara.',
    'Que nunca te falte la curiosidad para descubrir nuevos caminos ni la certeza de lo mucho que vales para quienes tenemos la fortuna de caminar cerca de ti. ¡Brindemos por ti hoy y siempre!'
  ]
};

/**
 * CONFIGURACIÓN EDITABLE DE LAS DOS CARTAS MISTERIOSAS
 * Puedes editar aquí directamente (o desde el botón "Personalizar cartas y respuestas" en la página):
 * - message: contenido de la carta
 * - author: nombre real de quien escribió la carta (se revela al acertar)
 * - options: posibles respuestas para la adivinanza
 * - correctIndex: índice (0, 1, 2...) de la opción correcta dentro de "options"
 * - finalMessage: mensaje final de cumpleaños tras resolver las dos cartas
 */
const DEFAULT_MYSTERY_CONFIG = {
  letters: [
    {
      label: 'Carta I · ✦',
      message:
        '[Texto de ejemplo editable — Carta 1]\n\nEscribe aquí el primer mensaje personalizado de cumpleaños. Puedes sumar algún recuerdo compartido o una pista sutil para que adivine quién lo escribió.',
      author: '[Nombre editable — Autor/a 1]',
      options: [
        '[Nombre editable — Autor/a 1]',
        '[Opción editable B]'
      ],
      correctIndex: 0
    },
    {
      label: 'Carta II · ☾',
      message:
        '[Texto de ejemplo editable — Carta 2]\n\nEscribe aquí el segundo mensaje misterioso. Cada carta puede tener un tono distinto, una anécdota especial o un deseo para este nuevo año.',
      author: '[Nombre editable — Autor/a 2]',
      options: [
        '[Opción editable A]',
        '[Nombre editable — Autor/a 2]'
      ],
      correctIndex: 1
    }
  ],
  finalMessage:
    'Y si algo quiero que te lleves de este día, es que nunca te falten motivos para sonreír, personas que te quieran y momentos que se conviertan en recuerdos inolvidables.'
};

const prefersReducedMotion = () =>
  window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/* ==========================================================================
   1. Motor de Confeti en Canvas + Estrellas y Corazones Flotantes
   ========================================================================== */
const ConfettiEngine = (() => {
  const canvas = /** @type {HTMLCanvasElement | null} */ (
    document.getElementById('confetti-canvas')
  );
  const ctx = canvas ? canvas.getContext('2d') : null;

  /** @type {Array<{x:number,y:number,vx:number,vy:number,size:number,color:string,rotation:number,vRot:number,shape:'rect'|'star'|'ribbon'|'dust',alpha:number,life:number,maxLife:number}>} */
  let particles = [];
  let animationFrameId = 0;

  const COLORS = ['#D6B879', '#F2DCA9', '#FFF2D9', '#E9DCC8', '#C5AC91', '#987B64'];

  function resize() {
    if (!canvas || !ctx) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.floor(window.innerWidth * dpr);
    canvas.height = Math.floor(window.innerHeight * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  /**
   * @param {CanvasRenderingContext2D} context
   * @param {number} cx
   * @param {number} cy
   * @param {number} outerR
   */
  function drawStar(context, cx, cy, outerR) {
    const innerR = outerR * 0.45;
    context.beginPath();
    for (let i = 0; i < 8; i++) {
      const r = i % 2 === 0 ? outerR : innerR;
      const angle = (i * Math.PI) / 4;
      const x = cx + Math.cos(angle) * r;
      const y = cy + Math.sin(angle) * r;
      if (i === 0) context.moveTo(x, y);
      else context.lineTo(x, y);
    }
    context.closePath();
    context.fill();
  }

  function step() {
    if (!ctx || !canvas) return;
    ctx.clearRect(0, 0, window.innerWidth, window.innerHeight);

    for (let i = particles.length - 1; i >= 0; i--) {
      const p = particles[i];
      p.life += 1;
      p.x += p.vx;
      p.y += p.vy;
      p.vy += 0.14;
      p.vx *= 0.992;
      p.rotation += p.vRot;

      const fadeProgress = p.life / p.maxLife;
      p.alpha = fadeProgress > 0.72 ? Math.max(0, 1 - (fadeProgress - 0.72) / 0.28) : 1;

      if (p.life >= p.maxLife || p.y > window.innerHeight + 40) {
        particles.splice(i, 1);
        continue;
      }

      ctx.save();
      ctx.globalAlpha = p.alpha;
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rotation);
      ctx.fillStyle = p.color;

      if (p.shape === 'star' || p.shape === 'dust') {
        ctx.shadowColor = 'rgba(242, 220, 169, 0.75)';
        ctx.shadowBlur = p.shape === 'dust' ? 10 : 8;
      }

      if (p.shape === 'star') {
        drawStar(ctx, 0, 0, p.size * 0.78);
      } else if (p.shape === 'dust') {
        ctx.beginPath();
        ctx.arc(0, 0, p.size * 0.32, 0, Math.PI * 2);
        ctx.fill();
      } else if (p.shape === 'ribbon') {
        ctx.fillRect(-p.size * 0.9, -p.size * 0.22, p.size * 1.8, p.size * 0.44);
      } else {
        ctx.fillRect(-p.size * 0.5, -p.size * 0.35, p.size, p.size * 0.7);
      }
      ctx.restore();
    }

    if (particles.length > 0) {
      animationFrameId = window.requestAnimationFrame(step);
    } else {
      animationFrameId = 0;
    }
  }

  /**
   * @param {{ count?: number, originX?: number, originY?: number, velocity?: number }} [opts]
   */
  function burst(opts = {}) {
    if (prefersReducedMotion() || !canvas || !ctx) return;

    const count = opts.count ?? 95;
    const originX = opts.originX ?? window.innerWidth * 0.5;
    const originY = opts.originY ?? window.innerHeight * 0.38;
    const velocity = opts.velocity ?? 11;
    /** @type {Array<'rect'|'star'|'ribbon'|'dust'>} */
    const shapes = ['star', 'dust', 'ribbon', 'rect', 'dust'];

    for (let i = 0; i < count; i++) {
      const angle = -Math.PI / 2 + (Math.random() - 0.5) * Math.PI * 1.35;
      const speed = velocity * (0.45 + Math.random() * 0.85);
      particles.push({
        x: originX + (Math.random() - 0.5) * 60,
        y: originY + (Math.random() - 0.5) * 30,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - Math.random() * 2,
        size: 6 + Math.random() * 7,
        color: COLORS[Math.floor(Math.random() * COLORS.length)],
        rotation: Math.random() * Math.PI * 2,
        vRot: (Math.random() - 0.5) * 0.22,
        shape: shapes[Math.floor(Math.random() * shapes.length)],
        alpha: 1,
        life: 0,
        maxLife: 130 + Math.floor(Math.random() * 70)
      });
    }

    if (!animationFrameId) {
      animationFrameId = window.requestAnimationFrame(step);
    }
  }

  resize();
  window.addEventListener('resize', resize);

  return { burst };
})();

/**
 * Crea estrellas brillantes, lunas sutiles y polvo mágico dorado en el fondo.
 */
function initAmbientParticles() {
  const layer = document.getElementById('ambient-layer');
  if (!layer || prefersReducedMotion()) return;

  const starSvg = `<svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor"><path d="M12 2l2.3 6.2L20.5 10l-6.2 2.2L12 18.5l-2.3-6.3L3.5 10l6.2-1.8L12 2z"/></svg>`;
  const moonSvg = `<svg width="13" height="13" viewBox="0 0 24 24" fill="currentColor"><path d="M14.5 3.5a8.5 8.5 0 1 0 6 14.5 6.8 6.8 0 0 1-6-14.5z"/></svg>`;

  const colors = ['#F2DCA9', '#D6B879', '#FFF2D9', '#E9DCC8'];

  // Estrellas y lunas flotantes
  for (let i = 0; i < 20; i++) {
    const el = document.createElement('span');
    el.className = 'ambient-particle';
    el.innerHTML = i % 5 === 0 ? moonSvg : starSvg;
    el.style.left = `${3 + Math.random() * 94}%`;
    el.style.top = `${8 + Math.random() * 86}%`;
    el.style.color = colors[i % colors.length];
    el.style.setProperty('--duration', `${14 + Math.random() * 14}s`);
    el.style.setProperty('--max-opacity', `${0.34 + Math.random() * 0.42}`);
    el.style.setProperty('--drift-x', `${(Math.random() - 0.5) * 56}px`);
    el.style.setProperty('--spin', `${(Math.random() - 0.5) * 48}deg`);
    el.style.animationDelay = `${-Math.random() * 16}s`;
    layer.appendChild(el);
  }

  // Motas de polvo mágico dorado luminoso
  for (let i = 0; i < 34; i++) {
    const mote = document.createElement('span');
    mote.className = 'ambient-mote';
    mote.style.left = `${2 + Math.random() * 96}%`;
    mote.style.top = `${4 + Math.random() * 92}%`;
    mote.style.setProperty('--mote-size', `${2 + Math.random() * 3.5}px`);
    mote.style.setProperty('--duration', `${5 + Math.random() * 8}s`);
    mote.style.setProperty('--max-opacity', `${0.45 + Math.random() * 0.5}`);
    mote.style.setProperty('--drift-x', `${(Math.random() - 0.5) * 28}px`);
    mote.style.animationDelay = `${-Math.random() * 10}s`;
    layer.appendChild(mote);
  }
}

/**
 * Genera estrellas fugaces animadas de forma periódica o bajo demanda.
 */
function spawnShootingStar() {
  const sky = document.getElementById('shooting-stars-layer');
  if (!sky || prefersReducedMotion()) return;

  const star = document.createElement('span');
  star.className = 'shooting-star';
  star.style.left = `${Math.random() * 68}vw`;
  star.style.top = `${4 + Math.random() * 36}vh`;
  star.style.setProperty('--streak-dur', `${1.2 + Math.random() * 0.7}s`);
  sky.appendChild(star);

  window.setTimeout(() => {
    star.remove();
  }, 2200);
}

function initShootingStars() {
  if (prefersReducedMotion()) return;
  window.setTimeout(spawnShootingStar, 1400);
  window.setInterval(() => {
    if (document.visibilityState === 'visible') {
      spawnShootingStar();
    }
  }, 4600);
}

/**
 * Lanza estrellas doradas, lunas y corazones champagne ascendentes.
 * @param {number} count
 */
function spawnCelebrationFloaters(count = 20) {
  if (prefersReducedMotion()) return;

  const starSvg = `<svg width="22" height="22" viewBox="0 0 24 24" fill="currentColor"><path d="M12 2l2.4 6.4L21 10.5l-6.6 2.1L12 19l-2.4-6.4L3 10.5l6.6-2.1L12 2z"/></svg>`;
  const heartSvg = `<svg width="19" height="19" viewBox="0 0 24 24" fill="currentColor"><path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z"/></svg>`;
  const moonSvg = `<svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor"><path d="M14.5 3.5a8.5 8.5 0 1 0 6 14.5 6.8 6.8 0 0 1-6-14.5z"/></svg>`;
  const colors = ['#F2DCA9', '#D6B879', '#FFF2D9', '#E9DCC8', '#C5AC91'];

  for (let i = 0; i < count; i++) {
    const floater = document.createElement('span');
    floater.className = 'celebration-floater';
    floater.setAttribute('aria-hidden', 'true');
    if (i % 4 === 0) floater.innerHTML = moonSvg;
    else if (i % 2 === 0) floater.innerHTML = heartSvg;
    else floater.innerHTML = starSvg;

    floater.style.left = `${8 + Math.random() * 84}vw`;
    floater.style.bottom = `${-10 + Math.random() * 18}vh`;
    floater.style.color = colors[i % colors.length];
    floater.style.setProperty('--rise-duration', `${2.8 + Math.random() * 1.8}s`);
    floater.style.setProperty('--sway-x', `${(Math.random() - 0.5) * 110}px`);
    floater.style.setProperty('--sway-rot', `${(Math.random() - 0.5) * 54}deg`);
    floater.style.animationDelay = `${Math.random() * 0.45}s`;
    document.body.appendChild(floater);

    window.setTimeout(() => {
      floater.remove();
    }, 5200);
  }
}

/* ==========================================================================
   2. Música de Fondo (Sintetizador Cajita Musical - Web Audio API)
   ========================================================================== */
const MusicBox = (() => {
  /** @type {AudioContext | null} */
  let audioCtx = null;
  let isPlaying = false;
  let stepIndex = 0;
  /** @type {number | null} */
  let timerId = null;

  // Melodía de "Cumpleaños Feliz" en Do mayor (frecuencia Hz, duración en ms)
  const MELODY = [
    { f: 261.63, d: 340 },
    { f: 261.63, d: 220 },
    { f: 293.66, d: 520 },
    { f: 261.63, d: 520 },
    { f: 349.23, d: 520 },
    { f: 329.63, d: 920 },

    { f: 261.63, d: 340 },
    { f: 261.63, d: 220 },
    { f: 293.66, d: 520 },
    { f: 261.63, d: 520 },
    { f: 392.0, d: 520 },
    { f: 349.23, d: 920 },

    { f: 261.63, d: 340 },
    { f: 261.63, d: 220 },
    { f: 523.25, d: 520 },
    { f: 440.0, d: 520 },
    { f: 349.23, d: 520 },
    { f: 329.63, d: 520 },
    { f: 293.66, d: 860 },

    { f: 466.16, d: 340 },
    { f: 466.16, d: 220 },
    { f: 440.0, d: 520 },
    { f: 349.23, d: 520 },
    { f: 392.0, d: 520 },
    { f: 349.23, d: 1100 }
  ];

  function ensureContext() {
    if (!audioCtx) {
      const AudioCtx = window.AudioContext || /** @type {any} */ (window).webkitAudioContext;
      if (AudioCtx) {
        audioCtx = new AudioCtx();
      }
    }
    if (audioCtx && audioCtx.state === 'suspended') {
      audioCtx.resume().catch(() => {});
    }
  }

  /**
   * @param {number} freq
   * @param {number} durationSec
   * @param {number} [volume]
   */
  function playNote(freq, durationSec, volume = 0.09) {
    if (!audioCtx) return;
    const now = audioCtx.currentTime;

    const oscMain = audioCtx.createOscillator();
    const oscBell = audioCtx.createOscillator();
    const gain = audioCtx.createGain();

    oscMain.type = 'sine';
    oscMain.frequency.setValueAtTime(freq, now);

    oscBell.type = 'triangle';
    oscBell.frequency.setValueAtTime(freq * 2, now);

    const bellGain = audioCtx.createGain();
    bellGain.gain.setValueAtTime(volume * 0.25, now);
    bellGain.gain.exponentialRampToValueAtTime(0.0001, now + durationSec * 0.6);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(volume, now + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + durationSec);

    oscMain.connect(gain);
    oscBell.connect(bellGain);
    bellGain.connect(gain);
    gain.connect(audioCtx.destination);

    oscMain.start(now);
    oscBell.start(now);
    oscMain.stop(now + durationSec + 0.05);
    oscBell.stop(now + durationSec + 0.05);
  }

  function scheduleNext() {
    if (!isPlaying) return;
    const note = MELODY[stepIndex % MELODY.length];
    playNote(note.f, Math.max(0.45, note.d / 1000));
    stepIndex = (stepIndex + 1) % MELODY.length;
    timerId = window.setTimeout(scheduleNext, note.d);
  }

  function updateButtonUI() {
    const btn = document.getElementById('music-toggle');
    const label = document.getElementById('music-label');
    if (btn) btn.setAttribute('aria-pressed', String(isPlaying));
    if (label) label.textContent = isPlaying ? 'Música: On' : 'Música: Off';
  }

  function start() {
    ensureContext();
    if (!audioCtx || isPlaying) return;
    isPlaying = true;
    updateButtonUI();
    scheduleNext();
  }

  function stop() {
    isPlaying = false;
    if (timerId !== null) {
      window.clearTimeout(timerId);
      timerId = null;
    }
    updateButtonUI();
  }

  function toggle() {
    if (isPlaying) stop();
    else start();
  }

  function playSparkleChord() {
    ensureContext();
    if (!audioCtx) return;
    [523.25, 659.25, 783.99, 1046.5].forEach((freq, idx) => {
      window.setTimeout(() => playNote(freq, 0.75, 0.065), idx * 75);
    });
  }

  return {
    start,
    stop,
    toggle,
    playSparkleChord,
    get active() {
      return isPlaying;
    }
  };
})();

/* ==========================================================================
   3. Navegación, Scroll Reveal y Pantalla de Bienvenida
   ========================================================================== */
function initHeaderAndWelcome() {
  const header = document.getElementById('site-header');
  const musicBtn = document.getElementById('music-toggle');
  const openBtn = document.getElementById('open-surprise-btn');
  const footerConfettiBtn = document.getElementById('footer-confetti-btn');
  const heroDateLabel = document.getElementById('hero-date-label');

  if (heroDateLabel) {
    heroDateLabel.textContent = 'Hoy, 10 de diciembre';
  }

  window.addEventListener(
    'scroll',
    () => {
      if (!header) return;
      header.classList.toggle('is-scrolled', window.scrollY > 18);
    },
    { passive: true }
  );

  if (musicBtn) {
    musicBtn.addEventListener('click', () => MusicBox.toggle());
  }

  if (openBtn) {
    openBtn.addEventListener('click', () => {
      ConfettiEngine.burst({
        count: 110,
        originX: window.innerWidth * 0.5,
        originY: window.innerHeight * 0.45,
        velocity: 13
      });
      spawnCelebrationFloaters(16);
      spawnShootingStar();
      MusicBox.playSparkleChord();

      if (!MusicBox.active) {
        MusicBox.start();
      }

      const letterSection = document.getElementById('carta');
      if (letterSection) {
        window.setTimeout(() => {
          letterSection.scrollIntoView({ behavior: prefersReducedMotion() ? 'auto' : 'smooth' });
        }, 320);
      }
    });
  }

  if (footerConfettiBtn) {
    footerConfettiBtn.addEventListener('click', () => {
      ConfettiEngine.burst({
        count: 85,
        originX: window.innerWidth * 0.5,
        originY: window.innerHeight * 0.72,
        velocity: 12
      });
      spawnCelebrationFloaters(12);
    });
  }
}

function initScrollReveals() {
  const revealNodes = document.querySelectorAll('.reveal-on-scroll, .reveal-text');
  if (!('IntersectionObserver' in window) || prefersReducedMotion()) {
    revealNodes.forEach((node) => node.classList.add('is-visible'));
    return;
  }

  const observer = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        const target = /** @type {HTMLElement} */ (entry.target);
        const delay = Number(target.dataset.delay || '0');
        window.setTimeout(() => {
          target.classList.add('is-visible');
        }, delay);
        observer.unobserve(target);
      });
    },
    { threshold: 0.14, rootMargin: '0px 0px -30px 0px' }
  );

  revealNodes.forEach((node) => observer.observe(node));
}

/* ==========================================================================
   4. Carta Especial Personalizable
   ========================================================================== */
function initLetterSection() {
  const readView = document.getElementById('letter-read-view');
  const editForm = /** @type {HTMLFormElement | null} */ (document.getElementById('letter-edit-form'));
  const toggleBtn = document.getElementById('toggle-edit-letter');
  const resetBtn = document.getElementById('reset-letter-btn');

  const salutationDisplay = document.getElementById('letter-heading');
  const authorDisplay = document.getElementById('letter-author-display');

  const inputSalutation = /** @type {HTMLInputElement | null} */ (document.getElementById('input-salutation'));
  const inputAuthor = /** @type {HTMLInputElement | null} */ (document.getElementById('input-author'));
  const inputBody = /** @type {HTMLTextAreaElement | null} */ (document.getElementById('input-letter-body'));

  function loadLetter() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY_LETTER);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && Array.isArray(parsed.paragraphs)) {
          return {
            salutation: parsed.salutation || DEFAULT_LETTER.salutation,
            author: parsed.author || DEFAULT_LETTER.author,
            paragraphs: parsed.paragraphs
          };
        }
      }
    } catch {
      // Ignorar errores de almacenamiento
    }
    return { ...DEFAULT_LETTER };
  }

  /**
   * @param {typeof DEFAULT_LETTER} data
   */
  function renderLetter(data) {
    if (salutationDisplay) salutationDisplay.textContent = data.salutation;
    if (authorDisplay) authorDisplay.textContent = data.author;

    if (readView) {
      const signatureEl = readView.querySelector('.letter-signature');
      readView.querySelectorAll('.letter-paragraph').forEach((el) => el.remove());

      data.paragraphs.forEach((text, index) => {
        const p = document.createElement('p');
        p.className = 'letter-paragraph reveal-text is-visible';
        p.dataset.delay = String(index * 100);
        p.textContent = text;
        if (signatureEl) {
          readView.insertBefore(p, signatureEl);
        } else {
          readView.appendChild(p);
        }
      });
    }

    if (inputSalutation) inputSalutation.value = data.salutation;
    if (inputAuthor) inputAuthor.value = data.author;
    if (inputBody) inputBody.value = data.paragraphs.join('\n\n');
  }

  let currentLetter = loadLetter();
  renderLetter(currentLetter);

  if (toggleBtn && readView && editForm) {
    toggleBtn.addEventListener('click', () => {
      const isEditing = !editForm.classList.contains('hidden');
      editForm.classList.toggle('hidden', isEditing);
      readView.classList.toggle('hidden', !isEditing);
      toggleBtn.setAttribute('aria-expanded', String(!isEditing));
      toggleBtn.textContent = isEditing ? 'Personalizar carta' : 'Volver a lectura';
    });
  }

  if (editForm && readView && toggleBtn) {
    editForm.addEventListener('submit', (e) => {
      e.preventDefault();
      const paragraphs = (inputBody?.value || '')
        .split(/\n\s*\n/)
        .map((p) => p.trim())
        .filter(Boolean);

      currentLetter = {
        salutation: inputSalutation?.value.trim() || DEFAULT_LETTER.salutation,
        author: inputAuthor?.value.trim() || DEFAULT_LETTER.author,
        paragraphs: paragraphs.length > 0 ? paragraphs : DEFAULT_LETTER.paragraphs
      };

      try {
        localStorage.setItem(STORAGE_KEY_LETTER, JSON.stringify(currentLetter));
      } catch {
        // Ignorar si excede cuota
      }

      renderLetter(currentLetter);
      editForm.classList.add('hidden');
      readView.classList.remove('hidden');
      toggleBtn.setAttribute('aria-expanded', 'false');
      toggleBtn.textContent = 'Personalizar carta';
    });
  }

  if (resetBtn) {
    resetBtn.addEventListener('click', () => {
      try {
        localStorage.removeItem(STORAGE_KEY_LETTER);
      } catch {
        // Ignorar
      }
      currentLetter = { ...DEFAULT_LETTER };
      renderLetter(currentLetter);
    });
  }
}

/* ==========================================================================
   5. Sección de Fotografía Única (Destellos alrededor y reemplazo sencillo)
   ========================================================================== */
function initPortraitSection() {
  const sparklesLayer = document.getElementById('portrait-sparkles');
  const portraitImg = /** @type {HTMLImageElement | null} */ (
    document.getElementById('memory-portrait-img')
  );
  const replaceBtn = document.getElementById('replace-portrait-btn');
  const fileInput = /** @type {HTMLInputElement | null} */ (
    document.getElementById('photo-file-input')
  );

  // Partículas doradas suaves flotando alrededor de la fotografía
  if (sparklesLayer && !prefersReducedMotion()) {
    const positions = [
      { left: '6%', top: '34%', size: 4, dur: 6.4, dx: -8 },
      { left: '92%', top: '42%', size: 5, dur: 7.2, dx: 9 },
      { left: '12%', top: '66%', size: 3.5, dur: 5.8, dx: -6 },
      { left: '88%', top: '72%', size: 4.5, dur: 6.8, dx: 7 },
      { left: '22%', top: '4%', size: 3.5, dur: 7.5, dx: 5 },
      { left: '78%', top: '6%', size: 4, dur: 6.1, dx: -5 },
      { left: '4%', top: '52%', size: 3, dur: 8.2, dx: -10 },
      { left: '95%', top: '56%', size: 3.5, dur: 7.6, dx: 10 },
      { left: '34%', top: '94%', size: 4, dur: 6.9, dx: 6 },
      { left: '66%', top: '92%', size: 3.5, dur: 7.4, dx: -6 }
    ];

    positions.forEach((pos, idx) => {
      const mote = document.createElement('span');
      mote.className = 'portrait-dust-particle';
      mote.style.left = pos.left;
      mote.style.top = pos.top;
      mote.style.setProperty('--p-size', `${pos.size}px`);
      mote.style.setProperty('--p-dur', `${pos.dur}s`);
      mote.style.setProperty('--p-dx', `${pos.dx}px`);
      mote.style.animationDelay = `${-idx * 0.7}s`;
      sparklesLayer.appendChild(mote);
    });
  }

  // Cargar fotografía personalizada si el usuario subió una previamente
  try {
    const savedPortrait = localStorage.getItem(STORAGE_KEY_PORTRAIT);
    if (savedPortrait && portraitImg) {
      portraitImg.src = savedPortrait;
    }
  } catch {
    // Mantener la fotografía por defecto definida en index.html
  }

  if (replaceBtn && fileInput && portraitImg) {
    replaceBtn.addEventListener('click', () => fileInput.click());

    fileInput.addEventListener('change', () => {
      const file = fileInput.files?.[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = () => {
        if (typeof reader.result === 'string') {
          portraitImg.src = reader.result;
          try {
            localStorage.setItem(STORAGE_KEY_PORTRAIT, reader.result);
          } catch {
            // Si excede cuota localStorage, permanece activa durante la sesión
          }
        }
      };
      reader.readAsDataURL(file);
      fileInput.value = '';
    });
  }
}

/* ==========================================================================
   6. Reloj de Celebración (10 de diciembre)
   ========================================================================== */
function initCelebrationClock() {
  const ticksGroup = document.getElementById('clock-ticks');
  const handHour = document.getElementById('hand-hour');
  const handMinute = document.getElementById('hand-minute');
  const handSecond = document.getElementById('hand-second');
  const liveReadout = document.getElementById('live-time-readout');

  // Dibujar los marcadores horarios intermedios del reloj SVG
  if (ticksGroup) {
    for (let i = 0; i < 12; i++) {
      if (i % 3 === 0) continue; // Cardinales ya tienen estrellas doradas
      const angle = (i * 30 * Math.PI) / 180;
      const x1 = 130 + Math.sin(angle) * 96;
      const y1 = 130 - Math.cos(angle) * 96;
      const x2 = 130 + Math.sin(angle) * 104;
      const y2 = 130 - Math.cos(angle) * 104;

      const line = document.createElementNS('http://www.w3.org/2000/svg', 'line');
      line.setAttribute('x1', x1.toFixed(1));
      line.setAttribute('y1', y1.toFixed(1));
      line.setAttribute('x2', x2.toFixed(1));
      line.setAttribute('y2', y2.toFixed(1));
      ticksGroup.appendChild(line);
    }
  }

  /**
   * @param {number} n
   */
  const pad2 = (n) => String(Math.max(0, Math.floor(n))).padStart(2, '0');

  function updateClock() {
    const now = new Date();
    const hours = now.getHours();
    const minutes = now.getMinutes();
    const seconds = now.getSeconds();

    const secDeg = seconds * 6;
    const minDeg = minutes * 6 + seconds * 0.1;
    const hourDeg = (hours % 12) * 30 + minutes * 0.5;

    handSecond?.setAttribute('transform', `rotate(${secDeg} 130 130)`);
    handMinute?.setAttribute('transform', `rotate(${minDeg} 130 130)`);
    handHour?.setAttribute('transform', `rotate(${hourDeg} 130 130)`);

    if (liveReadout) {
      liveReadout.textContent = `${pad2(hours)}:${pad2(minutes)}:${pad2(seconds)}`;
    }
  }

  updateClock();
  window.setInterval(updateClock, 1000);
}

/* ==========================================================================
   7. Sorpresa Final: Dos Cartas Misteriosas y Juego de Adivinanzas
   ========================================================================== */
function initFinaleSection() {
  const revealBtn = document.getElementById('reveal-secret-btn');
  const revealLabel = document.getElementById('reveal-secret-label');
  const mysteryStage = document.getElementById('mystery-stage');
  const sparklesContainer = document.getElementById('envelopes-sparkles');
  const progressText = document.getElementById('mystery-progress-text');

  const envelopeCards = Array.from(document.querySelectorAll('.envelope-card'));
  const riddlePanel = document.getElementById('active-riddle-panel');
  const closeRiddleBtn = document.getElementById('close-riddle-btn');
  const riddleLabel = document.getElementById('riddle-letter-label');
  const riddleMessage = document.getElementById('riddle-letter-message');
  const riddleGameBox = document.getElementById('riddle-game-box');
  const riddleOptionsEl = document.getElementById('riddle-options');
  const submitGuessBtn = document.getElementById('submit-guess-btn');
  const riddleFeedback = document.getElementById('riddle-feedback');
  const solvedBanner = document.getElementById('riddle-solved-banner');
  const solvedAuthorEl = document.getElementById('riddle-author-revealed');

  const finalRevealBox = document.getElementById('final-birthday-reveal');
  const secretTextDisplay = document.getElementById('secret-text-display');
  const backToCoverBtn = document.getElementById('back-to-cover-btn');

  // Elementos del editor de cartas misteriosas
  const toggleEditorBtn = document.getElementById('toggle-mystery-editor-btn');
  const editorForm = /** @type {HTMLFormElement | null} */ (
    document.getElementById('mystery-editor-form')
  );
  const editorCardsHost = document.getElementById('mystery-editor-cards');
  const finalMsgInput = /** @type {HTMLTextAreaElement | null} */ (
    document.getElementById('input-final-birthday-message')
  );
  const resetMysteryBtn = document.getElementById('reset-mystery-btn');

  /**
   * @typedef {{ label: string, message: string, author: string, options: string[], correctIndex: number }} MysteryLetter
   * @typedef {{ letters: MysteryLetter[], finalMessage: string }} MysteryConfig
   */

  /**
   * @returns {MysteryConfig}
   */
  function cloneDefaultMystery() {
    return {
      letters: DEFAULT_MYSTERY_CONFIG.letters.map((item) => ({
        ...item,
        options: [...item.options]
      })),
      finalMessage: DEFAULT_MYSTERY_CONFIG.finalMessage
    };
  }

  /**
   * @returns {MysteryConfig}
   */
  function loadMysteryConfig() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY_MYSTERY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && Array.isArray(parsed.letters) && parsed.letters.length >= 2) {
          const savedFinal =
            typeof parsed.finalMessage === 'string' &&
            parsed.finalMessage.trim() &&
            !parsed.finalMessage.startsWith('[Mensaje final editable]')
              ? parsed.finalMessage
              : DEFAULT_MYSTERY_CONFIG.finalMessage;

          let needsMigrationSave = !parsed.optionsReducedV2;
          const letters = DEFAULT_MYSTERY_CONFIG.letters.map((fallback, idx) => {
            /** @type {any} */
            const item = parsed.letters[idx] || {};
            const rawOptions =
              Array.isArray(item.options) && item.options.length >= 2
                ? item.options.map(/** @param {unknown} o */ (o) => String(o))
                : [...fallback.options];

            let correctIndex =
              typeof item.correctIndex === 'number' &&
              item.correctIndex >= 0 &&
              item.correctIndex < rawOptions.length
                ? item.correctIndex
                : fallback.correctIndex;

            let options = rawOptions;
            if (!parsed.optionsReducedV2 && rawOptions.length > 2) {
              const removeIdx =
                correctIndex === rawOptions.length - 1
                  ? rawOptions.length - 2
                  : rawOptions.length - 1;
              options = rawOptions.filter(
                /** @param {string} _ @param {number} optIdx */
                (_, optIdx) => optIdx !== removeIdx
              );
              if (removeIdx < correctIndex) {
                correctIndex -= 1;
              }
              needsMigrationSave = true;
            }

            if (correctIndex >= options.length) {
              correctIndex = 0;
            }

            return {
              label: fallback.label,
              message: String(item.message || fallback.message),
              author: String(item.author || fallback.author),
              options,
              correctIndex
            };
          });

          const migratedConfig = {
            letters,
            finalMessage: savedFinal
          };

          if (needsMigrationSave) {
            try {
              localStorage.setItem(
                STORAGE_KEY_MYSTERY,
                JSON.stringify({ ...migratedConfig, optionsReducedV2: true })
              );
            } catch {
              // Ignorar si excede cuota
            }
          }

          return migratedConfig;
        }
      }
    } catch {
      // Usar configuración por defecto si falla el almacenamiento
    }
    return cloneDefaultMystery();
  }

  /** @type {MysteryConfig} */
  let mysteryConfig = loadMysteryConfig();
  let stageRevealed = false;
  let activeLetterIndex = -1;
  let selectedOptionIndex = -1;
  let finaleTriggered = false;
  const solvedFlags = [false, false];

  // Partículas mágicas doradas alrededor de los sobres
  if (sparklesContainer && !prefersReducedMotion()) {
    for (let i = 0; i < 18; i++) {
      const dot = document.createElement('span');
      dot.className = 'envelope-sparkle-dot';
      dot.style.left = `${3 + Math.random() * 94}%`;
      dot.style.top = `${4 + Math.random() * 90}%`;
      dot.style.setProperty('--s-size', `${2.5 + Math.random() * 3.5}px`);
      dot.style.setProperty('--s-dur', `${5 + Math.random() * 5}s`);
      dot.style.setProperty('--p-dx', `${(Math.random() - 0.5) * 18}px`);
      dot.style.animationDelay = `${-Math.random() * 7}s`;
      sparklesContainer.appendChild(dot);
    }
  }

  function triggerStarRainFinale() {
    ConfettiEngine.burst({
      count: 140,
      originX: window.innerWidth * 0.5,
      originY: window.innerHeight * 0.45,
      velocity: 14
    });

    spawnShootingStar();
    window.setTimeout(spawnShootingStar, 280);
    window.setTimeout(spawnShootingStar, 620);

    window.setTimeout(() => {
      ConfettiEngine.burst({
        count: 90,
        originX: window.innerWidth * 0.22,
        originY: window.innerHeight * 0.52,
        velocity: 13
      });
      ConfettiEngine.burst({
        count: 90,
        originX: window.innerWidth * 0.78,
        originY: window.innerHeight * 0.52,
        velocity: 13
      });
    }, 260);

    spawnCelebrationFloaters(30);
    MusicBox.playSparkleChord();
  }

  function syncEnvelopeUI() {
    const solvedCount = solvedFlags.filter(Boolean).length;
    if (progressText) {
      progressText.textContent =
        solvedCount === 2
          ? '¡Descubriste las 2 cartas! ✨'
          : `Cartas descubiertas: ${solvedCount} de 2`;
    }

    envelopeCards.forEach((btn, idx) => {
      const isSolved = solvedFlags[idx];
      const isActive = idx === activeLetterIndex;
      btn.classList.toggle('is-solved', isSolved);
      btn.classList.toggle('is-open', isActive);
      btn.classList.toggle('is-active', isActive);
      btn.setAttribute('aria-expanded', String(isActive));

      const statusEl = btn.querySelector(`[data-status-for="${idx}"]`);
      if (statusEl) {
        if (isSolved) {
          statusEl.textContent = `Descubierta · ${mysteryConfig.letters[idx].author}`;
        } else if (isActive) {
          statusEl.textContent = 'Sobre abierto · Adivina quién escribe';
        } else {
          statusEl.textContent = 'Toca para abrir el sobre';
        }
      }
    });

    if (secretTextDisplay) {
      secretTextDisplay.textContent = mysteryConfig.finalMessage;
    }
  }

  /**
   * @param {number} idx
   */
  function openEnvelope(idx) {
    activeLetterIndex = idx;
    selectedOptionIndex = -1;
    const item = mysteryConfig.letters[idx];
    if (!item || !riddlePanel) return;

    syncEnvelopeUI();
    MusicBox.playSparkleChord();

    if (riddleLabel) riddleLabel.textContent = item.label;
    if (riddleMessage) riddleMessage.textContent = item.message;

    if (riddleFeedback) {
      riddleFeedback.classList.add('hidden');
      riddleFeedback.classList.remove('is-error', 'is-success');
      riddleFeedback.textContent = '';
    }

    const isSolved = solvedFlags[idx];
    if (isSolved) {
      riddleGameBox?.classList.add('hidden');
      solvedBanner?.classList.remove('hidden');
      if (solvedAuthorEl) {
        solvedAuthorEl.textContent = `Escrita por ${item.author}`;
      }
    } else {
      riddleGameBox?.classList.remove('hidden');
      solvedBanner?.classList.add('hidden');

      if (riddleOptionsEl) {
        riddleOptionsEl.innerHTML = '';
        item.options.forEach((optionText, optIdx) => {
          const optBtn = document.createElement('button');
          optBtn.type = 'button';
          optBtn.className = 'riddle-option-btn';
          optBtn.setAttribute('role', 'radio');
          optBtn.setAttribute('aria-checked', 'false');
          optBtn.textContent = optionText;
          optBtn.addEventListener('click', () => {
            selectedOptionIndex = optIdx;
            riddleOptionsEl.querySelectorAll('.riddle-option-btn').forEach((b, bIdx) => {
              const selected = bIdx === optIdx;
              b.classList.toggle('is-selected', selected);
              b.setAttribute('aria-checked', String(selected));
            });
            if (riddleFeedback) {
              riddleFeedback.classList.add('hidden');
            }
          });
          riddleOptionsEl.appendChild(optBtn);
        });
      }
    }

    riddlePanel.classList.remove('hidden');
    window.requestAnimationFrame(() => {
      riddlePanel.classList.add('is-visible');
    });
  }

  function closeRiddlePanel() {
    if (!riddlePanel) return;
    riddlePanel.classList.remove('is-visible');
    activeLetterIndex = -1;
    syncEnvelopeUI();
    window.setTimeout(() => {
      if (activeLetterIndex === -1) {
        riddlePanel.classList.add('hidden');
      }
    }, 320);
  }

  function revealFinalBirthdayMessage() {
    if (!finalRevealBox) return;
    finalRevealBox.classList.remove('hidden');
    window.requestAnimationFrame(() => {
      finalRevealBox.classList.add('is-open');
    });
    if (!finaleTriggered) {
      finaleTriggered = true;
      window.setTimeout(triggerStarRainFinale, 380);
    }
  }

  // Botón principal para revelar los 2 sobres cerrados
  if (revealBtn && mysteryStage) {
    revealBtn.addEventListener('click', () => {
      stageRevealed = !stageRevealed;
      if (stageRevealed) {
        mysteryStage.classList.remove('hidden');
        window.requestAnimationFrame(() => {
          mysteryStage.classList.add('is-revealed');
        });
        if (revealLabel) revealLabel.textContent = 'Ocultar cartas misteriosas';
        ConfettiEngine.burst({
          count: 75,
          originX: window.innerWidth * 0.5,
          originY: window.innerHeight * 0.55,
          velocity: 11
        });
        MusicBox.playSparkleChord();
        syncEnvelopeUI();
      } else {
        mysteryStage.classList.remove('is-revealed');
        if (revealLabel) revealLabel.textContent = 'Descubrir las dos cartas';
        window.setTimeout(() => {
          mysteryStage.classList.add('hidden');
        }, 350);
      }
    });
  }

  envelopeCards.forEach((card, idx) => {
    card.addEventListener('click', () => openEnvelope(idx));
  });

  closeRiddleBtn?.addEventListener('click', closeRiddlePanel);

  // Botón "Descubrir" de la adivinanza
  submitGuessBtn?.addEventListener('click', () => {
    if (activeLetterIndex < 0 || !riddleFeedback) return;
    const item = mysteryConfig.letters[activeLetterIndex];
    if (!item) return;

    if (selectedOptionIndex < 0) {
      riddleFeedback.textContent = 'Elegí una opción antes de presionar Descubrir.';
      riddleFeedback.classList.remove('hidden', 'is-success', 'is-error');
      void riddleFeedback.offsetWidth;
      riddleFeedback.classList.add('is-error');
      return;
    }

    if (selectedOptionIndex === item.correctIndex) {
      solvedFlags[activeLetterIndex] = true;
      riddleFeedback.textContent =
        '¡Acertaste! ✨ Sabía que ibas a reconocer quién estaba detrás de estas palabras';
      riddleFeedback.classList.remove('hidden', 'is-error');
      riddleFeedback.classList.add('is-success');

      solvedBanner?.classList.remove('hidden');
      if (solvedAuthorEl) {
        solvedAuthorEl.textContent = `Escrita por ${item.author}`;
      }
      riddleGameBox?.classList.add('hidden');

      // Efecto de estrellas doradas al acertar
      ConfettiEngine.burst({
        count: 55,
        originX: window.innerWidth * 0.5,
        originY: window.innerHeight * 0.62,
        velocity: 10
      });
      spawnCelebrationFloaters(10);
      MusicBox.playSparkleChord();

      syncEnvelopeUI();

      if (solvedFlags.every(Boolean)) {
        revealFinalBirthdayMessage();
      }
    } else {
      riddleFeedback.textContent = '¡Casi! Esta vez no era quien pensabas. 💫';
      riddleFeedback.classList.remove('hidden', 'is-success', 'is-error');
      void riddleFeedback.offsetWidth;
      riddleFeedback.classList.add('is-error');
    }
  });

  backToCoverBtn?.addEventListener('click', () => {
    const coverSection = document.getElementById('bienvenida');
    if (coverSection) {
      coverSection.scrollIntoView({ behavior: prefersReducedMotion() ? 'auto' : 'smooth' });
    } else {
      window.scrollTo({ top: 0, behavior: prefersReducedMotion() ? 'auto' : 'smooth' });
    }

    window.setTimeout(() => {
      ConfettiEngine.burst({
        count: 90,
        originX: window.innerWidth * 0.5,
        originY: window.innerHeight * 0.42,
        velocity: 12
      });
      spawnCelebrationFloaters(14);
      spawnShootingStar();
      MusicBox.playSparkleChord();
    }, 360);
  });

  // ========================================================================
  // Editor visual para personalizar las 2 cartas, opciones y respuestas
  // ========================================================================
  function renderMysteryEditor() {
    if (!editorCardsHost) return;
    editorCardsHost.innerHTML = '';

    mysteryConfig.letters.forEach((item, idx) => {
      const card = document.createElement('div');
      card.className = 'mystery-editor-card';
      card.innerHTML = `
        <h4 class="mystery-editor-card-title">${item.label}</h4>
        <label class="editor-field">
          <span>Mensaje de la carta</span>
          <textarea data-edit-msg="${idx}" rows="4"></textarea>
        </label>
        <label class="editor-field">
          <span>Autor/a real (se revela al acertar)</span>
          <input type="text" data-edit-author="${idx}" />
        </label>
        <label class="editor-field">
          <span>Opciones de respuesta (una por línea)</span>
          <textarea data-edit-options="${idx}" rows="2"></textarea>
        </label>
        <label class="editor-field">
          <span>Respuesta correcta</span>
          <select data-edit-correct="${idx}"></select>
        </label>
      `;

      const msgEl = /** @type {HTMLTextAreaElement | null} */ (
        card.querySelector(`[data-edit-msg="${idx}"]`)
      );
      const authorEl = /** @type {HTMLInputElement | null} */ (
        card.querySelector(`[data-edit-author="${idx}"]`)
      );
      const optionsEl = /** @type {HTMLTextAreaElement | null} */ (
        card.querySelector(`[data-edit-options="${idx}"]`)
      );
      const selectEl = /** @type {HTMLSelectElement | null} */ (
        card.querySelector(`[data-edit-correct="${idx}"]`)
      );

      if (msgEl) msgEl.value = item.message;
      if (authorEl) authorEl.value = item.author;
      if (optionsEl) optionsEl.value = item.options.join('\n');

      const syncSelectOptions = () => {
        if (!selectEl || !optionsEl) return;
        const prevVal = selectEl.value !== '' ? Number(selectEl.value) : item.correctIndex;
        const lines = optionsEl.value
          .split('\n')
          .map((l) => l.trim())
          .filter(Boolean);
        selectEl.innerHTML = '';
        lines.forEach((opt, optIdx) => {
          const optionNode = document.createElement('option');
          optionNode.value = String(optIdx);
          optionNode.textContent = opt;
          selectEl.appendChild(optionNode);
        });
        if (lines.length > 0) {
          selectEl.value = String(Math.min(prevVal, lines.length - 1));
        }
      };

      syncSelectOptions();
      optionsEl?.addEventListener('input', syncSelectOptions);
      editorCardsHost.appendChild(card);
    });

    if (finalMsgInput) {
      finalMsgInput.value = mysteryConfig.finalMessage;
    }
  }

  toggleEditorBtn?.addEventListener('click', () => {
    if (!editorForm || !toggleEditorBtn) return;
    const isOpen = !editorForm.classList.contains('hidden');
    if (!isOpen) renderMysteryEditor();
    editorForm.classList.toggle('hidden', isOpen);
    toggleEditorBtn.setAttribute('aria-expanded', String(!isOpen));
    toggleEditorBtn.textContent = isOpen
      ? 'Personalizar cartas y respuestas'
      : 'Cerrar editor';
  });

  editorForm?.addEventListener('submit', (e) => {
    e.preventDefault();
    const updatedLetters = mysteryConfig.letters.map((item, idx) => {
      const msgEl = /** @type {HTMLTextAreaElement | null} */ (
        editorForm.querySelector(`[data-edit-msg="${idx}"]`)
      );
      const authorEl = /** @type {HTMLInputElement | null} */ (
        editorForm.querySelector(`[data-edit-author="${idx}"]`)
      );
      const optionsEl = /** @type {HTMLTextAreaElement | null} */ (
        editorForm.querySelector(`[data-edit-options="${idx}"]`)
      );
      const selectEl = /** @type {HTMLSelectElement | null} */ (
        editorForm.querySelector(`[data-edit-correct="${idx}"]`)
      );

      const options = (optionsEl?.value || '')
        .split('\n')
        .map((l) => l.trim())
        .filter(Boolean);

      const finalOptions = options.length >= 2 ? options : [...item.options];
      const parsedCorrect = Number(selectEl?.value ?? 0);
      const correctIndex =
        parsedCorrect >= 0 && parsedCorrect < finalOptions.length ? parsedCorrect : 0;

      return {
        label: item.label,
        message: msgEl?.value.trim() || item.message,
        author: authorEl?.value.trim() || finalOptions[correctIndex],
        options: finalOptions,
        correctIndex
      };
    });

    mysteryConfig = {
      letters: updatedLetters,
      finalMessage: finalMsgInput?.value.trim() || DEFAULT_MYSTERY_CONFIG.finalMessage
    };

    try {
      localStorage.setItem(
        STORAGE_KEY_MYSTERY,
        JSON.stringify({ ...mysteryConfig, optionsReducedV2: true })
      );
    } catch {
      // Ignorar errores de cuota
    }

    // Reiniciar estado del juego para reflejar las nuevas preguntas/respuestas
    solvedFlags[0] = false;
    solvedFlags[1] = false;
    finaleTriggered = false;
    finalRevealBox?.classList.remove('is-open');
    finalRevealBox?.classList.add('hidden');
    closeRiddlePanel();
    syncEnvelopeUI();

    editorForm.classList.add('hidden');
    if (toggleEditorBtn) {
      toggleEditorBtn.setAttribute('aria-expanded', 'false');
      toggleEditorBtn.textContent = 'Personalizar cartas y respuestas';
    }
  });

  resetMysteryBtn?.addEventListener('click', () => {
    try {
      localStorage.removeItem(STORAGE_KEY_MYSTERY);
    } catch {
      // Ignorar
    }
    mysteryConfig = cloneDefaultMystery();
    solvedFlags[0] = false;
    solvedFlags[1] = false;
    finaleTriggered = false;
    finalRevealBox?.classList.remove('is-open');
    finalRevealBox?.classList.add('hidden');
    closeRiddlePanel();
    syncEnvelopeUI();
    renderMysteryEditor();
  });

  syncEnvelopeUI();
}

/* ==========================================================================
   Inicialización General
   ========================================================================== */
document.addEventListener('DOMContentLoaded', () => {
  initAmbientParticles();
  initShootingStars();
  initHeaderAndWelcome();
  initScrollReveals();
  initLetterSection();
  initPortraitSection();
  initCelebrationClock();
  initFinaleSection();
});
