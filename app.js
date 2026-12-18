/**
 * PyVision Solutions - Interactive Mechanics, Scroll Animations & Theme Toggle
 */

document.addEventListener('DOMContentLoaded', () => {
  initThemeToggle();
  initHeroAnimations();
  initScrollReveal();
  initMockupTelemetry();
  initScrollSpy();
  initCopyInstallCommand();
  initMobileMenu();
  // Only enable 3D tilt on non-touch devices
  if (!('ontouchstart' in window)) {
    init3DTiltEffect();
  }
});

/**
 * 0. THEME TOGGLE (Light/Dark Mode)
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

  // Check for saved preference or system preference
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

  // Listen for system theme changes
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
 * 1. HERO ENTRANCE ANIMATIONS (Staggered Fade-In)
 */
function initHeroAnimations() {
  const staggerItems = document.querySelectorAll('.hero-stagger');
  const mockupItem = document.querySelector('.mockup-fade');

  staggerItems.forEach((item) => {
    item.classList.add('animate');
  });

  if (mockupItem) {
    mockupItem.classList.add('animate');
  }
}

/**
 * 2. SCROLL REVEAL ANIMATIONS (IntersectionObserver for Tech Grid & Banner)
 */
function initScrollReveal() {
  const observerOptions = {
    root: null,
    rootMargin: '0px 0px -50px 0px',
    threshold: 0.15
  };

  const revealObserver = new IntersectionObserver((entries, observer) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        entry.target.classList.add('is-visible');
        observer.unobserve(entry.target);
      }
    });
  }, observerOptions);

  const revealCards = document.querySelectorAll('.reveal-card, .reveal-slide');
  revealCards.forEach((element) => {
    revealObserver.observe(element);
  });
}

/**
 * 3. INTERACTIVE TELEMETRY MOCKUP & POSE SIMULATION CANVAS
 *    Uses key body landmarks for posture detection demo
 */
function initMockupTelemetry() {
  const canvas = document.getElementById('poseCanvas');
  const postureStatusElement = document.getElementById('postureStatus');
  const statusIndicator = document.querySelector('.status-indicator');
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

  function drawSkeleton(advance = true) {
    const w = cssWidth;
    const h = cssHeight;
    if (!w || !h) return;

    ctx.clearRect(0, 0, w, h);

    if (advance && !reducedMotionQuery.matches) {
      angleOffset += 0.03;
    }

    // Scale skeleton proportionally to fit both desktop and compact mobile heights
    const scale = Math.min(1, h / 320, w / 340);
    const sway = reducedMotionQuery.matches ? 0 : Math.sin(angleOffset) * 6 * scale;
    const baseNeckY = h * 0.36;
    const alertShift = mode === 'alert'
      ? (18 + (reducedMotionQuery.matches ? 0 : Math.sin(angleOffset * 3) * 10)) * scale
      : 0;
    const neckY = baseNeckY + alertShift;

    // Head
    const headX = w / 2 + sway * 0.5;
    const headY = neckY - 42 * scale;

    // Neck
    const neckX = w / 2 + sway;

    // Shoulders
    const leftShoulderX = w / 2 - 62 * scale + sway;
    const rightShoulderX = w / 2 + 62 * scale + sway;
    const shoulderY = neckY + 26 * scale;

    // Elbows
    const leftElbowX = leftShoulderX - 32 * scale;
    const leftElbowY = shoulderY + 58 * scale;
    const rightElbowX = rightShoulderX + 32 * scale;
    const rightElbowY = shoulderY + 58 * scale;

    // Wrists
    const leftWristX = leftElbowX - 14 * scale;
    const leftWristY = leftElbowY + 44 * scale;
    const rightWristX = rightElbowX + 14 * scale;
    const rightWristY = rightElbowY + 44 * scale;

    // Spine / Torso
    const spineX = w / 2 + sway * 0.8;
    const spineY = shoulderY + 88 * scale;

    // Hip
    const leftHipX = w / 2 - 34 * scale + sway * 0.6;
    const rightHipX = w / 2 + 34 * scale + sway * 0.6;
    const hipY = spineY + 14 * scale;

    // Color Theme based on mode
    let strokeColor = '#7B2CBF';
    let jointColor = '#3B82F6';

    if (mode === 'alert') {
      strokeColor = '#EF4444';
      jointColor = '#F59E0B';
    } else if (mode === 'mesh') {
      strokeColor = '#38BDF8';
      jointColor = '#818CF8';
    }

    // If mesh mode, render analysis grid behind skeleton
    if (mode === 'mesh') {
      ctx.shadowBlur = 0;
      ctx.lineWidth = 0.5;
      ctx.strokeStyle = 'rgba(56, 189, 248, 0.15)';
      const step = Math.max(18, Math.round(25 * scale));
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

    ctx.shadowBlur = 12 * scale;
    ctx.shadowColor = strokeColor;

    // Draw Skeleton Lines
    ctx.lineWidth = Math.max(2, 3 * scale);
    ctx.strokeStyle = strokeColor;

    ctx.beginPath();
    ctx.moveTo(headX, headY);
    ctx.lineTo(neckX, neckY);
    ctx.moveTo(neckX, neckY);
    ctx.lineTo(leftShoulderX, shoulderY);
    ctx.moveTo(neckX, neckY);
    ctx.lineTo(rightShoulderX, shoulderY);
    ctx.moveTo(leftShoulderX, shoulderY);
    ctx.lineTo(leftElbowX, leftElbowY);
    ctx.lineTo(leftWristX, leftWristY);
    ctx.moveTo(rightShoulderX, shoulderY);
    ctx.lineTo(rightElbowX, rightElbowY);
    ctx.lineTo(rightWristX, rightWristY);
    ctx.moveTo(neckX, neckY);
    ctx.lineTo(spineX, spineY);
    ctx.moveTo(spineX, spineY);
    ctx.lineTo(leftHipX, hipY);
    ctx.moveTo(spineX, spineY);
    ctx.lineTo(rightHipX, hipY);
    ctx.stroke();

    // Head circle
    ctx.beginPath();
    ctx.arc(headX, headY, 17 * scale, 0, Math.PI * 2);
    ctx.strokeStyle = strokeColor;
    ctx.lineWidth = Math.max(1.8, 2.5 * scale);
    ctx.stroke();

    // Draw Joint Nodes
    const joints = [
      { x: neckX, y: neckY },
      { x: leftShoulderX, y: shoulderY },
      { x: rightShoulderX, y: shoulderY },
      { x: leftElbowX, y: leftElbowY },
      { x: rightElbowX, y: rightElbowY },
      { x: leftWristX, y: leftWristY },
      { x: rightWristX, y: rightWristY },
      { x: spineX, y: spineY },
      { x: leftHipX, y: hipY },
      { x: rightHipX, y: hipY }
    ];

    ctx.shadowBlur = 0;
    const jointRadius = Math.max(3.5, 5 * scale);
    joints.forEach((joint) => {
      ctx.beginPath();
      ctx.arc(joint.x, joint.y, jointRadius, 0, Math.PI * 2);
      ctx.fillStyle = jointColor;
      ctx.fill();
      ctx.lineWidth = Math.max(1.5, 2 * scale);
      ctx.strokeStyle = '#FFFFFF';
      ctx.stroke();
    });

    // Angle indicator for posture mode
    if (mode === 'posture' || mode === 'alert') {
      ctx.beginPath();
      ctx.arc(neckX, neckY, 24 * scale, Math.PI * 0.3, Math.PI * 0.7);
      ctx.strokeStyle = mode === 'alert' ? 'rgba(239,68,68,0.5)' : 'rgba(123,44,191,0.4)';
      ctx.lineWidth = 2;
      ctx.stroke();

      const angleVal = mode === 'alert'
        ? (15 + (reducedMotionQuery.matches ? 0 : Math.sin(angleOffset) * 5)).toFixed(0)
        : (3 + (reducedMotionQuery.matches ? 0 : Math.sin(angleOffset) * 2)).toFixed(0);
      ctx.font = `600 ${Math.max(10, Math.round(11 * scale))}px "Plus Jakarta Sans", sans-serif`;
      ctx.fillStyle = mode === 'alert' ? '#EF4444' : '#A78BFA';
      ctx.fillText(angleVal + '°', neckX + 26 * scale, neckY + 8 * scale);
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

  // Pause animation when canvas is off-screen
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

  // Control Mode Toggle Handler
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
        if (mode === 'alert') {
          postureStatusElement.innerText = '⚠ Inclinación detectada';
          postureStatusElement.style.color = '#EF4444';
          if (statusIndicator) statusIndicator.style.background = '#EF4444';
        } else if (mode === 'mesh') {
          postureStatusElement.innerText = '◎ Análisis Biomecánico';
          postureStatusElement.style.color = '#38BDF8';
          if (statusIndicator) statusIndicator.style.background = '#38BDF8';
        } else {
          postureStatusElement.innerText = '✓ Postura Optimizada';
          postureStatusElement.style.color = '#4ADE80';
          if (statusIndicator) statusIndicator.style.background = '#4ADE80';
        }
      }

      if (reducedMotionQuery.matches) {
        drawSkeleton(false);
      }
    });
  });
}

/**
 * 3B. NAVBAR SCROLL SPY (Active section highlight)
 */
function initScrollSpy() {
  const sections = document.querySelectorAll('section[id="features"], section[id="problem"], section[id="ods"]');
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
 * 3C. COPY INSTALL COMMAND ON DOWNLOAD PAGE
 */
function initCopyInstallCommand() {
  const copyBtn = document.getElementById('copyInstallBtn');
  const cmdEl = document.getElementById('installCmd');
  if (!copyBtn || !cmdEl) return;

  copyBtn.addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(cmdEl.textContent.trim());
      copyBtn.textContent = '¡Copiado!';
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
 * 4. ADVANCED 3D TILT EFFECT (Magnetic Hover)
 */
function init3DTiltEffect() {
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  const tiltElements = document.querySelectorAll('.tech-card, .ui-feature-box');

  tiltElements.forEach((el) => {
    let rafId = null;
    let lastEvent = null;

    function applyTilt() {
      rafId = null;
      if (!lastEvent) return;

      const rect = el.getBoundingClientRect();
      const x = lastEvent.clientX - rect.left;
      const y = lastEvent.clientY - rect.top;

      const centerX = rect.width / 2;
      const centerY = rect.height / 2;

      const tiltX = ((y - centerY) / centerY) * -5;
      const tiltY = ((x - centerX) / centerX) * 5;

      el.style.transform = `perspective(1000px) rotateX(${tiltX}deg) rotateY(${tiltY}deg) scale3d(1.02, 1.02, 1.02)`;
      el.style.transition = 'transform 0.1s ease';
      el.style.zIndex = '10';
    }

    el.addEventListener('mousemove', (e) => {
      lastEvent = e;
      if (!rafId) {
        rafId = requestAnimationFrame(applyTilt);
      }
    });

    el.addEventListener('mouseleave', () => {
      if (rafId) {
        cancelAnimationFrame(rafId);
        rafId = null;
      }
      lastEvent = null;
      el.style.transform = 'perspective(1000px) rotateX(0deg) rotateY(0deg) scale3d(1, 1, 1)';
      el.style.transition = 'transform 0.5s var(--ease-out-smooth)';
      el.style.zIndex = '1';
    });
  });
}

/**
 * 7. MOBILE MENU (Slide-in Panel with Overlay)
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
    if (closeBtn) {
      closeBtn.focus();
    }
  }

  function closeMenu(restoreFocus = true) {
    panel.classList.remove('active');
    overlay.classList.remove('active');
    panel.setAttribute('aria-hidden', 'true');
    document.body.style.overflow = '';
    toggleBtn.setAttribute('aria-expanded', 'false');
    if (restoreFocus) {
      toggleBtn.focus();
    }
  }

  toggleBtn.addEventListener('click', openMenu);
  if (closeBtn) closeBtn.addEventListener('click', () => closeMenu(true));
  overlay.addEventListener('click', () => closeMenu(true));

  // Close menu when a navigation link is clicked
  const navLinks = panel.querySelectorAll('.mobile-nav-link');
  navLinks.forEach((link) => {
    link.addEventListener('click', () => {
      closeMenu(false);
    });
  });

  // Keyboard handling: Escape to close & Tab focus trap inside open panel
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

  // Close menu if window resizes above mobile breakpoint
  window.addEventListener('resize', () => {
    if (window.innerWidth > 768 && panel.classList.contains('active')) {
      closeMenu(false);
    }
  });
}
