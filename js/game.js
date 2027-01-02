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
    hungerText: document.getElementById('hungerText'),
    hungerFill: document.getElementById('hungerFill'),
    thirstText: document.getElementById('thirstText'),
    thirstFill: document.getElementById('thirstFill'),
    buildBanner: document.getElementById('buildBanner'),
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
    skinOverlay: document.getElementById('skinOverlay'),
    multiplayerOverlay: document.getElementById('multiplayerOverlay'),
    optionsOverlay: document.getElementById('optionsOverlay'),
    settingsOverlay: document.getElementById('settingsOverlay'),
    btnMenuSingle: document.getElementById('btnMenuSingle'),
    btnMenuMulti: document.getElementById('btnMenuMulti'),
    btnMenuOptions: document.getElementById('btnMenuOptions'),
    btnMenuSettings: document.getElementById('btnMenuSettings'),
    btnSkinPrev: document.getElementById('btnSkinPrev'),
    btnSkinNext: document.getElementById('btnSkinNext'),
    btnSkinBack: document.getElementById('btnSkinBack'),
    skinPreviewCanvas: document.getElementById('skinPreviewCanvas'),
    skinCarouselName: document.getElementById('skinCarouselName'),
    skinCarouselIndex: document.getElementById('skinCarouselIndex'),
    difficultyRow: document.getElementById('difficultyRow'),
    btnDiffEasy: document.getElementById('btnDiffEasy'),
    btnDiffHard: document.getElementById('btnDiffHard'),
    mpNameInput: document.getElementById('mpNameInput'),
    btnMpPickSkin: document.getElementById('btnMpPickSkin'),
    btnMpHost: document.getElementById('btnMpHost'),
    btnMpJoin: document.getElementById('btnMpJoin'),
    btnMpBack: document.getElementById('btnMpBack'),
    mpRoomCodeBox: document.getElementById('mpRoomCodeBox'),
    mpRoomCodeText: document.getElementById('mpRoomCodeText'),
    mpJoinCodeInput: document.getElementById('mpJoinCodeInput'),
    mpStatusText: document.getElementById('mpStatusText'),
    btnOptionsBack: document.getElementById('btnOptionsBack'),
    btnSettingsBack: document.getElementById('btnSettingsBack'),
    btnSetSfx: document.getElementById('btnSetSfx'),
    btnSetShake: document.getElementById('btnSetShake'),
    btnSetCrosshair: document.getElementById('btnSetCrosshair'),
    btnResetRecord: document.getElementById('btnResetRecord'),
    skinGrid: document.getElementById('skinGrid'),
    inventoryOverlay: document.getElementById('inventoryOverlay'),
    inventoryGrid: document.getElementById('inventoryGrid'),
    invStatsBar: document.getElementById('invStatsBar'),
    invSelectedPanel: document.getElementById('invSelectedPanel'),
    invMsg: document.getElementById('invMsg'),
    invBadge: document.getElementById('invBadge'),
    btnInventory: document.getElementById('btnInventory'),
    btnCloseInventory: document.getElementById('btnCloseInventory'),
    equipHelmetSlot: document.getElementById('equipHelmetSlot'),
    equipHelmetContent: document.getElementById('equipHelmetContent'),
    equipHelmetDur: document.getElementById('equipHelmetDur'),
    equipHelmetDurFill: document.getElementById('equipHelmetDurFill'),
    equipVestSlot: document.getElementById('equipVestSlot'),
    equipVestContent: document.getElementById('equipVestContent'),
    equipVestDur: document.getElementById('equipVestDur'),
    equipVestDurFill: document.getElementById('equipVestDurFill'),
    invPlayerCanvas: document.getElementById('invPlayerCanvas'),
    dollHeadZone: document.getElementById('dollHeadZone'),
    dollBodyZone: document.getElementById('dollBodyZone'),
    tabBackpack: document.getElementById('tabBackpack'),
    tabCrafting: document.getElementById('tabCrafting'),
    backpackView: document.getElementById('backpackView'),
    craftingView: document.getElementById('craftingView'),
    craftResourcesBar: document.getElementById('craftResourcesBar'),
    craftMsg: document.getElementById('craftMsg'),
    craftingGrid: document.getElementById('craftingGrid'),
    minimapWrap: document.getElementById('minimapWrap'),
    waypointHud: document.getElementById('waypointHud'),
    wpArrow: document.getElementById('wpArrow'),
    wpText: document.getElementById('wpText'),
    bigMapOverlay: document.getElementById('bigMapOverlay'),
    bigMapCanvas: document.getElementById('bigMapCanvas'),
    btnClearWaypoint: document.getElementById('btnClearWaypoint'),
    btnCloseBigMap: document.getElementById('btnCloseBigMap'),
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
      id: 'axe',
      key: '1',
      icon: 'AXE',
      short: 'Sjekira',
      name: 'Sjekira',
      melee: true,
      damage: 46,
      range: 108,
      fireRate: 0.42,
      knockback: 420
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
  let inventoryOpen = false;
  let bigMapOpen = false;
  let activeInvTab = 'backpack';
  let buildMode = null; // 'wallKit' | 'doorKit' | 'floorKit' | 'trapKit' | null
  let selectedInvIndex = -1;
  let draggedInvIndex = -1;
  let selectedSkinIdx = 0;
  let gameOver = false;
  let spikeTraps = [];
  let playerWallHp = new Map();
  let waypoint = null; // { x, y } in world coordinates
  let bigMapOrigin = { startTx: 0, startTy: 0, cellW: 1, cellH: 1 };
  let zombieFlow = { originTx: 0, originTy: 0, size: 28, dist: null, timer: 0, ptx: 0, pty: 0 };
  let currentWorldSeed = 123456;
  let skinReturnMode = 'single'; // 'single' | 'multi'

  const CROSSHAIR_COLORS = [
    { name: 'BIJELA', hex: '#ffffff' },
    { name: 'ZELENA', hex: '#7ee787' },
    { name: 'ŽUTA', hex: '#ffd452' },
    { name: 'CRVENA', hex: '#ff5252' },
    { name: 'PLAVA', hex: '#5cc8ff' }
  ];
  const gameSettings = { shake: true, crosshairIdx: 0 };

  const MAX_MP_FRIENDS = 4;
  let nextZombieId = 1;
  const mp = {
    active: false,
    isHost: false,
    peer: null,
    myId: '',
    conns: new Map(),   // peerId -> DataConnection (Host holds up to 4 friends; Client holds 1 Host conn)
    remotes: new Map(), // peerId -> remote player state
    roomCode: '',
    name: 'Ivor',
    sendTimer: 0,
    worldSyncTimer: 0
  };

  function isMpClient() {
    return Boolean(mp.active && !mp.isHost);
  }

  function hasActiveCoop() {
    for (const c of mp.conns.values()) {
      if (c && c.open) return true;
    }
    return false;
  }

  function getNearestTeammate(maxDist = 130) {
    if (!player) return null;
    let best = null;
    let bestDist = maxDist;
    for (const [id, rp] of mp.remotes.entries()) {
      const d = Math.hypot(rp.x - player.x, rp.y - player.y);
      if (d <= maxDist) {
        // Prioritize a downed teammate over an alive hurt teammate
        if (!best || (rp.downed && !best.rp.downed) || (rp.downed === best.rp.downed && d < bestDist)) {
          best = { id, rp };
          bestDist = d;
        }
      }
    }
    return best;
  }

  const CRAFT_RECIPES = [
    // Navigation Map (unlocks Top-Right Radar + [M] Big Map with Waypoint!)
    { id: 'mapItem', name: 'Taktička Mapa (Radar + M)', out: { kind: 'mapItem', amount: 1, label: 'Taktička Mapa' }, cost: { wood: 3, herb: 2, scrap: 1 } },
    // Craftable Guns (require rare Gun Parts + Gunpowder from Police/Armory!)
    { id: 'shotgun', name: 'Sačmarica 12G', out: { kind: 'weapon', weaponId: 'shotgun', amount: 1, label: 'Sačmarica 12G' }, cost: { gunParts: 2, gunpowder: 3, scrap: 6, wood: 4 } },
    { id: 'smg', name: 'SMG Uzi', out: { kind: 'weapon', weaponId: 'smg', amount: 1, label: 'SMG Uzi' }, cost: { gunParts: 3, gunpowder: 4, scrap: 8, wood: 3 } },
    { id: 'rifle', name: 'Jurišna Puška AK-47', out: { kind: 'weapon', weaponId: 'rifle', amount: 1, label: 'Jurišna Puška AK-47' }, cost: { gunParts: 5, gunpowder: 6, scrap: 12, wood: 5 } },
    // House Building Kits
    { id: 'wallKit', name: 'Drveni zid (x2)', out: { kind: 'wallKit', amount: 2, label: 'Drveni zid' }, cost: { wood: 2 } },
    { id: 'doorKit', name: 'Drvena vrata (x1)', out: { kind: 'doorKit', amount: 1, label: 'Drvena vrata' }, cost: { wood: 2, scrap: 1 } },
    { id: 'floorKit', name: 'Drveni pod (x2)', out: { kind: 'floorKit', amount: 2, label: 'Drveni pod' }, cost: { wood: 1 } },
    { id: 'trapKit', name: 'Zamka sa šiljcima (x1)', out: { kind: 'trapKit', amount: 1, label: 'Zamka sa šiljcima' }, cost: { wood: 2, scrap: 1 } },
    // Survival & Gear
    { id: 'medkit', name: 'Medkit (+45 HP)', out: { kind: 'medkit', amount: 45, label: 'Medkit (+45 HP)' }, cost: { herb: 2, wood: 1 } },
    { id: 'ammo', name: 'Paket metaka (+15)', out: { kind: 'ammo', amount: 15, label: '+15 Metaka' }, cost: { scrap: 2, gunpowder: 1 } },
    { id: 'grenade', name: 'Ručna granata (x1)', out: { kind: 'grenade', amount: 1, label: 'Ručna granata' }, cost: { scrap: 2, gunpowder: 2 } },
    { id: 'vest', name: 'Pancirni prsluk (+35)', out: { kind: 'vest', amount: 35, label: 'Pancirni Prsluk (+35)' }, cost: { scrap: 4, herb: 2 } },
    { id: 'helmet', name: 'Taktička kaciga (+25)', out: { kind: 'helmet', amount: 25, label: 'Taktička Kaciga (+25)' }, cost: { scrap: 3, herb: 1 } }
  ];

  function loadSelectedSkin() {
    const skins = window.PIXEL_SPRITES && window.PIXEL_SPRITES.PLAYER_SKINS;
    if (!skins || !skins.length) return 0;
    try {
      const saved = parseInt(localStorage.getItem('deadblock_skin') || '0', 10);
      if (!Number.isNaN(saved) && saved >= 0 && saved < skins.length) return saved;
    } catch {}
    return 0;
  }

  function saveSelectedSkin(idx) {
    selectedSkinIdx = idx;
    try { localStorage.setItem('deadblock_skin', String(idx)); } catch {}
  }

  function getSelectedPlayerFrames() {
    const S = window.PIXEL_SPRITES;
    if (!S) return [];
    const skin = S.PLAYER_SKINS && S.PLAYER_SKINS[selectedSkinIdx];
    return skin ? skin.frames : S.PLAYER_FRAMES;
  }

  function renderSkinPicker() {
    const S = window.PIXEL_SPRITES;
    if (!S || !S.PLAYER_SKINS) return;
    const skins = S.PLAYER_SKINS;
    const skin = skins[selectedSkinIdx] || skins[0];

    // Large crisp pixel-art carousel preview!
    if (el.skinPreviewCanvas) {
      const sctx = el.skinPreviewCanvas.getContext('2d');
      const cw = el.skinPreviewCanvas.width;
      const ch = el.skinPreviewCanvas.height;
      sctx.clearRect(0, 0, cw, ch);
      sctx.imageSmoothingEnabled = false;

      // Ground shadow
      sctx.fillStyle = 'rgba(0, 0, 0, 0.48)';
      sctx.beginPath();
      sctx.ellipse(cw / 2, ch - 18, 48, 13, 0, 0, Math.PI * 2);
      sctx.fill();

      // 6x crisp pixel scaling (24x32 -> 144x192)
      const dw = 144;
      const dh = 192;
      sctx.drawImage(skin.frames[0], Math.floor((cw - dw) / 2), Math.floor((ch - dh) / 2) - 4, dw, dh);
    }

    if (el.skinCarouselName) el.skinCarouselName.textContent = skin.name.toUpperCase();
    if (el.skinCarouselIndex) el.skinCarouselIndex.textContent = `${selectedSkinIdx + 1} / ${skins.length}`;
  }

  function showMenuScreen(name) {
    const screens = {
      main: el.startOverlay,
      skin: el.skinOverlay,
      multi: el.multiplayerOverlay,
      options: el.optionsOverlay,
      settings: el.settingsOverlay
    };
    for (const [k, node] of Object.entries(screens)) {
      if (node) node.classList.toggle('hidden', k !== name);
    }
    if (name === 'skin') {
      renderSkinPicker();
      if (el.btnStartGame) {
        el.btnStartGame.textContent = skinReturnMode === 'multi' ? 'POTVRDI SKIN' : 'ZAPOČNI IGRU';
      }
    }
  }

  function setMpStatus(msg, isWarn = false) {
    if (!el.mpStatusText) return;
    el.mpStatusText.textContent = msg;
    el.mpStatusText.classList.toggle('warn', isWarn);
  }

  function mpSend(payload, excludePeerId = null) {
    const out = payload.id ? payload : { ...payload, id: mp.myId || (mp.peer && mp.peer.id) || 'host' };
    for (const [pid, c] of mp.conns.entries()) {
      if (excludePeerId && pid === excludePeerId) continue;
      if (c && c.open) {
        try { c.send(out); } catch {}
      }
    }
  }

  function mpSendTo(targetPeerId, payload) {
    const out = payload.id ? payload : { ...payload, id: mp.myId || (mp.peer && mp.peer.id) || 'host' };
    if (mp.isHost) {
      const c = mp.conns.get(targetPeerId);
      if (c && c.open) { try { c.send(out); } catch {} }
    } else {
      mpSend({ ...out, targetId: targetPeerId });
    }
  }

  function bindMpConnection(conn) {
    const pid = conn.peer;

    // Enforce max 4 friends joining the room!
    if (mp.isHost && mp.conns.size >= MAX_MP_FRIENDS) {
      conn.on('open', () => {
        try { conn.send({ type: 'roomFull', max: MAX_MP_FRIENDS }); } catch {}
        setTimeout(() => { try { conn.close(); } catch {} }, 150);
      });
      return;
    }

    mp.conns.set(pid, conn);
    mp.active = true;

    conn.on('open', () => {
      if (mp.isHost) {
        try {
          conn.send({
            type: 'init',
            seed: currentWorldSeed,
            difficulty,
            day,
            isNight,
            phaseTimer,
            hostName: mp.name,
            hostId: mp.myId
          });
        } catch {}
        showBanner(`PRIJATELJ SE PRIDRUŽIO (${mp.conns.size}/${MAX_MP_FRIENDS})!`, true);
      } else {
        setMpStatus('Spojeno! Učitavam zajednički svijet...');
      }
    });

    conn.on('data', (msg) => {
      if (!msg || !msg.type) return;
      const senderId = msg.id || pid;

      if (msg.type === 'roomFull' && !mp.isHost) {
        setMpStatus(`Soba je puna (maksimalno ${msg.max || MAX_MP_FRIENDS} prijatelja)!`, true);
        mp.conns.delete(pid);
        try { conn.close(); } catch {}
        return;
      }

      if (msg.type === 'init' && !mp.isHost) {
        if (msg.difficulty === 'hard' || msg.difficulty === 'easy') difficulty = msg.difficulty;
        initGame(msg.seed);
        day = msg.day || 1;
        isNight = Boolean(msg.isNight);
        phaseTimer = msg.phaseTimer || (difficulty === 'hard' ? HARD_NIGHT_DURATION : DAY_DURATION);
        showBanner(`SPOJEN U SOBU (${msg.hostName || 'HOST'})!`, true);
        return;
      }

      if (msg.type === 'playerLeft') {
        mp.remotes.delete(msg.leftId);
        return;
      }

      // Host relays broadcast/targeted messages so all up to 4 friends see & help each other!
      if (mp.isHost) {
        if ((msg.type === 'heal' || msg.type === 'revive' || msg.type === 'pvpHit' || msg.type === 'zombieBite') && msg.targetId && msg.targetId !== mp.myId) {
          const tc = mp.conns.get(msg.targetId);
          if (tc && tc.open) { try { tc.send(msg); } catch {} }
          return;
        }
        if (
          msg.type === 'state' ||
          msg.type === 'shoot' ||
          msg.type === 'build' ||
          msg.type === 'door' ||
          msg.type === 'crateOpen' ||
          msg.type === 'pickupTake' ||
          msg.type === 'teamWipe'
        ) {
          mpSend({ ...msg, id: senderId }, pid);
        }
      }

      if (msg.type === 'worldSync' && !mp.isHost && world) {
        const wasNight = isNight;
        const prevDay = day;
        if (msg.difficulty === 'hard' || msg.difficulty === 'easy') difficulty = msg.difficulty;
        day = msg.day || 1;
        isNight = Boolean(msg.isNight);
        phaseTimer = typeof msg.phaseTimer === 'number' ? msg.phaseTimer : phaseTimer;
        zombiesToSpawn = msg.zombiesToSpawn || 0;
        if (difficulty === 'hard' && day > prevDay) {
          window.retroSFX.nightSiren();
          showBanner(`NOĆ ${day} (HARD) — ZOMBIJI SU SVE JAČI!`, false);
        } else if (!wasNight && isNight) {
          window.retroSFX.nightSiren();
          showBanner(`NOĆ ${day} — VAL ZARAŽENIH DOLAZI`, false);
        } else if (wasNight && !isNight) {
          window.retroSFX.dayChime();
          showBanner(`DAN ${day} — ZORA JE SVANULA!`, true);
        }

        const incoming = msg.zombies || [];
        const byId = new Map();
        for (const z of zombies) byId.set(z.id, z);
        const seen = new Set();

        for (const nz of incoming) {
          seen.add(nz.id);
          const ex = byId.get(nz.id);
          if (ex) {
            ex.netX = nz.x;
            ex.netY = nz.y;
            ex.hp = nz.hp;
            ex.maxHp = nz.maxHp;
            if (nz.hurtFlash > 0) ex.hurtFlash = Math.max(ex.hurtFlash, nz.hurtFlash);
          } else {
            zombies.push({
              id: nz.id,
              type: nz.type,
              x: nz.x,
              y: nz.y,
              netX: nz.x,
              netY: nz.y,
              hp: nz.hp,
              maxHp: nz.maxHp,
              speed: 140,
              damage: 11,
              radius: nz.radius || 17,
              w: nz.w || 72,
              h: nz.h || 96,
              vx: 0,
              vy: 0,
              attackCd: 0,
              spitCd: 2,
              hurtFlash: nz.hurtFlash || 0,
              wobble: Math.random() * Math.PI * 2
            });
          }
        }
        for (let i = zombies.length - 1; i >= 0; i--) {
          if (!seen.has(zombies[i].id)) {
            const dz = zombies[i];
            spawnParticles(dz.x, dz.y - 36, '#7a1919', 10, 200, 7);
            addBloodDecal(dz.x, dz.y, '#4f0e0e', 18);
            zombies.splice(i, 1);
          }
        }
        return;
      } else if (msg.type === 'zombieHit' && mp.isHost) {
        const tz = zombies.find((zz) => zz.id === msg.zombieId);
        if (tz) {
          damageZombie(tz, msg.dmg || 20, msg.kbx || 0, msg.kby || 0, true);
        }
        return;
      } else if (msg.type === 'zombieBite' && player) {
        if (msg.targetId && msg.targetId !== mp.myId) return;
        hurtPlayer(msg.damage || 11);
        return;
      } else if (msg.type === 'pvpHit' && player) {
        if (msg.targetId && msg.targetId !== mp.myId) return;
        hurtPlayer(msg.dmg || 15);
        addFloatText(player.x, player.y - 116, 'SUIGRAČ TE POGODIO!', '#ff8c42');
        return;
      } else if (msg.type === 'crateOpen' && world) {
        for (const c of activeChunks) {
          for (const cr of c.crates) {
            if (cr.tx === msg.tx && cr.ty === msg.ty) cr.opened = true;
          }
        }
        return;
      } else if (msg.type === 'pickupTake' && world) {
        for (const c of activeChunks) {
          for (let i = c.pickups.length - 1; i >= 0; i--) {
            if (Math.hypot(c.pickups[i].x - msg.x, c.pickups[i].y - msg.y) < 36) {
              c.pickups.splice(i, 1);
              break;
            }
          }
        }
        return;
      }

      if (msg.type === 'state') {
        if (senderId === mp.myId) return;
        mp.remotes.set(senderId, {
          x: msg.x,
          y: msg.y,
          angle: msg.angle,
          skinIdx: msg.skinIdx || 0,
          weaponId: msg.weaponId || 'pistol',
          vest: msg.vest || 0,
          helmet: msg.helmet || 0,
          hp: msg.hp || 100,
          downed: Boolean(msg.downed),
          moving: Boolean(msg.moving),
          walkAnim: msg.walkAnim || 0,
          name: msg.name || 'Prijatelj'
        });
      } else if (msg.type === 'heal' && player && !player.downed) {
        if (msg.targetId && msg.targetId !== mp.myId) return;
        const amt = msg.amount || 35;
        player.hp = Math.min(player.maxHp, player.hp + amt);
        window.retroSFX.heal();
        spawnParticles(player.x, player.y - 30, '#6fd678', 14, 170, 6);
        addFloatText(player.x, player.y - 102, `PRIJATELJ TE IZLIJEČIO (+${amt} HP)!`, '#7ee787');
        updateHUD();
      } else if (msg.type === 'revive' && player && player.downed) {
        if (msg.targetId && msg.targetId !== mp.myId) return;
        player.downed = false;
        player.hp = msg.hp || 50;
        window.retroSFX.dayChime();
        spawnParticles(player.x, player.y - 24, '#7ee787', 20, 220, 7);
        showBanner('PRIJATELJ TE OŽIVIO — NATRAG U BORBU!', true);
        updateHUD();
      } else if (msg.type === 'teamWipe') {
        triggerGameOver(true);
      } else if (msg.type === 'shoot') {
        const w = WEAPON_DEFS.find((wd) => wd.id === msg.weaponId) || WEAPON_DEFS[1];
        if (!w.melee) {
          bullets.push({
            x: msg.x, y: msg.y, prevX: msg.x, prevY: msg.y,
            vx: Math.cos(msg.angle) * w.speed,
            vy: Math.sin(msg.angle) * w.speed,
            angle: msg.angle, caliber: w.id,
            damage: w.damage, knockback: w.knockback, life: 0.65,
            isRemote: true
          });
          muzzleFlashes.push({ x: msg.x, y: msg.y, angle: msg.angle, life: 0.06, maxLife: 0.06, scale: 1 });
        }
      } else if (msg.type === 'build' && world) {
        if (msg.isDoor) world.addDoorWorld(msg.tx, msg.ty);
        else world.setTileWorld(msg.tx, msg.ty, msg.tile, 0);
        zombieFlow.timer = 0;
      } else if (msg.type === 'door' && world) {
        const d = world.getDoorAt(msg.tx, msg.ty);
        if (d) {
          d.open = msg.open;
          d.barricadeHp = msg.barricadeHp;
          zombieFlow.timer = 0;
        }
      }
    });

    conn.on('close', () => {
      mp.conns.delete(pid);
      mp.remotes.delete(pid);
      if (mp.isHost) {
        mpSend({ type: 'playerLeft', leftId: pid });
        if (running) showBanner(`PRIJATELJ JE NAPUSTIO SOBU (${mp.conns.size}/${MAX_MP_FRIENDS})`, false);
      } else if (running) {
        showBanner('HOST JE ZATVORIO SOBU', false);
      }
    });
  }

  function startMultiplayerHost() {
    if (typeof window.Peer === 'undefined') {
      setMpStatus('Multiplayer zahtijeva internet vezu (PeerJS se nije učitao).', true);
      return;
    }
    mp.name = (el.mpNameInput && el.mpNameInput.value.trim()) || 'Ivor';
    mp.isHost = true;
    mp.conns.clear();
    mp.remotes.clear();
    const code = String(1000 + Math.floor(Math.random() * 9000));
    mp.roomCode = code;
    if (mp.peer) { try { mp.peer.destroy(); } catch {} }
    setMpStatus('Otvaram sobu (max 4 prijatelja)...');

    const peer = new window.Peer(`deadblock-ivor-${code}`);
    mp.peer = peer;
    peer.on('open', (id) => {
      mp.myId = id;
      if (el.mpRoomCodeText) el.mpRoomCodeText.textContent = code;
      if (el.mpRoomCodeBox) el.mpRoomCodeBox.classList.remove('hidden');
      setMpStatus(`Soba ${code} otvorena (max ${MAX_MP_FRIENDS} prijatelja)! Pokrećem igru...`);
      const seed = Math.floor(Math.random() * 1000000);
      initGame(seed);
      showBanner(`MULTIPLAYER SOBA: ${code} (MAX ${MAX_MP_FRIENDS} PRIJATELJA)`, true);
    });
    peer.on('connection', (conn) => bindMpConnection(conn));
    peer.on('error', (err) => {
      setMpStatus(`Greška spajanja (${err.type || 'mreža'}). Pokušaj ponovno.`, true);
    });
  }

  function joinMultiplayerRoom() {
    if (typeof window.Peer === 'undefined') {
      setMpStatus('Multiplayer zahtijeva internet vezu (PeerJS se nije učitao).', true);
      return;
    }
    const code = (el.mpJoinCodeInput && el.mpJoinCodeInput.value.trim()) || '';
    if (code.length < 4) {
      setMpStatus('Unesi 4-znamenkasti kod sobe prijatelja!', true);
      return;
    }
    mp.name = (el.mpNameInput && el.mpNameInput.value.trim()) || 'Prijatelj';
    mp.isHost = false;
    mp.conns.clear();
    mp.remotes.clear();
    mp.roomCode = code;
    if (mp.peer) { try { mp.peer.destroy(); } catch {} }
    setMpStatus(`Spajam se na sobu ${code}...`);

    const peer = new window.Peer();
    mp.peer = peer;
    peer.on('open', (id) => {
      mp.myId = id;
      const conn = peer.connect(`deadblock-ivor-${code}`, { reliable: false });
      bindMpConnection(conn);
    });
    peer.on('error', () => {
      setMpStatus(`Soba ${code} nije pronađena ili je host zatvorio igru.`, true);
    });
  }

  // Cached crisp pixel-art data URLs for hotbar & Minecraft-style inventory slots
  const iconUrlCache = {};
  function getSpriteUrl(key, canvasSpr) {
    if (!canvasSpr) return '';
    if (!iconUrlCache[key]) iconUrlCache[key] = canvasSpr.toDataURL();
    return iconUrlCache[key];
  }

  function getWeaponIconUrl(weaponId) {
    const S = window.PIXEL_SPRITES;
    if (!S) return '';
    const spr = (S.WEAPON_ICONS && S.WEAPON_ICONS[weaponId]) || S.PICKUPS.weapon;
    return getSpriteUrl(`w_${weaponId}`, spr);
  }

  function getItemIconUrl(item) {
    const S = window.PIXEL_SPRITES;
    if (!S || !item) return '';
    if (item.kind === 'weapon') return getWeaponIconUrl(item.weaponId);
    const spr = S.PICKUPS[item.kind] || S.PICKUPS.ammo;
    return getSpriteUrl(`p_${item.kind}`, spr);
  }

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
  const HARD_NIGHT_DURATION = 120; // 2-minute endless escalating nights in HARD mode!
  let difficulty = 'easy'; // 'easy' | 'hard'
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

  function initGame(forcedSeed = null) {
    currentWorldSeed = typeof forcedSeed === 'number' ? forcedSeed : Math.floor(Math.random() * 1000000);
    world = window.DeadBlockWorld.createWorld(currentWorldSeed);
    const ts = world.TILE_SIZE;

    player = {
      x: 5.5 * ts,
      y: 8.8 * ts,
      radius: 17,
      angle: 0,
      hp: 100,
      maxHp: 100,
      downed: false,
      vest: 0,
      maxVest: 35,
      helmet: 0,
      maxHelmet: 25,
      stamina: 100,
      hunger: 100,
      thirst: 100,
      hasMap: false,
      wood: 2,
      grenades: 1,
      ammoReserve: 18,
      inventory: [
        { kind: 'ammo', count: 24, amount: 24, label: 'Meci' },
        { kind: 'medkit', count: 1, amount: 40, label: 'Medkit (+40 HP)' },
        { kind: 'food', count: 2, amount: 40, label: 'Konzerva hrane' },
        { kind: 'water', count: 2, amount: 45, label: 'Boca vode' },
        { kind: 'wood', count: 4, amount: 4, label: 'Drvo za gradnju' },
        { kind: 'herb', count: 1, amount: 1, label: 'Ljekovito bilje' },
        { kind: 'grenade', count: 1, amount: 1, label: 'Ručna granata' }
      ],
      unlocked: { axe: true, pistol: true, shotgun: false, smg: false, rifle: false },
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
    nextZombieId = 1;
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
    spikeTraps = [];
    playerWallHp = new Map();
    waypoint = null;
    bigMapOpen = false;
    buildMode = null;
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
    isNight = difficulty === 'hard';
    phaseTimer = difficulty === 'hard' ? HARD_NIGHT_DURATION : DAY_DURATION;
    zombiesToSpawn = 0;
    spawnCooldown = difficulty === 'hard' ? 1.2 : 0;
    kills = 0;
    paused = false;
    inventoryOpen = false;
    gameOver = false;
    running = true;

    const zoom = getViewZoom();
    camera.x = player.x - (canvas.width / zoom) / 2;
    camera.y = player.y - (canvas.height / zoom) / 2;
    camera.shake = 0;

    if (!isMpClient()) {
      for (let i = 0; i < 6; i++) spawnZombie('walker');
    }

    el.startOverlay.classList.add('hidden');
    if (el.skinOverlay) el.skinOverlay.classList.add('hidden');
    if (el.multiplayerOverlay) el.multiplayerOverlay.classList.add('hidden');
    if (el.optionsOverlay) el.optionsOverlay.classList.add('hidden');
    if (el.settingsOverlay) el.settingsOverlay.classList.add('hidden');
    el.inventoryOverlay.classList.add('hidden');
    if (el.bigMapOverlay) el.bigMapOverlay.classList.add('hidden');
    if (el.minimapWrap) el.minimapWrap.classList.add('hidden');
    if (el.waypointHud) el.waypointHud.classList.add('hidden');
    if (el.buildBanner) el.buildBanner.classList.add('hidden');
    el.pauseOverlay.classList.add('hidden');
    el.gameOverOverlay.classList.add('hidden');
    el.hudTop.classList.remove('hidden');
    el.hudBottom.classList.remove('hidden');

    if (difficulty === 'hard') {
      showBanner('NOĆ 1 (HARD) — STALNA NOĆ! SVAKA NOĆ JE SVE TEŽA!', false);
    } else {
      showBanner('DAN 1 — SJEKIROM [1] SIJECI DRVA I CRAFTAJ OPREMU NA [TAB]', true);
    }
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

  function rebuildZombieFlowField() {
    if (!world || !player) return;
    const ts = world.TILE_SIZE;
    const size = zombieFlow.size;
    const half = Math.floor(size / 2);
    const ptx = Math.floor(player.x / ts);
    const pty = Math.floor(player.y / ts);
    const originTx = ptx - half;
    const originTy = pty - half;

    const dist = new Int16Array(size * size);
    dist.fill(9999);

    const startIdx = half * size + half;
    dist[startIdx] = 0;

    // Small priority-bucket queue (doors cost 2, normal tiles cost 1 -> always routes around solid walls to doors!)
    const queue = [[half, half, 0]];
    let head = 0;
    const dirs = [[1, 0], [-1, 0], [0, 1], [0, -1]];

    while (head < queue.length) {
      const [lx, ly, d] = queue[head++];
      const curIdx = ly * size + lx;
      if (d > dist[curIdx]) continue;

      for (const [dx, dy] of dirs) {
        const nx = lx + dx;
        const ny = ly + dy;
        if (nx < 0 || ny < 0 || nx >= size || ny >= size) continue;
        const wtx = originTx + nx;
        const wty = originTy + ny;

        const door = world.getDoorAt(wtx, wty);
        let stepCost = 1;
        if (door) {
          stepCost = (!door.open || door.barricadeHp > 0) ? 2 : 1;
        } else if (world.isTileBlocked(wtx, wty, true)) {
          continue; // Solid walls (including player-built WALL_LOG!) are impassable
        }

        const nIdx = ny * size + nx;
        const nd = d + stepCost;
        if (nd < dist[nIdx]) {
          dist[nIdx] = nd;
          queue.push([nx, ny, nd]);
        }
      }
    }

    zombieFlow.originTx = originTx;
    zombieFlow.originTy = originTy;
    zombieFlow.ptx = ptx;
    zombieFlow.pty = pty;
    zombieFlow.dist = dist;
    zombieFlow.timer = 0.25;
  }

  function getFlowFieldNav(z, ts) {
    if (!zombieFlow.dist) return null;
    const size = zombieFlow.size;
    const ztx = Math.floor(z.x / ts);
    const zty = Math.floor(z.y / ts);
    const lx = ztx - zombieFlow.originTx;
    const ly = zty - zombieFlow.originTy;
    if (lx < 1 || ly < 1 || lx >= size - 1 || ly >= size - 1) return null;

    const dirs = [
      [1, 0], [-1, 0], [0, 1], [0, -1],
      [1, 1], [1, -1], [-1, 1], [-1, -1]
    ];
    let bestD = zombieFlow.dist[ly * size + lx];
    let bestTx = ztx;
    let bestTy = zty;
    let bestDoor = null;

    for (const [dx, dy] of dirs) {
      const nlx = lx + dx;
      const nly = ly + dy;
      const nd = zombieFlow.dist[nly * size + nlx];
      if (nd >= 9999) continue;
      // For diagonal moves, don't cut through solid wall corners
      if (dx !== 0 && dy !== 0) {
        const dA = zombieFlow.dist[ly * size + nlx];
        const dB = zombieFlow.dist[nly * size + lx];
        if (dA >= 9999 || dB >= 9999) continue;
      }
      if (nd < bestD) {
        bestD = nd;
        bestTx = ztx + dx;
        bestTy = zty + dy;
        bestDoor = world.getDoorAt(bestTx, bestTy);
      }
    }

    if (bestTx === ztx && bestTy === zty) return null;
    const cx = (bestTx + 0.5) * ts;
    const cy = (bestTy + 0.5) * ts;
    return {
      x: cx,
      y: cy,
      door: bestDoor,
      doorWp: bestDoor ? { cx, cy } : null
    };
  }

  // Compute smart navigation target for a zombie so it actively routes around BOTH pre-built AND player-built houses to doors!
  function getZombieNavTarget(z, playerBldg, ts) {
    // 0. If zombie has no direct line of sight to player, use BFS flow-field first (handles custom player-built houses & doors of any shape!)
    if (!hasLineOfSight(z.x, z.y, player.x, player.y)) {
      const flowNav = getFlowFieldNav(z, ts);
      if (flowNav) return flowNav;
    }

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
      mpSend({ type: 'door', tx: door.tx, ty: door.ty, open: door.open, barricadeHp: door.barricadeHp });
      if (door.barricadeHp <= 0) addFloatText(dcx, dcy - 36, 'BARIKADA SRUŠENA!', '#e05252');
    } else if (!door.open) {
      if (door.lockHp === undefined) door.lockHp = 30;
      door.lockHp -= z.damage;
      spawnParticles(dcx, dcy - 18, '#66452e', 6, 140, 5);
      window.retroSFX.barricade();
      if (door.lockHp <= 0) {
        door.open = true;
        door.lockHp = 30;
        zombieFlow.timer = 0;
        mpSend({ type: 'door', tx: door.tx, ty: door.ty, open: true, barricadeHp: 0 });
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
    const isHard = difficulty === 'hard';
    if (!type) {
      const roll = Math.random();
      if ((day >= (isHard ? 2 : 3)) && roll < (isHard ? 0.18 : 0.14)) type = 'brute';
      else if ((day >= (isHard ? 1 : 2)) && roll < (isHard ? 0.34 : 0.30)) type = 'spitter';
      else if (roll < (isHard ? 0.62 : 0.55)) type = 'runner';
      else type = 'walker';
    }

    const scale = 1 + (day - 1) * (isHard ? 0.24 : 0.14);
    const spdBonus = isHard ? day * 7 : day * 5;
    const stats = {
      walker:  { hp: Math.round(62 * scale),  speed: 136 + spdBonus, damage: isHard ? 13 : 11, radius: 17, w: 72, h: 96 },
      runner:  { hp: Math.round(42 * scale),  speed: 235 + spdBonus + 2, damage: isHard ? 11 : 9,  radius: 16, w: 72, h: 90 },
      brute:   { hp: Math.round(215 * scale), speed: 102 + spdBonus, damage: isHard ? 28 : 24, radius: 24, w: 90, h: 114 },
      spitter: { hp: Math.round(58 * scale),  speed: 148 + spdBonus, damage: isHard ? 14 : 12, radius: 17, w: 72, h: 96 }
    }[type];

    const pt = findSpawnRingPoint(stats.radius + 4);
    if (!pt) return;

    zombies.push({
      id: nextZombieId++,
      type,
      x: pt.x,
      y: pt.y,
      netX: pt.x,
      netY: pt.y,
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
      // Friendly-fire PvP melee hit on teammates in Co-op!
      if (hasActiveCoop()) {
        for (const [pid, rp] of mp.remotes.entries()) {
          if (rp.downed) continue;
          const dx = rp.x - player.x;
          const dy = rp.y - player.y;
          if (Math.hypot(dx, dy) <= w.range + 22) {
            let diff = Math.atan2(dy, dx) - player.angle;
            while (diff > Math.PI) diff -= Math.PI * 2;
            while (diff < -Math.PI) diff += Math.PI * 2;
            if (Math.abs(diff) < 1.1 && hasLineOfSight(player.x, player.y, rp.x, rp.y)) {
              mpSendTo(pid, { type: 'pvpHit', targetId: pid, dmg: Math.round(w.damage * 0.5) });
              spawnParticles(rp.x, rp.y - 34, '#a81e1e', 8, 180, 6);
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

      // AXE CHOPPING: Chop down trees, stumps & log piles for Wood!
      let choppedOne = false;
      for (const chunk of activeChunks) {
        if (choppedOne) break;
        for (let i = chunk.props.length - 1; i >= 0; i--) {
          const pr = chunk.props[i];
          if (!pr.hp || pr.hp <= 0 || !pr.woodYield) continue;
          const dx = pr.x - player.x;
          const dy = pr.y - player.y;
          const dist = Math.hypot(dx, dy);
          const hitSpan = pr.colW ? Math.max(pr.colW, pr.colH) * 0.5 : (pr.colRadius || 26);
          if (dist <= w.range + hitSpan) {
            let diff = Math.atan2(dy, dx) - player.angle;
            while (diff > Math.PI) diff -= Math.PI * 2;
            while (diff < -Math.PI) diff += Math.PI * 2;
            if (Math.abs(diff) < 1.2) {
              pr.hp -= 25;
              pr.hitFlash = 0.14;
              window.retroSFX.barricade();
              spawnParticles(pr.x, pr.y - 28, '#8f6030', 10, 190, 6);
              if (pr.kind.startsWith('tree')) {
                spawnParticles(pr.x, pr.y - 60, '#3e7338', 7, 150, 5);
              }
              addFloatText(pr.x, pr.y - 54, '-25', '#d9a857');
              if (pr.hp <= 0) {
                const yieldWood = pr.woodYield;
                chunk.props.splice(i, 1);
                spawnParticles(pr.x, pr.y - 30, '#a67443', 18, 240, 7);
                applyLoot({ kind: 'wood', amount: yieldWood, label: `+${yieldWood} Drva` });
              }
              choppedOne = true;
              break;
            }
          }
        }
      }
      if (!choppedOne) {
        // AXE WALL BREAKING: Break player-built wooden walls (T.WALL_LOG) and get the Drveni zid back!
        const ts = world.TILE_SIZE;
        for (const probeDist of [48, 88]) {
          const px = player.x + Math.cos(player.angle) * probeDist;
          const py = player.y + Math.sin(player.angle) * probeDist;
          const wtx = Math.floor(px / ts);
          const wty = Math.floor(py / ts);
          if (world.getTile(wtx, wty) === world.T.WALL_LOG) {
            const key = `${wtx},${wty}`;
            const nextHp = (playerWallHp.has(key) ? playerWallHp.get(key) : 75) - 25;
            const wcx = (wtx + 0.5) * ts;
            const wcy = (wty + 0.5) * ts;
            window.retroSFX.barricade();
            spawnParticles(wcx, wcy, '#8f6030', 10, 180, 6);
            addFloatText(wcx, wcy - 28, '-25', '#d9a857');
            if (nextHp <= 0) {
              playerWallHp.delete(key);
              world.setTileWorld(wtx, wty, world.T.GRASS, 0);
              zombieFlow.timer = 0;
              mpSend({ type: 'build', tx: wtx, ty: wty, tile: world.T.GRASS, isDoor: false });
              spawnParticles(wcx, wcy, '#a67443', 18, 220, 7);
              applyLoot({ kind: 'wallKit', amount: 1, label: 'Drveni zid' });
            } else {
              playerWallHp.set(key, nextHp);
            }
            break;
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
    if (gameSettings.shake) camera.shake = Math.max(camera.shake, w.shake || 3);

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
    mpSend({ type: 'shoot', x: spawnX, y: spawnY, angle: player.angle, weaponId: w.id });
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

    if (hasActiveCoop()) {
      for (const [pid, rp] of mp.remotes.entries()) {
        if (rp.downed) continue;
        const rpd = Math.hypot(rp.x - ex, rp.y - ey);
        if (rpd < radius * 0.72) {
          mpSendTo(pid, { type: 'pvpHit', targetId: pid, dmg: Math.round(28 * (1 - rpd / radius)) });
        }
      }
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

  function damageZombie(z, dmg, kbx = 0, kby = 0, fromNetwork = false) {
    const isCrit = !fromNetwork && Math.random() < 0.14;
    const finalDmg = isCrit ? Math.round(dmg * 1.5) : dmg;

    // On Multiplayer Client, forward hit to Authoritative Host so BOTH screens share exact zombie HP!
    if (isMpClient() && !fromNetwork) {
      z.hurtFlash = 0.12;
      z.hp = Math.max(1, z.hp - finalDmg);
      window.retroSFX.zombieHit();
      addFloatText(z.x, z.y - z.h - 4, isCrit ? `-${finalDmg}!` : `-${finalDmg}`, isCrit ? '#e8c252' : '#d95b5b');
      spawnParticles(z.x, z.y - 36, '#7a1919', 8, 180, 5);
      mpSend({ type: 'zombieHit', zombieId: z.id, dmg: finalDmg, kbx, kby });
      return;
    }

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
      if (z.type === 'brute' && dropRoll < 0.65) {
        const drop = dropRoll < 0.35
          ? { kind: 'gunParts', amount: 1, label: '+1 Dijelovi oružja' }
          : { kind: 'gunpowder', amount: 2, label: '+2 Barut' };
        world.addPickup({ x: z.x, y: z.y, ...drop, bobPhase: Math.random() * 6 });
      } else if (dropRoll < 0.42) {
        const drop =
          dropRoll < 0.14 ? { kind: 'scrap', amount: 1, label: '+1 Metalni otpad' }
          : dropRoll < 0.20 ? { kind: 'gunpowder', amount: 1, label: '+1 Barut' }
          : dropRoll < 0.28 ? { kind: 'ammo', amount: 10, label: '+10 Metaka' }
          : dropRoll < 0.34 ? { kind: 'food', amount: 1, label: 'Konzerva hrane' }
          : dropRoll < 0.39 ? { kind: 'water', amount: 1, label: 'Boca vode' }
          : { kind: 'herb', amount: 1, label: '+1 Ljekovito bilje' };
        world.addPickup({ x: z.x, y: z.y, ...drop, bobPhase: Math.random() * 6 });
      }
      const idx = zombies.indexOf(z);
      if (idx >= 0) zombies.splice(idx, 1);
      updateHUD();
    }
  }

  function hurtPlayer(dmg) {
    if (player.dashTimer > 0 || player.downed || gameOver) return;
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

    if (player.hp <= 0) handlePlayerDownOrDead();
  }

  function handlePlayerDownOrDead() {
    if (gameOver) return;
    if (hasActiveCoop() && mp.remotes.size > 0) {
      const allRemotesDown = Array.from(mp.remotes.values()).every((rp) => rp.downed);
      if (allRemotesDown) {
        mpSend({ type: 'teamWipe' });
        triggerGameOver(true);
        return;
      }
      if (!player.downed) {
        player.downed = true;
        player.hp = 0;
        mouse.down = false;
        mouse.justPressed = false;
        exitBuildMode();
        if (inventoryOpen) setInventoryOpen(false);
        if (bigMapOpen) setBigMapOpen(false);
        showBanner('OBOREN SI! ČEKAJ DA TE PRIJATELJ OŽIVI SA [H]!', false);
        updateHUD();
      }
      return;
    }
    triggerGameOver(false);
  }

  function handleCoopHealOrRevive() {
    if (!player || player.downed || !hasActiveCoop()) return;
    const nearest = getNearestTeammate(130);
    if (!nearest) {
      addFloatText(player.x, player.y - 96, 'PRIĐI BLIŽE PRIJATELJU!', '#ffd452');
      return;
    }
    const { id: targetId, rp } = nearest;
    if (rp.downed) {
      rp.downed = false;
      rp.hp = 50;
      mpSendTo(targetId, { type: 'revive', targetId, hp: 50 });
      window.retroSFX.dayChime();
      spawnParticles(rp.x, rp.y - 24, '#7ee787', 18, 200, 7);
      addFloatText(rp.x, rp.y - 96, `OŽIVIO SI ${rp.name.toUpperCase()}!`, '#7ee787');
      updateHUD();
      return;
    }
    if (rp.hp >= 100) {
      addFloatText(player.x, player.y - 96, 'PRIJATELJ IMA PUNO ZDRAVLJE!', '#7ee787');
      return;
    }
    let idx = player.inventory.findIndex((i) => i.kind === 'medkit' && i.count > 0);
    let healAmt = 45;
    if (idx < 0) {
      idx = player.inventory.findIndex((i) => i.kind === 'herb' && i.count > 0);
      healAmt = 25;
    }
    if (idx < 0) {
      addFloatText(player.x, player.y - 96, 'NEMAŠ MEDKIT NI ZAVOJE!', '#ff7070');
      return;
    }
    const item = player.inventory[idx];
    if (item.kind === 'medkit' && item.amount) healAmt = item.amount;
    item.count -= 1;
    if (item.count <= 0) player.inventory.splice(idx, 1);

    rp.hp = Math.min(100, rp.hp + healAmt);
    mpSendTo(targetId, { type: 'heal', targetId, amount: healAmt });
    window.retroSFX.heal();
    spawnParticles(rp.x, rp.y - 28, '#6fd678', 14, 170, 6);
    addFloatText(rp.x, rp.y - 96, `IZLIJEČEN (+${healAmt} HP)!`, '#7ee787');
    updateHUD();
  }

  function triggerGameOver(isTeamWipe = false) {
    gameOver = true;
    running = false;
    saveBest(day, kills);
    el.gameOverStats.innerHTML = `
      ${isTeamWipe ? '<div style="color:#ff7a7a;font-weight:900;margin-bottom:6px;">OBOJICA STE POGINULI!</div>' : ''}
      <div>Preživljeno dana: <strong>${day}</strong></div>
      <div>Eliminiranih zombija: <strong>${kills}</strong></div>
      <div>Otključana oružja: <strong>${Object.values(player.unlocked).filter(Boolean).length} / 5</strong></div>
      <div>Istraženih sektora: <strong>${world.chunks.size}</strong></div>
    `;
    el.gameOverOverlay.classList.remove('hidden');
  }

  function getInventoryBadgeCount() {
    if (!player || !player.inventory) return 0;
    return player.inventory.length;
  }

  function addToInventory(loot) {
    const inv = player.inventory;
    if (loot.kind === 'ammo') {
      const existing = inv.find((i) => i.kind === 'ammo');
      if (existing) existing.count += loot.amount;
      else inv.push({ kind: 'ammo', count: loot.amount, amount: loot.amount, label: 'Meci' });
    } else if (loot.kind === 'wood') {
      const existing = inv.find((i) => i.kind === 'wood');
      if (existing) existing.count += loot.amount;
      else inv.push({ kind: 'wood', count: loot.amount, amount: loot.amount, label: 'Drvo za barikade' });
    } else if (loot.kind === 'grenade') {
      const existing = inv.find((i) => i.kind === 'grenade');
      if (existing) existing.count += loot.amount;
      else inv.push({ kind: 'grenade', count: loot.amount, amount: 1, label: 'Ručna granata' });
    } else if (loot.kind === 'medkit') {
      const existing = inv.find((i) => i.kind === 'medkit' && i.amount === loot.amount);
      if (existing) existing.count += 1;
      else inv.push({ kind: 'medkit', count: 1, amount: loot.amount, label: `Medkit (+${loot.amount} HP)` });
    } else if (loot.kind === 'vest') {
      const existing = inv.find((i) => i.kind === 'vest');
      if (existing) existing.count += 1;
      else inv.push({ kind: 'vest', count: 1, amount: loot.amount || 35, label: 'Pancirni Prsluk (+35)' });
    } else if (loot.kind === 'helmet') {
      const existing = inv.find((i) => i.kind === 'helmet');
      if (existing) existing.count += 1;
      else inv.push({ kind: 'helmet', count: 1, amount: loot.amount || 25, label: 'Taktička Kaciga (+25)' });
    } else if (loot.kind === 'scrap') {
      const existing = inv.find((i) => i.kind === 'scrap');
      if (existing) existing.count += (loot.amount || 1);
      else inv.push({ kind: 'scrap', count: loot.amount || 1, amount: 1, label: 'Metalni otpad' });
    } else if (loot.kind === 'herb') {
      const existing = inv.find((i) => i.kind === 'herb');
      if (existing) existing.count += (loot.amount || 1);
      else inv.push({ kind: 'herb', count: loot.amount || 1, amount: 1, label: 'Ljekovito bilje' });
    } else if (loot.kind === 'gunpowder') {
      const existing = inv.find((i) => i.kind === 'gunpowder');
      if (existing) existing.count += (loot.amount || 1);
      else inv.push({ kind: 'gunpowder', count: loot.amount || 1, amount: 1, label: 'Barut' });
    } else if (loot.kind === 'gunParts') {
      const existing = inv.find((i) => i.kind === 'gunParts');
      if (existing) existing.count += (loot.amount || 1);
      else inv.push({ kind: 'gunParts', count: loot.amount || 1, amount: 1, label: 'Dijelovi oružja' });
    } else if (loot.kind === 'food') {
      const existing = inv.find((i) => i.kind === 'food');
      if (existing) existing.count += (loot.amount || 1);
      else inv.push({ kind: 'food', count: loot.amount || 1, amount: 40, label: 'Konzerva hrane' });
    } else if (loot.kind === 'water') {
      const existing = inv.find((i) => i.kind === 'water');
      if (existing) existing.count += (loot.amount || 1);
      else inv.push({ kind: 'water', count: loot.amount || 1, amount: 45, label: 'Boca vode' });
    } else if (loot.kind === 'wallKit' || loot.kind === 'doorKit' || loot.kind === 'floorKit' || loot.kind === 'trapKit') {
      const existing = inv.find((i) => i.kind === loot.kind);
      const defaultLabels = { wallKit: 'Drveni zid', doorKit: 'Drvena vrata', floorKit: 'Drveni pod', trapKit: 'Zamka sa šiljcima' };
      if (existing) existing.count += (loot.amount || 1);
      else inv.push({ kind: loot.kind, count: loot.amount || 1, amount: 1, label: loot.label || defaultLabels[loot.kind] });
    } else if (loot.kind === 'mapItem') {
      const existing = inv.find((i) => i.kind === 'mapItem');
      if (existing) existing.count += 1;
      else inv.push({ kind: 'mapItem', count: 1, amount: 1, label: 'Taktička Mapa' });
    } else if (loot.kind === 'weapon') {
      const existing = inv.find((i) => i.kind === 'weapon' && i.weaponId === loot.weaponId);
      const wDef = WEAPON_DEFS.find((w) => w.id === loot.weaponId);
      const wName = wDef ? wDef.name : loot.label;
      if (existing) existing.count += 1;
      else inv.unshift({ kind: 'weapon', weaponId: loot.weaponId, count: 1, amount: 1, label: wName });
    }
  }

  function applyLoot(loot) {
    addToInventory(loot);
    window.retroSFX.pickup();

    const colorMap = {
      medkit: '#6fd678',
      vest: '#70b8e8',
      helmet: '#89c497',
      ammo: '#e0bf52',
      wood: '#ba8c52',
      grenade: '#e08942',
      weapon: '#ffd452'
    };
    addFloatText(player.x, player.y - 96, `U RUKSAK: ${loot.label}`, colorMap[loot.kind] || '#fff');

    if (loot.kind === 'weapon') {
      const wDef = WEAPON_DEFS.find((w) => w.id === loot.weaponId);
      const wName = wDef ? wDef.name.toUpperCase() : loot.label;
      showBanner(`PRONAĐENO: ${wName} — OTVORI [TAB] ZA OPREMANJE`, true);
    }

    updateHUD();
    if (inventoryOpen) renderInventory();
  }

  function setInvMessage(text, isWarn = false) {
    if (!el.invMsg) return;
    el.invMsg.textContent = text;
    el.invMsg.classList.toggle('warn', isWarn);
  }

  function useInventoryItem(index, useAll = false) {
    const item = player.inventory[index];
    if (!item) return;

    if (item.kind === 'medkit') {
      if (player.hp >= player.maxHp) {
        setInvMessage('Zdravlje je već puno (100/100)!', true);
        return;
      }
      player.hp = Math.min(player.maxHp, player.hp + item.amount);
      item.count -= 1;
      window.retroSFX.heal();
      setInvMessage(`Iskorišten ${item.label} — zdravlje obnovljeno!`);
    } else if (item.kind === 'vest') {
      if (player.vest >= player.maxVest) {
        setInvMessage('Već imaš pun pancirni prsluk!', true);
        return;
      }
      player.vest = player.maxVest;
      item.count -= 1;
      window.retroSFX.pickup();
      setInvMessage('Pancirni prsluk obučen!');
    } else if (item.kind === 'helmet') {
      if (player.helmet >= player.maxHelmet) {
        setInvMessage('Već imaš punu taktičku kacigu!', true);
        return;
      }
      player.helmet = player.maxHelmet;
      item.count -= 1;
      window.retroSFX.pickup();
      setInvMessage('Taktička kaciga stavljena!');
    } else if (item.kind === 'ammo') {
      const take = useAll ? item.count : Math.min(15, item.count);
      player.ammoReserve += take;
      item.count -= take;
      window.retroSFX.reload();
      setInvMessage(`Prebačeno +${take} metaka u aktivnu rezervu.`);
    } else if (item.kind === 'wood') {
      const take = useAll ? item.count : Math.min(3, item.count);
      player.wood += take;
      item.count -= take;
      window.retroSFX.pickup();
      setInvMessage(`Prebačeno +${take} drva za barikadiranje.`);
    } else if (item.kind === 'grenade') {
      const take = useAll ? item.count : 1;
      player.grenades += take;
      item.count -= take;
      window.retroSFX.pickup();
      setInvMessage(`Opremljeno +${take} granata na pojas.`);
    } else if (item.kind === 'food') {
      if (player.hunger >= 99) {
        setInvMessage('Nisi gladan (Hrana je već puna)!', true);
        return;
      }
      player.hunger = Math.min(100, player.hunger + (item.amount || 40));
      player.hp = Math.min(player.maxHp, player.hp + 6);
      item.count -= 1;
      window.retroSFX.heal();
      setInvMessage('Pojedena konzerva hrane (+40 Hrana, +6 HP)!');
    } else if (item.kind === 'water') {
      if (player.thirst >= 99) {
        setInvMessage('Nisi žedan (Voda je već puna)!', true);
        return;
      }
      player.thirst = Math.min(100, player.thirst + (item.amount || 45));
      item.count -= 1;
      window.retroSFX.heal();
      setInvMessage('Popijena boca vode (+45 Voda)!');
    } else if (item.kind === 'wallKit' || item.kind === 'doorKit' || item.kind === 'floorKit' || item.kind === 'trapKit') {
      enterBuildMode(item.kind);
      return;
    } else if (item.kind === 'scrap' || item.kind === 'herb' || item.kind === 'gunpowder' || item.kind === 'gunParts') {
      setInventoryTab('crafting');
      setCraftMessage('Ovo je materijal za craftanje — odaberi recept ispod!');
      return;
    } else if (item.kind === 'mapItem') {
      if (player.hasMap) {
        setInvMessage('Već imaš aktiviranu Taktičku Mapu — pritisni [M]!', true);
        return;
      }
      player.hasMap = true;
      item.count -= 1;
      if (el.minimapWrap) el.minimapWrap.classList.remove('hidden');
      window.retroSFX.dayChime();
      setInvMessage('Taktička Mapa aktivirana! Radar je otključan — pritisni [M] za veliku mapu.');
      showBanner('TAKTIČKA MAPA OTKLJUČANA — PRITISNI [M] ZA OZNAČAVANJE CILJA', true);
    } else if (item.kind === 'weapon') {
      const wIdx = WEAPON_DEFS.findIndex((w) => w.id === item.weaponId);
      if (wIdx < 0) return;
      const wDef = WEAPON_DEFS[wIdx];
      if (!player.unlocked[item.weaponId]) {
        player.unlocked[item.weaponId] = true;
        player.ammoReserve += 10;
        item.count -= 1;
        window.retroSFX.pickup();
        switchWeapon(wIdx);
        renderHotbar();
        setInvMessage(`Opremljeno oružje: ${wDef.name} (+10 metaka)!`);
      } else {
        player.ammoReserve += 12;
        item.count -= 1;
        window.retroSFX.reload();
        setInvMessage(`Već posjeduješ ${wDef.name} — izvađeno +12 metaka!`);
      }
    }

    if (item.count <= 0) {
      player.inventory.splice(index, 1);
      if (selectedInvIndex === index) selectedInvIndex = -1;
      else if (selectedInvIndex > index) selectedInvIndex--;
    }
    updateHUD();
    renderInventory();
  }

  function renderPlayerPaperDoll() {
    const c = el.invPlayerCanvas;
    if (!c || !player || !window.PIXEL_SPRITES) return;
    const pctx = c.getContext('2d');
    const S = window.PIXEL_SPRITES;
    pctx.clearRect(0, 0, c.width, c.height);
    pctx.imageSmoothingEnabled = false;

    // Ground shadow under survivor feet
    pctx.fillStyle = 'rgba(0, 0, 0, 0.45)';
    pctx.beginPath();
    pctx.ellipse(c.width / 2, c.height - 14, 34, 10, 0, 0, Math.PI * 2);
    pctx.fill();

    // Draw crisp 4x scaled survivor (24x32 -> 96x128) centered in paper-doll box
    const drawW = 96;
    const drawH = 128;
    const dx = Math.floor((c.width - drawW) / 2);
    const dy = Math.floor((c.height - drawH) / 2) - 2;
    const skinFrames = getSelectedPlayerFrames();
    pctx.drawImage(skinFrames[0], dx, dy, drawW, drawH);
    if (player.vest > 0) {
      pctx.drawImage(S.PLAYER_VEST_FRAMES[0], dx, dy, drawW, drawH);
    }
    if (player.helmet > 0) {
      pctx.drawImage(S.PLAYER_HELMET_FRAMES[0], dx, dy, drawW, drawH);
    }
  }

  function clearDropHighlights() {
    const zones = [el.equipHelmetSlot, el.equipVestSlot, el.dollHeadZone, el.dollBodyZone];
    for (const z of zones) {
      if (!z) continue;
      z.classList.remove('drop-target', 'drop-over');
    }
  }

  function highlightValidDropZones(item) {
    clearDropHighlights();
    if (!item) return;
    if (item.kind === 'helmet') {
      el.equipHelmetSlot.classList.add('drop-target');
      el.dollHeadZone.classList.add('drop-target');
    } else if (item.kind === 'vest') {
      el.equipVestSlot.classList.add('drop-target');
      el.dollBodyZone.classList.add('drop-target');
    } else if (item.kind === 'medkit' || item.kind === 'food' || item.kind === 'water') {
      el.dollBodyZone.classList.add('drop-target');
    }
  }

  function getItemActionMeta(item) {
    if (item.kind === 'medkit') {
      return { desc: `Obnavlja +${item.amount} zdravlja. Povuci na lika ili klikni.`, primaryLabel: 'IZLIJEČI SE', showAllBtn: false };
    }
    if (item.kind === 'vest') {
      return { desc: 'Pancirni prsluk (+35 oklopa). Povuci na tijelo lika ili u slot.', primaryLabel: 'OBUCI PRSLUK', showAllBtn: false };
    }
    if (item.kind === 'helmet') {
      return { desc: 'Taktička kaciga (+25 oklopa). Povuci na glavu lika ili u slot.', primaryLabel: 'STAVI KACIGU', showAllBtn: false };
    }
    if (item.kind === 'ammo') {
      return { desc: 'Prebaci metke u aktivnu rezervu za punjenje [R].', primaryLabel: `UZMI +${Math.min(15, item.count)}`, showAllBtn: item.count > 15 };
    }
    if (item.kind === 'wood') {
      return { desc: 'Prebaci drvo na pojas za barikadiranje vrata [F].', primaryLabel: `UZMI +${Math.min(3, item.count)}`, showAllBtn: item.count > 3 };
    }
    if (item.kind === 'grenade') {
      return { desc: 'Stavi granatu na pojas za bacanje [G].', primaryLabel: 'OPREMI +1', showAllBtn: item.count > 1 };
    }
    if (item.kind === 'food') {
      return { desc: 'Obnavlja +40 hrane i +6 HP. Povuci na lika ili klikni.', primaryLabel: 'POJEDI', showAllBtn: false };
    }
    if (item.kind === 'water') {
      return { desc: 'Obnavlja +45 vode. Povuci na lika ili klikni.', primaryLabel: 'POPIJ', showAllBtn: false };
    }
    if (item.kind === 'scrap') {
      return { desc: 'Metalni otpad za craftanje pušaka, metaka i oklopa.', primaryLabel: 'OTVORI CRAFTING', showAllBtn: false };
    }
    if (item.kind === 'herb') {
      return { desc: 'Ljekovito bilje za craftanje medkita i oklopa.', primaryLabel: 'OTVORI CRAFTING', showAllBtn: false };
    }
    if (item.kind === 'gunpowder') {
      return { desc: 'Rijetki barut za craftanje pušaka, metaka i granata.', primaryLabel: 'OTVORI CRAFTING', showAllBtn: false };
    }
    if (item.kind === 'gunParts') {
      return { desc: 'Rijetki dijelovi oružja iz policijskih postaja i oružarnica.', primaryLabel: 'OTVORI CRAFTING', showAllBtn: false };
    }
    if (item.kind === 'wallKit' || item.kind === 'doorKit' || item.kind === 'floorKit' || item.kind === 'trapKit') {
      return { desc: 'Dio za gradnju tvoje kuće ili obrane. Klikni za postavljanje!', primaryLabel: 'POSTAVI NA MAPU', showAllBtn: false };
    }
    if (item.kind === 'mapItem') {
      return { desc: 'Otključava gornji desni radar i veliku mapu [M] s oznakom smjera.', primaryLabel: 'AKTIVIRAJ MAPU', showAllBtn: false };
    }
    if (item.kind === 'weapon') {
      const alreadyUnlocked = Boolean(player.unlocked[item.weaponId]);
      return {
        desc: alreadyUnlocked ? 'Već otključano — rastavi za +12 metaka.' : 'Otključaj i opremi u hotbar (+10 metaka).',
        primaryLabel: alreadyUnlocked ? 'RASTAVI (+12)' : 'OPREMI ORUŽJE',
        showAllBtn: false
      };
    }
    return { desc: '', primaryLabel: 'KORISTI', showAllBtn: false };
  }

  function renderSelectedItemPanel() {
    if (!el.invSelectedPanel) return;
    const item = selectedInvIndex >= 0 ? player.inventory[selectedInvIndex] : null;
    if (!item) {
      el.invSelectedPanel.innerHTML = '<div class="mc-selected-empty">Klikni na kocku ili povuci kacigu na glavu lika / prsluk na tijelo.</div>';
      return;
    }
    const meta = getItemActionMeta(item);
    const iconUrl = getItemIconUrl(item);
    el.invSelectedPanel.innerHTML = `
      <div>
        <div class="mc-selected-head">
          <img src="${iconUrl}" alt="${item.label}" />
          <div>
            <div class="mc-selected-title">${item.label}</div>
            <div class="mc-selected-desc">${meta.desc}</div>
          </div>
        </div>
      </div>
      <div class="inv-item-actions">
        <button class="inv-use-btn" data-action="use">${meta.primaryLabel}</button>
        ${meta.showAllBtn ? '<button class="inv-use-btn secondary" data-action="all">SVE</button>' : ''}
      </div>
    `;
    el.invSelectedPanel.querySelector('[data-action="use"]').addEventListener('click', () => useInventoryItem(selectedInvIndex, false));
    const allBtn = el.invSelectedPanel.querySelector('[data-action="all"]');
    if (allBtn) allBtn.addEventListener('click', () => useInventoryItem(selectedInvIndex, true));
  }

  function renderInventory() {
    if (!player || !el.inventoryGrid) return;
    const totalArmor = Math.ceil(player.vest + player.helmet);
    const maxArmor = player.maxVest + player.maxHelmet;

    // 1. Update live Minecraft-style character paper-doll & armor slots!
    renderPlayerPaperDoll();

    const helmetUrl = getItemIconUrl({ kind: 'helmet' });
    const vestUrl = getItemIconUrl({ kind: 'vest' });
    if (player.helmet > 0) {
      el.equipHelmetContent.innerHTML = `<img class="mc-slot-img" src="${helmetUrl}" alt="Kaciga" />`;
      el.equipHelmetDur.classList.remove('hidden');
      el.equipHelmetDurFill.style.width = `${Math.max(4, (player.helmet / player.maxHelmet) * 100)}%`;
    } else {
      el.equipHelmetContent.innerHTML = `<img class="mc-slot-img ghost" src="${helmetUrl}" alt="Kaciga" />`;
      el.equipHelmetDur.classList.add('hidden');
    }

    if (player.vest > 0) {
      el.equipVestContent.innerHTML = `<img class="mc-slot-img" src="${vestUrl}" alt="Prsluk" />`;
      el.equipVestDur.classList.remove('hidden');
      el.equipVestDurFill.style.width = `${Math.max(4, (player.vest / player.maxVest) * 100)}%`;
    } else {
      el.equipVestContent.innerHTML = `<img class="mc-slot-img ghost" src="${vestUrl}" alt="Prsluk" />`;
      el.equipVestDur.classList.add('hidden');
    }

    // 2. Live stats chips
    el.invStatsBar.innerHTML = `
      <span class="inv-stat-chip">HP: <strong>${Math.ceil(player.hp)}/${player.maxHp}</strong></span>
      <span class="inv-stat-chip">OKLOP: <strong>${totalArmor}/${maxArmor}</strong></span>
      <span class="inv-stat-chip">METCI: <strong>${player.ammoReserve}</strong></span>
      <span class="inv-stat-chip">DRVO / GR: <strong>${player.wood} / ${player.grenades}</strong></span>
    `;

    if (selectedInvIndex >= player.inventory.length) selectedInvIndex = -1;
    renderSelectedItemPanel();

    // 3. Render 24 Minecraft-style square slots (8 x 3) with crisp pixel images!
    const TOTAL_SLOTS = 24;
    el.inventoryGrid.innerHTML = '';

    for (let s = 0; s < TOTAL_SLOTS; s++) {
      const slot = document.createElement('div');
      slot.className = 'mc-slot' + (s === selectedInvIndex ? ' selected' : '');

      const item = player.inventory[s];
      if (item) {
        const iconUrl = getItemIconUrl(item);
        const countStr =
          item.kind === 'ammo' ||
          item.kind === 'wood' ||
          item.kind === 'scrap' ||
          item.kind === 'herb' ||
          item.kind === 'gunpowder' ||
          item.kind === 'gunParts'
            ? `${item.count}`
            : item.count > 1
            ? `${item.count}`
            : '';
        slot.title = `${item.label} — klikni za odabir, dvoklik za korištenje ili povuci na lika`;
        slot.draggable = true;
        slot.innerHTML = `
          <img class="mc-slot-img" src="${iconUrl}" alt="${item.label}" />
          ${countStr ? `<span class="mc-slot-count">${countStr}</span>` : ''}
        `;

        slot.addEventListener('click', () => {
          selectedInvIndex = s;
          renderInventory();
        });

        slot.addEventListener('dblclick', () => {
          useInventoryItem(s, false);
        });

        slot.addEventListener('dragstart', (ev) => {
          draggedInvIndex = s;
          selectedInvIndex = s;
          ev.dataTransfer.effectAllowed = 'move';
          ev.dataTransfer.setData('text/plain', String(s));
          const imgEl = slot.querySelector('img');
          if (imgEl && ev.dataTransfer.setDragImage) {
            ev.dataTransfer.setDragImage(imgEl, 23, 23);
          }
          highlightValidDropZones(item);
        });

        slot.addEventListener('dragend', () => {
          draggedInvIndex = -1;
          clearDropHighlights();
        });
      }

      el.inventoryGrid.appendChild(slot);
    }
  }

  function setupInventoryDropZones() {
    const bindZone = (zoneEl, zoneType) => {
      if (!zoneEl) return;
      zoneEl.addEventListener('dragover', (ev) => {
        ev.preventDefault();
        ev.dataTransfer.dropEffect = 'move';
        zoneEl.classList.add('drop-over');
      });
      zoneEl.addEventListener('dragleave', () => {
        zoneEl.classList.remove('drop-over');
      });
      zoneEl.addEventListener('drop', (ev) => {
        ev.preventDefault();
        clearDropHighlights();
        const idx = draggedInvIndex >= 0 ? draggedInvIndex : parseInt(ev.dataTransfer.getData('text/plain'), 10);
        draggedInvIndex = -1;
        if (Number.isNaN(idx) || idx < 0 || !player || !player.inventory[idx]) return;
        const item = player.inventory[idx];

        if (zoneType === 'helmet') {
          if (item.kind === 'helmet') useInventoryItem(idx, false);
          else if (item.kind === 'medkit') useInventoryItem(idx, false);
          else setInvMessage('Na glavu lika možeš povući taktičku kacigu!', true);
        } else if (zoneType === 'vest') {
          if (item.kind === 'vest') useInventoryItem(idx, false);
          else setInvMessage('U ovaj slot možeš povući pancirni prsluk!', true);
        } else if (zoneType === 'body') {
          if (item.kind === 'vest' || item.kind === 'medkit' || item.kind === 'helmet' || item.kind === 'food' || item.kind === 'water') {
            useInventoryItem(idx, false);
          } else {
            setInvMessage('Na lika možeš povući kacigu, prsluk, medkit, hranu ili vodu!', true);
          }
        }
      });
    };

    bindZone(el.equipHelmetSlot, 'helmet');
    bindZone(el.dollHeadZone, 'helmet');
    bindZone(el.equipVestSlot, 'vest');
    bindZone(el.dollBodyZone, 'body');
  }

  function setCraftMessage(text, isWarn = false) {
    if (!el.craftMsg) return;
    el.craftMsg.textContent = text;
    el.craftMsg.classList.toggle('warn', isWarn);
  }

  function getResourceCount(kind) {
    if (!player) return 0;
    let total = 0;
    for (const item of player.inventory) {
      if (item.kind === kind) total += item.count;
    }
    if (kind === 'wood') total += player.wood;
    return total;
  }

  function consumeResource(kind, needed) {
    let rem = needed;
    for (let i = player.inventory.length - 1; i >= 0 && rem > 0; i--) {
      const item = player.inventory[i];
      if (item.kind !== kind) continue;
      const take = Math.min(item.count, rem);
      item.count -= take;
      rem -= take;
      if (item.count <= 0) player.inventory.splice(i, 1);
    }
    if (rem > 0 && kind === 'wood') {
      const take = Math.min(player.wood, rem);
      player.wood -= take;
      rem -= take;
    }
  }

  function craftRecipe(recipe) {
    for (const [k, need] of Object.entries(recipe.cost)) {
      if (getResourceCount(k) < need) {
        setCraftMessage('Nemaš dovoljno materijala za ovaj recept!', true);
        return;
      }
    }
    for (const [k, need] of Object.entries(recipe.cost)) {
      consumeResource(k, need);
    }
    addToInventory(recipe.out);
    window.retroSFX.barricade();
    setCraftMessage(`Izrađeno: ${recipe.name} — dodano u Ruksak!`);
    updateHUD();
    renderCrafting();
    renderInventory();
  }

  function renderCrafting() {
    if (!player || !el.craftingGrid) return;
    const resList = [
      { kind: 'wood', name: 'Drvo' },
      { kind: 'scrap', name: 'Metal' },
      { kind: 'gunpowder', name: 'Barut' },
      { kind: 'gunParts', name: 'Dijelovi' },
      { kind: 'herb', name: 'Bilje' }
    ];
    el.craftResourcesBar.innerHTML = resList
      .map((r) => `<span class="craft-res-chip"><img src="${getItemIconUrl({ kind: r.kind })}" alt="${r.name}" />${r.name}: <strong>${getResourceCount(r.kind)}</strong></span>`)
      .join('');

    const resNames = { wood: 'Drvo', scrap: 'Metal', herb: 'Bilje', gunpowder: 'Barut', gunParts: 'Dijelovi' };
    el.craftingGrid.innerHTML = '';

    for (const recipe of CRAFT_RECIPES) {
      let canCraft = true;
      const reqHtml = Object.entries(recipe.cost)
        .map(([k, need]) => {
          const have = getResourceCount(k);
          if (have < need) canCraft = false;
          return `<span class="craft-req ${have >= need ? 'ok' : 'missing'}">${resNames[k] || k} ${have}/${need}</span>`;
        })
        .join('');

      const card = document.createElement('div');
      card.className = 'craft-card' + (canCraft ? ' can-craft' : '');
      const iconUrl = getItemIconUrl(recipe.out);
      card.innerHTML = `
        <div class="craft-card-left">
          <div class="craft-icon-box"><img src="${iconUrl}" alt="${recipe.name}" /></div>
          <div>
            <div class="craft-name">${recipe.name}</div>
            <div class="craft-reqs">${reqHtml}</div>
          </div>
        </div>
        <button class="craft-btn" type="button" ${canCraft ? '' : 'disabled'}>CRAFTAJ</button>
      `;
      card.querySelector('.craft-btn').addEventListener('click', () => craftRecipe(recipe));
      el.craftingGrid.appendChild(card);
    }
  }

  function setInventoryTab(tab) {
    activeInvTab = tab;
    if (el.tabBackpack) el.tabBackpack.classList.toggle('active', tab === 'backpack');
    if (el.tabCrafting) el.tabCrafting.classList.toggle('active', tab === 'crafting');
    if (el.backpackView) el.backpackView.classList.toggle('hidden', tab !== 'backpack');
    if (el.craftingView) el.craftingView.classList.toggle('hidden', tab !== 'crafting');
    if (tab === 'crafting') renderCrafting();
    else renderInventory();
  }

  function enterBuildMode(kitKind) {
    buildMode = kitKind;
    setInventoryOpen(false);
    const names = { wallKit: 'DRVENI ZID', doorKit: 'DRVENA VRATA', floorKit: 'DRVENI POD', trapKit: 'ZAMKA SA ŠILJCIMA' };
    if (el.buildBanner) {
      el.buildBanner.textContent = `GRADNJA: ${names[kitKind] || kitKind} • [LIJEVI KLIK] Postavi • [DESNI KLIK / ESC] Odustani`;
      el.buildBanner.classList.remove('hidden');
    }
  }

  function exitBuildMode() {
    buildMode = null;
    if (el.buildBanner) el.buildBanner.classList.add('hidden');
  }

  function getBuildTargetTile() {
    const zoom = getViewZoom();
    const wx = camera.x + mouse.x / zoom;
    const wy = camera.y + mouse.y / zoom;
    const ts = world.TILE_SIZE;
    const tx = Math.floor(wx / ts);
    const ty = Math.floor(wy / ts);
    const cx = (tx + 0.5) * ts;
    const cy = (ty + 0.5) * ts;
    const dist = Math.hypot(cx - player.x, cy - player.y);
    const ptx = Math.floor(player.x / ts);
    const pty = Math.floor(player.y / ts);
    const curTile = world.getTile(tx, ty);
    let valid = dist <= 260 && curTile !== world.T.WATER;
    if (buildMode === 'wallKit' || buildMode === 'doorKit') {
      if (tx === ptx && ty === pty) valid = false;
      if (world.isTileBlocked(tx, ty, false)) valid = false;
    } else if (buildMode === 'trapKit') {
      if (world.isTileBlocked(tx, ty, false)) valid = false;
      if (spikeTraps.some((tr) => tr.tx === tx && tr.ty === ty)) valid = false;
    }
    return { tx, ty, cx, cy, valid };
  }

  function tryPlaceBuildAtMouse() {
    if (!buildMode || !player) return;
    const invIdx = player.inventory.findIndex((i) => i.kind === buildMode && i.count > 0);
    if (invIdx < 0) {
      exitBuildMode();
      return;
    }
    const target = getBuildTargetTile();
    if (!target.valid) {
      addFloatText(target.cx, target.cy - 20, 'NE MOŽE OVDJE!', '#ff7070');
      return;
    }

    if (buildMode === 'wallKit') {
      world.setTileWorld(target.tx, target.ty, world.T.WALL_LOG, 0);
      mpSend({ type: 'build', tx: target.tx, ty: target.ty, tile: world.T.WALL_LOG, isDoor: false });
    } else if (buildMode === 'floorKit') {
      world.setTileWorld(target.tx, target.ty, world.T.FLOOR_WOOD, 0);
      mpSend({ type: 'build', tx: target.tx, ty: target.ty, tile: world.T.FLOOR_WOOD, isDoor: false });
    } else if (buildMode === 'doorKit') {
      world.addDoorWorld(target.tx, target.ty);
      mpSend({ type: 'build', tx: target.tx, ty: target.ty, tile: world.T.FLOOR_WOOD, isDoor: true });
    } else if (buildMode === 'trapKit') {
      spikeTraps.push({ tx: target.tx, ty: target.ty, x: target.cx, y: target.cy, hp: 90, cd: 0 });
    }

    player.inventory[invIdx].count -= 1;
    const left = player.inventory[invIdx].count;
    if (left <= 0) player.inventory.splice(invIdx, 1);
    window.retroSFX.barricade();
    spawnParticles(target.cx, target.cy, '#a67443', 10, 160, 6);
    updateHUD();
    if (left <= 0) exitBuildMode();
  }

  function setInventoryOpen(open) {
    if (!running || gameOver) return;
    inventoryOpen = open;
    if (inventoryOpen) {
      exitBuildMode();
      mouse.down = false;
      mouse.justPressed = false;
      selectedInvIndex = player.inventory.length > 0 ? 0 : -1;
      setInvMessage('Povuci kacigu na glavu, prsluk/hranu/vodu na lika ili otvori CRAFTING.');
      setInventoryTab(activeInvTab);
    } else {
      clearDropHighlights();
    }
    el.inventoryOverlay.classList.toggle('hidden', !inventoryOpen);
    updateCursorVisibility();
  }

  function updateCursorVisibility() {
    const hide = Boolean(running && !paused && !inventoryOpen && !bigMapOpen && !gameOver);
    canvas.classList.toggle('hide-cursor', hide);
  }

  function renderBigMap() {
    if (!el.bigMapCanvas || !world || !player) return;
    const bm = el.bigMapCanvas;
    const bctx = bm.getContext('2d');
    const mw = bm.width;
    const mh = bm.height;
    const ts = world.TILE_SIZE;
    const T = world.T;

    const tilesX = 144;
    const tilesY = 110;
    const cellW = mw / tilesX;
    const cellH = mh / tilesY;

    const ptx = player.x / ts;
    const pty = player.y / ts;
    const startTx = Math.floor(ptx - tilesX / 2);
    const startTy = Math.floor(pty - tilesY / 2);
    bigMapOrigin = { startTx, startTy, cellW, cellH };

    bctx.fillStyle = '#203320';
    bctx.fillRect(0, 0, mw, mh);

    for (let dy = 0; dy <= tilesY; dy++) {
      for (let dx = 0; dx <= tilesX; dx++) {
        const tx = startTx + dx;
        const ty = startTy + dy;
        const t = world.getTile(tx, ty);
        let col = null;
        if (t === T.GRASS_DARK) col = '#172919';
        else if (t === T.ROAD || t === T.ROAD_H || t === T.ROAD_V) col = '#3c424f';
        else if (t === T.SIDEWALK) col = '#5a606e';
        else if (t === T.COBBLE || t === T.STEPPING) col = '#7a6f5e';
        else if (t === T.WATER) col = '#2a6275';
        else if (t === T.GARDEN) col = '#543c2c';
        else if (t === T.WALL_LOG || t === T.FLOOR_WOOD) col = '#7a5432';
        if (col) {
          bctx.fillStyle = col;
          bctx.fillRect(Math.floor(dx * cellW), Math.floor(dy * cellH), Math.ceil(cellW), Math.ceil(cellH));
        }
      }
    }

    const mapChunks = world.getActiveChunks(player.x, player.y, 4);
    for (const chunk of mapChunks) {
      for (const b of chunk.buildings) {
        const bx = (b.x - startTx) * cellW;
        const by = (b.y - startTy) * cellH;
        if (bx + b.w * cellW < 0 || bx > mw || by + b.h * cellH < 0 || by > mh) continue;
        bctx.fillStyle = b.roofAccent;
        bctx.fillRect(bx, by, b.w * cellW, b.h * cellH);
        bctx.strokeStyle = '#0c0e12';
        bctx.lineWidth = 1;
        bctx.strokeRect(bx, by, b.w * cellW, b.h * cellH);
      }
    }

    // Draw Waypoint Pin if set!
    if (waypoint) {
      const wx = (waypoint.x / ts - startTx) * cellW;
      const wy = (waypoint.y / ts - startTy) * cellH;
      bctx.strokeStyle = '#ffd452';
      bctx.lineWidth = 2;
      bctx.beginPath();
      bctx.arc(wx, wy, 9, 0, Math.PI * 2);
      bctx.stroke();
      bctx.fillStyle = '#ff3b3b';
      bctx.beginPath();
      bctx.arc(wx, wy, 5, 0, Math.PI * 2);
      bctx.fill();
      bctx.fillStyle = '#fff';
      bctx.fillRect(wx - 1, wy - 1, 2, 2);
    }

    // Draw Player marker
    const pcx = (ptx - startTx) * cellW;
    const pcy = (pty - startTy) * cellH;
    bctx.fillStyle = '#ffffff';
    bctx.fillRect(pcx - 4, pcy - 4, 8, 8);
    bctx.fillStyle = '#5cc8ff';
    bctx.fillRect(pcx - 3, pcy - 3, 6, 6);
  }

  function setBigMapOpen(open) {
    if (!running || gameOver) return;
    if (open && !player.hasMap) {
      addFloatText(player.x, player.y - 96, 'CRAFTAJ MAPU NA [TAB]!', '#ffd452');
      return;
    }
    bigMapOpen = open;
    if (bigMapOpen) {
      if (inventoryOpen) setInventoryOpen(false);
      exitBuildMode();
      mouse.down = false;
      mouse.justPressed = false;
      renderBigMap();
    }
    if (el.bigMapOverlay) el.bigMapOverlay.classList.toggle('hidden', !bigMapOpen);
    updateCursorVisibility();
  }

  function getNearestDoor(maxDist = 128) {
    const ts = world.TILE_SIZE;
    let best = null;
    let bestDist = maxDist;
    for (const chunk of activeChunks) {
      for (const door of chunk.doors) {
        const dx = (door.tx + 0.5) * ts;
        const dy = (door.ty + 0.5) * ts;
        const d = Math.hypot(dx - player.x, dy - player.y);
        if (d < bestDist) {
          bestDist = d;
          best = door;
        }
      }
    }
    return best;
  }

  function getNearestInteractable() {
    const ts = world.TILE_SIZE;
    let bestCrate = null;
    let bestCrateDist = 128;
    let bestDoor = null;
    let bestDoorDist = 128;

    for (const chunk of activeChunks) {
      for (const c of chunk.crates) {
        if (c.opened) continue;
        const d = Math.hypot(c.x - player.x, c.y - player.y);
        if (d < bestCrateDist && hasLineOfSight(player.x, player.y, c.x, c.y)) {
          bestCrateDist = d;
          bestCrate = c;
        }
      }
      for (const door of chunk.doors) {
        const dx = (door.tx + 0.5) * ts;
        const dy = (door.ty + 0.5) * ts;
        const d = Math.hypot(dx - player.x, dy - player.y);
        if (d < bestDoorDist) {
          bestDoorDist = d;
          bestDoor = door;
        }
      }
    }

    // Prioritize reachable crates over open doors so pressing E near an entrance opens the crate instead of shutting the door
    if (bestCrate && (!bestDoor || bestDoor.open || bestCrateDist <= bestDoorDist)) {
      return { kind: 'crate', obj: bestCrate };
    }
    if (bestDoor) {
      return { kind: 'door', obj: bestDoor };
    }
    if (world.hasWaterAdjacent && world.hasWaterAdjacent(player.x, player.y)) {
      return { kind: 'pond', obj: null };
    }
    return null;
  }

  function overlapsDoorTile(ent, door, ts) {
    const minTx = Math.floor((ent.x - ent.radius) / ts);
    const maxTx = Math.floor((ent.x + ent.radius) / ts);
    const minTy = Math.floor((ent.y - ent.radius) / ts);
    const maxTy = Math.floor((ent.y + ent.radius) / ts);
    return door.tx >= minTx && door.tx <= maxTx && door.ty >= minTy && door.ty <= maxTy;
  }

  function nudgeEntityOutOfDoor(ent, door, ts, isZombie = false) {
    if (!overlapsDoorTile(ent, door, ts)) return true;

    const dcx = (door.tx + 0.5) * ts;
    const dcy = (door.ty + 0.5) * ts;
    const pad = ent.radius + 3;

    // Detect whether the door sits in a horizontal wall (north/south) or vertical wall (west/east)
    const isHorizWall =
      world.isProjectileBlocked(door.tx - 1, door.ty) ||
      world.isProjectileBlocked(door.tx + 1, door.ty);

    const candidates = [];
    if (isHorizWall) {
      const northY = door.ty * ts - pad;
      const southY = (door.ty + 1) * ts + pad;
      const preferNorth = ent.y <= dcy;
      const firstY = preferNorth ? northY : southY;
      const secondY = preferNorth ? southY : northY;
      candidates.push(
        { x: ent.x, y: firstY },
        { x: dcx, y: firstY },
        { x: ent.x, y: secondY },
        { x: dcx, y: secondY }
      );
    } else {
      const westX = door.tx * ts - pad;
      const eastX = (door.tx + 1) * ts + pad;
      const preferWest = ent.x <= dcx;
      const firstX = preferWest ? westX : eastX;
      const secondX = preferWest ? eastX : westX;
      candidates.push(
        { x: firstX, y: ent.y },
        { x: firstX, y: dcy },
        { x: secondX, y: ent.y },
        { x: secondX, y: dcy }
      );
    }

    for (const pos of candidates) {
      if (!world.isCircleBlocked(pos.x, pos.y, ent.radius, isZombie)) {
        ent.x = pos.x;
        ent.y = pos.y;
        return true;
      }
    }
    return false;
  }

  function handleInteract() {
    const target = getNearestInteractable();
    if (!target) return;

    if (target.kind === 'pond') {
      if (player.thirst >= 99) {
        addFloatText(player.x, player.y - 96, 'NISI ŽEDAN!', '#7ec8f2');
        return;
      }
      player.thirst = Math.min(100, player.thirst + 45);
      window.retroSFX.heal();
      addFloatText(player.x, player.y - 96, '+45 VODA (JEZERO)', '#5cc8ff');
      updateHUD();
      return;
    }

    if (target.kind === 'crate') {
      target.obj.opened = true;
      mpSend({ type: 'crateOpen', tx: target.obj.tx, ty: target.obj.ty });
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
        mpSend({ type: 'door', tx: d.tx, ty: d.ty, open: true, barricadeHp: 0 });
        window.retroSFX.door();
        addFloatText(dcx, dcy - 34, 'BARIKADA UKLONJENA', '#e0bf52');
      } else if (d.open) {
        d.open = false;
        if (!nudgeEntityOutOfDoor(player, d, ts, false)) {
          d.open = true;
          addFloatText(dcx, dcy - 34, 'ODMAKNI SE OD VRATA!', '#e0bf52');
          return;
        }
        for (const z of zombies) nudgeEntityOutOfDoor(z, d, ts, true);
        d.lockHp = 30;
        mpSend({ type: 'door', tx: d.tx, ty: d.ty, open: false, barricadeHp: d.barricadeHp });
        window.retroSFX.door();
      } else {
        d.open = true;
        mpSend({ type: 'door', tx: d.tx, ty: d.ty, open: true, barricadeHp: d.barricadeHp });
        window.retroSFX.door();
      }
    }
  }

  function handleBarricade() {
    const d = getNearestDoor();
    if (!d) return;
    const ts = world.TILE_SIZE;
    const dcx = (d.tx + 0.5) * ts;
    const dcy = (d.ty + 0.5) * ts;

    if (player.wood <= 0) {
      addFloatText(player.x, player.y - 96, 'NEMA DRVA!', '#e05252');
      return;
    }
    if (d.barricadeHp >= d.maxBarricadeHp) return;
    const prevOpen = d.open;
    const prevHp = d.barricadeHp;
    d.open = false;
    d.barricadeHp = d.maxBarricadeHp;
    if (!nudgeEntityOutOfDoor(player, d, ts, false)) {
      d.open = prevOpen;
      d.barricadeHp = prevHp;
      addFloatText(dcx, dcy - 34, 'ODMAKNI SE OD VRATA!', '#e0bf52');
      return;
    }
    for (const z of zombies) nudgeEntityOutOfDoor(z, d, ts, true);
    player.wood--;
    mpSend({ type: 'door', tx: d.tx, ty: d.ty, open: false, barricadeHp: d.barricadeHp });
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

    if (!isMpClient()) {
      if (difficulty === 'hard') {
        // HARD MODE: Always pitch-black night! 2-minute escalating endless waves!
        isNight = true;
        phaseTimer -= dt;
        spawnCooldown -= dt;
        const maxActive = Math.min(48, 12 + day * 5);
        if (spawnCooldown <= 0 && zombies.length < maxActive) {
          spawnZombie();
          spawnCooldown = Math.max(0.55, 2.35 - (day - 1) * 0.24);
        }
        if (phaseTimer <= 0) {
          day++;
          phaseTimer = HARD_NIGHT_DURATION;
          player.hp = Math.min(player.maxHp, player.hp + 15);
          player.wood += 2;
          respawnDailyLoot();
          window.retroSFX.nightSiren();
          showBanner(`NOĆ ${day} (HARD) — ZOMBIJI SU SVE JAČI I BRŽI!`, false);
          saveBest(day, kills);
        }
      } else if (!isNight) {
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
    }

    // Player movement (supports both PC keyboard and optional mobile/mobile.js virtual joystick!)
    let mx = 0, my = 0;
    const mob = window.DeadBlockMobileInput;
    if (!player.downed) {
      if (keys['KeyW'] || keys['ArrowUp']) my -= 1;
      if (keys['KeyS'] || keys['ArrowDown']) my += 1;
      if (keys['KeyA'] || keys['ArrowLeft']) mx -= 1;
      if (keys['KeyD'] || keys['ArrowRight']) mx += 1;
      if (mob && mob.enabled && (mob.mx !== 0 || mob.my !== 0)) {
        mx = mob.mx;
        my = mob.my;
      }
    }

    const len = Math.hypot(mx, my);
    player.moving = len > 0;
    if (len > 1) { mx /= len; my /= len; }

    if (player.dashCd > 0) player.dashCd -= dt;
    if (player.dashTimer > 0) {
      player.dashTimer -= dt;
      moveWithCollision(player, player.dashVx * dt, player.dashVy * dt, false);
      if (Math.random() < 0.5) spawnParticles(player.x, player.y - 24, '#7d8fa8', 1, 60, 6);
    } else {
      const sprinting = ((keys['ShiftLeft'] || keys['ShiftRight']) || (mob && mob.sprint)) && player.moving && player.stamina > 5;
      const spd = sprinting ? 430 : 290;
      if (sprinting) player.stamina = Math.max(0, player.stamina - 34 * dt);
      else player.stamina = Math.min(100, player.stamina + 22 * dt);

      if (player.moving) {
        moveWithCollision(player, mx * spd * dt, my * spd * dt, false);
        player.walkAnim += dt * (sprinting ? 10 : 7);
      }

      // Hunger & Thirst survival drain (eat food & drink water from TAB inventory or ponds!)
      player.hunger = Math.max(0, player.hunger - (sprinting ? 0.56 : 0.34) * dt);
      player.thirst = Math.max(0, player.thirst - (sprinting ? 0.70 : 0.45) * dt);
      if (!player.downed && (player.hunger <= 0 || player.thirst <= 0)) {
        const drainHp = (player.hunger <= 0 ? 1.8 : 0) + (player.thirst <= 0 ? 2.0 : 0);
        player.hp = Math.max(0, player.hp - drainHp * dt);
        if (player.hp <= 0) {
          handlePlayerDownOrDead();
          return;
        }
      }
    }

    // Check arrival at pinned map Waypoint
    if (waypoint && Math.hypot(waypoint.x - player.x, waypoint.y - player.y) < 92) {
      waypoint = null;
      window.retroSFX.dayChime();
      addFloatText(player.x, player.y - 102, 'STIGAO SI NA CILJ!', '#7ee787');
    }

    const zoom = getViewZoom();
    if (mob && mob.enabled && mob.aiming) {
      player.angle = mob.aimAngle;
    } else if (!mob || !mob.enabled) {
      const worldMouseX = camera.x + mouse.x / zoom;
      const worldMouseY = camera.y + mouse.y / zoom;
      player.angle = Math.atan2(worldMouseY - (player.y - 36), worldMouseX - player.x);
    }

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
    const mobFire = Boolean(mob && mob.enabled && mob.firing);
    if (!player.downed && !buildMode && ((mouse.down && (activeW.auto || activeW.melee || mouse.justPressed)) || mobFire)) {
      fireWeapon();
    }
    mouse.justPressed = false;

    for (const chunk of activeChunks) {
      for (let i = chunk.pickups.length - 1; i >= 0; i--) {
        const p = chunk.pickups[i];
        p.bobPhase += dt * 4;
        if (Math.hypot(p.x - player.x, p.y - player.y) < 52) {
          applyLoot(p);
          mpSend({ type: 'pickupTake', x: p.x, y: p.y });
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

      // Friendly-fire PvP bullet hit on teammates in Co-op!
      if (!b.isRemote && hasActiveCoop()) {
        for (const [pid, rp] of mp.remotes.entries()) {
          if (rp.downed) continue;
          if (Math.abs(b.x - rp.x) < 28 && b.y >= rp.y - CHAR_WORLD_H + 6 && b.y <= rp.y + 8) {
            mpSendTo(pid, { type: 'pvpHit', targetId: pid, dmg: Math.round(b.damage * 0.5) });
            spawnParticles(rp.x, rp.y - 34, '#a81e1e', 8, 180, 5);
            hit = true;
            break;
          }
        }
      }
      if (hit) { bullets.splice(i, 1); continue; }

      for (let j = zombies.length - 1; j >= 0; j--) {
        const z = zombies[j];
        if (Math.abs(b.x - z.x) < z.radius + 14 && b.y >= z.y - z.h + 6 && b.y <= z.y + 8) {
          if (!b.isRemote) {
            const ang = Math.atan2(b.vy, b.vx);
            damageZombie(z, b.damage, Math.cos(ang) * b.knockback, Math.sin(ang) * b.knockback);
          }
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

    // Refresh BFS door-hunting flow field around player so zombies route around player-built walls straight to doors!
    const ptxNow = Math.floor(player.x / ts);
    const ptyNow = Math.floor(player.y / ts);
    zombieFlow.timer -= dt;
    if (!zombieFlow.dist || zombieFlow.timer <= 0 || ptxNow !== zombieFlow.ptx || ptyNow !== zombieFlow.pty) {
      rebuildZombieFlowField();
    }

    // Update player-built Spike Traps (damage & slow zombies stepping on them!)
    for (let i = spikeTraps.length - 1; i >= 0; i--) {
      const tr = spikeTraps[i];
      if (tr.cd > 0) tr.cd -= dt;
      for (let j = zombies.length - 1; j >= 0; j--) {
        const z = zombies[j];
        if (Math.hypot(z.x - tr.x, z.y - tr.y) < 34) {
          z.vx *= 0.6;
          z.vy *= 0.6;
          if (tr.cd <= 0) {
            tr.cd = 0.65;
            tr.hp -= 12;
            damageZombie(z, 22, 0, 0);
            spawnParticles(tr.x, tr.y, '#9aa8bf', 5, 130, 4);
            break;
          }
        }
      }
      if (tr.hp <= 0) {
        spawnParticles(tr.x, tr.y, '#7a522e', 10, 150, 5);
        spikeTraps.splice(i, 1);
      }
    }

    if (isMpClient()) {
      // Multiplayer Client smoothly interpolates shared Host zombies (no duplicate local zombies!)
      for (const z of zombies) {
        if (z.hurtFlash > 0) z.hurtFlash -= dt;
        z.wobble += dt * 7;
        if (typeof z.netX === 'number' && typeof z.netY === 'number') {
          z.x += (z.netX - z.x) * Math.min(1, dt * 16);
          z.y += (z.netY - z.y) * Math.min(1, dt * 16);
        }
      }
    } else for (const z of zombies) {
      if (z.hurtFlash > 0) z.hurtFlash -= dt;
      if (z.attackCd > 0) z.attackCd -= dt;
      z.wobble += dt * 7;

      // Pick nearest alive player (Host OR any connected Co-op friend!)
      let targetX = player.x;
      let targetY = player.y;
      let targetPeerId = null;
      let pdist = player.downed ? Infinity : Math.hypot(player.x - z.x, player.y - z.y);
      for (const [pid, rp] of mp.remotes.entries()) {
        if (rp.downed) continue;
        const rd = Math.hypot(rp.x - z.x, rp.y - z.y);
        if (rd < pdist) {
          pdist = rd;
          targetX = rp.x;
          targetY = rp.y;
          targetPeerId = pid;
        }
      }
      if (!Number.isFinite(pdist)) {
        targetX = player.x;
        targetY = player.y;
        pdist = Math.hypot(player.x - z.x, player.y - z.y) || 1;
      }
      const pdx = targetX - z.x;
      const pdy = targetY - z.y;
      const safeDist = pdist || 1;

      if (pdist > 2400 && !hasActiveCoop()) {
        const pt = findSpawnRingPoint(z.radius + 4);
        if (pt) { z.x = pt.x; z.y = pt.y; }
        continue;
      }

      z.vx *= Math.pow(0.01, dt);
      z.vy *= Math.pow(0.01, dt);

      if (z.type === 'spitter' && pdist < 540 && pdist > 160 && hasLineOfSight(z.x, z.y, targetX, targetY)) {
        z.spitCd -= dt;
        if (z.spitCd <= 0) {
          z.spitCd = 2.4;
          enemyShots.push({ x: z.x, y: z.y - 42, vx: (pdx / safeDist) * 480, vy: (pdy / safeDist) * 480, life: 1.5 });
        }
      }

      // Smart door-seeking & corner-routing AI when target is Host or remote friend!
      const nav = targetPeerId
        ? { x: targetX, y: targetY, door: null, doorWp: null }
        : getZombieNavTarget(z, currentBldg, ts);
      const ndx = nav.x - z.x;
      const ndy = nav.y - z.y;
      const ndist = Math.hypot(ndx, ndy) || 1;
      const dirX = ndx / ndist;
      const dirY = ndy / ndist;

      // Actively smash ANY closed/barricaded door within reach (pre-built OR player-built, even in crowds!)
      if (z.attackCd <= 0 && !hasLineOfSight(z.x, z.y, targetX, targetY)) {
        let bashed = false;
        if (nav.door && (!nav.door.open || nav.door.barricadeHp > 0)) {
          const doorDist = Math.hypot(nav.doorWp.cx - z.x, nav.doorWp.cy - z.y);
          if (doorDist <= z.radius + ts * 0.95) {
            bashDoor(z, nav.door, ts);
            bashed = true;
          }
        }
        if (!bashed) {
          for (const chunk of activeChunks) {
            if (bashed) break;
            for (const door of chunk.doors) {
              if (door.open && door.barricadeHp <= 0) continue;
              const dcx = (door.tx + 0.5) * ts;
              const dcy = (door.ty + 0.5) * ts;
              if (Math.hypot(dcx - z.x, dcy - z.y) <= z.radius + ts * 0.95) {
                bashDoor(z, door, ts);
                bashed = true;
                break;
              }
            }
          }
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

      // Zombie bite ONLY works with clear line of sight (hurts Host OR sends bite to remote friend!)
      if (pdist < z.radius + player.radius + 14 && z.attackCd <= 0 && hasLineOfSight(z.x, z.y, targetX, targetY)) {
        z.attackCd = 0.8;
        if (targetPeerId) {
          mpSendTo(targetPeerId, { type: 'zombieBite', targetId: targetPeerId, damage: z.damage });
        } else {
          hurtPlayer(z.damage);
        }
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

    // Multiplayer state broadcast (25 Hz)
    if (hasActiveCoop()) {
      mp.sendTimer -= dt;
      if (mp.sendTimer <= 0) {
        mp.sendTimer = 0.04;
        const aw = getActiveWeapon();
        mpSend({
          type: 'state',
          x: player.x,
          y: player.y,
          angle: player.angle,
          skinIdx: selectedSkinIdx,
          weaponId: aw ? aw.id : 'pistol',
          vest: player.vest,
          helmet: player.helmet,
          hp: player.hp,
          downed: Boolean(player.downed),
          moving: player.moving,
          walkAnim: player.walkAnim,
          name: mp.name
        });
      }

      // Authoritative Host broadcasts shared zombies + day/night phase at ~15 Hz!
      if (mp.isHost) {
        mp.worldSyncTimer -= dt;
        if (mp.worldSyncTimer <= 0) {
          mp.worldSyncTimer = 0.065;
          mpSend({
            type: 'worldSync',
            difficulty,
            day,
            isNight,
            phaseTimer,
            zombiesToSpawn,
            zombies: zombies.map((z) => ({
              id: z.id,
              type: z.type,
              x: Math.round(z.x),
              y: Math.round(z.y),
              hp: z.hp,
              maxHp: z.maxHp,
              w: z.w,
              h: z.h,
              radius: z.radius,
              hurtFlash: z.hurtFlash > 0 ? 0.1 : 0
            }))
          });
        }
      }
    }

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
    const visibleWallLogs = [];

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
        } else if (t === T.WALL_LOG) {
          // Ground base under 3D Y-sorted wooden wall + queue tall wall for 3/4 depth sorting!
          ctx.drawImage(S.TILES.grass[0], px, py, ts, ts);
          visibleWallLogs.push({ sortY: (y + 1) * ts - 2, type: 'wallLog', tx: x, ty: y });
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

    // 4. Player-built Spike Traps + Build Mode Ghost Preview + Y-Sorted Entities
    for (const tr of spikeTraps) {
      if (tr.x < minVisX || tr.x > maxVisX || tr.y < minVisY || tr.y > maxVisY) continue;
      ctx.drawImage(S.PICKUPS.trapKit, Math.round(tr.x - 24), Math.round(tr.y - 22), 48, 44);
    }

    if (buildMode && running && !paused && !inventoryOpen && !gameOver) {
      const bt = getBuildTargetTile();
      const bx = bt.tx * ts;
      const by = bt.ty * ts;
      ctx.save();
      ctx.fillStyle = bt.valid ? 'rgba(92, 230, 126, 0.32)' : 'rgba(230, 72, 72, 0.32)';
      ctx.fillRect(bx, by, ts, ts);
      ctx.strokeStyle = bt.valid ? '#7ee787' : '#ff6b6b';
      ctx.lineWidth = 3;
      ctx.strokeRect(bx + 2, by + 2, ts - 4, ts - 4);
      ctx.restore();
    }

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

    for (const wl of visibleWallLogs) {
      drawList.push(wl);
    }

    drawList.push({ sortY: player.y, type: 'player', obj: player });
    for (const rp of mp.remotes.values()) {
      drawList.push({ sortY: rp.y, type: 'remotePlayer', obj: rp });
    }
    drawList.sort((a, b) => a.sortY - b.sortY);

    for (const item of drawList) {
      if (item.type === 'remotePlayer') {
        const rp = item.obj;
        const rSkins = S.PLAYER_SKINS || [];
        const rFrames = (rSkins[rp.skinIdx] && rSkins[rp.skinIdx].frames) || S.PLAYER_FRAMES;
        const rFrame = rp.moving ? Math.floor(rp.walkAnim) % rFrames.length : 0;
        const rFaceLeft = Math.cos(rp.angle) < 0;

        ctx.fillStyle = 'rgba(0,0,0,0.44)';
        ctx.beginPath();
        ctx.ellipse(rp.x, rp.y + 3, 24, 10, 0, 0, Math.PI * 2);
        ctx.fill();

        ctx.save();
        ctx.translate(Math.round(rp.x), Math.round(rp.y));
        if (rp.downed) ctx.rotate(Math.PI / 2);
        else if (rFaceLeft) ctx.scale(-1, 1);
        ctx.drawImage(rFrames[rFrame], -CHAR_WORLD_W / 2, -CHAR_WORLD_H + 8, CHAR_WORLD_W, CHAR_WORLD_H);
        if (rp.vest > 0) ctx.drawImage(S.PLAYER_VEST_FRAMES[rFrame], -CHAR_WORLD_W / 2, -CHAR_WORLD_H + 8, CHAR_WORLD_W, CHAR_WORLD_H);
        if (rp.helmet > 0) ctx.drawImage(S.PLAYER_HELMET_FRAMES[rFrame], -CHAR_WORLD_W / 2, -CHAR_WORLD_H + 8, CHAR_WORLD_W, CHAR_WORLD_H);
        ctx.restore();

        const rHold = S.WEAPON_HOLD[rp.weaponId] || S.WEAPON_HOLD.pistol;
        if (rHold && !rp.downed) {
          ctx.save();
          ctx.translate(Math.round(rp.x), Math.round(rp.y - 38));
          ctx.rotate(rp.angle);
          if (rFaceLeft) ctx.scale(1, -1);
          const hs = rHold.scale || 1;
          ctx.drawImage(rHold.spr, -rHold.ax * hs, -rHold.ay * hs, rHold.spr.width * hs, rHold.spr.height * hs);
          ctx.restore();
        }

        // Friend name tag & HP bar (or flashing REVIVE alert when downed!)
        ctx.font = 'bold 14px monospace';
        ctx.textAlign = 'center';
        const tagText = rp.downed ? `${rp.name} [OBOREN - H OŽIVI]` : rp.name;
        ctx.fillStyle = '#07090d';
        ctx.fillText(tagText, Math.round(rp.x) + 1, Math.round(rp.y - CHAR_WORLD_H - 11));
        ctx.fillStyle = rp.downed ? (Math.floor(animTime * 6) % 2 === 0 ? '#ff5252' : '#ffd452') : '#7ee787';
        ctx.fillText(tagText, Math.round(rp.x), Math.round(rp.y - CHAR_WORLD_H - 12));
        ctx.fillStyle = '#0d0f14';
        ctx.fillRect(rp.x - 24, rp.y - CHAR_WORLD_H - 6, 48, 6);
        ctx.fillStyle = rp.downed ? '#ff3b3b' : '#5ce67e';
        ctx.fillRect(rp.x - 23, rp.y - CHAR_WORLD_H - 5, 46 * Math.max(0, Math.min(1, rp.hp / 100)), 4);
      } else if (item.type === 'wallLog') {
        const px = item.tx * ts;
        const py = item.ty * ts;
        // Subtle ground shadow below the solid wooden block wall
        ctx.fillStyle = 'rgba(0, 0, 0, 0.30)';
        ctx.fillRect(px, py + ts, ts, 8);
        // Clean seamless 80x80 solid dark-oak wall block (no bright overhang!)
        ctx.drawImage(S.TILES.wallLog3D, px, py, ts, ts);
      } else if (item.type === 'prop') {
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

        const skinFrames = getSelectedPlayerFrames();
        const pFrame = player.moving ? Math.floor(player.walkAnim) % skinFrames.length : 0;
        const faceLeft = Math.cos(player.angle) < 0;

        // Draw survivor body + visibly equipped Kevlar Vest + Tactical Helmet!
        ctx.save();
        ctx.translate(Math.round(player.x), Math.round(player.y));
        if (player.downed) ctx.rotate(Math.PI / 2);
        else if (faceLeft) ctx.scale(-1, 1);
        ctx.drawImage(skinFrames[pFrame], -CHAR_WORLD_W / 2, -CHAR_WORLD_H + 8, CHAR_WORLD_W, CHAR_WORLD_H);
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

    // Live Waypoint Ground Pin + Orbiting Direction Arrow around Player!
    if (waypoint && player) {
      const wdx = waypoint.x - player.x;
      const wdy = waypoint.y - player.y;
      const wdist = Math.hypot(wdx, wdy);
      const wang = Math.atan2(wdy, wdx);
      const pulse = 0.75 + 0.25 * Math.sin(animTime * 6);

      // Draw pulsing X pin on ground at waypoint location
      ctx.save();
      ctx.strokeStyle = `rgba(255, 212, 82, ${pulse})`;
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(waypoint.x, waypoint.y, 20 + Math.sin(animTime * 5) * 4, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = '#ff3b3b';
      ctx.beginPath();
      ctx.arc(waypoint.x, waypoint.y, 8, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      // Orbiting bright directional arrow around player pointing to the waypoint
      if (wdist > 110) {
        const ax = player.x + Math.cos(wang) * 76;
        const ay = (player.y - 24) + Math.sin(wang) * 76;
        ctx.save();
        ctx.translate(ax, ay);
        ctx.rotate(wang);
        ctx.fillStyle = '#0a0c12';
        ctx.beginPath();
        ctx.moveTo(16, 0);
        ctx.lineTo(-9, -11);
        ctx.lineTo(-4, 0);
        ctx.lineTo(-9, 11);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = '#ffd452';
        ctx.beginPath();
        ctx.moveTo(12, 0);
        ctx.lineTo(-6, -7);
        ctx.lineTo(-2, 0);
        ctx.lineTo(-6, 7);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      }
    }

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
      // Pitch-black horror darkness — ONLY the flashlight beam & muzzle flashes illuminate the night!
      lightCtx.fillStyle = 'rgba(2, 3, 6, 0.992)';
      lightCtx.fillRect(0, 0, lw, lh);

      // Cut out directional weapon-mounted flashlight cone + tiny close aura + live gunshots/explosions!
      lightCtx.globalCompositeOperation = 'destination-out';

      // Tiny personal aura so you can barely see your own survivor in the dark
      const auraR = 68 * zoom * sScale;
      const auraG = lightCtx.createRadialGradient(pxL, pyL, 8 * zoom * sScale, pxL, pyL, auraR);
      auraG.addColorStop(0, 'rgba(0,0,0,0.92)');
      auraG.addColorStop(0.55, 'rgba(0,0,0,0.35)');
      auraG.addColorStop(1, 'rgba(0,0,0,0)');
      lightCtx.fillStyle = auraG;
      lightCtx.beginPath();
      lightCtx.arc(pxL, pyL, auraR, 0, Math.PI * 2);
      lightCtx.fill();

      // Sharp focused tactical flashlight cone aimed along player.angle!
      const beamLen = 540 * zoom * sScale;
      const beamSpread = 0.36;
      const beamG = lightCtx.createRadialGradient(pxL, pyL, 8 * zoom * sScale, pxL, pyL, beamLen);
      beamG.addColorStop(0, 'rgba(0,0,0,1.0)');
      beamG.addColorStop(0.62, 'rgba(0,0,0,0.88)');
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
      const volLen = 500 * zoom;
      const volG = ctx.createRadialGradient(pxS, pyS, 14 * zoom, pxS, pyS, volLen);
      volG.addColorStop(0, 'rgba(255, 240, 195, 0.14)');
      volG.addColorStop(0.5, 'rgba(220, 232, 255, 0.06)');
      volG.addColorStop(1, 'rgba(220, 232, 255, 0)');
      ctx.fillStyle = volG;
      ctx.beginPath();
      ctx.moveTo(pxS, pyS);
      ctx.arc(pxS, pyS, volLen, player.angle - 0.34, player.angle + 0.34);
      ctx.closePath();
      ctx.fill();

      // Eerie glowing zombie eyes peering out of the pitch-black darkness when close!
      for (const z of zombies) {
        const d = Math.hypot(z.x - player.x, z.y - player.y);
        if (d > 420 || !hasLineOfSight(player.x, player.y, z.x, z.y)) continue;
        const ex = (z.x - camX) * zoom;
        const ey = (z.y - z.h * 0.76 - camY) * zoom;
        const glowA = Math.max(0.18, (1 - d / 420) * 0.85);
        const eyeCol = z.type === 'spitter' ? `rgba(155, 255, 60, ${glowA})` : `rgba(255, 28, 28, ${glowA})`;
        const haloCol = z.type === 'spitter' ? `rgba(120, 240, 40, ${glowA * 0.35})` : `rgba(255, 20, 20, ${glowA * 0.35})`;
        const spread = (z.type === 'brute' ? 7 : 5) * zoom;
        const dot = Math.max(2, 2.5 * zoom);
        ctx.fillStyle = haloCol;
        ctx.beginPath();
        ctx.arc(ex - spread, ey, dot * 2.4, 0, Math.PI * 2);
        ctx.arc(ex + spread, ey, dot * 2.4, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = eyeCol;
        ctx.fillRect(Math.round(ex - spread - dot / 2), Math.round(ey - dot / 2), Math.round(dot), Math.round(dot));
        ctx.fillRect(Math.round(ex + spread - dot / 2), Math.round(ey - dot / 2), Math.round(dot), Math.round(dot));
      }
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
    drawCrosshair();
  }

  function drawCrosshair() {
    updateCursorVisibility();
    if (!running || paused || inventoryOpen || gameOver || !player) return;
    if (mouse.x <= 0 && mouse.y <= 0) return;

    const w = getActiveWeapon();
    const mx = Math.round(mouse.x) + 0.5;
    const my = Math.round(mouse.y) + 0.5;
    const recoil = player.recoil || 0;
    const chColor = CROSSHAIR_COLORS[gameSettings.crosshairIdx].hex;

    ctx.save();
    if (w.id === 'shotgun') {
      // Fortnite-style square shotgun reticle with 4 crisp corner brackets + center dot!
      const half = Math.round(18 + recoil * 1.15);
      const arm = 8;

      // Subtle translucent full square outline so the shotgun box reads immediately
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.2)';
      ctx.lineWidth = 1;
      ctx.strokeRect(mx - half, my - half, half * 2, half * 2);

      const drawCorners = (color, width) => {
        ctx.strokeStyle = color;
        ctx.lineWidth = width;
        ctx.beginPath();
        // Top-left
        ctx.moveTo(mx - half, my - half + arm);
        ctx.lineTo(mx - half, my - half);
        ctx.lineTo(mx - half + arm, my - half);
        // Top-right
        ctx.moveTo(mx + half - arm, my - half);
        ctx.lineTo(mx + half, my - half);
        ctx.lineTo(mx + half, my - half + arm);
        // Bottom-right
        ctx.moveTo(mx + half, my + half - arm);
        ctx.lineTo(mx + half, my + half);
        ctx.lineTo(mx + half - arm, my + half);
        // Bottom-left
        ctx.moveTo(mx - half + arm, my + half);
        ctx.lineTo(mx - half, my + half);
        ctx.lineTo(mx - half, my + half - arm);
        ctx.stroke();
      };

      drawCorners('rgba(0, 0, 0, 0.85)', 4);
      drawCorners(chColor, 2);

      // Crisp center dot
      ctx.fillStyle = 'rgba(0, 0, 0, 0.85)';
      ctx.fillRect(Math.round(mouse.x) - 2, Math.round(mouse.y) - 2, 4, 4);
      ctx.fillStyle = chColor;
      ctx.fillRect(Math.round(mouse.x) - 1, Math.round(mouse.y) - 1, 2, 2);
    } else if (w.melee) {
      // Compact melee reticle
      ctx.strokeStyle = 'rgba(0, 0, 0, 0.8)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(mx, my, 9, 0, Math.PI * 2);
      ctx.stroke();
      ctx.strokeStyle = 'rgba(255, 224, 130, 0.9)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(mx, my, 9, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(Math.round(mouse.x) - 1, Math.round(mouse.y) - 1, 2, 2);
    } else {
      // Standard tactical 4-tick crosshair for Pistol / SMG / AK-47
      const gap = Math.round(6 + recoil * 0.85);
      const len = 8;
      const drawTicks = (color, width) => {
        ctx.strokeStyle = color;
        ctx.lineWidth = width;
        ctx.beginPath();
        ctx.moveTo(mx - gap - len, my); ctx.lineTo(mx - gap, my);
        ctx.moveTo(mx + gap, my); ctx.lineTo(mx + gap + len, my);
        ctx.moveTo(mx, my - gap - len); ctx.lineTo(mx, my - gap);
        ctx.moveTo(mx, my + gap); ctx.lineTo(mx, my + gap + len);
        ctx.stroke();
      };
      drawTicks('rgba(0, 0, 0, 0.85)', 4);
      drawTicks(chColor, 2);

      ctx.fillStyle = 'rgba(0, 0, 0, 0.85)';
      ctx.fillRect(Math.round(mouse.x) - 2, Math.round(mouse.y) - 2, 4, 4);
      ctx.fillStyle = chColor;
      ctx.fillRect(Math.round(mouse.x) - 1, Math.round(mouse.y) - 1, 2, 2);
    }
    ctx.restore();
  }

  function renderMinimap() {
    if (!player || !player.hasMap) return;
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

    if (waypoint) {
      const wx = (waypoint.x / ts - startTx) * cellW;
      const wy = (waypoint.y / ts - startTy) * cellH;
      if (wx >= 0 && wx < mw && wy >= 0 && wy < mh) {
        miniCtx.fillStyle = '#ffd452';
        miniCtx.fillRect(wx - 3, wy - 3, 6, 6);
        miniCtx.fillStyle = '#ff3838';
        miniCtx.fillRect(wx - 2, wy - 2, 4, 4);
      }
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
      slot.title = unlocked ? `[${w.key}] ${w.name}` : `[${w.key}] ${w.name} (zaključano)`;
      slot.innerHTML = `<span class="slot-key">${w.key}</span><img class="slot-img" src="${getWeaponIconUrl(w.id)}" alt="${w.name}" />`;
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
    if (el.hungerText) el.hungerText.textContent = `${Math.ceil(player.hunger)}`;
    if (el.hungerFill) el.hungerFill.style.width = `${player.hunger}%`;
    if (el.thirstText) el.thirstText.textContent = `${Math.ceil(player.thirst)}`;
    if (el.thirstFill) el.thirstFill.style.width = `${player.thirst}%`;

    if (el.killCount) el.killCount.textContent = String(kills);
    if (el.woodCount) el.woodCount.textContent = String(player.wood);
    if (el.grenadeCount) el.grenadeCount.textContent = String(player.grenades);
    if (el.invBadge) el.invBadge.textContent = String(getInventoryBadgeCount());

    el.dayBadge.textContent = difficulty === 'hard' ? `NOĆ ${day} (HARD)` : isNight ? `NOĆ ${day}` : `DAN ${day}`;
    el.dayBadge.classList.toggle('night', isNight);
    el.phaseSub.textContent =
      difficulty === 'hard'
        ? `Sljedeća noć za: ${formatTime(phaseTimer)} • Zombiji: ${zombies.length}`
        : isNight
        ? `Preostalo zaraženih: ${zombies.length + zombiesToSpawn}`
        : `Vrijeme do noći: ${formatTime(phaseTimer)}`;

    const bldg = currentBldg !== null ? currentBldg : world.getBuildingAtPixel(player.x, player.y);
    const secX = Math.floor(Math.floor(player.x / world.TILE_SIZE) / world.CHUNK_SIZE);
    const secY = Math.floor(Math.floor(player.y / world.TILE_SIZE) / world.CHUNK_SIZE);
    const biome = world.getBiomeAtPixel ? world.getBiomeAtPixel(player.x, player.y) : 'city';
    el.locationPill.textContent = bldg
      ? `${bldg.name.toUpperCase()} [${secX}, ${secY}]`
      : biome === 'forest'
      ? `GUSTA ŠUMA [${secX}, ${secY}]`
      : `GRAD [${secX}, ${secY}]`;

    const w = getActiveWeapon();
    if (el.activeWeaponName) el.activeWeaponName.textContent = w.name.toUpperCase();
    if (el.ammoReadout) {
      el.ammoReadout.textContent = w.melee
        ? ''
        : player.reloadTimer > 0
        ? 'PUNJENJE...'
        : `${player.mags[w.id]} / ${player.ammoReserve}`;
    }

    if (el.waypointHud && el.wpArrow && el.wpText) {
      if (waypoint) {
        const wdx = waypoint.x - player.x;
        const wdy = waypoint.y - player.y;
        const distM = Math.max(1, Math.round(Math.hypot(wdx, wdy) / 50));
        const deg = (Math.atan2(wdy, wdx) * 180) / Math.PI;
        let dirLabel = 'DESNO';
        let arrowChar = '→';
        if (deg >= -22.5 && deg < 22.5) { dirLabel = 'DESNO'; arrowChar = '→'; }
        else if (deg >= 22.5 && deg < 67.5) { dirLabel = 'NAZAD-DESNO'; arrowChar = '↘'; }
        else if (deg >= 67.5 && deg < 112.5) { dirLabel = 'NAZAD'; arrowChar = '↓'; }
        else if (deg >= 112.5 && deg < 157.5) { dirLabel = 'NAZAD-LIJEVO'; arrowChar = '↙'; }
        else if (deg >= 157.5 || deg < -157.5) { dirLabel = 'LIJEVO'; arrowChar = '←'; }
        else if (deg >= -157.5 && deg < -112.5) { dirLabel = 'NAPRIJED-LIJEVO'; arrowChar = '↖'; }
        else if (deg >= -112.5 && deg < -67.5) { dirLabel = 'NAPRIJED'; arrowChar = '↑'; }
        else { dirLabel = 'NAPRIJED-DESNO'; arrowChar = '↗'; }
        el.wpArrow.textContent = arrowChar;
        el.wpText.textContent = `CILJ: ${dirLabel} • ${distM}m`;
        el.waypointHud.classList.remove('hidden');
      } else {
        el.waypointHud.classList.add('hidden');
      }
    }

    const near = getNearestInteractable();
    const nearTeammate = !player.downed && hasActiveCoop() ? getNearestTeammate(130) : null;

    if (nearTeammate && nearTeammate.rp.downed) {
      el.interactPrompt.classList.remove('hidden');
      el.interactPrompt.textContent = `[H] Oživi prijatelja (${nearTeammate.rp.name})`;
    } else if (nearTeammate && nearTeammate.rp.hp < 100) {
      el.interactPrompt.classList.remove('hidden');
      el.interactPrompt.textContent = `[H] Izliječi ${nearTeammate.rp.name} (Medkit / Zavoj)`;
    } else if (near) {
      el.interactPrompt.classList.remove('hidden');
      if (near.kind === 'pond') {
        el.interactPrompt.textContent = '[E] Popij vodu iz jezera (+45 Voda)';
      } else if (near.kind === 'crate') {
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
    if (running && !paused && !inventoryOpen && !bigMapOpen && !gameOver) {
      update(dt);
      render();
    } else if (world) {
      render();
    }
  }

  // --- EVENTS ---
  window.addEventListener('resize', resize);

  window.addEventListener('keydown', (e) => {
    if (e.code === 'Tab') {
      e.preventDefault();
      if (!running || gameOver || paused) return;
      if (bigMapOpen) setBigMapOpen(false);
      setInventoryOpen(!inventoryOpen);
      return;
    }

    keys[e.code] = true;
    if (!running || gameOver) return;

    if (e.code === 'KeyM' && !paused && !inventoryOpen) {
      setBigMapOpen(!bigMapOpen);
      return;
    }

    if (e.code === 'Escape' && bigMapOpen) {
      setBigMapOpen(false);
      return;
    }

    if (e.code === 'Escape' && inventoryOpen) {
      setInventoryOpen(false);
      return;
    }

    if (e.code === 'Escape' && buildMode) {
      exitBuildMode();
      return;
    }

    if (e.code === 'KeyP' || e.code === 'Escape') {
      paused = !paused;
      el.pauseOverlay.classList.toggle('hidden', !paused);
      updateCursorVisibility();
      return;
    }
    if (paused || inventoryOpen || bigMapOpen) return;

    if (e.code === 'Digit1') switchWeapon(0);
    else if (e.code === 'Digit2') switchWeapon(1);
    else if (e.code === 'Digit3') switchWeapon(2);
    else if (e.code === 'Digit4') switchWeapon(3);
    else if (e.code === 'Digit5') switchWeapon(4);
    else if (e.code === 'KeyR') startReload();
    else if (e.code === 'KeyE') handleInteract();
    else if (e.code === 'KeyH') handleCoopHealOrRevive();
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
    if (!running || paused || inventoryOpen || gameOver) return;
    if (buildMode) {
      if (e.button === 0) tryPlaceBuildAtMouse();
      else if (e.button === 2) exitBuildMode();
      return;
    }
    if (e.button === 0) { mouse.down = true; mouse.justPressed = true; }
    else if (e.button === 2) throwGrenade();
  });

  window.addEventListener('mouseup', (e) => {
    if (e.button === 0) mouse.down = false;
  });

  canvas.addEventListener('contextmenu', (e) => e.preventDefault());

  canvas.addEventListener('wheel', (e) => {
    if (!running || paused || inventoryOpen || gameOver) return;
    const unlockedIndices = WEAPON_DEFS.map((w, i) => (player.unlocked[w.id] ? i : -1)).filter((i) => i >= 0);
    if (unlockedIndices.length <= 1) return;
    const curPos = unlockedIndices.indexOf(player.weaponIdx);
    const dir = e.deltaY > 0 ? 1 : -1;
    const nextIdx = unlockedIndices[(curPos + dir + unlockedIndices.length) % unlockedIndices.length];
    switchWeapon(nextIdx);
  });

  // Main Menu, Skin Carousel, Multiplayer, Options & Settings buttons
  if (el.btnMenuSingle) {
    el.btnMenuSingle.addEventListener('click', () => {
      skinReturnMode = 'single';
      showMenuScreen('skin');
    });
  }
  if (el.btnMenuMulti) {
    el.btnMenuMulti.addEventListener('click', () => showMenuScreen('multi'));
  }
  if (el.btnMenuOptions) {
    el.btnMenuOptions.addEventListener('click', () => showMenuScreen('options'));
  }
  if (el.btnMenuSettings) {
    el.btnMenuSettings.addEventListener('click', () => showMenuScreen('settings'));
  }
  if (el.btnSkinPrev) {
    el.btnSkinPrev.addEventListener('click', () => {
      const len = window.PIXEL_SPRITES.PLAYER_SKINS.length;
      saveSelectedSkin((selectedSkinIdx - 1 + len) % len);
      renderSkinPicker();
    });
  }
  if (el.btnSkinNext) {
    el.btnSkinNext.addEventListener('click', () => {
      const len = window.PIXEL_SPRITES.PLAYER_SKINS.length;
      saveSelectedSkin((selectedSkinIdx + 1) % len);
      renderSkinPicker();
    });
  }
  if (el.btnSkinBack) {
    el.btnSkinBack.addEventListener('click', () => {
      showMenuScreen(skinReturnMode === 'multi' ? 'multi' : 'main');
    });
  }
  function setDifficulty(mode) {
    difficulty = mode === 'hard' ? 'hard' : 'easy';
    if (el.btnDiffEasy) el.btnDiffEasy.classList.toggle('active', difficulty === 'easy');
    if (el.btnDiffHard) el.btnDiffHard.classList.toggle('active', difficulty === 'hard');
  }
  if (el.btnDiffEasy) el.btnDiffEasy.addEventListener('click', () => setDifficulty('easy'));
  if (el.btnDiffHard) el.btnDiffHard.addEventListener('click', () => setDifficulty('hard'));

  el.btnStartGame.addEventListener('click', () => {
    if (skinReturnMode === 'multi') {
      showMenuScreen('multi');
    } else {
      initGame();
    }
  });
  if (el.btnMpPickSkin) {
    el.btnMpPickSkin.addEventListener('click', () => {
      skinReturnMode = 'multi';
      showMenuScreen('skin');
    });
  }
  if (el.btnMpHost) el.btnMpHost.addEventListener('click', startMultiplayerHost);
  if (el.btnMpJoin) el.btnMpJoin.addEventListener('click', joinMultiplayerRoom);
  if (el.btnMpBack) el.btnMpBack.addEventListener('click', () => showMenuScreen('main'));
  if (el.btnOptionsBack) el.btnOptionsBack.addEventListener('click', () => showMenuScreen('main'));
  if (el.btnSettingsBack) el.btnSettingsBack.addEventListener('click', () => showMenuScreen('main'));
  if (el.btnSetSfx) {
    el.btnSetSfx.addEventListener('click', () => {
      window.retroSFX.muted = !window.retroSFX.muted;
      el.btnSetSfx.textContent = window.retroSFX.muted ? 'ISKLJUČENO' : 'UKLJUČENO';
    });
  }
  if (el.btnSetShake) {
    el.btnSetShake.addEventListener('click', () => {
      gameSettings.shake = !gameSettings.shake;
      el.btnSetShake.textContent = gameSettings.shake ? 'UKLJUČENO' : 'ISKLJUČENO';
    });
  }
  if (el.btnSetCrosshair) {
    el.btnSetCrosshair.addEventListener('click', () => {
      gameSettings.crosshairIdx = (gameSettings.crosshairIdx + 1) % CROSSHAIR_COLORS.length;
      el.btnSetCrosshair.textContent = CROSSHAIR_COLORS[gameSettings.crosshairIdx].name;
    });
  }
  if (el.btnResetRecord) {
    el.btnResetRecord.addEventListener('click', () => {
      try { localStorage.removeItem('deadblock_best'); } catch {}
      el.bestRecordText.textContent = 'REKORD: DAN 1 • 0 ELIMINIRANIH';
      el.btnResetRecord.textContent = 'RESETIRANO!';
      setTimeout(() => { el.btnResetRecord.textContent = 'RESETIRAJ'; }, 1500);
    });
  }
  el.btnResume.addEventListener('click', () => {
    paused = false;
    el.pauseOverlay.classList.add('hidden');
    updateCursorVisibility();
  });
  el.btnRestartPause.addEventListener('click', initGame);
  el.btnRestartDead.addEventListener('click', initGame);
  if (el.btnInventory) {
    el.btnInventory.addEventListener('click', () => {
      if (!running || gameOver || paused) return;
      setInventoryOpen(!inventoryOpen);
    });
  }
  el.btnCloseInventory.addEventListener('click', () => setInventoryOpen(false));
  if (el.tabBackpack) el.tabBackpack.addEventListener('click', () => setInventoryTab('backpack'));
  if (el.tabCrafting) el.tabCrafting.addEventListener('click', () => setInventoryTab('crafting'));
  if (el.minimapWrap) {
    el.minimapWrap.addEventListener('click', () => {
      if (running && !paused && !inventoryOpen && !gameOver) setBigMapOpen(true);
    });
  }
  if (el.btnCloseBigMap) el.btnCloseBigMap.addEventListener('click', () => setBigMapOpen(false));
  if (el.btnClearWaypoint) {
    el.btnClearWaypoint.addEventListener('click', () => {
      waypoint = null;
      renderBigMap();
      updateHUD();
    });
  }
  if (el.bigMapCanvas) {
    el.bigMapCanvas.addEventListener('mousedown', (ev) => {
      if (!bigMapOpen || !world) return;
      if (ev.button === 2) {
        waypoint = null;
        renderBigMap();
        updateHUD();
        return;
      }
      if (ev.button === 0) {
        const rect = el.bigMapCanvas.getBoundingClientRect();
        const cx = ((ev.clientX - rect.left) / rect.width) * el.bigMapCanvas.width;
        const cy = ((ev.clientY - rect.top) / rect.height) * el.bigMapCanvas.height;
        const wx = (bigMapOrigin.startTx + cx / bigMapOrigin.cellW) * world.TILE_SIZE;
        const wy = (bigMapOrigin.startTy + cy / bigMapOrigin.cellH) * world.TILE_SIZE;
        waypoint = { x: wx, y: wy };
        window.retroSFX.pickup();
        renderBigMap();
        updateHUD();
      }
    });
    el.bigMapCanvas.addEventListener('contextmenu', (ev) => ev.preventDefault());
  }
  el.btnPause.addEventListener('click', () => {
    if (!running || gameOver) return;
    if (inventoryOpen) setInventoryOpen(false);
    paused = !paused;
    el.pauseOverlay.classList.toggle('hidden', !paused);
    updateCursorVisibility();
  });
  if (el.btnMute) {
    el.btnMute.addEventListener('click', () => {
      window.retroSFX.muted = !window.retroSFX.muted;
      el.btnMute.textContent = window.retroSFX.muted ? 'MUTE' : 'SFX';
    });
  }

  window.DeadBlockOnMobileCanvasTap = function (sx, sy) {
    if (!running || paused || inventoryOpen || bigMapOpen || gameOver) return;
    mouse.x = sx;
    mouse.y = sy;
    if (buildMode) {
      tryPlaceBuildAtMouse();
    }
  };

  selectedSkinIdx = loadSelectedSkin();
  renderSkinPicker();
  setupInventoryDropZones();
  resize();
  const best = loadBest();
  el.bestRecordText.textContent = `REKORD: DAN ${best.day} • ${best.kills} ELIMINIRANIH`;
  requestAnimationFrame(loop);
})();
