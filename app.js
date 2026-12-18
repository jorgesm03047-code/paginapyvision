/**
 * PyVision — Interactividad: tema claro/oscuro, simulador de eje postural,
 * selector de capturas reales, scroll-spy y menú móvil accesible.
 */

document.addEventListener('DOMContentLoaded', () => {
  initThemeToggle();
  initPostureSimulator();
  initShowcaseTabs();
  initScrollSpy();
  initCopyInstallCommand();
  initMobileMenu();
});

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
 * 2. SIMULADOR DE EJE POSTURAL (Canvas HiDPI con línea de plomada)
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
  let angleOffset = 0;
  let cssWidth = 0;
  let cssHeight = 0;
  let isVisible = true;
  let rafId = null;
  let frameCount = 0;

  function resizeCanvas() {
    const parent = canvas.parentElement;
    if (!parent) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    cssWidth = parent.clientWidth;
    cssHeight = parent.clientHeight;
    canvas.width = Math.round(cssWidth * dpr);
    canvas.height = Math.round(cssHeight * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    if (reducedMotionQuery.matches) {
      drawSkeleton(false);
    }
  }

  window.addEventListener('resize', resizeCanvas);
  resizeCanvas();

  function drawCalibrationAxis(w, h) {
    const centerX = w / 2;

    // Eje vertical de plomada (firma visual)
    ctx.save();
    ctx.setLineDash([4, 6]);
    ctx.lineWidth = 1;
    ctx.strokeStyle = 'rgba(244, 244, 245, 0.22)';
    ctx.beginPath();
    ctx.moveTo(centerX, 18);
    ctx.lineTo(centerX, h - 18);
    ctx.stroke();
    ctx.setLineDash([]);

    // Marcas de calibración a lo largo del eje
    ctx.strokeStyle = 'rgba(244, 244, 245, 0.16)';
    for (let y = 32; y < h - 24; y += 36) {
      ctx.beginPath();
      ctx.moveTo(centerX - 6, y);
      ctx.lineTo(centerX + 6, y);
      ctx.stroke();
    }

    // Etiqueta superior de eje 0°
    ctx.font = '600 10px ui-monospace, SFMono-Regular, Menlo, monospace';
    ctx.fillStyle = 'rgba(161, 161, 170, 0.8)';
    ctx.fillText('EJE 0°', centerX + 10, 26);
    ctx.restore();
  }

  function drawSkeleton(advance = true) {
    const w = cssWidth;
    const h = cssHeight;
    if (!w || !h) return;

    ctx.clearRect(0, 0, w, h);

    if (advance && !reducedMotionQuery.matches) {
      angleOffset += 0.028;
    }

    const scale = Math.min(1, h / 300, w / 340);
    const sway = reducedMotionQuery.matches ? 0 : Math.sin(angleOffset) * 5 * scale;
    const baseNeckY = h * 0.36;
    const alertShift = mode === 'alert'
      ? (18 + (reducedMotionQuery.matches ? 0 : Math.sin(angleOffset * 2.5) * 6)) * scale
      : 0;
    const lateralLean = mode === 'alert' ? 16 * scale : 0;

    const neckX = w / 2 + sway + lateralLean * 0.6;
    const neckY = baseNeckY + alertShift;

    const headX = neckX + lateralLean * 0.7;
    const headY = neckY - 40 * scale;

    const leftShoulderX = w / 2 - 62 * scale + sway;
    const rightShoulderX = w / 2 + 62 * scale + sway;
    const leftShoulderY = neckY + (mode === 'alert' ? 20 : 26) * scale;
    const rightShoulderY = neckY + (mode === 'alert' ? 34 : 26) * scale;

    const leftElbowX = leftShoulderX - 30 * scale;
    const leftElbowY = leftShoulderY + 56 * scale;
    const rightElbowX = rightShoulderX + 30 * scale;
    const rightElbowY = rightShoulderY + 56 * scale;

    const leftWristX = leftElbowX - 12 * scale;
    const leftWristY = leftElbowY + 42 * scale;
    const rightWristX = rightElbowX + 12 * scale;
    const rightWristY = rightElbowY + 42 * scale;

    const spineX = w / 2 + sway * 0.5;
    const spineY = baseNeckY + 110 * scale;

    const leftHipX = w / 2 - 34 * scale + sway * 0.4;
    const rightHipX = w / 2 + 34 * scale + sway * 0.4;
    const hipY = spineY + 14 * scale;

    // Retícula técnica opcional en modo MediaPipe
    if (mode === 'mesh') {
      ctx.lineWidth = 0.5;
      ctx.strokeStyle = 'rgba(96, 165, 250, 0.16)';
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

    // Colores semánticos planos (sin halos)
    let strokeColor = '#4ADE80';
    let jointColor = '#A78BFA';

    if (mode === 'alert') {
      strokeColor = '#F87171';
      jointColor = '#FBBF24';
    } else if (mode === 'mesh') {
      strokeColor = '#60A5FA';
      jointColor = '#A78BFA';
    }

    // Líneas del esqueleto
    ctx.lineWidth = Math.max(2, 2.6 * scale);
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
    ctx.lineWidth = Math.max(1.8, 2.2 * scale);
    ctx.stroke();

    // Puntos clave (landmarks)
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

    const jointRadius = Math.max(3.2, 4.5 * scale);
    joints.forEach((joint) => {
      ctx.beginPath();
      ctx.arc(joint.x, joint.y, jointRadius, 0, Math.PI * 2);
      ctx.fillStyle = jointColor;
      ctx.fill();
      ctx.lineWidth = 1.5;
      ctx.strokeStyle = '#0D1014';
      ctx.stroke();
    });

    // Lectura de ángulo cervical
    const angleVal = mode === 'alert'
      ? Math.round(17 + (reducedMotionQuery.matches ? 0 : Math.sin(angleOffset) * 3))
      : Math.round(3 + (reducedMotionQuery.matches ? 0 : Math.abs(Math.sin(angleOffset)) * 2));

    ctx.font = `600 ${Math.max(10, Math.round(11 * scale))}px ui-monospace, SFMono-Regular, Menlo, monospace`;
    ctx.fillStyle = strokeColor;
    ctx.fillText(`${angleVal}°`, neckX + 20 * scale, neckY + 4 * scale);

    frameCount += 1;
    if (angleReadout && (frameCount % 8 === 0 || !advance)) {
      angleReadout.textContent = `${angleVal}°`;
    }
  }

  function loop() {
    if (!isVisible || reducedMotionQuery.matches) {
      rafId = null;
      return;
    }
    drawSkeleton(true);
    rafId = requestAnimationFrame(loop);
  }

  function startAnimation() {
    if (reducedMotionQuery.matches) {
      drawSkeleton(false);
      return;
    }
    if (!rafId && isVisible) {
      rafId = requestAnimationFrame(loop);
    }
  }

  function stopAnimation() {
    if (rafId) {
      cancelAnimationFrame(rafId);
      rafId = null;
    }
  }

  if ('IntersectionObserver' in window) {
    const canvasObserver = new IntersectionObserver((entries) => {
      isVisible = entries[0].isIntersecting;
      if (isVisible) {
        startAnimation();
      } else {
        stopAnimation();
      }
    }, { threshold: 0.05 });
    canvasObserver.observe(canvas);
  }

  reducedMotionQuery.addEventListener('change', () => {
    if (reducedMotionQuery.matches) {
      stopAnimation();
      drawSkeleton(false);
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

      drawSkeleton(false);
    });
  });
}

/**
 * 3. SELECTOR DE CAPTURAS REALES DE PYSIDE6
 */
function initShowcaseTabs() {
  const tabs = document.querySelectorAll('.showcase-tab');
  const panels = document.querySelectorAll('.showcase-panel');
  if (!tabs.length || !panels.length) return;

  tabs.forEach((tab) => {
    tab.addEventListener('click', () => {
      const target = tab.dataset.screen;
      tabs.forEach((t) => {
        const isActive = t === tab;
        t.classList.toggle('active', isActive);
        t.setAttribute('aria-selected', String(isActive));
      });
      panels.forEach((panel) => {
        panel.classList.toggle('active', panel.id === `panel-${target}`);
      });
    });
  });
}

/**
 * 4. NAVBAR SCROLL SPY
 */
function initScrollSpy() {
  const sections = document.querySelectorAll('section[id="interface"], section[id="features"], section[id="problem"], section[id="ods"]');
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
    if (window.innerWidth > 768 && panel.classList.contains('active')) {
      closeMenu(false);
    }
  });
}
