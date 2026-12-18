/**
 * PyVision — Interactividad: tema claro/oscuro, simulador de eje postural con
 * interpolación suave (lerp), selector de capturas reales, revelado progresivo,
 * scroll-spy y menú móvil accesible.
 */

document.addEventListener('DOMContentLoaded', () => {
  initThemeToggle();
  initPageTransitions();
  initProgressiveReveal();
  initCountUpNumbers();
  initPostureSimulator();
  initDotSphere();
  initLightbox();
  initScrollSpy();
  initCopyInstallCommand();
  initMobileMenu();
});

/**
 * 0B. CONTADORES Y BARRAS ANIMADAS EN SINCRONÍA (0% -> N%)
 */
function initCountUpNumbers() {
  const counters = document.querySelectorAll('[data-count-to]');
  if (!counters.length || !('IntersectionObserver' in window)) return;
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  // Preparar barras en 0 antes de entrar en vista
  counters.forEach((el) => {
    const row = el.closest('.tension-list > div');
    const bar = row ? row.querySelector('.tension-fill') : null;
    if (bar) {
      bar.style.transform = 'scaleX(0)';
    }
  });

  function animateCounterAndBar(el, delayMs) {
    const target = Number(el.dataset.countTo);
    const suffix = el.dataset.suffix || '';
    if (Number.isNaN(target)) return;

    const row = el.closest('.tension-list > div');
    const bar = row ? row.querySelector('.tension-fill') : null;

    const duration = 1250;
    const startAt = performance.now() + delayMs;
    el.textContent = `0${suffix}`;
    if (bar) bar.style.transform = 'scaleX(0)';

    function step(now) {
      if (now < startAt) {
        requestAnimationFrame(step);
        return;
      }
      const t = Math.min(1, (now - startAt) / duration);
      // Cubic ease-out sincronizado entre número y barra
      const eased = 1 - Math.pow(1 - t, 3);
      const val = Math.round(eased * target);
      el.textContent = `${val}${suffix}`;
      if (bar) {
        bar.style.transform = `scaleX(${eased.toFixed(4)})`;
      }
      if (t < 1) {
        requestAnimationFrame(step);
      }
    }

    requestAnimationFrame(step);
  }

  const counterObserver = new IntersectionObserver((entries, obs) => {
    let idx = 0;
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        animateCounterAndBar(entry.target, idx * 140);
        idx += 1;
        obs.unobserve(entry.target);
      }
    });
  }, { threshold: 0.35 });

  counters.forEach((el) => counterObserver.observe(el));
}

/**
 * 0. TRANSICIONES SUAVES ENTRE PÁGINAS (respaldo si el navegador no soporta @view-transition)
 */
function initPageTransitions() {
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  // Limpiar clase si el usuario vuelve con el botón Atrás (bfcache)
  window.addEventListener('pageshow', () => {
    document.body.classList.remove('page-leaving');
  });

  // Si el navegador ya soporta View Transitions nativas entre documentos, dejar que CSS lo maneje
  if (CSS.supports('view-transition-name: root')) return;

  document.addEventListener('click', (e) => {
    const link = e.target.closest('a[href]');
    if (!link) return;
    if (link.target === '_blank' || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;

    const href = link.getAttribute('href');
    if (!href || href.startsWith('#') || href.startsWith('http') || href.startsWith('mailto:')) return;

    e.preventDefault();
    document.body.classList.add('page-leaving');
    setTimeout(() => {
      window.location.href = link.href;
    }, 180);
  });
}

/**
 * 1. THEME TOGGLE (Light/Dark Mode)
 */
function initThemeToggle() {
  const toggleBtn = document.getElementById('themeToggle');
  const mobileToggleBtn = document.getElementById('mobileThemeToggle');

  function syncThemeAria() {
    const isDark = document.documentElement.getAttribute('data-theme') === 'dark';
    const label = isDark ? 'Cambiar a tema claro' : 'Cambiar a tema oscuro';
    [toggleBtn, mobileToggleBtn].forEach((btn) => {
      if (!btn) return;
      btn.setAttribute('aria-pressed', String(isDark));
      btn.setAttribute('aria-label', label);
    });
  }

  const savedTheme = localStorage.getItem('pyvision-theme');
  const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;

  if (savedTheme === 'dark' || (!savedTheme && prefersDark)) {
    document.documentElement.setAttribute('data-theme', 'dark');
  }
  syncThemeAria();

  function toggleTheme() {
    const currentTheme = document.documentElement.getAttribute('data-theme');
    const newTheme = currentTheme === 'dark' ? 'light' : 'dark';

    if (newTheme === 'dark') {
      document.documentElement.setAttribute('data-theme', 'dark');
    } else {
      document.documentElement.removeAttribute('data-theme');
    }

    localStorage.setItem('pyvision-theme', newTheme);
    syncThemeAria();
  }

  if (toggleBtn) toggleBtn.addEventListener('click', toggleTheme);
  if (mobileToggleBtn) mobileToggleBtn.addEventListener('click', toggleTheme);

  window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', (e) => {
    if (!localStorage.getItem('pyvision-theme')) {
      if (e.matches) {
        document.documentElement.setAttribute('data-theme', 'dark');
      } else {
        document.documentElement.removeAttribute('data-theme');
      }
      syncThemeAria();
    }
  });
}

/**
 * 1B. REVELADO PROGRESIVO (solo bajo .js-motion; contenido visible si JS falla)
 */
function initProgressiveReveal() {
  const elements = document.querySelectorAll('[data-reveal]');
  if (!elements.length || !('IntersectionObserver' in window)) return;
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  document.documentElement.classList.add('js-motion');

  const observer = new IntersectionObserver((entries, obs) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        entry.target.classList.add('is-revealed');
        obs.unobserve(entry.target);
      }
    });
  }, { threshold: 0.12, rootMargin: '0px 0px -30px 0px' });

  elements.forEach((el) => observer.observe(el));
}

/**
 * 2. SIMULADOR DE EJE POSTURAL (Canvas HiDPI con interpolación suave lerp)
 */
function initPostureSimulator() {
  const canvas = document.getElementById('poseCanvas');
  const postureStatusElement = document.getElementById('postureStatus');
  const angleReadout = document.getElementById('angleReadout');
  const shoulderReadout = document.getElementById('shoulderReadout');
  const controlBtns = document.querySelectorAll('.control-btn');

  if (!canvas) return;

  const ctx = canvas.getContext('2d');
  const reducedMotionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
  let mode = 'posture';
  let cssWidth = 0;
  let cssHeight = 0;
  let rafId = null;
  let lastTime = 0;
  let elapsed = 0;

  // Estado interpolado suavemente (0..1)
  const state = {
    alertT: 0,
    meshT: 0,
    angle: 2.5
  };

  function lerp(a, b, t) {
    return a + (b - a) * t;
  }

  function mixRgb(c1, c2, t) {
    const r = Math.round(lerp(c1[0], c2[0], t));
    const g = Math.round(lerp(c1[1], c2[1], t));
    const b = Math.round(lerp(c1[2], c2[2], t));
    return `rgb(${r}, ${g}, ${b})`;
  }

  function syncCanvasSize() {
    const rect = canvas.getBoundingClientRect();
    const nextW = Math.round(rect.width);
    const nextH = Math.round(rect.height);
    if (!nextW || !nextH) return false;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const targetW = Math.round(nextW * dpr);
    const targetH = Math.round(nextH * dpr);

    if (canvas.width !== targetW || canvas.height !== targetH || cssWidth !== nextW || cssHeight !== nextH) {
      cssWidth = nextW;
      cssHeight = nextH;
      canvas.width = targetW;
      canvas.height = targetH;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      return true;
    }
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    return false;
  }

  function resizeCanvas() {
    if (syncCanvasSize() && reducedMotionQuery.matches) {
      renderFrame(0);
    }
  }

  window.addEventListener('resize', resizeCanvas);
  if ('ResizeObserver' in window && canvas.parentElement) {
    const ro = new ResizeObserver(resizeCanvas);
    ro.observe(canvas.parentElement);
  }
  syncCanvasSize();

  function drawCalibrationAxis(w, h) {
    const centerX = w / 2;

    ctx.save();
    ctx.setLineDash([4, 6]);
    ctx.lineWidth = 1;
    ctx.strokeStyle = 'rgba(226, 232, 240, 0.34)';
    ctx.beginPath();
    ctx.moveTo(centerX, 18);
    ctx.lineTo(centerX, h - 18);
    ctx.stroke();
    ctx.setLineDash([]);

    ctx.strokeStyle = 'rgba(226, 232, 240, 0.24)';
    for (let y = 34; y < h - 22; y += 34) {
      ctx.beginPath();
      ctx.moveTo(centerX - 6, y);
      ctx.lineTo(centerX + 6, y);
      ctx.stroke();
    }

    ctx.font = '700 10px ui-monospace, SFMono-Regular, Menlo, monospace';
    ctx.fillStyle = 'rgba(226, 232, 240, 0.85)';
    ctx.fillText('EJE 0°', centerX + 10, 26);
    ctx.restore();
  }

  function renderFrame(dt) {
    syncCanvasSize();
    const w = cssWidth;
    const h = cssHeight;
    if (!w || !h) return;

    const targetAlert = mode === 'alert' ? 1 : 0;
    const targetMesh = mode === 'mesh' ? 1 : 0;
    const factor = reducedMotionQuery.matches ? 1 : 1 - Math.exp(-Math.min(dt, 0.05) * 6.5);

    state.alertT = lerp(state.alertT, targetAlert, factor);
    state.meshT = lerp(state.meshT, targetMesh, factor);
    elapsed += reducedMotionQuery.matches ? 0 : Math.min(dt, 0.05);

    ctx.clearRect(0, 0, w, h);

    const scale = Math.min(1, h / 300, w / 340);
    // Movimiento vivo y fluido continuo (respiración + balanceo natural de postura)
    const breath = reducedMotionQuery.matches ? 0 : Math.sin(elapsed * 2.1) * 3.5 * scale;
    const sway = reducedMotionQuery.matches ? 0 : Math.sin(elapsed * 1.4) * 7.5 * scale;
    const alertWave = reducedMotionQuery.matches ? 0 : Math.sin(elapsed * 3.4) * 4.5 * scale;

    const baseNeckY = h * 0.35;
    const alertSlouch = state.alertT * (20 * scale + alertWave);
    const lateralLean = state.alertT * 18 * scale;

    const neckX = w / 2 + sway + lateralLean * 0.55;
    const neckY = baseNeckY + alertSlouch + breath * 0.6;

    const headX = neckX + sway * 0.35 + lateralLean * 0.72;
    const headY = neckY - 40 * scale;

    const leftShoulderX = w / 2 - 64 * scale + sway * 0.75;
    const rightShoulderX = w / 2 + 64 * scale + sway * 0.75;
    const leftShoulderY = neckY + lerp(26, 18, state.alertT) * scale + breath;
    const rightShoulderY = neckY + lerp(26, 34, state.alertT) * scale + breath;

    const leftElbowX = leftShoulderX - 28 * scale - breath * 0.5;
    const leftElbowY = leftShoulderY + 56 * scale;
    const rightElbowX = rightShoulderX + 28 * scale + breath * 0.5;
    const rightElbowY = rightShoulderY + 56 * scale;

    const leftWristX = leftElbowX - 10 * scale;
    const leftWristY = leftElbowY + 42 * scale - breath * 0.4;
    const rightWristX = rightElbowX + 10 * scale;
    const rightWristY = rightElbowY + 42 * scale - breath * 0.4;

    const spineX = w / 2 + sway * 0.45;
    const spineY = baseNeckY + 112 * scale;

    const leftHipX = w / 2 - 34 * scale + sway * 0.25;
    const rightHipX = w / 2 + 34 * scale + sway * 0.25;
    const hipY = spineY + 14 * scale;

    // Retícula técnica con aparición/desaparición suave (alpha = state.meshT)
    if (state.meshT > 0.01) {
      ctx.lineWidth = 0.75;
      ctx.strokeStyle = `rgba(96, 165, 250, ${(0.22 * state.meshT).toFixed(3)})`;
      const step = Math.max(20, Math.round(28 * scale));
      for (let i = 0; i < w; i += step) {
        ctx.beginPath();
        ctx.moveTo(i, 0);
        ctx.lineTo(i, h);
        ctx.stroke();
      }
      for (let j = 0; j < h; j += step) {
        ctx.beginPath();
        ctx.moveTo(0, j);
        ctx.lineTo(w, j);
        ctx.stroke();
      }
    }

    drawCalibrationAxis(w, h);

    // Mezcla suave de colores semánticos
    const okRgb = [74, 222, 128];     // #4ADE80
    const meshRgb = [96, 165, 250];   // #60A5FA
    const alertRgb = [248, 113, 113]; // #F87171

    const baseStroke = [
      lerp(okRgb[0], meshRgb[0], state.meshT),
      lerp(okRgb[1], meshRgb[1], state.meshT),
      lerp(okRgb[2], meshRgb[2], state.meshT)
    ];
    const strokeColor = mixRgb(baseStroke, alertRgb, state.alertT);
    const jointColor = mixRgb([96, 165, 250], [251, 191, 36], state.alertT);

    // Pulso radar sutil en el punto cervical (más rápido en modo alerta)
    if (!reducedMotionQuery.matches) {
      const pulseSpeed = lerp(0.55, 1.15, state.alertT);
      const pulsePhase = (elapsed * pulseSpeed) % 1;
      const pulseRadius = (10 + pulsePhase * 28) * scale;
      const pulseAlpha = (1 - pulsePhase) * 0.45;
      ctx.beginPath();
      ctx.arc(neckX, neckY, pulseRadius, 0, Math.PI * 2);
      ctx.strokeStyle = state.alertT > 0.4
        ? `rgba(248, 113, 113, ${pulseAlpha.toFixed(3)})`
        : `rgba(96, 165, 250, ${pulseAlpha.toFixed(3)})`;
      ctx.lineWidth = 1.5;
      ctx.stroke();
    }

    // Arco de desviación cervical desde el eje 0°
    if (state.alertT > 0.05) {
      ctx.beginPath();
      ctx.arc(neckX, neckY, 26 * scale, -Math.PI / 2, -Math.PI / 2 + state.alertT * 0.55);
      ctx.strokeStyle = `rgba(248, 113, 113, ${(0.75 * state.alertT).toFixed(3)})`;
      ctx.lineWidth = 2;
      ctx.stroke();
    }

    // Esqueleto
    ctx.lineWidth = Math.max(2.2, 2.8 * scale);
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.strokeStyle = strokeColor;

    ctx.beginPath();
    ctx.moveTo(headX, headY);
    ctx.lineTo(neckX, neckY);
    ctx.moveTo(neckX, neckY);
    ctx.lineTo(leftShoulderX, leftShoulderY);
    ctx.moveTo(neckX, neckY);
    ctx.lineTo(rightShoulderX, rightShoulderY);
    ctx.moveTo(leftShoulderX, leftShoulderY);
    ctx.lineTo(leftElbowX, leftElbowY);
    ctx.lineTo(leftWristX, leftWristY);
    ctx.moveTo(rightShoulderX, rightShoulderY);
    ctx.lineTo(rightElbowX, rightElbowY);
    ctx.lineTo(rightWristX, rightWristY);
    ctx.moveTo(neckX, neckY);
    ctx.lineTo(spineX, spineY);
    ctx.moveTo(spineX, spineY);
    ctx.lineTo(leftHipX, hipY);
    ctx.moveTo(spineX, spineY);
    ctx.lineTo(rightHipX, hipY);
    ctx.stroke();

    // Cabeza
    ctx.beginPath();
    ctx.arc(headX, headY, 16 * scale, 0, Math.PI * 2);
    ctx.strokeStyle = strokeColor;
    ctx.lineWidth = Math.max(2, 2.4 * scale);
    ctx.stroke();

    // Landmarks
    const joints = [
      { x: neckX, y: neckY },
      { x: leftShoulderX, y: leftShoulderY },
      { x: rightShoulderX, y: rightShoulderY },
      { x: leftElbowX, y: leftElbowY },
      { x: rightElbowX, y: rightElbowY },
      { x: leftWristX, y: leftWristY },
      { x: rightWristX, y: rightWristY },
      { x: spineX, y: spineY },
      { x: leftHipX, y: hipY },
      { x: rightHipX, y: hipY }
    ];

    const jointRadius = Math.max(3.5, 4.8 * scale);
    joints.forEach((joint) => {
      ctx.beginPath();
      ctx.arc(joint.x, joint.y, jointRadius, 0, Math.PI * 2);
      ctx.fillStyle = jointColor;
      ctx.fill();
      ctx.lineWidth = 1.6;
      ctx.strokeStyle = '#090C10';
      ctx.stroke();
    });

    // Lectura suave de grados
    const targetAngle = lerp(2.5, 18.0, state.alertT) + (reducedMotionQuery.matches ? 0 : Math.sin(elapsed * 1.45) * 0.6);
    state.angle = lerp(state.angle, targetAngle, factor);
    const roundedAngle = Math.round(state.angle);

    ctx.font = `700 ${Math.max(11, Math.round(12 * scale))}px ui-monospace, SFMono-Regular, Menlo, monospace`;
    ctx.fillStyle = strokeColor;
    ctx.fillText(`${roundedAngle}°`, neckX + 20 * scale, neckY + 4 * scale);

    if (angleReadout) {
      angleReadout.textContent = `${roundedAngle}°`;
    }
  }

  function loop(now) {
    if (reducedMotionQuery.matches) {
      rafId = null;
      return;
    }
    const dt = lastTime ? (now - lastTime) / 1000 : 0.016;
    lastTime = now;
    renderFrame(dt);
    rafId = requestAnimationFrame(loop);
  }

  function startAnimation() {
    if (reducedMotionQuery.matches) {
      renderFrame(0);
      return;
    }
    if (!rafId) {
      lastTime = performance.now();
      rafId = requestAnimationFrame(loop);
    }
  }

  function stopAnimation() {
    if (rafId) {
      cancelAnimationFrame(rafId);
      rafId = null;
    }
  }

  // Mantener el muñequito siempre en movimiento al hacer scroll (solo pausar si cambian de pestaña)
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
      stopAnimation();
    } else {
      startAnimation();
    }
  });

  reducedMotionQuery.addEventListener('change', () => {
    if (reducedMotionQuery.matches) {
      stopAnimation();
      renderFrame(0);
    } else {
      startAnimation();
    }
  });

  startAnimation();

  controlBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      controlBtns.forEach((b) => {
        b.classList.remove('active');
        b.setAttribute('aria-pressed', 'false');
      });
      btn.classList.add('active');
      btn.setAttribute('aria-pressed', 'true');
      mode = btn.dataset.mode;

      if (postureStatusElement) {
        postureStatusElement.setAttribute('data-state', mode);
        if (mode === 'alert') {
          postureStatusElement.textContent = 'Inclinación detectada';
          if (shoulderReadout) shoulderReadout.textContent = 'Desnivelado';
        } else if (mode === 'mesh') {
          postureStatusElement.textContent = 'Malla MediaPipe';
          if (shoulderReadout) shoulderReadout.textContent = '10 puntos';
        } else {
          postureStatusElement.textContent = 'Postura alineada';
          if (shoulderReadout) shoulderReadout.textContent = 'Nivelado';
        }
      }

      if (reducedMotionQuery.matches) {
        renderFrame(0);
      }
    });
  });
}

/**
 * 3. ESFERA 3D DE PUNTOS ROTANDO (Inspirada en OpenCode, en Azul Cobalto)
 */
function initDotSphere() {
  const canvas = document.getElementById('sphereCanvas');
  if (!canvas) return;

  const ctx = canvas.getContext('2d');
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  let w = 0;
  let h = 0;
  let rotY = 0;
  let rotX = 0.28;
  let hoverBoost = 0;

  // Generar puntos en una esfera (Fibonacci sphere)
  const points = [];
  const total = 260;
  const golden = Math.PI * (3 - Math.sqrt(5));
  for (let i = 0; i < total; i++) {
    const y = 1 - (i / (total - 1)) * 2;
    const radiusAtY = Math.sqrt(Math.max(0, 1 - y * y));
    const theta = golden * i;
    points.push({
      x: Math.cos(theta) * radiusAtY,
      y,
      z: Math.sin(theta) * radiusAtY
    });
  }

  function syncSize() {
    const rect = canvas.getBoundingClientRect();
    const nw = Math.round(rect.width);
    const nh = Math.round(rect.height);
    if (!nw || !nh) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    if (canvas.width !== Math.round(nw * dpr) || canvas.height !== Math.round(nh * dpr)) {
      w = nw;
      h = nh;
      canvas.width = Math.round(nw * dpr);
      canvas.height = Math.round(nh * dpr);
    }
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  canvas.parentElement?.addEventListener('mouseenter', () => { hoverBoost = 1; });
  canvas.parentElement?.addEventListener('mouseleave', () => { hoverBoost = 0; });

  function draw() {
    syncSize();
    if (w && h) {
      ctx.clearRect(0, 0, w, h);

      const cx = w / 2;
      const cy = h / 2 - 6;
      const r = Math.min(w, h) * 0.34;

      // Base circular sutil
      const grad = ctx.createRadialGradient(cx - r * 0.25, cy - r * 0.25, r * 0.1, cx, cy, r * 1.15);
      grad.addColorStop(0, 'rgba(96, 165, 250, 0.14)');
      grad.addColorStop(0.7, 'rgba(15, 23, 42, 0.65)');
      grad.addColorStop(1, 'rgba(7, 10, 16, 0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(cx, cy, r * 1.15, 0, Math.PI * 2);
      ctx.fill();

      const cosY = Math.cos(rotY);
      const sinY = Math.sin(rotY);
      const cosX = Math.cos(rotX);
      const sinX = Math.sin(rotX);

      for (let i = 0; i < points.length; i++) {
        const p = points[i];
        // Rotar en Y
        const x1 = p.x * cosY - p.z * sinY;
        const z1 = p.x * sinY + p.z * cosY;
        // Rotar en X
        const y2 = p.y * cosX - z1 * sinX;
        const z2 = p.y * sinX + z1 * cosX;

        const depth = (z2 + 1.2) / 2.2;
        if (depth <= 0.08) continue;

        const px = cx + x1 * r;
        const py = cy + y2 * r;
        const dotR = 0.8 + depth * 1.65;
        const alpha = Math.min(1, Math.pow(depth, 1.8));

        ctx.beginPath();
        ctx.arc(px, py, dotR, 0, Math.PI * 2);
        ctx.fillStyle = depth > 0.72
          ? `rgba(248, 250, 252, ${alpha.toFixed(3)})`
          : `rgba(96, 165, 250, ${(alpha * 0.85).toFixed(3)})`;
        ctx.fill();
      }
    }

    if (!reducedMotion) {
      rotY += 0.008 + hoverBoost * 0.012;
      requestAnimationFrame(draw);
    }
  }

  draw();
}

/**
 * 3B. LIGHTBOX NATIVO PARA AMPLIAR CAPTURAS REALES DE PYSIDE6
 */
function initLightbox() {
  const dialog = document.getElementById('lightboxDialog');
  const img = document.getElementById('lightboxImg');
  const caption = document.getElementById('lightboxCaption');
  const closeBtn = document.getElementById('lightboxClose');
  const triggers = document.querySelectorAll('[data-lightbox-src]');

  if (!dialog || !img || !triggers.length) return;

  triggers.forEach((btn) => {
    btn.addEventListener('click', () => {
      img.src = btn.dataset.lightboxSrc;
      img.alt = btn.dataset.lightboxCaption || 'Captura ampliada de PyVision';
      if (caption) caption.textContent = btn.dataset.lightboxCaption || '';
      dialog.showModal();
    });
  });

  if (closeBtn) {
    closeBtn.addEventListener('click', () => dialog.close());
  }

  dialog.addEventListener('click', (e) => {
    if (e.target === dialog) dialog.close();
  });
}

/**
 * 4. NAVBAR SCROLL SPY
 */
function initScrollSpy() {
  const sections = document.querySelectorAll('section[id="hero"], section[id="interface"], section[id="features"], section[id="problem"], section[id="ods"]');
  const navLinks = document.querySelectorAll('.nav-menu .nav-link[href^="#"], .mobile-menu-panel .mobile-nav-link[href^="#"]');

  if (!sections.length || !navLinks.length || !('IntersectionObserver' in window)) return;

  const spyObserver = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        const id = '#' + entry.target.id;
        navLinks.forEach((link) => {
          link.classList.toggle('active', link.getAttribute('href') === id);
        });
      }
    });
  }, { rootMargin: '-35% 0px -55% 0px' });

  sections.forEach((sec) => spyObserver.observe(sec));
}

/**
 * 5. COPIAR COMANDOS DE INSTALACIÓN (download.html)
 */
function initCopyInstallCommand() {
  const copyBtn = document.getElementById('copyInstallBtn');
  const cmdEl = document.getElementById('installCmd');
  if (!copyBtn || !cmdEl) return;

  copyBtn.addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(cmdEl.textContent.trim());
      copyBtn.textContent = 'Copiado';
      setTimeout(() => {
        copyBtn.textContent = 'Copiar';
      }, 2000);
    } catch (err) {
      copyBtn.textContent = 'Error';
      setTimeout(() => {
        copyBtn.textContent = 'Copiar';
      }, 2000);
    }
  });
}

/**
 * 6. MENÚ MÓVIL ACCESIBLE CON FOCUS TRAP
 */
function initMobileMenu() {
  const toggleBtn = document.getElementById('mobileMenuToggle');
  const closeBtn = document.getElementById('mobileMenuClose');
  const panel = document.getElementById('mobileMenuPanel');
  const overlay = document.getElementById('mobileMenuOverlay');

  if (!toggleBtn || !panel || !overlay) return;

  const focusableSelector = 'a[href], button:not([disabled]), [tabindex]:not([tabindex="-1"])';

  function openMenu() {
    panel.classList.add('active');
    overlay.classList.add('active');
    panel.setAttribute('aria-hidden', 'false');
    document.body.style.overflow = 'hidden';
    toggleBtn.setAttribute('aria-expanded', 'true');
    if (closeBtn) closeBtn.focus();
  }

  function closeMenu(restoreFocus = true) {
    panel.classList.remove('active');
    overlay.classList.remove('active');
    panel.setAttribute('aria-hidden', 'true');
    document.body.style.overflow = '';
    toggleBtn.setAttribute('aria-expanded', 'false');
    if (restoreFocus) toggleBtn.focus();
  }

  toggleBtn.addEventListener('click', openMenu);
  if (closeBtn) closeBtn.addEventListener('click', () => closeMenu(true));
  overlay.addEventListener('click', () => closeMenu(true));

  const navLinks = panel.querySelectorAll('.mobile-nav-link');
  navLinks.forEach((link) => {
    link.addEventListener('click', () => closeMenu(false));
  });

  document.addEventListener('keydown', (e) => {
    if (!panel.classList.contains('active')) return;

    if (e.key === 'Escape') {
      closeMenu(true);
      return;
    }

    if (e.key === 'Tab') {
      const focusable = Array.from(panel.querySelectorAll(focusableSelector));
      if (!focusable.length) return;
      const first = focusable[0];
      const last = focusable[focusable.length - 1];

      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    }
  });

  window.addEventListener('resize', () => {
    if (window.innerWidth > 900 && panel.classList.contains('active')) {
      closeMenu(false);
    }
  });
}
