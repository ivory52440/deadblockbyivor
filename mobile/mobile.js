// DEAD BLOCK — Isolated Mobile Touch Controls (mobile/mobile.js)
// Automatically enables dual-joystick + touch action buttons on phones & tablets.
// Safe to delete/replace the mobile/ folder at any time without breaking PC gameplay!

(function () {
  const isTouchDevice =
    'ontouchstart' in window ||
    navigator.maxTouchPoints > 0 ||
    (window.matchMedia && window.matchMedia('(pointer: coarse)').matches);

  // Shared live mobile input state read by js/game.js if present
  const mobileInput = {
    enabled: false,
    mx: 0,
    my: 0,
    sprint: false,
    aiming: false,
    aimAngle: 0,
    firing: false
  };
  window.DeadBlockMobileInput = mobileInput;

  if (!isTouchDevice) return;

  mobileInput.enabled = true;
  document.body.classList.add('is-mobile-ui');

  // Force Landscape overlay when phone is held vertically + attempt Screen Orientation Lock
  const rotateOverlay = document.createElement('div');
  rotateOverlay.className = 'mob-rotate-overlay';
  rotateOverlay.id = 'mobRotateOverlay';
  rotateOverlay.innerHTML = `
    <div class="mob-rotate-icon">📱</div>
    <div class="mob-rotate-title">OKRENI MOBITEL VODORAVNO</div>
    <div class="mob-rotate-sub">DEAD BLOCK se na mobitelu igra u Landscape (vodoravnom) načinu.</div>
  `;
  document.body.appendChild(rotateOverlay);

  function tryLockLandscape() {
    try {
      if (screen.orientation && screen.orientation.lock) {
        screen.orientation.lock('landscape').catch(() => {});
      }
    } catch {}
  }
  window.addEventListener('touchstart', tryLockLandscape, { once: true, passive: true });
  tryLockLandscape();

  const shell = document.querySelector('.game-shell') || document.body;
  const wrap = document.createElement('div');
  wrap.className = 'mobile-controls hidden';
  wrap.id = 'mobileControls';
  wrap.innerHTML = `
    <div class="mob-actions-top">
      <button class="mob-btn mob-btn-wide mob-btn-accent" data-key="Tab" type="button">RUKSAK</button>
      <button class="mob-btn mob-btn-wide" data-key="KeyM" type="button">MAPA</button>
    </div>

    <div class="mob-joy-base mob-joy-left" id="mobJoyLeft">
      <div class="mob-joy-knob" id="mobJoyLeftKnob"></div>
      <span class="mob-joy-label">KRETANJE</span>
    </div>

    <div class="mob-actions-right">
      <button class="mob-btn mob-btn-accent" data-key="KeyE" type="button">E<span class="mob-btn-sub">VRATA</span></button>
      <button class="mob-btn" data-key="KeyR" type="button">R<span class="mob-btn-sub">PUNI</span></button>
      <button class="mob-btn" data-key="Space" type="button">DASH<span class="mob-btn-sub">IZBJEG</span></button>
      <button class="mob-btn" data-key="KeyF" type="button">F<span class="mob-btn-sub">BARIK.</span></button>
      <button class="mob-btn" data-key="KeyG" type="button">G<span class="mob-btn-sub">GRAN.</span></button>
      <button class="mob-btn mob-btn-heal" data-key="KeyH" type="button">H<span class="mob-btn-sub">HEAL</span></button>
    </div>

    <div class="mob-joy-base mob-joy-right" id="mobJoyRight">
      <div class="mob-joy-knob" id="mobJoyRightKnob"></div>
      <span class="mob-joy-label">CILJAJ / PUCAJ</span>
    </div>
  `;
  shell.appendChild(wrap);

  // Trigger synthetic keyboard events so mobile buttons reuse exact game logic!
  function fireKey(code) {
    window.dispatchEvent(new KeyboardEvent('keydown', { code, bubbles: true, cancelable: true }));
    setTimeout(() => {
      window.dispatchEvent(new KeyboardEvent('keyup', { code, bubbles: true, cancelable: true }));
    }, 60);
  }

  wrap.querySelectorAll('.mob-btn[data-key]').forEach((btn) => {
    const code = btn.getAttribute('data-key');
    btn.addEventListener('touchstart', (e) => {
      e.preventDefault();
      e.stopPropagation();
      fireKey(code);
    }, { passive: false });
    btn.addEventListener('click', (e) => {
      e.preventDefault();
      e.stopPropagation();
      fireKey(code);
    });
  });

  // Dual multi-touch virtual joysticks (independent touch IDs!)
  function bindJoystick(baseEl, knobEl, onUpdate, onEnd) {
    let activeTouchId = null;
    const maxRadius = 42;

    function updateFromTouch(touch) {
      const rect = baseEl.getBoundingClientRect();
      const cx = rect.left + rect.width / 2;
      const cy = rect.top + rect.height / 2;
      let dx = touch.clientX - cx;
      let dy = touch.clientY - cy;
      const dist = Math.hypot(dx, dy);
      const clamped = Math.min(dist, maxRadius);
      const ang = Math.atan2(dy, dx);
      const kx = Math.cos(ang) * clamped;
      const ky = Math.sin(ang) * clamped;
      knobEl.style.transform = `translate(${kx}px, ${ky}px)`;
      onUpdate(kx / maxRadius, ky / maxRadius, clamped / maxRadius, ang);
    }

    baseEl.addEventListener('touchstart', (e) => {
      e.preventDefault();
      e.stopPropagation();
      if (activeTouchId !== null) return;
      const t = e.changedTouches[0];
      activeTouchId = t.identifier;
      updateFromTouch(t);
    }, { passive: false });

    window.addEventListener('touchmove', (e) => {
      if (activeTouchId === null) return;
      for (let i = 0; i < e.changedTouches.length; i++) {
        const t = e.changedTouches[i];
        if (t.identifier === activeTouchId) {
          e.preventDefault();
          updateFromTouch(t);
          break;
        }
      }
    }, { passive: false });

    function handleEnd(e) {
      if (activeTouchId === null) return;
      for (let i = 0; i < e.changedTouches.length; i++) {
        if (e.changedTouches[i].identifier === activeTouchId) {
          activeTouchId = null;
          knobEl.style.transform = 'translate(0px, 0px)';
          onEnd();
          break;
        }
      }
    }

    window.addEventListener('touchend', handleEnd, { passive: true });
    window.addEventListener('touchcancel', handleEnd, { passive: true });
  }

  const joyLeft = document.getElementById('mobJoyLeft');
  const joyLeftKnob = document.getElementById('mobJoyLeftKnob');
  const joyRight = document.getElementById('mobJoyRight');
  const joyRightKnob = document.getElementById('mobJoyRightKnob');

  bindJoystick(
    joyLeft,
    joyLeftKnob,
    (nx, ny, mag) => {
      if (mag < 0.14) {
        mobileInput.mx = 0;
        mobileInput.my = 0;
        mobileInput.sprint = false;
      } else {
        mobileInput.mx = nx;
        mobileInput.my = ny;
        mobileInput.sprint = mag > 0.82;
      }
    },
    () => {
      mobileInput.mx = 0;
      mobileInput.my = 0;
      mobileInput.sprint = false;
    }
  );

  bindJoystick(
    joyRight,
    joyRightKnob,
    (nx, ny, mag, ang) => {
      if (mag > 0.16) {
        mobileInput.aiming = true;
        mobileInput.aimAngle = ang;
        mobileInput.firing = mag > 0.28;
        joyRight.classList.toggle('firing', mobileInput.firing);
      } else {
        mobileInput.firing = false;
        joyRight.classList.remove('firing');
      }
    },
    () => {
      mobileInput.aiming = false;
      mobileInput.firing = false;
      joyRight.classList.remove('firing');
    }
  );

  // Tap directly on game canvas to place buildings when in Build Mode!
  const canvas = document.getElementById('gameCanvas');
  if (canvas) {
    canvas.addEventListener('touchstart', (e) => {
      if (e.target !== canvas) return;
      const t = e.changedTouches[0];
      if (!t) return;
      const rect = canvas.getBoundingClientRect();
      if (window.DeadBlockOnMobileCanvasTap) {
        window.DeadBlockOnMobileCanvasTap(t.clientX - rect.left, t.clientY - rect.top);
      }
    }, { passive: true });
  }

  // Show touch controls ONLY during active gameplay (hide on menus/inventory/map/pause)
  function syncVisibility() {
    const hudTop = document.getElementById('hudTop');
    const overlays = [
      'startOverlay', 'skinOverlay', 'multiplayerOverlay',
      'optionsOverlay', 'settingsOverlay', 'inventoryOverlay',
      'bigMapOverlay', 'pauseOverlay', 'gameOverOverlay'
    ];
    const hudVisible = hudTop && !hudTop.classList.contains('hidden');
    const anyOverlayOpen = overlays.some((id) => {
      const node = document.getElementById(id);
      return node && !node.classList.contains('hidden');
    });
    const show = Boolean(hudVisible && !anyOverlayOpen);
    wrap.classList.toggle('hidden', !show);
    if (!show) {
      mobileInput.mx = 0;
      mobileInput.my = 0;
      mobileInput.firing = false;
      joyRight.classList.remove('firing');
    }
  }

  setInterval(syncVisibility, 120);
})();
