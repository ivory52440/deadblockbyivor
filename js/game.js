// DEAD BLOCK — Gritty Pixel Zombie Survival Engine (Infinite World + 1/7 Screen Height Scale)
// Features: Line-of-sight melee/combat checks (no wall exploits), visible Kevlar Vest & Tactical Helmet,
// articulated hands holding weapons with swing/recoil, blood decals, and atmospheric lighting.

(function () {
  const canvas = document.getElementById('gameCanvas');
  const ctx = canvas.getContext('2d');
  const miniCanvas = document.getElementById('minimapCanvas');
  const miniCtx = miniCanvas.getContext('2d');
  // Offscreen canvas for true directional flashlight cone & dynamic muzzle-flash night lighting!
  const lightCanvas = document.createElement('canvas');
  const lightCtx = lightCanvas.getContext('2d');

  // Target visual height of player & standard zombies in world units (24x32 hand-crafted pixel grid @ 3x -> 72x96 world!)
  const CHAR_WORLD_W = 72;
  const CHAR_WORLD_H = 96;
  const CHAR_VISUAL_H = 88; // Scaled dynamically to canvas.height / 7!

  const el = {
    hudTop: document.getElementById('hudTop'),
    hudBottom: document.getElementById('hudBottom'),
    hpText: document.getElementById('hpText'),
    hpFill: document.getElementById('hpFill'),
    armorLabel: document.getElementById('armorLabel'),
    armorText: document.getElementById('armorText'),
    armorFill: document.getElementById('armorFill'),
    stamFill: document.getElementById('stamFill'),
    dayBadge: document.getElementById('dayBadge'),
    phaseSub: document.getElementById('phaseSub'),
    locationPill: document.getElementById('locationPill'),
    killCount: document.getElementById('killCount'),
    woodCount: document.getElementById('woodCount'),
    grenadeCount: document.getElementById('grenadeCount'),
    interactPrompt: document.getElementById('interactPrompt'),
    waveBanner: document.getElementById('waveBanner'),
    activeWeaponName: document.getElementById('activeWeaponName'),
    ammoReadout: document.getElementById('ammoReadout'),
    reloadHint: document.getElementById('reloadHint'),
    weaponHotbar: document.getElementById('weaponHotbar'),
    startOverlay: document.getElementById('startOverlay'),
    pauseOverlay: document.getElementById('pauseOverlay'),
    gameOverOverlay: document.getElementById('gameOverOverlay'),
    gameOverStats: document.getElementById('gameOverStats'),
    bestRecordText: document.getElementById('bestRecordText'),
    btnStartGame: document.getElementById('btnStartGame'),
    btnResume: document.getElementById('btnResume'),
    btnRestartPause: document.getElementById('btnRestartPause'),
    btnRestartDead: document.getElementById('btnRestartDead'),
    btnMute: document.getElementById('btnMute'),
    btnPause: document.getElementById('btnPause')
  };

  const WEAPON_DEFS = [
    {
      id: 'bat',
      key: '1',
      icon: 'BAT',
      short: 'Palica',
      name: 'Bejzbol Palica',
      melee: true,
      damage: 44,
      range: 104,
      fireRate: 0.38,
      knockback: 460
    },
    {
      id: 'pistol',
      key: '2',
      icon: '9MM',
      short: 'Pištolj',
      name: 'Pištolj 9mm',
      melee: false,
      damage: 28,
      pellets: 1,
      spread: 0.045,
      speed: 1320,
      fireRate: 0.24,
      magSize: 12,
      reloadTime: 1.05,
      knockback: 165,
      recoil: 6,
      auto: false
    },
    {
      id: 'shotgun',
      key: '3',
      icon: '12G',
      short: 'Sačmar.',
      name: 'Sačmarica 12G',
      melee: false,
      damage: 21,
      pellets: 6,
      spread: 0.24,
      speed: 1200,
      fireRate: 0.72,
      magSize: 6,
      reloadTime: 1.45,
      knockback: 390,
      shake: 11,
      recoil: 14,
      auto: false
    },
    {
      id: 'smg',
      key: '4',
      icon: 'SMG',
      short: 'Uzi',
      name: 'SMG Uzi',
      melee: false,
      damage: 18,
      pellets: 1,
      spread: 0.11,
      speed: 1400,
      fireRate: 0.085,
      magSize: 30,
      reloadTime: 1.25,
      knockback: 100,
      shake: 3.6,
      recoil: 5,
      auto: true
    },
    {
      id: 'rifle',
      key: '5',
      icon: 'AK',
      short: 'AK-47',
      name: 'Jurišna Puška AK-47',
      melee: false,
      damage: 38,
      pellets: 1,
      spread: 0.035,
      speed: 1620,
      fireRate: 0.135,
      magSize: 24,
      reloadTime: 1.35,
      knockback: 230,
      shake: 5.5,
      recoil: 9,
      auto: true
    }
  ];

  // INPUT STATE
  const keys = {};
  const mouse = { x: 0, y: 0, down: false, justPressed: false };

  // GAME STATE
  let world = null;
  let activeChunks = [];
  let running = false;
  let paused = false;
  let gameOver = false;

  let player = null;
  let zombies = [];
  let bullets = [];
  let enemyShots = [];
  let grenades = [];
  let particles = [];
  let smokePuffs = [];
  let muzzleFlashes = [];
  let shockwaves = [];
  let bloodDecals = [];
  let scorchDecals = [];
  let shells = [];
  let floatTexts = [];
  let ambientMotes = [];
  let meleeSwingVisual = null;
  let screenFlash = 0;

  let camera = { x: 0, y: 0, shake: 0 };
  const DAY_DURATION = 180; // 3 full minutes of daytime exploration!
  let day = 1;
  let isNight = false;
  let phaseTimer = DAY_DURATION;
  let zombiesToSpawn = 0;
  let spawnCooldown = 0;
  let kills = 0;
  let bannerTimer = 0;
  let lastTime = 0;
  let animTime = 0;

  function formatTime(sec) {
    const s = Math.max(0, Math.ceil(sec));
    const m = Math.floor(s / 60);
    const r = s % 60;
    return `${m}:${String(r).padStart(2, '0')}`;
  }

  function getViewZoom() {
    const desiredCharPx = canvas.height / 7;
    return Math.max(0.65, Math.min(2.6, desiredCharPx / CHAR_VISUAL_H));
  }

  function loadBest() {
    try {
      return JSON.parse(localStorage.getItem('deadblock_best') || '{"day":1,"kills":0}');
    } catch {
      return { day: 1, kills: 0 };
    }
  }

  function saveBest(d, k) {
    const prev = loadBest();
    const next = { day: Math.max(prev.day, d), kills: Math.max(prev.kills, k) };
    try { localStorage.setItem('deadblock_best', JSON.stringify(next)); } catch {}
    el.bestRecordText.textContent = `REKORD: DAN ${next.day} • ${next.kills} ELIMINIRANIH`;
  }

  function resize() {
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
    lightCanvas.width = Math.max(1, Math.floor(canvas.width / 2));
    lightCanvas.height = Math.max(1, Math.floor(canvas.height / 2));
    ctx.imageSmoothingEnabled = false;
  }

  function initGame() {
    world = window.DeadBlockWorld.createWorld();
    const ts = world.TILE_SIZE;

    player = {
      x: 5.5 * ts,
      y: 8.8 * ts,
      radius: 17,
      angle: 0,
      hp: 100,
      maxHp: 100,
      vest: 0,
      maxVest: 35,
      helmet: 0,
      maxHelmet: 25,
      stamina: 100,
      wood: 5,
      grenades: 2,
      ammoReserve: 54,
      unlocked: { bat: true, pistol: true, shotgun: false, smg: false, rifle: false },
      mags: { pistol: 12, shotgun: 6, smg: 30, rifle: 24 },
      weaponIdx: 1,
      fireCd: 0,
      recoil: 0,
      reloadTimer: 0,
      dashTimer: 0,
      dashCd: 0,
      dashVx: 0,
      dashVy: 0,
      hurtFlash: 0,
      walkAnim: 0,
      moving: false
    };

    activeChunks = world.getActiveChunks(player.x, player.y, 2);

    zombies = [];
    bullets = [];
    enemyShots = [];
    grenades = [];
    particles = [];
    smokePuffs = [];
    muzzleFlashes = [];
    shockwaves = [];
    bloodDecals = [];
    scorchDecals = [];
    shells = [];
    floatTexts = [];
    meleeSwingVisual = null;
    screenFlash = 0;

    // Seed atmospheric drifting dust/ash particles across screen
    ambientMotes = [];
    for (let i = 0; i < 42; i++) {
      ambientMotes.push({
        x: Math.random() * 1800,
        y: Math.random() * 1100,
        vx: -14 - Math.random() * 22,
        vy: 5 + Math.random() * 14,
        size: Math.random() < 0.65 ? 2 : 3,
        phase: Math.random() * Math.PI * 2
      });
    }

    day = 1;
    isNight = false;
    phaseTimer = DAY_DURATION;
    zombiesToSpawn = 0;
    spawnCooldown = 0;
    kills = 0;
    paused = false;
    gameOver = false;
    running = true;

    const zoom = getViewZoom();
    camera.x = player.x - (canvas.width / zoom) / 2;
    camera.y = player.y - (canvas.height / zoom) / 2;
    camera.shake = 0;

    for (let i = 0; i < 6; i++) spawnZombie('walker');

    el.startOverlay.classList.add('hidden');
    el.pauseOverlay.classList.add('hidden');
    el.gameOverOverlay.classList.add('hidden');
    el.hudTop.classList.remove('hidden');
    el.hudBottom.classList.remove('hidden');

    showBanner('DAN 1 — PRONAĐI PRSLUK, KACIGU I ORUŽJE PRIJE NOĆI', true);
    renderHotbar();
    updateHUD();
  }

  function showBanner(text, isDayStyle = false) {
    el.waveBanner.textContent = text;
    el.waveBanner.classList.toggle('day', isDayStyle);
    el.waveBanner.classList.remove('hidden');
    bannerTimer = 3.2;
  }

  function addFloatText(x, y, text, color = '#fff') {
    floatTexts.push({ x, y, text, color, life: 1.0, vy: -58 });
  }

  function spawnParticles(x, y, color, count = 8, speed = 220, size = 7) {
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const sp = (0.3 + Math.random() * 0.85) * speed;
      particles.push({
        x, y,
        vx: Math.cos(a) * sp,
        vy: Math.sin(a) * sp,
        life: 0.25 + Math.random() * 0.35,
        maxLife: 0.6,
        color,
        size: Math.max(3, size + (Math.random() * 4 - 2))
      });
    }
  }

  function addBloodDecal(x, y, color = '#4d1111', radius = 14) {
    bloodDecals.push({
      x: x + (Math.random() - 0.5) * 16,
      y: y + (Math.random() - 0.5) * 12,
      rx: radius * (0.7 + Math.random() * 0.6),
      ry: radius * (0.45 + Math.random() * 0.35),
      color
    });
    if (bloodDecals.length > 130) bloodDecals.shift();
  }

  function addScorchDecal(x, y, radius = 64) {
    scorchDecals.push({ x, y, r: radius });
    if (scorchDecals.length > 40) scorchDecals.shift();
  }

  function spawnSmoke(x, y, count = 4, size = 14, color = 'rgba(130,136,146,0.45)', speed = 55) {
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const sp = (0.25 + Math.random() * 0.75) * speed;
      smokePuffs.push({
        x: x + (Math.random() - 0.5) * 10,
        y: y + (Math.random() - 0.5) * 10,
        vx: Math.cos(a) * sp - 12,
        vy: Math.sin(a) * sp - 24 - Math.random() * 24,
        size: size * (0.65 + Math.random() * 0.6),
        grow: 18 + Math.random() * 22,
        life: 0.45 + Math.random() * 0.55,
        maxLife: 1.0,
        color
      });
    }
  }

  function spawnSparks(x, y, baseAngle, count = 7, speed = 260) {
    for (let i = 0; i < count; i++) {
      const a = baseAngle + (Math.random() - 0.5) * 1.4;
      const sp = (0.4 + Math.random() * 0.9) * speed;
      particles.push({
        x, y,
        vx: Math.cos(a) * sp,
        vy: Math.sin(a) * sp,
        life: 0.14 + Math.random() * 0.22,
        maxLife: 0.36,
        color: Math.random() < 0.5 ? '#fff3b0' : '#ff9a36',
        size: Math.random() < 0.6 ? 3 : 4
      });
    }
  }

  // LINE-OF-SIGHT RAYCAST: Checks whether any wall or closed/barricaded door lies between (x1,y1) and (x2,y2)!
  // Prevents hitting zombies through walls with the baseball bat, shooting through thin walls, or zombie wall bites!
  function hasLineOfSight(x1, y1, x2, y2) {
    const ts = world.TILE_SIZE;
    const dx = x2 - x1;
    const dy = y2 - y1;
    const dist = Math.hypot(dx, dy);
    if (dist < 1) return true;
    const steps = Math.ceil(dist / 8);
    for (let i = 1; i <= steps; i++) {
      const t = i / steps;
      const sx = x1 + dx * t;
      const sy = y1 + dy * t;
      const tx = Math.floor(sx / ts);
      const ty = Math.floor(sy / ts);
      if (world.isProjectileBlocked(tx, ty)) {
        return false;
      }
    }
    return true;
  }

  // Check if line segment (x1,y1)-(x2,y2) intersects an axis-aligned rectangle [rx1,ry1,rx2,ry2]
  function segmentIntersectsRect(x1, y1, x2, y2, rx1, ry1, rx2, ry2) {
    let t0 = 0, t1 = 1;
    const dx = x2 - x1;
    const dy = y2 - y1;
    const checks = [
      [-dx, x1 - rx1],
      [dx, rx2 - x1],
      [-dy, y1 - ry1],
      [dy, ry2 - y1]
    ];
    for (const [p, q] of checks) {
      if (Math.abs(p) < 1e-6) {
        if (q < 0) return false;
      } else {
        const r = q / p;
        if (p < 0) {
          if (r > t1) return false;
          if (r > t0) t0 = r;
        } else {
          if (r < t0) return false;
          if (r < t1) t1 = r;
        }
      }
    }
    return t0 <= t1;
  }

  function getDoorsForBuilding(bldg) {
    const list = [];
    for (const chunk of activeChunks) {
      for (const d of chunk.doors) {
        if (d.buildingId === bldg.id) list.push(d);
      }
    }
    return list;
  }

  function getDoorWaypoints(door, bldg, ts) {
    const cx = (door.tx + 0.5) * ts;
    const cy = (door.ty + 0.5) * ts;
    let nx = 0, ny = 0;
    if (door.ty === bldg.y) ny = -1;
    else if (door.ty === bldg.y + bldg.h - 1) ny = 1;
    else if (door.tx === bldg.x) nx = -1;
    else if (door.tx === bldg.x + bldg.w - 1) nx = 1;
    return {
      cx,
      cy,
      outX: cx + nx * ts * 1.05,
      outY: cy + ny * ts * 1.05,
      inX: cx - nx * ts * 0.95,
      inY: cy - ny * ts * 0.95
    };
  }

  // Compute smart navigation target for a zombie so it actively routes around buildings & breaks down doors!
  function getZombieNavTarget(z, playerBldg, ts) {
    const zBldg = world.getBuildingAtPixel(z.x, z.y);

    // 1. If zombie is inside a DIFFERENT building than the player, exit through its nearest door first
    if (zBldg && (!playerBldg || zBldg.id !== playerBldg.id)) {
      const zDoors = getDoorsForBuilding(zBldg);
      if (zDoors.length > 0) {
        let bestDoor = zDoors[0];
        let bestScore = Infinity;
        for (const d of zDoors) {
          const wp = getDoorWaypoints(d, zBldg, ts);
          const sc = Math.hypot(wp.cx - z.x, wp.cy - z.y) + (!d.open ? 90 : 0) + (d.barricadeHp > 0 ? 140 : 0);
          if (sc < bestScore) { bestScore = sc; bestDoor = d; }
        }
        const wp = getDoorWaypoints(bestDoor, zBldg, ts);
        if (!bestDoor.open || bestDoor.barricadeHp > 0) {
          return { x: wp.cx, y: wp.cy, door: bestDoor, doorWp: wp };
        }
        return { x: wp.outX, y: wp.outY, door: null, doorWp: null };
      }
    }

    // 2. If player is inside a building and zombie is outside, route around walls directly to the building's door!
    if (playerBldg && (!zBldg || zBldg.id !== playerBldg.id)) {
      const bDoors = getDoorsForBuilding(playerBldg);
      if (bDoors.length > 0) {
        let bestDoor = bDoors[0];
        let bestWp = getDoorWaypoints(bestDoor, playerBldg, ts);
        let bestScore = Infinity;
        for (const d of bDoors) {
          const wp = getDoorWaypoints(d, playerBldg, ts);
          // Prefer closer doors, with a small bonus for doors already broken open
          const sc = Math.hypot(wp.outX - z.x, wp.outY - z.y) - (d.open && d.barricadeHp <= 0 ? 110 : 0);
          if (sc < bestScore) { bestScore = sc; bestDoor = d; bestWp = wp; }
        }

        const distToDoor = Math.hypot(bestWp.cx - z.x, bestWp.cy - z.y);
        if (distToDoor < ts * 1.45) {
          if (!bestDoor.open || bestDoor.barricadeHp > 0) {
            return { x: bestWp.cx, y: bestWp.cy, door: bestDoor, doorWp: bestWp };
          }
          // Door is open — step right through the doorway into the building!
          return { x: bestWp.inX, y: bestWp.inY, door: null, doorWp: null };
        }

        const bLeft = playerBldg.x * ts + 4;
        const bTop = playerBldg.y * ts + 4;
        const bRight = (playerBldg.x + playerBldg.w) * ts - 4;
        const bBottom = (playerBldg.y + playerBldg.h) * ts - 4;

        // If clear sightline around the building straight to the front of the door, head there directly!
        if (!segmentIntersectsRect(z.x, z.y, bestWp.outX, bestWp.outY, bLeft, bTop, bRight, bBottom)) {
          return { x: bestWp.outX, y: bestWp.outY, door: bestDoor, doorWp: bestWp };
        }

        // Otherwise, navigate cleanly around the nearest outer corner of the building toward the door!
        const pad = ts * 0.85;
        const corners = [
          { x: playerBldg.x * ts - pad, y: playerBldg.y * ts - pad },
          { x: (playerBldg.x + playerBldg.w) * ts + pad, y: playerBldg.y * ts - pad },
          { x: playerBldg.x * ts - pad, y: (playerBldg.y + playerBldg.h) * ts + pad },
          { x: (playerBldg.x + playerBldg.w) * ts + pad, y: (playerBldg.y + playerBldg.h) * ts + pad }
        ];
        let bestCorner = null;
        let bestCornerScore = Infinity;
        for (const c of corners) {
          if (Math.hypot(c.x - z.x, c.y - z.y) < 28) continue;
          if (!segmentIntersectsRect(z.x, z.y, c.x, c.y, bLeft, bTop, bRight, bBottom)) {
            const sc = Math.hypot(c.x - z.x, c.y - z.y) * 0.75 + Math.hypot(c.x - bestWp.outX, c.y - bestWp.outY);
            if (sc < bestCornerScore) { bestCornerScore = sc; bestCorner = c; }
          }
        }
        if (bestCorner) {
          return { x: bestCorner.x, y: bestCorner.y, door: bestDoor, doorWp: bestWp };
        }
        return { x: bestWp.outX, y: bestWp.outY, door: bestDoor, doorWp: bestWp };
      }
    }

    // 3. Same space (both outside or both inside the same building) -> chase player directly!
    return { x: player.x, y: player.y, door: null, doorWp: null };
  }

  function bashDoor(z, door, ts) {
    z.attackCd = 0.8;
    const dcx = (door.tx + 0.5) * ts;
    const dcy = (door.ty + 0.5) * ts;
    if (door.barricadeHp > 0) {
      door.barricadeHp = Math.max(0, door.barricadeHp - z.damage * 1.6);
      spawnParticles(dcx, dcy - 18, '#997142', 7, 160, 6);
      window.retroSFX.barricade();
      if (door.barricadeHp <= 0) addFloatText(dcx, dcy - 36, 'BARIKADA SRUŠENA!', '#e05252');
    } else if (!door.open) {
      if (door.lockHp === undefined) door.lockHp = 30;
      door.lockHp -= z.damage;
      spawnParticles(dcx, dcy - 18, '#66452e', 6, 140, 5);
      window.retroSFX.barricade();
      if (door.lockHp <= 0) {
        door.open = true;
        door.lockHp = 30;
        window.retroSFX.door();
        spawnParticles(dcx, dcy - 18, '#8f5d34', 10, 170, 6);
        addFloatText(dcx, dcy - 36, 'VRATA RAZBIJENA!', '#e05252');
      }
    }
  }

  function moveWithCollision(ent, dx, dy, isZombie = false) {
    if (!world.isCircleBlocked(ent.x + dx, ent.y, ent.radius, isZombie)) {
      ent.x += dx;
    }
    if (!world.isCircleBlocked(ent.x, ent.y + dy, ent.radius, isZombie)) {
      ent.y += dy;
    }
  }

  function findSpawnRingPoint(radius = 20) {
    const zoom = getViewZoom();
    const halfDiag = Math.hypot(canvas.width / zoom, canvas.height / zoom) * 0.5;
    const minDist = Math.max(580, halfDiag + 140);
    const maxDist = minDist + 420;

    for (let tries = 0; tries < 36; tries++) {
      const ang = Math.random() * Math.PI * 2;
      const dist = minDist + Math.random() * (maxDist - minDist);
      const cx = player.x + Math.cos(ang) * dist;
      const cy = player.y + Math.sin(ang) * dist;
      if (!world.isCircleBlocked(cx, cy, radius, true) && !world.getBuildingAtPixel(cx, cy)) {
        return { x: cx, y: cy };
      }
    }
    return null;
  }

  function spawnZombie(forcedType = null) {
    let type = forcedType;
    if (!type) {
      const roll = Math.random();
      if (day >= 3 && roll < 0.14) type = 'brute';
      else if (day >= 2 && roll < 0.3) type = 'spitter';
      else if (roll < 0.55) type = 'runner';
      else type = 'walker';
    }

    const scale = 1 + (day - 1) * 0.14;
    const stats = {
      walker:  { hp: Math.round(62 * scale),  speed: 136 + day * 5, damage: 11, radius: 17, w: 72, h: 96 },
      runner:  { hp: Math.round(42 * scale),  speed: 235 + day * 7, damage: 9,  radius: 16, w: 72, h: 90 },
      brute:   { hp: Math.round(215 * scale), speed: 102 + day * 4, damage: 24, radius: 24, w: 90, h: 114 },
      spitter: { hp: Math.round(58 * scale),  speed: 148 + day * 4, damage: 12, radius: 17, w: 72, h: 96 }
    }[type];

    const pt = findSpawnRingPoint(stats.radius + 4);
    if (!pt) return;

    zombies.push({
      type,
      x: pt.x,
      y: pt.y,
      hp: stats.hp,
      maxHp: stats.hp,
      speed: stats.speed,
      damage: stats.damage,
      radius: stats.radius,
      w: stats.w,
      h: stats.h,
      vx: 0,
      vy: 0,
      attackCd: 0,
      spitCd: 1.8 + Math.random() * 1.4,
      hurtFlash: 0,
      wobble: Math.random() * Math.PI * 2
    });
  }

  function respawnDailyLoot() {
    const loots = [
      { kind: 'ammo', amount: 24, label: '+24 Metaka' },
      { kind: 'medkit', amount: 45, label: '+45 HP Medkit' },
      { kind: 'wood', amount: 4, label: '+4 Drva' },
      { kind: 'vest', amount: 35, label: 'Pancirni Prsluk (+35)' },
      { kind: 'helmet', amount: 25, label: 'Taktička Kaciga (+25)' }
    ];
    for (const loot of loots) {
      for (let tries = 0; tries < 20; tries++) {
        const ang = Math.random() * Math.PI * 2;
        const dist = 240 + Math.random() * 540;
        const lx = player.x + Math.cos(ang) * dist;
        const ly = player.y + Math.sin(ang) * dist;
        if (!world.isCircleBlocked(lx, ly, 16, false)) {
          world.addPickup({ x: lx, y: ly, ...loot, bobPhase: Math.random() * 6 });
          break;
        }
      }
    }
  }

  function getActiveWeapon() {
    return WEAPON_DEFS[player.weaponIdx];
  }

  function switchWeapon(idx) {
    if (idx < 0 || idx >= WEAPON_DEFS.length) return;
    const w = WEAPON_DEFS[idx];
    if (!player.unlocked[w.id]) return;
    if (player.weaponIdx !== idx) {
      player.weaponIdx = idx;
      player.reloadTimer = 0;
      renderHotbar();
      updateHUD();
    }
  }

  function startReload() {
    const w = getActiveWeapon();
    if (w.melee || player.reloadTimer > 0) return;
    if (player.mags[w.id] >= w.magSize || player.ammoReserve <= 0) return;
    player.reloadTimer = w.reloadTime;
    window.retroSFX.reload();
    addFloatText(player.x, player.y - 94, 'PUNJENJE...', '#d9b54a');
  }

  function getAllNearbyBarrels() {
    const list = [];
    for (const c of activeChunks) {
      for (const b of c.barrels) if (!b.exploded) list.push(b);
    }
    return list;
  }

  function fireWeapon() {
    const w = getActiveWeapon();
    if (player.fireCd > 0 || player.reloadTimer > 0) return;

    const shoulderY = player.y - 36;

    if (w.melee) {
      player.fireCd = w.fireRate;
      window.retroSFX.meleeSwing();
      meleeSwingVisual = { angle: player.angle, timer: 0.18, duration: 0.18 };

      for (const z of zombies) {
        const dx = z.x - player.x;
        const dy = z.y - player.y;
        const dist = Math.hypot(dx, dy);
        if (dist <= w.range + z.radius) {
          let diff = Math.atan2(dy, dx) - player.angle;
          while (diff > Math.PI) diff -= Math.PI * 2;
          while (diff < -Math.PI) diff += Math.PI * 2;
          if (Math.abs(diff) < 1.1) {
            // BUG FIX: Check line of sight so melee NEVER hits through walls or closed doors!
            if (hasLineOfSight(player.x, player.y, z.x, z.y)) {
              damageZombie(z, w.damage, Math.cos(player.angle) * w.knockback, Math.sin(player.angle) * w.knockback);
            }
          }
        }
      }
      for (const b of getAllNearbyBarrels()) {
        if (Math.hypot(b.x - player.x, b.y - player.y) < w.range + 28) {
          if (hasLineOfSight(player.x, player.y, b.x, b.y)) {
            damageBarrel(b, 20);
          }
        }
      }
      return;
    }

    if (player.mags[w.id] <= 0) {
      player.fireCd = 0.25;
      window.retroSFX.emptyClick();
      if (player.ammoReserve > 0) startReload();
      else addFloatText(player.x, player.y - 96, 'NEMA METAKA!', '#e05252');
      return;
    }

    player.mags[w.id]--;
    player.fireCd = w.fireRate;
    player.recoil = Math.min(16, (player.recoil || 0) + (w.recoil || 6));
    camera.shake = Math.max(camera.shake, w.shake || 3);

    if (w.id === 'pistol') window.retroSFX.shootPistol();
    else if (w.id === 'shotgun') window.retroSFX.shootShotgun();
    else if (w.id === 'smg') window.retroSFX.shootSmg();
    else window.retroSFX.shootRifle();

    const hold = window.PIXEL_SPRITES.WEAPON_HOLD[w.id];
    const mDist = hold ? hold.muzzleDist : 48;
    const rawMuzzleX = player.x + Math.cos(player.angle) * mDist;
    const rawMuzzleY = shoulderY + Math.sin(player.angle) * mDist;

    // Prevent barrel-clipping bullets through walls when standing flush against a wall
    const footMuzzleX = player.x + Math.cos(player.angle) * mDist;
    const footMuzzleY = player.y + Math.sin(player.angle) * mDist;
    const muzzleClear = hasLineOfSight(player.x, player.y, footMuzzleX, footMuzzleY);
    const spawnX = muzzleClear ? rawMuzzleX : player.x + Math.cos(player.angle) * 8;
    const spawnY = muzzleClear ? rawMuzzleY : shoulderY + Math.sin(player.angle) * 8;

    // Dynamic crisp pixel muzzle flash + light burst + wispy gunpowder smoke!
    muzzleFlashes.push({
      x: spawnX,
      y: spawnY,
      angle: player.angle,
      life: 0.065,
      maxLife: 0.065,
      scale: w.id === 'shotgun' ? 1.55 : w.id === 'rifle' ? 1.25 : 0.95
    });
    spawnSparks(spawnX, spawnY, player.angle, w.id === 'shotgun' ? 10 : 4, 300);
    spawnSmoke(spawnX, spawnY, w.id === 'shotgun' ? 5 : 2, w.id === 'shotgun' ? 16 : 10, 'rgba(175,180,188,0.42)', 48);

    // Bouncing 3D brass shell casing with gravity!
    const ejectAngle = player.angle + Math.PI / 2 + (Math.random() - 0.5) * 0.55;
    shells.push({
      x: player.x + Math.cos(player.angle) * 16,
      y: player.y - 10 + Math.sin(player.angle) * 12,
      z: 30,
      vx: Math.cos(ejectAngle) * (95 + Math.random() * 75),
      vy: Math.sin(ejectAngle) * (95 + Math.random() * 75),
      vz: 110 + Math.random() * 65,
      rot: Math.random() * Math.PI,
      vrot: (Math.random() - 0.5) * 18,
      isRedShell: w.id === 'shotgun',
      life: 3.8
    });

    for (let i = 0; i < (w.pellets || 1); i++) {
      const a = player.angle + (Math.random() - 0.5) * w.spread;
      bullets.push({
        x: spawnX,
        y: spawnY,
        prevX: spawnX,
        prevY: spawnY,
        vx: Math.cos(a) * w.speed,
        vy: Math.sin(a) * w.speed,
        angle: a,
        caliber: w.id,
        damage: w.damage,
        knockback: w.knockback,
        life: w.id === 'shotgun' ? 0.36 : 0.72
      });
    }

    if (player.mags[w.id] === 0 && player.ammoReserve > 0) startReload();
    updateHUD();
  }

  function throwGrenade() {
    if (player.grenades <= 0) {
      addFloatText(player.x, player.y - 96, 'NEMA GRANATA!', '#e05252');
      return;
    }
    player.grenades--;
    window.retroSFX.dash();
    const speed = 640;
    grenades.push({
      x: player.x + Math.cos(player.angle) * 24,
      y: player.y - 10 + Math.sin(player.angle) * 24,
      z: 36,
      vx: Math.cos(player.angle) * speed,
      vy: Math.sin(player.angle) * speed,
      vz: 210,
      fuse: 1.15
    });
    updateHUD();
  }

  function triggerExplosion(ex, ey, radius = 240, maxDmg = 175) {
    window.retroSFX.explosion();
    camera.shake = Math.max(camera.shake, 24);
    screenFlash = 0.22;
    addScorchDecal(ex, ey, radius * 0.36);

    // Expanding shockwave blast ring + dynamic fire flash!
    shockwaves.push({ x: ex, y: ey, r: 18, maxR: radius * 1.08, life: 0.34, maxLife: 0.34 });
    muzzleFlashes.push({ x: ex, y: ey - 10, angle: 0, life: 0.22, maxLife: 0.22, scale: 4.5, isBlast: true });

    // Multi-layered fireball sparks & rising black/gray explosion smoke plumes!
    spawnParticles(ex, ey - 10, '#fff5cc', 14, 340, 8);
    spawnParticles(ex, ey - 10, '#ff6d24', 32, 480, 11);
    spawnParticles(ex, ey - 10, '#d92b1c', 22, 360, 10);
    spawnSmoke(ex, ey - 12, 14, 28, 'rgba(38,40,46,0.68)', 110);
    spawnSmoke(ex, ey - 18, 8, 22, 'rgba(235,120,40,0.45)', 75);

    for (let i = zombies.length - 1; i >= 0; i--) {
      const z = zombies[i];
      const d = Math.hypot(z.x - ex, z.y - ey);
      if (d < radius) {
        const dmg = Math.round(maxDmg * (1 - d / (radius * 1.15)));
        const ang = Math.atan2(z.y - ey, z.x - ex);
        damageZombie(z, dmg, Math.cos(ang) * 580, Math.sin(ang) * 580);
      }
    }

    for (const b of getAllNearbyBarrels()) {
      if (!b.exploded && Math.hypot(b.x - ex, b.y - ey) < radius) {
        b.exploded = true;
        setTimeout(() => triggerExplosion(b.x, b.y, 250, 195), 90);
      }
    }

    const pd = Math.hypot(player.x - ex, player.y - ey);
    if (pd < radius * 0.72) {
      hurtPlayer(Math.round(28 * (1 - pd / radius)));
    }
  }

  function damageBarrel(b, dmg) {
    if (b.exploded) return;
    b.hp -= dmg;
    spawnParticles(b.x, b.y - 24, '#e8b948', 5, 160, 6);
    if (b.hp <= 0) {
      b.exploded = true;
      triggerExplosion(b.x, b.y, 250, 195);
    }
  }

  function damageZombie(z, dmg, kbx = 0, kby = 0) {
    const isCrit = Math.random() < 0.14;
    const finalDmg = isCrit ? Math.round(dmg * 1.5) : dmg;
    z.hp -= finalDmg;
    z.hurtFlash = 0.12;
    z.vx += kbx;
    z.vy += kby;
    window.retroSFX.zombieHit();

    const bloodCol = z.type === 'spitter' ? '#4d8a32' : '#7a1919';
    // Directional arterial blood mist & droplets following impact knockback!
    const sprayAng = Math.hypot(kbx, kby) > 1 ? Math.atan2(kby, kbx) : Math.random() * Math.PI * 2;
    for (let i = 0; i < 9; i++) {
      const a = sprayAng + (Math.random() - 0.5) * 0.9;
      const sp = 90 + Math.random() * 240;
      particles.push({
        x: z.x,
        y: z.y - 38 + (Math.random() - 0.5) * 14,
        vx: Math.cos(a) * sp,
        vy: Math.sin(a) * sp,
        life: 0.22 + Math.random() * 0.28,
        maxLife: 0.5,
        color: i % 3 === 0 ? '#a81e1e' : bloodCol,
        size: 3 + Math.floor(Math.random() * 4)
      });
    }
    if (Math.random() < 0.65) addBloodDecal(z.x + Math.cos(sprayAng) * 14, z.y + Math.sin(sprayAng) * 8, z.type === 'spitter' ? '#2d4f1e' : '#4a1010', 11);
    addFloatText(z.x, z.y - z.h - 4, isCrit ? `-${finalDmg}!` : `-${finalDmg}`, isCrit ? '#e8c252' : '#d95b5b');

    if (z.hp <= 0) {
      kills++;
      window.retroSFX.zombieDie();
      spawnParticles(z.x, z.y - 36, bloodCol, 16, 260, 9);
      addBloodDecal(z.x, z.y, z.type === 'spitter' ? '#2c541e' : '#4f0e0e', 22);
      const dropRoll = Math.random();
      if (dropRoll < 0.28) {
        const drop =
          dropRoll < 0.13 ? { kind: 'ammo', amount: 14, label: '+14 Metaka' }
          : dropRoll < 0.19 ? { kind: 'wood', amount: 2, label: '+2 Drva' }
          : dropRoll < 0.23 ? { kind: 'medkit', amount: 25, label: '+25 HP' }
          : dropRoll < 0.26 ? { kind: 'helmet', amount: 25, label: 'Taktička Kaciga (+25)' }
          : { kind: 'grenade', amount: 1, label: '+1 Granata' };
        world.addPickup({ x: z.x, y: z.y, ...drop, bobPhase: Math.random() * 6 });
      }
      const idx = zombies.indexOf(z);
      if (idx >= 0) zombies.splice(idx, 1);
      updateHUD();
    }
  }

  function hurtPlayer(dmg) {
    if (player.dashTimer > 0 || gameOver) return;
    let remaining = dmg;
    const totalArmor = player.vest + player.helmet;

    if (totalArmor > 0) {
      let toAbsorb = Math.min(totalArmor, Math.ceil(dmg * 0.65));
      remaining -= toAbsorb;

      // Kevlar Vest absorbs first, then Tactical Helmet!
      if (player.vest > 0 && toAbsorb > 0) {
        const used = Math.min(player.vest, toAbsorb);
        player.vest -= used;
        toAbsorb -= used;
        if (player.vest === 0) addFloatText(player.x, player.y - 114, 'PRSLUK UNIŠTEN!', '#ff8c42');
      }
      if (player.helmet > 0 && toAbsorb > 0) {
        const used = Math.min(player.helmet, toAbsorb);
        player.helmet -= used;
        toAbsorb -= used;
        if (player.helmet === 0) addFloatText(player.x, player.y - 114, 'KACIGA UNIŠTENA!', '#ff8c42');
      }
    }

    player.hp = Math.max(0, player.hp - remaining);
    player.hurtFlash = 0.22;
    camera.shake = Math.max(camera.shake, 11);
    window.retroSFX.playerHurt();
    addBloodDecal(player.x, player.y, '#591010', 11);
    addFloatText(player.x, player.y - 96, `-${dmg}`, '#e04848');
    updateHUD();

    if (player.hp <= 0) triggerGameOver();
  }

  function triggerGameOver() {
    gameOver = true;
    running = false;
    saveBest(day, kills);
    el.gameOverStats.innerHTML = `
      <div>Preživljeno dana: <strong>${day}</strong></div>
      <div>Eliminiranih zombija: <strong>${kills}</strong></div>
      <div>Otključana oružja: <strong>${Object.values(player.unlocked).filter(Boolean).length} / 5</strong></div>
      <div>Istraženih sektora: <strong>${world.chunks.size}</strong></div>
    `;
    el.gameOverOverlay.classList.remove('hidden');
  }

  function applyLoot(loot) {
    if (loot.kind === 'medkit') {
      player.hp = Math.min(player.maxHp, player.hp + loot.amount);
      window.retroSFX.heal();
      addFloatText(player.x, player.y - 96, loot.label, '#6fd678');
    } else if (loot.kind === 'vest') {
      player.vest = player.maxVest;
      window.retroSFX.pickup();
      addFloatText(player.x, player.y - 96, 'OBUČEN PRSLUK!', '#70b8e8');
    } else if (loot.kind === 'helmet') {
      player.helmet = player.maxHelmet;
      window.retroSFX.pickup();
      addFloatText(player.x, player.y - 96, 'STAVLJENA KACIGA!', '#89c497');
    } else if (loot.kind === 'ammo') {
      player.ammoReserve += loot.amount;
      window.retroSFX.pickup();
      addFloatText(player.x, player.y - 96, loot.label, '#e0bf52');
    } else if (loot.kind === 'wood') {
      player.wood += loot.amount;
      window.retroSFX.pickup();
      addFloatText(player.x, player.y - 96, loot.label, '#ba8c52');
    } else if (loot.kind === 'grenade') {
      player.grenades += loot.amount;
      window.retroSFX.pickup();
      addFloatText(player.x, player.y - 96, loot.label, '#e08942');
    } else if (loot.kind === 'weapon') {
      const idx = WEAPON_DEFS.findIndex((w) => w.id === loot.weaponId);
      if (idx >= 0) {
        const wasLocked = !player.unlocked[loot.weaponId];
        player.unlocked[loot.weaponId] = true;
        player.ammoReserve += 24;
        window.retroSFX.pickup();
        if (wasLocked) {
          switchWeapon(idx);
          showBanner(`NOVO ORUŽJE: ${WEAPON_DEFS[idx].name.toUpperCase()}`, true);
        } else {
          addFloatText(player.x, player.y - 96, '+24 Metaka', '#e0bf52');
        }
        renderHotbar();
      }
    }
    updateHUD();
  }

  function getNearestInteractable() {
    const ts = world.TILE_SIZE;
    let best = null;
    let bestDist = 128;

    for (const chunk of activeChunks) {
      for (const c of chunk.crates) {
        if (c.opened) continue;
        const d = Math.hypot(c.x - player.x, c.y - player.y);
        if (d < bestDist && hasLineOfSight(player.x, player.y, c.x, c.y)) {
          bestDist = d;
          best = { kind: 'crate', obj: c };
        }
      }
      for (const door of chunk.doors) {
        const dx = (door.tx + 0.5) * ts;
        const dy = (door.ty + 0.5) * ts;
        const d = Math.hypot(dx - player.x, dy - player.y);
        if (d < bestDist) { bestDist = d; best = { kind: 'door', obj: door }; }
      }
    }
    return best;
  }

  function handleInteract() {
    const target = getNearestInteractable();
    if (!target) return;

    if (target.kind === 'crate') {
      target.obj.opened = true;
      spawnParticles(target.obj.x, target.obj.y - 20, '#8f6434', 12, 200, 7);
      applyLoot(target.obj.loot);
      return;
    }

    if (target.kind === 'door') {
      const d = target.obj;
      const ts = world.TILE_SIZE;
      const dcx = (d.tx + 0.5) * ts;
      const dcy = (d.ty + 0.5) * ts;

      if (d.barricadeHp > 0) {
        d.barricadeHp = 0;
        d.open = true;
        window.retroSFX.door();
        addFloatText(dcx, dcy - 34, 'BARIKADA UKLONJENA', '#e0bf52');
      } else {
        d.open = !d.open;
        if (!d.open) d.lockHp = 30;
        window.retroSFX.door();
      }
    }
  }

  function handleBarricade() {
    const target = getNearestInteractable();
    if (!target || target.kind !== 'door') return;
    const d = target.obj;
    const ts = world.TILE_SIZE;
    const dcx = (d.tx + 0.5) * ts;
    const dcy = (d.ty + 0.5) * ts;

    if (player.wood <= 0) {
      addFloatText(player.x, player.y - 96, 'NEMA DRVA!', '#e05252');
      return;
    }
    if (d.barricadeHp >= d.maxBarricadeHp) return;
    player.wood--;
    d.open = false;
    d.barricadeHp = d.maxBarricadeHp;
    window.retroSFX.barricade();
    spawnParticles(dcx, dcy - 16, '#997142', 12, 180, 7);
    addFloatText(dcx, dcy - 36, 'BARIKADIRANO', '#e0bf52');
    updateHUD();
  }

  // --- UPDATE LOOP ---
  function update(dt) {
    animTime += dt;
    if (bannerTimer > 0) {
      bannerTimer -= dt;
      if (bannerTimer <= 0) el.waveBanner.classList.add('hidden');
    }

    activeChunks = world.getActiveChunks(player.x, player.y, 2);

    if (!isNight) {
      phaseTimer -= dt;
      if (phaseTimer <= 0) {
        isNight = true;
        zombiesToSpawn = 9 + day * 6;
        spawnCooldown = 0.5;
        window.retroSFX.nightSiren();
        showBanner(`NOĆ ${day} — VAL ZARAŽENIH (${zombiesToSpawn}) DOLAZI`, false);
      }
    } else {
      if (zombiesToSpawn > 0) {
        spawnCooldown -= dt;
        if (spawnCooldown <= 0) {
          spawnZombie();
          zombiesToSpawn--;
          spawnCooldown = Math.max(0.45, 1.55 - day * 0.12);
        }
      } else if (zombies.length === 0) {
        isNight = false;
        day++;
        phaseTimer = DAY_DURATION;
        player.hp = Math.min(player.maxHp, player.hp + 20);
        player.wood += 2;
        respawnDailyLoot();
        window.retroSFX.dayChime();
        showBanner(`DAN ${day} — ZORA JE SVANULA. NASTAVI ISTRAŽIVATI!`, true);
        saveBest(day, kills);
      }
    }

    // Player movement
    let mx = 0, my = 0;
    if (keys['KeyW'] || keys['ArrowUp']) my -= 1;
    if (keys['KeyS'] || keys['ArrowDown']) my += 1;
    if (keys['KeyA'] || keys['ArrowLeft']) mx -= 1;
    if (keys['KeyD'] || keys['ArrowRight']) mx += 1;

    const len = Math.hypot(mx, my);
    player.moving = len > 0;
    if (len > 0) { mx /= len; my /= len; }

    if (player.dashCd > 0) player.dashCd -= dt;
    if (player.dashTimer > 0) {
      player.dashTimer -= dt;
      moveWithCollision(player, player.dashVx * dt, player.dashVy * dt, false);
      if (Math.random() < 0.5) spawnParticles(player.x, player.y - 24, '#7d8fa8', 1, 60, 6);
    } else {
      const sprinting = (keys['ShiftLeft'] || keys['ShiftRight']) && player.moving && player.stamina > 5;
      const spd = sprinting ? 430 : 290;
      if (sprinting) player.stamina = Math.max(0, player.stamina - 34 * dt);
      else player.stamina = Math.min(100, player.stamina + 22 * dt);

      if (player.moving) {
        moveWithCollision(player, mx * spd * dt, my * spd * dt, false);
        player.walkAnim += dt * (sprinting ? 14 : 9);
      }
    }

    const zoom = getViewZoom();
    const worldMouseX = camera.x + mouse.x / zoom;
    const worldMouseY = camera.y + mouse.y / zoom;
    player.angle = Math.atan2(worldMouseY - (player.y - 36), worldMouseX - player.x);

    if (player.fireCd > 0) player.fireCd -= dt;
    if (player.recoil > 0) player.recoil = Math.max(0, player.recoil - 65 * dt);
    if (player.hurtFlash > 0) player.hurtFlash -= dt;
    if (meleeSwingVisual) {
      meleeSwingVisual.timer -= dt;
      if (meleeSwingVisual.timer <= 0) meleeSwingVisual = null;
    }

    if (player.reloadTimer > 0) {
      player.reloadTimer -= dt;
      if (player.reloadTimer <= 0) {
        const w = getActiveWeapon();
        const need = w.magSize - player.mags[w.id];
        const take = Math.min(need, player.ammoReserve);
        player.mags[w.id] += take;
        player.ammoReserve -= take;
        updateHUD();
      }
    }

    const activeW = getActiveWeapon();
    if (mouse.down && (activeW.auto || activeW.melee || mouse.justPressed)) {
      fireWeapon();
    }
    mouse.justPressed = false;

    for (const chunk of activeChunks) {
      for (let i = chunk.pickups.length - 1; i >= 0; i--) {
        const p = chunk.pickups[i];
        p.bobPhase += dt * 4;
        if (Math.hypot(p.x - player.x, p.y - player.y) < 52) {
          applyLoot(p);
          chunk.pickups.splice(i, 1);
        }
      }
    }

    const currentBldg = world.getBuildingAtPixel(player.x, player.y);
    for (const chunk of activeChunks) {
      for (const b of chunk.buildings) {
        const targetAlpha = currentBldg && currentBldg.id === b.id ? 0.0 : 1.0;
        b.roofAlpha += (targetAlpha - b.roofAlpha) * Math.min(1, dt * 10);
      }
    }

    const ts = world.TILE_SIZE;
    const nearbyBarrels = getAllNearbyBarrels();
    for (let i = bullets.length - 1; i >= 0; i--) {
      const b = bullets[i];
      b.prevX = b.x;
      b.prevY = b.y;
      b.x += b.vx * dt;
      b.y += b.vy * dt;
      b.life -= dt;

      const tx = Math.floor(b.x / ts);
      const ty = Math.floor((b.y + 18) / ts);
      if (b.life <= 0 || world.isProjectileBlocked(tx, ty)) {
        if (b.life > 0) {
          // Realistic wall ricochet sparks + stone/wood impact dust!
          spawnSparks(b.x, b.y, b.angle + Math.PI, 6, 220);
          spawnSmoke(b.x, b.y, 2, 10, 'rgba(155,150,140,0.45)', 35);
        }
        bullets.splice(i, 1);
        continue;
      }

      let hit = false;
      for (const bar of nearbyBarrels) {
        if (!bar.exploded && Math.hypot(b.x - bar.x, b.y - (bar.y - 24)) < 30) {
          spawnSparks(b.x, b.y, b.angle + Math.PI, 8, 280);
          damageBarrel(bar, b.damage);
          hit = true;
          break;
        }
      }
      if (hit) { bullets.splice(i, 1); continue; }

      for (let j = zombies.length - 1; j >= 0; j--) {
        const z = zombies[j];
        if (Math.abs(b.x - z.x) < z.radius + 14 && b.y >= z.y - z.h + 6 && b.y <= z.y + 8) {
          const ang = Math.atan2(b.vy, b.vx);
          damageZombie(z, b.damage, Math.cos(ang) * b.knockback, Math.sin(ang) * b.knockback);
          hit = true;
          break;
        }
      }
      if (hit) bullets.splice(i, 1);
    }

    for (let i = enemyShots.length - 1; i >= 0; i--) {
      const s = enemyShots[i];
      s.x += s.vx * dt;
      s.y += s.vy * dt;
      s.life -= dt;
      const tx = Math.floor(s.x / ts);
      const ty = Math.floor((s.y + 18) / ts);
      if (s.life <= 0 || world.isProjectileBlocked(tx, ty)) {
        spawnParticles(s.x, s.y, '#73cf44', 5, 140, 6);
        enemyShots.splice(i, 1);
        continue;
      }
      if (Math.hypot(s.x - player.x, s.y - (player.y - 34)) < player.radius + 16) {
        hurtPlayer(12);
        spawnParticles(s.x, s.y, '#73cf44', 8, 180, 7);
        enemyShots.splice(i, 1);
      }
    }

    for (let i = grenades.length - 1; i >= 0; i--) {
      const g = grenades[i];
      g.fuse -= dt;
      const nx = g.x + g.vx * dt;
      const ny = g.y + g.vy * dt;
      if (world.isProjectileBlocked(Math.floor(nx / ts), Math.floor(g.y / ts))) g.vx *= -0.5;
      else g.x = nx;
      if (world.isProjectileBlocked(Math.floor(g.x / ts), Math.floor(ny / ts))) g.vy *= -0.5;
      else g.y = ny;
      g.vx *= Math.pow(0.28, dt);
      g.vy *= Math.pow(0.28, dt);
      // 3D parabolic bounce physics + sizzling fuse sparks!
      g.vz -= 760 * dt;
      g.z += g.vz * dt;
      if (g.z < 0) {
        g.z = 0;
        g.vz = -g.vz * 0.42;
        if (Math.abs(g.vz) < 25) g.vz = 0;
      }
      if (Math.random() < 0.7) {
        particles.push({
          x: g.x, y: g.y - g.z - 6,
          vx: (Math.random() - 0.5) * 90, vy: -50 - Math.random() * 80,
          life: 0.16, maxLife: 0.16, color: Math.random() < 0.5 ? '#ffe875' : '#ff7b29', size: 3
        });
      }

      if (g.fuse <= 0) {
        triggerExplosion(g.x, g.y, 240, 185);
        grenades.splice(i, 1);
      }
    }

    for (const z of zombies) {
      if (z.hurtFlash > 0) z.hurtFlash -= dt;
      if (z.attackCd > 0) z.attackCd -= dt;
      z.wobble += dt * 7;

      const pdx = player.x - z.x;
      const pdy = player.y - z.y;
      const pdist = Math.hypot(pdx, pdy) || 1;

      if (pdist > 2400) {
        const pt = findSpawnRingPoint(z.radius + 4);
        if (pt) { z.x = pt.x; z.y = pt.y; }
        continue;
      }

      z.vx *= Math.pow(0.01, dt);
      z.vy *= Math.pow(0.01, dt);

      if (z.type === 'spitter' && pdist < 540 && pdist > 160 && hasLineOfSight(z.x, z.y, player.x, player.y)) {
        z.spitCd -= dt;
        if (z.spitCd <= 0) {
          z.spitCd = 2.4;
          enemyShots.push({ x: z.x, y: z.y - 42, vx: (pdx / pdist) * 480, vy: (pdy / pdist) * 480, life: 1.5 });
        }
      }

      // Smart door-seeking & corner-routing AI when player is inside a building!
      const nav = getZombieNavTarget(z, currentBldg, ts);
      const ndx = nav.x - z.x;
      const ndy = nav.y - z.y;
      const ndist = Math.hypot(ndx, ndy) || 1;
      const dirX = ndx / ndist;
      const dirY = ndy / ndist;

      // Actively smash the target door/barricade as soon as the zombie reaches it!
      if (nav.door && (!nav.door.open || nav.door.barricadeHp > 0)) {
        const doorDist = Math.hypot(nav.doorWp.cx - z.x, nav.doorWp.cy - z.y);
        if (doorDist <= z.radius + ts * 0.8 && z.attackCd <= 0) {
          bashDoor(z, nav.door, ts);
        }
      }

      const stepX = (dirX * z.speed + z.vx) * dt;
      const stepY = (dirY * z.speed + z.vy) * dt;
      const prevX = z.x, prevY = z.y;
      moveWithCollision(z, stepX, stepY, true);

      if (Math.hypot(z.x - prevX, z.y - prevY) < z.speed * dt * 0.25) {
        const probeTx = Math.floor((z.x + dirX * (z.radius + 28)) / ts);
        const probeTy = Math.floor((z.y + dirY * (z.radius + 28)) / ts);
        const door = world.getDoorAt(probeTx, probeTy);
        if (door && (!door.open || door.barricadeHp > 0) && z.attackCd <= 0) {
          bashDoor(z, door, ts);
        } else {
          // Slide around trees/cars/corners toward waypoint
          moveWithCollision(z, -dirY * z.speed * 0.78 * dt, dirX * z.speed * 0.78 * dt, true);
        }
      }

      for (const other of zombies) {
        if (other === z) continue;
        const sdx = z.x - other.x;
        const sdy = z.y - other.y;
        const sd = Math.hypot(sdx, sdy);
        const minD = z.radius + other.radius;
        if (sd > 0 && sd < minD) {
          const push = (minD - sd) * 0.35;
          moveWithCollision(z, (sdx / sd) * push, (sdy / sd) * push, true);
        }
      }

      // Zombie bite ONLY works with clear line of sight (no biting through walls!)
      if (pdist < z.radius + player.radius + 14 && z.attackCd <= 0 && hasLineOfSight(z.x, z.y, player.x, player.y)) {
        z.attackCd = 0.8;
        hurtPlayer(z.damage);
      }
    }

    for (let i = particles.length - 1; i >= 0; i--) {
      const p = particles[i];
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vx *= Math.pow(0.08, dt);
      p.vy *= Math.pow(0.08, dt);
      p.life -= dt;
      if (p.life <= 0) particles.splice(i, 1);
    }

    for (let i = smokePuffs.length - 1; i >= 0; i--) {
      const sm = smokePuffs[i];
      sm.x += sm.vx * dt;
      sm.y += sm.vy * dt;
      sm.vx *= Math.pow(0.25, dt);
      sm.vy *= Math.pow(0.35, dt);
      sm.size += sm.grow * dt;
      sm.life -= dt;
      if (sm.life <= 0) smokePuffs.splice(i, 1);
    }

    for (let i = muzzleFlashes.length - 1; i >= 0; i--) {
      muzzleFlashes[i].life -= dt;
      if (muzzleFlashes[i].life <= 0) muzzleFlashes.splice(i, 1);
    }

    for (let i = shockwaves.length - 1; i >= 0; i--) {
      const sw = shockwaves[i];
      sw.life -= dt;
      const t = 1 - Math.max(0, sw.life / sw.maxLife);
      sw.r = 18 + (sw.maxR - 18) * (1 - Math.pow(1 - t, 3));
      if (sw.life <= 0) shockwaves.splice(i, 1);
    }

    if (screenFlash > 0) screenFlash = Math.max(0, screenFlash - dt);

    for (let i = shells.length - 1; i >= 0; i--) {
      const s = shells[i];
      s.x += s.vx * dt;
      s.y += s.vy * dt;
      s.rot += s.vrot * dt;
      if (s.z > 0 || s.vz > 0) {
        s.vz -= 640 * dt;
        s.z += s.vz * dt;
        if (s.z <= 0) {
          s.z = 0;
          s.vz = -s.vz * 0.42;
          s.vx *= 0.55;
          s.vy *= 0.55;
          s.vrot *= 0.4;
          if (Math.abs(s.vz) < 28) { s.vz = 0; s.vrot = 0; }
        }
      } else {
        s.vx *= Math.pow(0.02, dt);
        s.vy *= Math.pow(0.02, dt);
      }
      s.life -= dt;
      if (s.life <= 0) shells.splice(i, 1);
    }

    for (const m of ambientMotes) {
      m.x += m.vx * dt;
      m.y += m.vy * dt;
      if (m.x < -10) m.x = canvas.width + 10;
      if (m.y > canvas.height + 10) m.y = -10;
    }

    for (let i = floatTexts.length - 1; i >= 0; i--) {
      const f = floatTexts[i];
      f.y += f.vy * dt;
      f.life -= dt;
      if (f.life <= 0) floatTexts.splice(i, 1);
    }

    const viewW = canvas.width / zoom;
    const viewH = canvas.height / zoom;
    const targetCamX = player.x - viewW / 2;
    const targetCamY = (player.y - 30) - viewH / 2;
    camera.x += (targetCamX - camera.x) * Math.min(1, dt * 8);
    camera.y += (targetCamY - camera.y) * Math.min(1, dt * 8);
    camera.shake = Math.max(0, camera.shake - 45 * dt);

    updateHUD(currentBldg);
  }

  // Gritty weathered pitched roof
  function drawPitchedRoof(b, ts) {
    const rx = b.x * ts;
    const ry = b.y * ts;
    const rw = b.w * ts;
    const rh = b.h * ts;
    const roofTop = ry - 26;
    const roofBottom = ry + rh - ts + 10;
    const roofH = roofBottom - roofTop;

    ctx.save();
    ctx.globalAlpha = b.roofAlpha;

    ctx.fillStyle = 'rgba(8, 10, 14, 0.48)';
    ctx.fillRect(rx - 6, roofBottom, rw + 12, 14);

    ctx.fillStyle = b.roofColor;
    ctx.fillRect(rx - 8, roofTop, rw + 16, roofH);

    const rowStep = 14;
    for (let sy = roofTop + 10; sy < roofBottom - 6; sy += rowStep) {
      ctx.fillStyle = b.roofAccent;
      ctx.fillRect(rx - 4, sy, rw + 8, 6);
      ctx.fillStyle = b.roofTrim;
      ctx.fillRect(rx - 6, sy + 6, rw + 12, 3);
      const stagger = (Math.floor((sy - roofTop) / rowStep) % 2) * 10;
      for (let sx = rx + stagger; sx < rx + rw; sx += 20) {
        ctx.fillRect(sx, sy, 2, 7);
      }
    }

    const midY = roofTop + Math.round(roofH * 0.34);
    ctx.fillStyle = b.roofTrim;
    ctx.fillRect(rx - 10, midY - 4, rw + 20, 10);
    ctx.fillStyle = b.roofAccent;
    ctx.fillRect(rx - 8, midY - 2, rw + 16, 4);

    ctx.strokeStyle = '#101218';
    ctx.lineWidth = 4;
    ctx.strokeRect(rx - 8, roofTop, rw + 16, roofH);

    // Gable peak above entrance
    const cx = rx + rw / 2;
    ctx.fillStyle = b.roofTrim;
    ctx.beginPath();
    ctx.moveTo(cx - 48, roofBottom + 2);
    ctx.lineTo(cx, roofBottom - 46);
    ctx.lineTo(cx + 48, roofBottom + 2);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#a3957c';
    ctx.beginPath();
    ctx.moveTo(cx - 34, roofBottom + 2);
    ctx.lineTo(cx, roofBottom - 32);
    ctx.lineTo(cx + 34, roofBottom + 2);
    ctx.closePath();
    ctx.fill();
    // Dark attic window
    ctx.fillStyle = '#2e2016';
    ctx.fillRect(cx - 12, roofBottom - 20, 24, 18);
    ctx.fillStyle = '#1d2b38';
    ctx.fillRect(cx - 9, roofBottom - 17, 18, 12);
    ctx.fillStyle = '#4a3322';
    ctx.fillRect(cx - 1, roofBottom - 17, 2, 12);
    ctx.fillRect(cx - 9, roofBottom - 12, 18, 2);

    // Weathered tactical sign plate
    const labelW = Math.max(150, b.name.length * 10 + 26);
    ctx.fillStyle = 'rgba(12, 14, 18, 0.88)';
    ctx.fillRect(cx - labelW / 2, roofTop + 14, labelW, 28);
    ctx.strokeStyle = '#6c7587';
    ctx.lineWidth = 2;
    ctx.strokeRect(cx - labelW / 2, roofTop + 14, labelW, 28);
    ctx.fillStyle = '#dce3ed';
    ctx.font = 'bold 13px monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(b.name.toUpperCase(), cx, roofTop + 28);

    ctx.restore();
  }

  // --- RENDERING ---
  function render() {
    if (!world || !player) return;
    const ts = world.TILE_SIZE;
    const S = window.PIXEL_SPRITES;
    const T = world.T;
    const zoom = getViewZoom();

    const shakeX = camera.shake > 0 ? (Math.random() - 0.5) * camera.shake * 2 : 0;
    const shakeY = camera.shake > 0 ? (Math.random() - 0.5) * camera.shake * 2 : 0;
    const camX = camera.x + shakeX;
    const camY = camera.y + shakeY;

    const viewW = canvas.width / zoom;
    const viewH = canvas.height / zoom;

    ctx.imageSmoothingEnabled = false;
    ctx.fillStyle = '#1b2b1d';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    ctx.save();
    ctx.scale(zoom, zoom);
    ctx.translate(-camX, -camY);

    // 1. Terrain tiles
    const startX = Math.floor(camX / ts) - 1;
    const endX = Math.ceil((camX + viewW) / ts) + 1;
    const startY = Math.floor(camY / ts) - 1;
    const endY = Math.ceil((camY + viewH) / ts) + 1;
    const waterFrame = Math.floor(animTime * 2) % 2;

    for (let y = startY; y <= endY; y++) {
      for (let x = startX; x <= endX; x++) {
        const t = world.getTile(x, y);
        const v = world.getTileVar(x, y);
        const px = x * ts;
        const py = y * ts;

        if (t === T.GRASS) {
          ctx.drawImage(S.TILES.grass[v % S.TILES.grass.length], px, py, ts, ts);
        } else if (t === T.GRASS_DARK) {
          ctx.drawImage(S.TILES.grassDark[v % S.TILES.grassDark.length], px, py, ts, ts);
          ctx.fillStyle = '#335235';
          if (world.getTile(x, y - 1) === T.GRASS) ctx.fillRect(px, py, ts, 4);
          if (world.getTile(x, y + 1) === T.GRASS) ctx.fillRect(px, py + ts - 4, ts, 4);
          if (world.getTile(x - 1, y) === T.GRASS) ctx.fillRect(px, py, 4, ts);
          if (world.getTile(x + 1, y) === T.GRASS) ctx.fillRect(px + ts - 4, py, 4, ts);
        } else if (t === T.COBBLE) {
          ctx.drawImage(S.TILES.cobble[v % S.TILES.cobble.length], px, py, ts, ts);
        } else if (t === T.STEPPING) {
          ctx.drawImage(S.TILES.steppingStone, px, py, ts, ts);
        } else if (t === T.WATER) {
          ctx.drawImage(S.TILES.water[waterFrame], px, py, ts, ts);
          const nW = world.getTile(x, y - 1) !== T.WATER;
          const sW = world.getTile(x, y + 1) !== T.WATER;
          const wW = world.getTile(x - 1, y) !== T.WATER;
          const eW = world.getTile(x + 1, y) !== T.WATER;
          if (nW) {
            ctx.fillStyle = '#4a3728'; ctx.fillRect(px, py, ts, 10);
            ctx.fillStyle = '#254225'; ctx.fillRect(px, py, ts, 4);
            ctx.fillStyle = '#3c7180'; ctx.fillRect(px, py + 10, ts, 3);
          }
          if (sW) {
            ctx.fillStyle = '#4a3728'; ctx.fillRect(px, py + ts - 8, ts, 8);
            ctx.fillStyle = '#254225'; ctx.fillRect(px, py + ts - 4, ts, 4);
          }
          if (wW) {
            ctx.fillStyle = '#4a3728'; ctx.fillRect(px, py, 8, ts);
            ctx.fillStyle = '#254225'; ctx.fillRect(px, py, 4, ts);
          }
          if (eW) {
            ctx.fillStyle = '#4a3728'; ctx.fillRect(px + ts - 8, py, 8, ts);
            ctx.fillStyle = '#254225'; ctx.fillRect(px + ts - 4, py, 4, ts);
          }
        } else if (t === T.GARDEN) {
          ctx.drawImage(S.TILES.garden[v % S.TILES.garden.length], px, py, ts, ts);
        } else if (t === T.FENCE) {
          ctx.drawImage(S.TILES.grass[0], px, py, ts, ts);
          ctx.drawImage(S.TILES.fence, px, py, ts, ts);
        } else if (t === T.TABLE) {
          ctx.drawImage(S.TILES.floorWood, px, py, ts, ts);
          ctx.drawImage(S.TILES.table, px, py, ts, ts);
        } else if (t === T.ROAD) {
          ctx.drawImage(S.TILES.road, px, py, ts, ts);
        } else if (t === T.ROAD_H) {
          ctx.drawImage(S.TILES.roadLineH, px, py, ts, ts);
        } else if (t === T.ROAD_V) {
          ctx.drawImage(S.TILES.roadLineV, px, py, ts, ts);
        } else if (t === T.SIDEWALK) {
          ctx.drawImage(S.TILES.sidewalk, px, py, ts, ts);
        } else if (t === T.FLOOR_WOOD) {
          ctx.drawImage(S.TILES.floorWood, px, py, ts, ts);
        } else if (t === T.FLOOR_TILE) {
          ctx.drawImage(S.TILES.floorTile, px, py, ts, ts);
        } else if (t === T.FLOOR_POLICE) {
          ctx.drawImage(S.TILES.floorPolice, px, py, ts, ts);
        } else if (t === T.WALL_TIMBER) {
          ctx.drawImage(S.TILES.wallTimber, px, py, ts, ts);
        } else if (t === T.WALL_WINDOW) {
          ctx.drawImage(S.TILES.wallWindow, px, py, ts, ts);
        } else if (t === T.WALL_BRICK) {
          ctx.drawImage(S.TILES.wallBrick, px, py, ts, ts);
        } else if (t === T.WALL_STONE) {
          ctx.drawImage(S.TILES.wallStone, px, py, ts, ts);
        }
      }
    }

    // 2. Persistent scorched blast craters, blood splatters & directional building shadows
    for (const sc of scorchDecals) {
      if (sc.x < camX - 200 || sc.x > camX + viewW + 200 || sc.y < camY - 200 || sc.y > camY + viewH + 200) continue;
      ctx.fillStyle = 'rgba(12, 12, 14, 0.55)';
      ctx.beginPath();
      ctx.ellipse(sc.x, sc.y, sc.r, sc.r * 0.68, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = 'rgba(22, 18, 16, 0.72)';
      ctx.beginPath();
      ctx.ellipse(sc.x, sc.y, sc.r * 0.55, sc.r * 0.36, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    for (const bd of bloodDecals) {
      ctx.fillStyle = bd.color;
      ctx.globalAlpha = 0.68;
      ctx.beginPath();
      ctx.ellipse(bd.x, bd.y, bd.rx, bd.ry, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;

    // Directional south-east cast shadows beneath buildings for realistic sunlight depth!
    ctx.fillStyle = 'rgba(8, 12, 14, 0.30)';
    for (const chunk of activeChunks) {
      for (const b of chunk.buildings) {
        const bx = b.x * ts;
        const by = b.y * ts;
        const bw = b.w * ts;
        const bh = b.h * ts;
        if (bx + bw < camX - 100 || bx > camX + viewW + 100 || by + bh < camY - 100 || by > camY + viewH + 100) continue;
        ctx.fillRect(bx + 26, by + bh, bw, 22);
        ctx.fillRect(bx + bw, by + 22, 26, bh);
      }
    }

    // 3. Doors, Barricades & ground details (generous pad for towering 240x310 trees & 224x116 cars!)
    const pad = 400;
    const minVisX = camX - pad;
    const maxVisX = camX + viewW + pad;
    const minVisY = camY - pad;
    const maxVisY = camY + viewH + pad;

    for (const chunk of activeChunks) {
      for (const d of chunk.doors) {
        const px = d.tx * ts;
        const py = d.ty * ts;
        if (px < minVisX || px > maxVisX || py < minVisY || py > maxVisY) continue;
        if (d.barricadeHp > 0) {
          ctx.drawImage(S.TILES.doorBarricade, px, py, ts, ts);
          ctx.fillStyle = '#111';
          ctx.fillRect(px + 4, py - 10, ts - 8, 8);
          ctx.fillStyle = '#d9b54a';
          ctx.fillRect(px + 6, py - 8, (ts - 12) * (d.barricadeHp / d.maxBarricadeHp), 4);
        } else if (!d.open) {
          ctx.drawImage(S.TILES.doorClosed, px, py, ts, ts);
        }
      }
      for (const pr of chunk.props) {
        if (pr.kind !== 'flower') continue;
        if (pr.x < minVisX || pr.x > maxVisX || pr.y < minVisY || pr.y > maxVisY) continue;
        const spr = S.PROPS.flowers[pr.variant % S.PROPS.flowers.length];
        ctx.drawImage(spr, Math.round(pr.x - spr.width / 2), Math.round(pr.y - spr.height / 2), spr.width, spr.height);
      }
    }

    // Bouncing brass & 12G red shotgun shell casings with shadow!
    for (const s of shells) {
      const alpha = Math.min(1, s.life * 0.8);
      ctx.globalAlpha = alpha;
      ctx.fillStyle = 'rgba(0,0,0,0.35)';
      ctx.fillRect(Math.round(s.x - 2), Math.round(s.y + 1), 6, 3);
      ctx.save();
      ctx.translate(Math.round(s.x), Math.round(s.y - s.z));
      ctx.rotate(s.rot);
      if (s.isRedShell) {
        ctx.fillStyle = '#9e2626';
        ctx.fillRect(-4, -2, 6, 4);
        ctx.fillStyle = '#d9b54a';
        ctx.fillRect(2, -2, 2, 4);
      } else {
        ctx.fillStyle = '#c49f3b';
        ctx.fillRect(-3, -1.5, 6, 3);
        ctx.fillStyle = '#fff0a6';
        ctx.fillRect(-2, -1.5, 3, 1);
      }
      ctx.restore();
    }
    ctx.globalAlpha = 1;

    // 4. Y-Sorted 3/4 Entities & Props
    const drawList = [];

    for (const chunk of activeChunks) {
      for (const pr of chunk.props) {
        if (pr.kind === 'flower') continue;
        if (pr.x < minVisX || pr.x > maxVisX || pr.y < minVisY || pr.y > maxVisY) continue;
        const yOff = pr.kind === 'car' ? 24 : pr.kind === 'rockMine' ? 24 : pr.kind === 'workbench' || pr.kind === 'logPile' ? 14 : 8;
        drawList.push({ sortY: pr.y + yOff, type: 'prop', obj: pr });
      }
      for (const c of chunk.crates) {
        if (c.opened) continue;
        if (c.x < minVisX || c.x > maxVisX || c.y < minVisY || c.y > maxVisY) continue;
        drawList.push({ sortY: c.y + 18, type: 'crate', obj: c });
      }
      for (const bar of chunk.barrels) {
        if (bar.exploded) continue;
        if (bar.x < minVisX || bar.x > maxVisX || bar.y < minVisY || bar.y > maxVisY) continue;
        drawList.push({ sortY: bar.y + 16, type: 'barrel', obj: bar });
      }
      for (const p of chunk.pickups) {
        if (p.x < minVisX || p.x > maxVisX || p.y < minVisY || p.y > maxVisY) continue;
        drawList.push({ sortY: p.y, type: 'pickup', obj: p });
      }
    }

    for (const z of zombies) {
      if (z.x < minVisX || z.x > maxVisX || z.y < minVisY || z.y > maxVisY) continue;
      drawList.push({ sortY: z.y, type: 'zombie', obj: z });
    }

    drawList.push({ sortY: player.y, type: 'player', obj: player });
    drawList.sort((a, b) => a.sortY - b.sortY);

    for (const item of drawList) {
      if (item.type === 'prop') {
        const pr = item.obj;
        let spr = S.PROPS[pr.kind];
        if (pr.kind === 'car') spr = S.PROPS.cars[pr.variant % S.PROPS.cars.length];
        if (!spr) continue;
        // Native 1:1 pixel art resolution!
        const dw = spr.width;
        const dh = spr.height;
        const footAnchor = pr.kind === 'car' ? 32 : pr.kind === 'rockMine' ? 30 : 20;
        ctx.fillStyle = 'rgba(8, 12, 10, 0.36)';
        ctx.beginPath();
        ctx.ellipse(pr.x, pr.y + (pr.kind === 'car' ? 18 : 6), dw * 0.38, Math.min(34, dh * 0.16), 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.drawImage(spr, Math.round(pr.x - dw / 2), Math.round(pr.y - dh + footAnchor), dw, dh);
      } else if (item.type === 'crate') {
        const c = item.obj;
        const cw = S.PROPS.crate.width;
        const ch = S.PROPS.crate.height;
        ctx.fillStyle = 'rgba(0,0,0,0.36)';
        ctx.fillRect(Math.round(c.x - cw * 0.46), Math.round(c.y + 12), Math.round(cw * 0.92), 10);
        ctx.drawImage(S.PROPS.crate, Math.round(c.x - cw / 2), Math.round(c.y - ch + 18), cw, ch);
        const pulse = 0.35 + 0.4 * Math.sin(animTime * 4 + c.tx);
        ctx.fillStyle = `rgba(220, 185, 80, ${pulse})`;
        ctx.fillRect(Math.round(c.x - 4), Math.round(c.y - ch + 10), 8, 8);
      } else if (item.type === 'barrel') {
        const bar = item.obj;
        const bw = S.PROPS.barrel.width;
        const bh = S.PROPS.barrel.height;
        ctx.fillStyle = 'rgba(0,0,0,0.38)';
        ctx.beginPath();
        ctx.ellipse(bar.x, bar.y + 10, bw * 0.46, 8, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.drawImage(S.PROPS.barrel, Math.round(bar.x - bw / 2), Math.round(bar.y - bh + 14), bw, bh);
      } else if (item.type === 'pickup') {
        const p = item.obj;
        const bob = Math.sin(p.bobPhase) * 4;
        const spr = S.PICKUPS[p.kind] || S.PICKUPS.ammo;
        const dw = spr.width;
        const dh = spr.height;
        ctx.fillStyle =
          p.kind === 'weapon' ? 'rgba(217, 175, 65, 0.28)'
          : p.kind === 'vest' || p.kind === 'helmet' ? 'rgba(90, 160, 215, 0.28)'
          : 'rgba(110, 180, 115, 0.22)';
        ctx.beginPath();
        ctx.ellipse(p.x, p.y + 2, 24, 11, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.drawImage(spr, Math.round(p.x - dw / 2), Math.round(p.y - dh + 6 + bob), dw, dh);
      } else if (item.type === 'zombie') {
        const z = item.obj;
        const frames = S.ZOMBIE_SPRITES[z.type] || S.ZOMBIE_SPRITES.walker;
        const spr = frames[Math.floor(z.wobble * 0.7) % frames.length];
        const bobY = Math.sin(z.wobble) * 3;

        ctx.fillStyle = 'rgba(0,0,0,0.40)';
        ctx.beginPath();
        ctx.ellipse(z.x, z.y + 3, z.w * 0.32, 10, 0, 0, Math.PI * 2);
        ctx.fill();

        ctx.save();
        ctx.translate(Math.round(z.x), Math.round(z.y + bobY));
        if (player.x < z.x) ctx.scale(-1, 1);
        ctx.drawImage(spr, -z.w / 2, -z.h + 8, z.w, z.h);
        if (z.hurtFlash > 0) {
          ctx.fillStyle = 'rgba(255, 255, 255, 0.5)';
          ctx.fillRect(-z.w * 0.34, -z.h + 14, z.w * 0.68, z.h - 16);
        }
        ctx.restore();

        if (z.hp < z.maxHp) {
          const bw = Math.max(54, z.w * 0.78);
          ctx.fillStyle = '#0d0f14';
          ctx.fillRect(z.x - bw / 2, z.y - z.h - 6, bw, 8);
          ctx.fillStyle = '#b82828';
          ctx.fillRect(z.x - bw / 2 + 2, z.y - z.h - 4, (bw - 4) * Math.max(0, z.hp / z.maxHp), 4);
        }
      } else if (item.type === 'player') {
        // Player shadow
        ctx.fillStyle = 'rgba(0,0,0,0.44)';
        ctx.beginPath();
        ctx.ellipse(player.x, player.y + 3, 24, 10, 0, 0, Math.PI * 2);
        ctx.fill();

        const pFrame = player.moving ? Math.floor(player.walkAnim) % S.PLAYER_FRAMES.length : 0;
        const faceLeft = Math.cos(player.angle) < 0;

        // Draw survivor body + visibly equipped Kevlar Vest + Tactical Helmet!
        ctx.save();
        ctx.translate(Math.round(player.x), Math.round(player.y));
        if (faceLeft) ctx.scale(-1, 1);
        ctx.drawImage(S.PLAYER_FRAMES[pFrame], -CHAR_WORLD_W / 2, -CHAR_WORLD_H + 8, CHAR_WORLD_W, CHAR_WORLD_H);
        if (player.vest > 0) {
          ctx.drawImage(S.PLAYER_VEST_FRAMES[pFrame], -CHAR_WORLD_W / 2, -CHAR_WORLD_H + 8, CHAR_WORLD_W, CHAR_WORLD_H);
        }
        if (player.helmet > 0) {
          ctx.drawImage(S.PLAYER_HELMET_FRAMES[pFrame], -CHAR_WORLD_W / 2, -CHAR_WORLD_H + 8, CHAR_WORLD_W, CHAR_WORLD_H);
        }
        if (player.hurtFlash > 0) {
          ctx.fillStyle = 'rgba(200, 30, 30, 0.42)';
          ctx.fillRect(-22, -CHAR_WORLD_H + 14, 44, CHAR_WORLD_H - 18);
        }
        ctx.restore();

        // Draw articulated ARMS & HANDS physically gripping the active weapon!
        const w = getActiveWeapon();
        const hold = S.WEAPON_HOLD[w.id];
        if (hold) {
          let aimAngle = player.angle;
          if (w.melee && meleeSwingVisual) {
            const prog = 1 - meleeSwingVisual.timer / meleeSwingVisual.duration;
            const swingDir = faceLeft ? -1 : 1;
            aimAngle = meleeSwingVisual.angle + (-1.15 + prog * 2.3) * swingDir;
          }
          const recoilBack = w.melee ? 0 : player.recoil;
          const shoulderX = Math.round(player.x - Math.cos(aimAngle) * recoilBack);
          const shoulderY = Math.round(player.y - 38 - Math.sin(aimAngle) * recoilBack);

          ctx.save();
          ctx.translate(shoulderX, shoulderY);
          ctx.rotate(aimAngle);
          if (faceLeft) ctx.scale(1, -1);
          const hs = hold.scale || 1;
          const ww = hold.spr.width * hs;
          const wh = hold.spr.height * hs;
          ctx.drawImage(hold.spr, -hold.ax * hs, -hold.ay * hs, ww, wh);
          ctx.restore();
        }

        // Subtle dark-gold melee swing motion trail
        if (meleeSwingVisual) {
          ctx.save();
          ctx.translate(player.x, player.y - 36);
          ctx.strokeStyle = 'rgba(220, 210, 180, 0.55)';
          ctx.lineWidth = 8;
          ctx.beginPath();
          ctx.arc(0, 0, 68, meleeSwingVisual.angle - 0.9, meleeSwingVisual.angle + 0.9);
          ctx.stroke();
          ctx.restore();
        }

        if (player.reloadTimer > 0) {
          const pct = 1 - player.reloadTimer / w.reloadTime;
          ctx.fillStyle = '#111';
          ctx.fillRect(player.x - 32, player.y - CHAR_WORLD_H - 8, 64, 10);
          ctx.fillStyle = '#d9b54a';
          ctx.fillRect(player.x - 30, player.y - CHAR_WORLD_H - 6, 60 * pct, 6);
        }
      }
    }

    // 5. REALISTIC PIXELATED BULLETS + GLOWING TRACERS, MUZZLE FLASHES, TOXIC SPIT & 3D ARCING GRENADES
    for (const b of bullets) {
      const isRifle = b.caliber === 'rifle';
      const isShotgun = b.caliber === 'shotgun';
      const trailLen = isRifle ? 68 : isShotgun ? 34 : 44;
      const tx0 = b.x - Math.cos(b.angle) * trailLen;
      const ty0 = b.y - Math.sin(b.angle) * trailLen;

      // Tapered glowing tracer streak behind the projectile
      const tGrad = ctx.createLinearGradient(tx0, ty0, b.x, b.y);
      tGrad.addColorStop(0, 'rgba(255, 145, 45, 0)');
      tGrad.addColorStop(0.55, isRifle ? 'rgba(255, 165, 60, 0.42)' : 'rgba(255, 195, 90, 0.34)');
      tGrad.addColorStop(1, 'rgba(255, 248, 210, 0.92)');
      ctx.strokeStyle = tGrad;
      ctx.lineWidth = isRifle ? 4 : isShotgun ? 3 : 3.5;
      ctx.beginPath();
      ctx.moveTo(tx0, ty0);
      ctx.lineTo(b.x, b.y);
      ctx.stroke();

      // Rotated crisp copper-jacketed pixel bullet projectile!
      ctx.save();
      ctx.translate(b.x, b.y);
      ctx.rotate(b.angle);
      if (isShotgun) {
        // Hot blazing buckshot pellet
        ctx.fillStyle = '#1f120c';
        ctx.fillRect(-5, -3, 10, 6);
        ctx.fillStyle = '#ff8c38';
        ctx.fillRect(-4, -2, 8, 4);
        ctx.fillStyle = '#fff5cc';
        ctx.fillRect(-1, -1, 5, 2);
      } else {
        const bl = isRifle ? 16 : 12;
        ctx.fillStyle = '#1a1410';
        ctx.fillRect(-bl / 2 - 1, -3, bl + 3, 6);
        // Brass casing body + copper pointed tip + white-hot core
        ctx.fillStyle = '#c97828';
        ctx.fillRect(-bl / 2, -2, bl - 3, 4);
        ctx.fillStyle = '#f2be52';
        ctx.fillRect(-bl / 2 + 2, -2, bl - 4, 2);
        ctx.fillStyle = '#fffbe0';
        ctx.fillRect(bl / 2 - 4, -1, 5, 2);
      }
      ctx.restore();
    }

    // Dynamic crisp pixel muzzle flashes & explosion core flashes!
    for (const mf of muzzleFlashes) {
      const a = Math.max(0, mf.life / mf.maxLife);
      ctx.save();
      ctx.translate(mf.x, mf.y);
      // Warm radial light halo around muzzle/blast
      const haloR = (mf.isBlast ? 150 : 62) * mf.scale;
      const g = ctx.createRadialGradient(0, 0, 4, 0, 0, haloR);
      g.addColorStop(0, `rgba(255, 225, 130, ${0.65 * a})`);
      g.addColorStop(0.45, `rgba(255, 130, 35, ${0.32 * a})`);
      g.addColorStop(1, 'rgba(255, 90, 20, 0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(0, 0, haloR, 0, Math.PI * 2);
      ctx.fill();

      if (!mf.isBlast) {
        ctx.rotate(mf.angle);
        const s = mf.scale;
        ctx.globalAlpha = a;
        // Jagged 3-prong pixel muzzle flame
        ctx.fillStyle = '#ff6d1f';
        ctx.fillRect(0, -4 * s, 22 * s, 8 * s);
        ctx.fillRect(-2 * s, -12 * s, 8 * s, 24 * s);
        ctx.fillStyle = '#ffdf6b';
        ctx.fillRect(0, -3 * s, 16 * s, 6 * s);
        ctx.fillRect(-1 * s, -8 * s, 5 * s, 16 * s);
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, -2 * s, 9 * s, 4 * s);
      }
      ctx.restore();
    }

    // Expanding explosion shockwave rings!
    for (const sw of shockwaves) {
      const a = Math.max(0, sw.life / sw.maxLife);
      ctx.save();
      ctx.strokeStyle = `rgba(255, 220, 150, ${a * 0.72})`;
      ctx.lineWidth = 2 + a * 8;
      ctx.beginPath();
      ctx.arc(sw.x, sw.y, sw.r, 0, Math.PI * 2);
      ctx.stroke();
      ctx.strokeStyle = `rgba(255, 110, 40, ${a * 0.45})`;
      ctx.lineWidth = 2 + a * 4;
      ctx.beginPath();
      ctx.arc(sw.x, sw.y, sw.r * 0.86, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    // Toxic spitter globs with glowing trail
    for (const s of enemyShots) {
      ctx.fillStyle = 'rgba(110, 210, 65, 0.28)';
      ctx.beginPath();
      ctx.arc(s.x, s.y, 14, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#172914';
      ctx.beginPath();
      ctx.arc(s.x, s.y, 9, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#8ef04a';
      ctx.beginPath();
      ctx.arc(s.x - 1, s.y - 1, 6, 0, Math.PI * 2);
      ctx.fill();
    }

    // 3D arcing grenades with ground shadow & blinking danger pin!
    for (const g of grenades) {
      const gx = Math.round(g.x);
      const gy = Math.round(g.y);
      const gz = Math.round(g.z || 0);
      ctx.fillStyle = 'rgba(0,0,0,0.42)';
      ctx.beginPath();
      ctx.ellipse(gx, gy + 4, Math.max(5, 11 - gz * 0.05), 5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#111';
      ctx.fillRect(gx - 8, gy - gz - 8, 16, 16);
      ctx.fillStyle = Math.floor(g.fuse * 14) % 2 === 0 ? '#d93829' : '#3a572f';
      ctx.fillRect(gx - 6, gy - gz - 6, 12, 12);
      ctx.fillStyle = '#ffe066';
      ctx.fillRect(gx - 2, gy - gz - 10, 4, 3);
    }

    // 6. Pitched Building Roofs
    for (const chunk of activeChunks) {
      for (const b of chunk.buildings) {
        if (b.roofAlpha <= 0.03) continue;
        const bx = b.x * ts;
        const by = b.y * ts;
        if (bx + b.w * ts < minVisX || bx > maxVisX || by + b.h * ts < minVisY || by > maxVisY) continue;
        drawPitchedRoof(b, ts);
      }
    }

    // 7. Rising Pixel Smoke Plumes, Particles & Combat Text
    for (const sm of smokePuffs) {
      const a = Math.max(0, sm.life / sm.maxLife);
      ctx.globalAlpha = a * 0.85;
      ctx.fillStyle = sm.color;
      const sz = Math.round(sm.size);
      ctx.fillRect(Math.round(sm.x - sz / 2), Math.round(sm.y - sz / 2), sz, sz);
    }
    ctx.globalAlpha = 1;

    for (const p of particles) {
      ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
      ctx.fillStyle = p.color;
      ctx.fillRect(Math.round(p.x), Math.round(p.y), p.size, p.size);
    }
    ctx.globalAlpha = 1;

    for (const f of floatTexts) {
      ctx.globalAlpha = Math.max(0, f.life);
      ctx.font = 'bold 18px monospace';
      ctx.textAlign = 'center';
      ctx.fillStyle = '#090b10';
      ctx.fillText(f.text, Math.round(f.x) + 2, Math.round(f.y) + 2);
      ctx.fillStyle = f.color;
      ctx.fillText(f.text, Math.round(f.x), Math.round(f.y));
    }
    ctx.globalAlpha = 1;

    ctx.restore();

    // 8. AMBIENT DRIFTING DUST MOTES / ASH EMBERS (screen space)
    for (const m of ambientMotes) {
      const twinkle = 0.25 + 0.35 * Math.sin(animTime * 2.5 + m.phase);
      ctx.fillStyle = isNight ? `rgba(175, 200, 225, ${twinkle * 0.65})` : `rgba(225, 215, 185, ${twinkle * 0.55})`;
      ctx.fillRect(Math.round(m.x), Math.round(m.y), m.size, m.size);
    }

    // 9. REALISTIC ATMOSPHERIC LIGHTING: GOLDEN-HOUR SUNSET + DIRECTIONAL TACTICAL FLASHLIGHT CONE AT NIGHT!
    if (isNight) {
      const lw = lightCanvas.width;
      const lh = lightCanvas.height;
      const sScale = 0.5;
      const pxL = (player.x - camX) * zoom * sScale;
      const pyL = (player.y - 38 - camY) * zoom * sScale;

      lightCtx.globalCompositeOperation = 'source-over';
      lightCtx.clearRect(0, 0, lw, lh);
      lightCtx.fillStyle = 'rgba(4, 7, 15, 0.86)';
      lightCtx.fillRect(0, 0, lw, lh);

      // Cut out directional weapon-mounted flashlight cone + soft personal aura + live gunshots/explosions!
      lightCtx.globalCompositeOperation = 'destination-out';

      // Close personal visibility aura
      const auraR = 130 * zoom * sScale;
      const auraG = lightCtx.createRadialGradient(pxL, pyL, 12 * zoom * sScale, pxL, pyL, auraR);
      auraG.addColorStop(0, 'rgba(0,0,0,0.92)');
      auraG.addColorStop(0.6, 'rgba(0,0,0,0.55)');
      auraG.addColorStop(1, 'rgba(0,0,0,0)');
      lightCtx.fillStyle = auraG;
      lightCtx.beginPath();
      lightCtx.arc(pxL, pyL, auraR, 0, Math.PI * 2);
      lightCtx.fill();

      // Sharp tactical flashlight cone aimed along player.angle!
      const beamLen = 580 * zoom * sScale;
      const beamSpread = 0.42;
      const beamG = lightCtx.createRadialGradient(pxL, pyL, 10 * zoom * sScale, pxL, pyL, beamLen);
      beamG.addColorStop(0, 'rgba(0,0,0,0.98)');
      beamG.addColorStop(0.55, 'rgba(0,0,0,0.82)');
      beamG.addColorStop(1, 'rgba(0,0,0,0)');
      lightCtx.fillStyle = beamG;
      lightCtx.beginPath();
      lightCtx.moveTo(pxL, pyL);
      lightCtx.arc(pxL, pyL, beamLen, player.angle - beamSpread, player.angle + beamSpread);
      lightCtx.closePath();
      lightCtx.fill();

      // Gunfire muzzle flashes & explosions dynamically illuminate the dark night!
      for (const mf of muzzleFlashes) {
        const fxL = (mf.x - camX) * zoom * sScale;
        const fyL = (mf.y - camY) * zoom * sScale;
        const fR = (mf.isBlast ? 380 : 210) * mf.scale * zoom * sScale;
        const fg = lightCtx.createRadialGradient(fxL, fyL, 8, fxL, fyL, fR);
        fg.addColorStop(0, 'rgba(0,0,0,0.98)');
        fg.addColorStop(1, 'rgba(0,0,0,0)');
        lightCtx.fillStyle = fg;
        lightCtx.beginPath();
        lightCtx.arc(fxL, fyL, fR, 0, Math.PI * 2);
        lightCtx.fill();
      }

      ctx.save();
      ctx.imageSmoothingEnabled = true;
      ctx.drawImage(lightCanvas, 0, 0, canvas.width, canvas.height);
      ctx.imageSmoothingEnabled = false;

      // Subtle warm volumetric tint inside the tactical flashlight beam!
      const pxS = (player.x - camX) * zoom;
      const pyS = (player.y - 38 - camY) * zoom;
      const volLen = 520 * zoom;
      const volG = ctx.createRadialGradient(pxS, pyS, 14 * zoom, pxS, pyS, volLen);
      volG.addColorStop(0, 'rgba(255, 240, 195, 0.14)');
      volG.addColorStop(0.5, 'rgba(220, 232, 255, 0.06)');
      volG.addColorStop(1, 'rgba(220, 232, 255, 0)');
      ctx.fillStyle = volG;
      ctx.beginPath();
      ctx.moveTo(pxS, pyS);
      ctx.arc(pxS, pyS, volLen, player.angle - 0.36, player.angle + 0.36);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    } else {
      // Golden-hour sunset transition in the last 50 seconds before nightfall!
      if (phaseTimer < 50) {
        const dusk = Math.max(0, Math.min(1, (50 - phaseTimer) / 50));
        ctx.fillStyle = `rgba(175, 82, 24, ${dusk * 0.22})`;
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        if (dusk > 0.55) {
          const twi = (dusk - 0.55) / 0.45;
          ctx.fillStyle = `rgba(12, 18, 36, ${twi * 0.35})`;
          ctx.fillRect(0, 0, canvas.width, canvas.height);
        }
      }
      // Subtle atmospheric cinematic edge vignette
      const vGrad = ctx.createRadialGradient(
        canvas.width / 2, canvas.height / 2, Math.min(canvas.width, canvas.height) * 0.34,
        canvas.width / 2, canvas.height / 2, Math.max(canvas.width, canvas.height) * 0.78
      );
      vGrad.addColorStop(0, 'rgba(18, 22, 26, 0.0)');
      vGrad.addColorStop(1, 'rgba(8, 11, 16, 0.38)');
      ctx.fillStyle = vGrad;
      ctx.fillRect(0, 0, canvas.width, canvas.height);
    }

    // Brief warm screen flash on nearby explosions
    if (screenFlash > 0) {
      ctx.fillStyle = `rgba(255, 220, 155, ${screenFlash * 0.9})`;
      ctx.fillRect(0, 0, canvas.width, canvas.height);
    }

    if (player.hurtFlash > 0 || player.hp <= 25) {
      const alpha = player.hurtFlash > 0 ? 0.32 : 0.14 + 0.08 * Math.sin(animTime * 6);
      ctx.fillStyle = `rgba(185, 22, 22, ${alpha})`;
      ctx.fillRect(0, 0, canvas.width, canvas.height);
    }

    renderMinimap();
  }

  function renderMinimap() {
    const mw = miniCanvas.width;
    const mh = miniCanvas.height;
    const ts = world.TILE_SIZE;
    const T = world.T;

    const tilesX = 52;
    const tilesY = 39;
    const cellW = mw / tilesX;
    const cellH = mh / tilesY;

    const ptx = player.x / ts;
    const pty = player.y / ts;
    const startTx = Math.floor(ptx - tilesX / 2);
    const startTy = Math.floor(pty - tilesY / 2);

    miniCtx.fillStyle = '#203320';
    miniCtx.fillRect(0, 0, mw, mh);

    for (let dy = 0; dy <= tilesY; dy++) {
      for (let dx = 0; dx <= tilesX; dx++) {
        const tx = startTx + dx;
        const ty = startTy + dy;
        const t = world.getTile(tx, ty);
        let col = null;
        if (t === T.GRASS_DARK) col = '#18291b';
        else if (t === T.ROAD || t === T.ROAD_H || t === T.ROAD_V) col = '#323640';
        else if (t === T.SIDEWALK) col = '#535863';
        else if (t === T.COBBLE) col = '#786d5c';
        else if (t === T.WATER) col = '#265361';
        else if (t === T.GARDEN) col = '#523b2b';
        if (col) {
          miniCtx.fillStyle = col;
          miniCtx.fillRect(Math.floor(dx * cellW), Math.floor(dy * cellH), Math.ceil(cellW), Math.ceil(cellH));
        }
      }
    }

    for (const chunk of activeChunks) {
      for (const b of chunk.buildings) {
        const bx = (b.x - startTx) * cellW;
        const by = (b.y - startTy) * cellH;
        miniCtx.fillStyle = b.roofAccent;
        miniCtx.fillRect(bx, by, b.w * cellW, b.h * cellH);
        miniCtx.strokeStyle = '#0c0e12';
        miniCtx.lineWidth = 1;
        miniCtx.strokeRect(bx, by, b.w * cellW, b.h * cellH);
      }
      miniCtx.fillStyle = '#d9b54a';
      for (const p of chunk.pickups) {
        const px = (p.x / ts - startTx) * cellW;
        const py = (p.y / ts - startTy) * cellH;
        if (px >= 0 && px < mw && py >= 0 && py < mh) miniCtx.fillRect(px - 1, py - 1, 2.5, 2.5);
      }
    }

    miniCtx.fillStyle = '#d93838';
    for (const z of zombies) {
      const zx = (z.x / ts - startTx) * cellW;
      const zy = (z.y / ts - startTy) * cellH;
      if (zx >= 0 && zx < mw && zy >= 0 && zy < mh) miniCtx.fillRect(zx - 1.5, zy - 1.5, 3, 3);
    }

    const pcx = (ptx - startTx) * cellW;
    const pcy = (pty - startTy) * cellH;
    miniCtx.fillStyle = '#ffffff';
    miniCtx.fillRect(pcx - 3, pcy - 3, 6, 6);
    miniCtx.fillStyle = '#5cc8ff';
    miniCtx.fillRect(pcx - 2, pcy - 2, 4, 4);
  }

  function renderHotbar() {
    el.weaponHotbar.innerHTML = '';
    WEAPON_DEFS.forEach((w, i) => {
      const unlocked = Boolean(player && player.unlocked[w.id]);
      const slot = document.createElement('div');
      slot.className = 'hotbar-slot' + (player && player.weaponIdx === i ? ' active' : '') + (!unlocked ? ' locked' : '');
      slot.innerHTML = `<span class="slot-key">${w.key}</span><span class="slot-icon">${w.icon}</span><span class="slot-name">${w.short}</span>`;
      slot.addEventListener('click', () => switchWeapon(i));
      el.weaponHotbar.appendChild(slot);
    });
  }

  function updateHUD(currentBldg = null) {
    if (!player) return;
    el.hpText.textContent = `${Math.ceil(player.hp)}/${player.maxHp}`;
    el.hpFill.style.width = `${(player.hp / player.maxHp) * 100}%`;

    const totalArmor = Math.ceil(player.vest + player.helmet);
    const maxArmor = player.maxVest + player.maxHelmet;
    const gearParts = [];
    if (player.vest > 0) gearParts.push('PRSLUK');
    if (player.helmet > 0) gearParts.push('KACIGA');
    if (el.armorLabel) {
      el.armorLabel.textContent = gearParts.length ? `OKLOP (${gearParts.join(' + ')})` : 'OKLOP (NEMA)';
    }
    el.armorText.textContent = `${totalArmor}/${maxArmor}`;
    el.armorFill.style.width = `${(totalArmor / maxArmor) * 100}%`;
    el.stamFill.style.width = `${player.stamina}%`;

    el.killCount.textContent = String(kills);
    el.woodCount.textContent = String(player.wood);
    el.grenadeCount.textContent = String(player.grenades);

    el.dayBadge.textContent = isNight ? `NOĆ ${day}` : `DAN ${day}`;
    el.dayBadge.classList.toggle('night', isNight);
    el.phaseSub.textContent = isNight
      ? `Preostalo zaraženih: ${zombies.length + zombiesToSpawn}`
      : `Vrijeme do noći: ${formatTime(phaseTimer)}`;

    const bldg = currentBldg !== null ? currentBldg : world.getBuildingAtPixel(player.x, player.y);
    const secX = Math.floor(Math.floor(player.x / world.TILE_SIZE) / world.CHUNK_SIZE);
    const secY = Math.floor(Math.floor(player.y / world.TILE_SIZE) / world.CHUNK_SIZE);
    el.locationPill.textContent = bldg
      ? `${bldg.name.toUpperCase()} [${secX}, ${secY}]`
      : `SEKTOR [${secX}, ${secY}]`;

    const w = getActiveWeapon();
    el.activeWeaponName.textContent = w.name.toUpperCase();
    el.ammoReadout.textContent = w.melee
      ? 'MELEE'
      : player.reloadTimer > 0
      ? 'PUNJENJE...'
      : `${player.mags[w.id]} / ${player.ammoReserve}`;

    const near = getNearestInteractable();
    if (near) {
      el.interactPrompt.classList.remove('hidden');
      if (near.kind === 'crate') {
        el.interactPrompt.textContent = '[E] Otvori sanduk s opremom';
      } else {
        const d = near.obj;
        el.interactPrompt.textContent =
          d.barricadeHp > 0
            ? `[E] Makni barikadu • [F] Popravi (${Math.ceil(d.barricadeHp)}/${d.maxBarricadeHp})`
            : d.open
            ? '[E] Zatvori vrata • [F] Barikadiraj (1 drvo)'
            : '[E] Otvori vrata • [F] Barikadiraj (1 drvo)';
      }
    } else {
      el.interactPrompt.classList.add('hidden');
    }
  }

  function loop(ts) {
    requestAnimationFrame(loop);
    const dt = Math.min(0.05, (ts - lastTime) / 1000 || 0.016);
    lastTime = ts;
    if (running && !paused && !gameOver) {
      update(dt);
      render();
    } else if (world) {
      render();
    }
  }

  // --- EVENTS ---
  window.addEventListener('resize', resize);

  window.addEventListener('keydown', (e) => {
    keys[e.code] = true;
    if (!running || gameOver) return;

    if (e.code === 'KeyP' || e.code === 'Escape') {
      paused = !paused;
      el.pauseOverlay.classList.toggle('hidden', !paused);
      return;
    }
    if (paused) return;

    if (e.code === 'Digit1') switchWeapon(0);
    else if (e.code === 'Digit2') switchWeapon(1);
    else if (e.code === 'Digit3') switchWeapon(2);
    else if (e.code === 'Digit4') switchWeapon(3);
    else if (e.code === 'Digit5') switchWeapon(4);
    else if (e.code === 'KeyR') startReload();
    else if (e.code === 'KeyE') handleInteract();
    else if (e.code === 'KeyF') handleBarricade();
    else if (e.code === 'KeyG') throwGrenade();
    else if (e.code === 'Space') {
      e.preventDefault();
      if (player.dashCd <= 0 && player.stamina >= 25) {
        player.stamina -= 25;
        player.dashTimer = 0.16;
        player.dashCd = 0.65;
        let dx = 0, dy = 0;
        if (keys['KeyW'] || keys['ArrowUp']) dy -= 1;
        if (keys['KeyS'] || keys['ArrowDown']) dy += 1;
        if (keys['KeyA'] || keys['ArrowLeft']) dx -= 1;
        if (keys['KeyD'] || keys['ArrowRight']) dx += 1;
        const ang = dx || dy ? Math.atan2(dy, dx) : player.angle;
        player.dashVx = Math.cos(ang) * 920;
        player.dashVy = Math.sin(ang) * 920;
        window.retroSFX.dash();
      }
    }
  });

  window.addEventListener('keyup', (e) => { keys[e.code] = false; });

  canvas.addEventListener('mousemove', (e) => {
    const r = canvas.getBoundingClientRect();
    mouse.x = e.clientX - r.left;
    mouse.y = e.clientY - r.top;
  });

  canvas.addEventListener('mousedown', (e) => {
    if (!running || paused || gameOver) return;
    if (e.button === 0) { mouse.down = true; mouse.justPressed = true; }
    else if (e.button === 2) throwGrenade();
  });

  window.addEventListener('mouseup', (e) => {
    if (e.button === 0) mouse.down = false;
  });

  canvas.addEventListener('contextmenu', (e) => e.preventDefault());

  canvas.addEventListener('wheel', (e) => {
    if (!running || paused || gameOver) return;
    const unlockedIndices = WEAPON_DEFS.map((w, i) => (player.unlocked[w.id] ? i : -1)).filter((i) => i >= 0);
    if (unlockedIndices.length <= 1) return;
    const curPos = unlockedIndices.indexOf(player.weaponIdx);
    const dir = e.deltaY > 0 ? 1 : -1;
    const nextIdx = unlockedIndices[(curPos + dir + unlockedIndices.length) % unlockedIndices.length];
    switchWeapon(nextIdx);
  });

  el.btnStartGame.addEventListener('click', initGame);
  el.btnResume.addEventListener('click', () => { paused = false; el.pauseOverlay.classList.add('hidden'); });
  el.btnRestartPause.addEventListener('click', initGame);
  el.btnRestartDead.addEventListener('click', initGame);
  el.btnPause.addEventListener('click', () => {
    if (!running || gameOver) return;
    paused = !paused;
    el.pauseOverlay.classList.toggle('hidden', !paused);
  });
  el.btnMute.addEventListener('click', () => {
    window.retroSFX.muted = !window.retroSFX.muted;
    el.btnMute.textContent = window.retroSFX.muted ? 'MUTE' : 'SFX';
  });

  resize();
  const best = loadBest();
  el.bestRecordText.textContent = `REKORD: DAN ${best.day} • ${best.kills} ELIMINIRANIH`;
  requestAnimationFrame(loop);
})();
