// Infinite Chunk-Based Procedural World Generator for DEAD BLOCK (TRUE 1:1 SCALE!)
// TILE_SIZE = 80 world units (1.6m x 1.6m native 80x80 pixel art).
// CHUNK_SIZE = 24 tiles (1920 x 1920 world units per chunk).

(function () {
  const TILE_SIZE = 80;
  const CHUNK_SIZE = 24;

  const T = {
    GRASS: 0,
    GRASS_DARK: 1,
    COBBLE: 2,
    STEPPING: 3,
    ROAD: 4,
    ROAD_H: 5,
    ROAD_V: 6,
    SIDEWALK: 7,
    WATER: 8,
    GARDEN: 9,
    FLOOR_WOOD: 10,
    FLOOR_TILE: 11,
    FLOOR_POLICE: 12,
    WALL_TIMBER: 13,
    WALL_WINDOW: 14,
    WALL_BRICK: 15,
    WALL_STONE: 16,
    FENCE: 17,
    TABLE: 18,
    WALL_LOG: 19
  };

  function isSolidTile(t) {
    return (
      t === T.WALL_TIMBER ||
      t === T.WALL_WINDOW ||
      t === T.WALL_BRICK ||
      t === T.WALL_STONE ||
      t === T.WALL_LOG ||
      t === T.FENCE ||
      t === T.TABLE ||
      t === T.WATER
    );
  }

  // Bullets & grenades can fly over water and low fences/tables!
  function isProjectileBlockingTile(t) {
    return (
      t === T.WALL_TIMBER ||
      t === T.WALL_WINDOW ||
      t === T.WALL_BRICK ||
      t === T.WALL_STONE ||
      t === T.WALL_LOG
    );
  }

  // Deterministic PRNG (Mulberry32) seeded from (worldSeed, cx, cy)
  function makeRng(seed) {
    let a = seed >>> 0;
    return function () {
      a |= 0;
      a = (a + 0x6d2b79f5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function chunkSeed(worldSeed, cx, cy) {
    let h = worldSeed ^ Math.imul(cx, 374761393) ^ Math.imul(cy, 668265263);
    h = Math.imul(h ^ (h >>> 13), 1274126177);
    return (h ^ (h >>> 16)) >>> 0;
  }

  function tileToChunk(t) {
    return Math.floor(t / CHUNK_SIZE);
  }

  function tileToLocal(t) {
    return ((t % CHUNK_SIZE) + CHUNK_SIZE) % CHUNK_SIZE;
  }

  // Building archetypes for procedural infinite exploration (gritty post-apocalypse palette)
  const BUILDING_TEMPLATES = {
    cottage: {
      name: 'Kuća',
      wallType: T.WALL_TIMBER,
      floorType: T.FLOOR_WOOD,
      roofColor: '#3e374a',
      roofAccent: '#4f465e',
      roofTrim: '#292433',
      w: 8,
      h: 6,
      loot: [
        { kind: 'ammo', amount: 18, label: '+18 Metaka' },
        { kind: 'food', amount: 1, label: 'Konzerva hrane' },
        { kind: 'water', amount: 1, label: 'Boca vode' },
        { kind: 'medkit', amount: 40, label: '+40 HP Medkit', inCrate: true }
      ]
    },
    cabin: {
      name: 'Šumska Koliba',
      wallType: T.WALL_TIMBER,
      floorType: T.FLOOR_WOOD,
      roofColor: '#4f2f27',
      roofAccent: '#633c32',
      roofTrim: '#361e18',
      w: 7,
      h: 6,
      loot: [
        { kind: 'wood', amount: 5, label: '+5 Drva' },
        { kind: 'herb', amount: 2, label: '+2 Šumsko bilje' },
        { kind: 'food', amount: 1, label: 'Konzerva hrane' },
        { kind: 'helmet', amount: 25, label: 'Taktička Kaciga (+25)', inCrate: true }
      ]
    },
    clinic: {
      name: 'Gradska Klinika',
      wallType: T.WALL_STONE,
      floorType: T.FLOOR_TILE,
      roofColor: '#264352',
      roofAccent: '#33596b',
      roofTrim: '#8f2929',
      w: 9,
      h: 6,
      loot: [
        { kind: 'medkit', amount: 50, label: '+50 HP Medkit' },
        { kind: 'herb', amount: 3, label: '+3 Ljekovito bilje' },
        { kind: 'water', amount: 1, label: 'Boca vode' },
        { kind: 'vest', amount: 35, label: 'Pancirni Prsluk (+35)', inCrate: true }
      ]
    },
    police: {
      name: 'Policijska Postaja',
      wallType: T.WALL_STONE,
      floorType: T.FLOOR_POLICE,
      roofColor: '#1f2d45',
      roofAccent: '#2b4061',
      roofTrim: '#426699',
      w: 10,
      h: 7,
      loot: [
        { kind: 'gunParts', amount: 1, label: '+1 Dijelovi oružja', inCrate: true },
        { kind: 'gunpowder', amount: 2, label: '+2 Barut', inCrate: true },
        { kind: 'scrap', amount: 2, label: '+2 Metalni otpad' },
        { kind: 'vest', amount: 35, label: 'Policijski Prsluk (+35)' },
        { kind: 'helmet', amount: 25, label: 'Taktička Kaciga (+25)' }
      ]
    },
    market: {
      name: 'Supermarket',
      wallType: T.WALL_BRICK,
      floorType: T.FLOOR_TILE,
      roofColor: '#254235',
      roofAccent: '#325947',
      roofTrim: '#43785e',
      w: 10,
      h: 7,
      loot: [
        { kind: 'food', amount: 2, label: '+2 Konzerve hrane' },
        { kind: 'water', amount: 2, label: '+2 Boce vode' },
        { kind: 'scrap', amount: 2, label: '+2 Metalni otpad', inCrate: true },
        { kind: 'wood', amount: 4, label: '+4 Drva', inCrate: true }
      ]
    },
    armory: {
      name: 'Garaža & Oružarnica',
      wallType: T.WALL_STONE,
      floorType: T.FLOOR_WOOD,
      roofColor: '#4a3822',
      roofAccent: '#614a2d',
      roofTrim: '#9e6a26',
      w: 10,
      h: 7,
      loot: [
        { kind: 'gunParts', amount: 2, label: '+2 Dijelovi oružja', inCrate: true },
        { kind: 'gunpowder', amount: 3, label: '+3 Barut', inCrate: true },
        { kind: 'scrap', amount: 3, label: '+3 Metalni otpad' },
        { kind: 'ammo', amount: 20, label: '+20 Metaka', inCrate: true },
        { kind: 'vest', amount: 35, label: 'Pancirni Prsluk (+35)' }
      ]
    }
  };

  function createWorld(seed = Math.floor(Math.random() * 1000000)) {
    const chunks = new Map();
    let buildingSeq = 1;

    function generateChunk(cx, cy) {
      const key = `${cx},${cy}`;
      const rng = makeRng(chunkSeed(seed, cx, cy));
      const tiles = new Uint8Array(CHUNK_SIZE * CHUNK_SIZE);
      const tileVar = new Uint8Array(CHUNK_SIZE * CHUNK_SIZE);
      const buildings = [];
      const doors = [];
      const crates = [];
      const barrels = [];
      const pickups = [];
      const props = [];

      const baseTx = cx * CHUNK_SIZE;
      const baseTy = cy * CHUNK_SIZE;

      function idx(lx, ly) {
        return ly * CHUNK_SIZE + lx;
      }

      function setTile(lx, ly, t, v = null) {
        if (lx < 0 || ly < 0 || lx >= CHUNK_SIZE || ly >= CHUNK_SIZE) return;
        tiles[idx(lx, ly)] = t;
        tileVar[idx(lx, ly)] = v !== null ? v : Math.floor(rng() * 4);
      }

      function getLocal(lx, ly) {
        if (lx < 0 || ly < 0 || lx >= CHUNK_SIZE || ly >= CHUNK_SIZE) return T.GRASS;
        return tiles[idx(lx, ly)];
      }

      // Biome regions: 3x3 Towns separated by 2-sector-wide Deep Forests (towns reappear after crossing the forest!)
      const rx = ((cx % 5) + 5) % 5;
      const ry = ((cy % 5) + 5) % 5;
      const isTown = (rx <= 1 || rx === 4) && (ry <= 1 || ry === 4);
      const isForest = !isTown;

      // 1. Base meadow / dark forest floor
      for (let ly = 0; ly < CHUNK_SIZE; ly++) {
        for (let lx = 0; lx < CHUNK_SIZE; lx++) {
          if (isForest) {
            setTile(lx, ly, rng() < 0.62 ? T.GRASS_DARK : T.GRASS, Math.floor(rng() * 4));
          } else {
            setTile(lx, ly, T.GRASS, Math.floor(rng() * 4));
          }
        }
      }

      // Sculpt organic grass/forest floor patches
      const patchCount = isForest ? 5 + Math.floor(rng() * 4) : 3 + Math.floor(rng() * 4);
      for (let p = 0; p < patchCount; p++) {
        const px = Math.floor(rng() * (CHUNK_SIZE - 5));
        const py = Math.floor(rng() * (CHUNK_SIZE - 5));
        const pw = 3 + Math.floor(rng() * 5);
        const ph = 3 + Math.floor(rng() * 5);
        const patchTile = isForest && rng() < 0.4 ? T.GRASS : T.GRASS_DARK;
        for (let y = py; y < Math.min(CHUNK_SIZE, py + ph); y++) {
          for (let x = px; x < Math.min(CHUNK_SIZE, px + pw); x++) {
            setTile(x, y, patchTile, Math.floor(rng() * 2));
          }
        }
      }

      // 2. Determine road/trail connectivity (paved city roads ONLY inside town; rustic trails in forest!)
      const hasHorizRoad = !isForest && Math.abs(cy) % 2 === 0;
      const hasVertRoad = !isForest && Math.abs(cx) % 2 === 0;
      const hasHorizCobble = !hasHorizRoad && rng() < (isForest ? 0.25 : 0.65);
      const hasVertCobble = !hasVertRoad && rng() < (isForest ? 0.25 : 0.65);

      // Roads sit at local indices 10..13 (4 tiles = 320px = 6.4m two-lane road!) with sidewalks at 9 and 14
      if (hasHorizRoad) {
        for (let lx = 0; lx < CHUNK_SIZE; lx++) {
          setTile(lx, 9, T.SIDEWALK);
          setTile(lx, 10, T.ROAD);
          setTile(lx, 11, lx % 3 !== 0 ? T.ROAD_H : T.ROAD);
          setTile(lx, 12, T.ROAD);
          setTile(lx, 13, T.ROAD);
          setTile(lx, 14, T.SIDEWALK);
        }
      } else if (hasHorizCobble) {
        for (let lx = 0; lx < CHUNK_SIZE; lx++) {
          if (isForest) {
            if (lx % 2 === 0) setTile(lx, 11 + (lx % 3 === 0 ? 1 : 0), T.STEPPING, lx % 2);
          } else {
            setTile(lx, 11, T.COBBLE, lx % 2);
            setTile(lx, 12, T.COBBLE, (lx + 1) % 2);
          }
        }
      }

      if (hasVertRoad) {
        for (let ly = 0; ly < CHUNK_SIZE; ly++) {
          if (getLocal(9, ly) !== T.ROAD && getLocal(9, ly) !== T.ROAD_H) setTile(9, ly, T.SIDEWALK);
          setTile(10, ly, T.ROAD);
          setTile(11, ly, !hasHorizRoad || ly < 10 || ly > 13 ? (ly % 3 !== 0 ? T.ROAD_V : T.ROAD) : T.ROAD);
          setTile(12, ly, T.ROAD);
          setTile(13, ly, T.ROAD);
          if (getLocal(14, ly) !== T.ROAD && getLocal(14, ly) !== T.ROAD_H) setTile(14, ly, T.SIDEWALK);
        }
        if (hasHorizRoad) {
          for (let ly = 10; ly <= 13; ly++) {
            for (let lx = 10; lx <= 13; lx++) setTile(lx, ly, T.ROAD);
          }
        }
      } else if (hasVertCobble) {
        for (let ly = 0; ly < CHUNK_SIZE; ly++) {
          if (isForest) {
            if (ly % 2 === 0) setTile(11 + (ly % 3 === 0 ? 1 : 0), ly, T.STEPPING, ly % 2);
          } else {
            setTile(11, ly, T.COBBLE, ly % 2);
            setTile(12, ly, T.COBBLE, (ly + 1) % 2);
          }
        }
      }

      // Helper to place an enterable 3/4 perspective building inside this chunk
      function addBuilding(lx, ly, tmpl, customName = null, customDoors = null) {
        const w = tmpl.w;
        const h = tmpl.h;
        if (lx < 1 || ly < 1 || lx + w > CHUNK_SIZE - 1 || ly + h > CHUNK_SIZE - 1) return null;

        const id = `b_${buildingSeq++}`;
        const gx = baseTx + lx;
        const gy = baseTy + ly;
        const bldg = {
          id,
          name: customName || tmpl.name,
          x: gx,
          y: gy,
          w,
          h,
          roofColor: tmpl.roofColor,
          roofAccent: tmpl.roofAccent,
          roofTrim: tmpl.roofTrim,
          wallType: tmpl.wallType,
          roofAlpha: 1
        };
        buildings.push(bldg);

        // Front cobblestone apron & walls/floor
        for (let ty = ly; ty < ly + h; ty++) {
          for (let tx = lx; tx < lx + w; tx++) {
            const isTop = ty === ly;
            const isBottom = ty === ly + h - 1;
            const isSide = tx === lx || tx === lx + w - 1;
            if (isBottom && !isSide) {
              // Charming windows flanking the front door!
              const distFromCenter = Math.abs(tx - (lx + Math.floor(w / 2)));
              if (tmpl.wallType === T.WALL_TIMBER && (distFromCenter === 2 || distFromCenter === 3)) {
                setTile(tx, ty, T.WALL_WINDOW);
              } else {
                setTile(tx, ty, tmpl.wallType);
              }
            } else if (isTop || isSide) {
              setTile(tx, ty, tmpl.wallType);
            } else {
              setTile(tx, ty, tmpl.floorType);
            }
          }
        }

        // Doors (default: front south door + optional side door)
        const doorList = customDoors || [
          { lx: lx + Math.floor(w / 2), ly: ly + h - 1 }
        ];
        for (const d of doorList) {
          setTile(d.lx, d.ly, tmpl.floorType);
          doors.push({
            tx: baseTx + d.lx,
            ty: baseTy + d.ly,
            open: false,
            barricadeHp: 0,
            maxBarricadeHp: 120,
            buildingId: id
          });
          // Cobblestone path stepping out of the front door!
          if (d.ly === ly + h - 1) {
            for (let step = 1; step <= 2; step++) {
              const py = d.ly + step;
              if (py < CHUNK_SIZE && (getLocal(d.lx, py) === T.GRASS || getLocal(d.lx, py) === T.GRASS_DARK)) {
                setTile(d.lx, py, T.COBBLE, step % 2);
                if (d.lx - 1 >= 0 && (getLocal(d.lx - 1, py) === T.GRASS || getLocal(d.lx - 1, py) === T.GRASS_DARK)) {
                  setTile(d.lx - 1, py, T.COBBLE, (step + 1) % 2);
                }
              }
            }
          }
        }

        // Interior furniture (1-2 tables in upper corners)
        if (w >= 7 && h >= 6) {
          setTile(lx + 1, ly + 1, T.TABLE);
          if (w >= 9) setTile(lx + w - 2, ly + 1, T.TABLE);
        }

        // Place loot pickups & crates inside the building (never blocking doorways!)
        const safeInteriorSpots = [];
        const fallbackInteriorSpots = [];
        for (let ty = ly + 1; ty <= ly + h - 2; ty++) {
          for (let tx = lx + 1; tx <= lx + w - 2; tx++) {
            if (getLocal(tx, ty) !== tmpl.floorType) continue;
            const nearDoor = doorList.some(
              (d) => Math.abs(tx - d.lx) <= 1 && Math.abs(ty - d.ly) <= 1
            );
            if (!nearDoor) safeInteriorSpots.push([tx, ty]);
            else fallbackInteriorSpots.push([tx, ty]);
          }
        }
        // Shuffle spots deterministically
        for (let i = safeInteriorSpots.length - 1; i > 0; i--) {
          const j = Math.floor(rng() * (i + 1));
          [safeInteriorSpots[i], safeInteriorSpots[j]] = [safeInteriorSpots[j], safeInteriorSpots[i]];
        }
        for (let i = fallbackInteriorSpots.length - 1; i > 0; i--) {
          const j = Math.floor(rng() * (i + 1));
          [fallbackInteriorSpots[i], fallbackInteriorSpots[j]] = [fallbackInteriorSpots[j], fallbackInteriorSpots[i]];
        }

        let safeIdx = 0;
        let fallbackIdx = 0;
        const sectorDist = Math.abs(cx) + Math.abs(cy);
        tmpl.loot.forEach((rawItem) => {
          let item = rawItem;
          // Weapons are rare and gated by sector distance; failed rolls become ammo crates
          if (item.kind === 'weapon') {
            const tooClose = item.minDist && sectorDist < item.minDist;
            const missedRoll = item.chance !== undefined && rng() > item.chance;
            if (tooClose || missedRoll) {
              item = { kind: 'ammo', amount: 14, label: '+14 Metaka', inCrate: true };
            }
          }
          let spot = null;
          if (safeIdx < safeInteriorSpots.length) {
            spot = safeInteriorSpots[safeIdx++];
          } else if (!item.inCrate && fallbackIdx < fallbackInteriorSpots.length) {
            spot = fallbackInteriorSpots[fallbackIdx++];
          }
          if (!spot) return;
          const [ix, iy] = spot;
          const wx = (baseTx + ix + 0.5) * TILE_SIZE;
          const wy = (baseTy + iy + 0.5) * TILE_SIZE;
          if (item.inCrate) {
            crates.push({
              tx: baseTx + ix,
              ty: baseTy + iy,
              x: wx,
              y: wy,
              opened: false,
              loot: { ...item }
            });
          } else {
            pickups.push({
              x: wx,
              y: wy,
              ...item,
              bobPhase: rng() * Math.PI * 2
            });
          }
        });

        return bldg;
      }

      // Helper to check if a local rect is free of buildings/roads/water
      function isRectGrass(x0, y0, w, h) {
        for (let y = y0; y < y0 + h; y++) {
          for (let x = x0; x < x0 + w; x++) {
            if (x < 0 || y < 0 || x >= CHUNK_SIZE || y >= CHUNK_SIZE) return false;
            const t = getLocal(x, y);
            if (t !== T.GRASS && t !== T.GRASS_DARK) return false;
          }
        }
        return true;
      }

      // Helper to carve a lush turquoise pond (like in the reference image!)
      function addPond(px, py, pw, ph) {
        if (!isRectGrass(px - 1, py - 1, pw + 2, ph + 2)) return false;
        for (let y = py; y < py + ph; y++) {
          for (let x = px; x < px + pw; x++) {
            setTile(x, y, T.WATER, 0);
          }
        }
        return true;
      }

      // Helper to add a tilled garden bed with wooden picket fence (just like reference image!)
      function addGarden(gx, gy, gw, gh) {
        if (!isRectGrass(gx, gy, gw, gh + 1)) return false;
        for (let y = gy; y < gy + gh; y++) {
          for (let x = gx; x < gx + gw; x++) {
            const stage = y === gy ? 1 : y === gy + 1 ? (x % 2 === 0 ? 1 : 2) : 0;
            setTile(x, y, T.GARDEN, stage);
          }
        }
        // Wooden picket fence along the bottom edge
        for (let x = gx; x < gx + gw; x++) {
          if (x !== gx + Math.floor(gw / 2)) setTile(x, gy + gh, T.FENCE);
        }
        return true;
      }

      // Helper to safely add a prop if tile is open grass and not overlapping existing props
      function tryAddProp(kind, lx, ly, opts = {}) {
        const t = getLocal(lx, ly);
        const allowRoad = opts.allowRoad || false;
        if (!allowRoad && t !== T.GRASS && t !== T.GRASS_DARK) return false;
        if (allowRoad && t !== T.ROAD && t !== T.ROAD_H && t !== T.ROAD_V) return false;

        const wx = (baseTx + lx + 0.5) * TILE_SIZE + (opts.ox || 0);
        const wy = (baseTy + ly + 0.5) * TILE_SIZE + (opts.oy || 0);

        // Keep clear of building doors
        for (const d of doors) {
          if (Math.hypot((d.tx + 0.5) * TILE_SIZE - wx, (d.ty + 0.5) * TILE_SIZE - wy) < TILE_SIZE * 2.2) {
            return false;
          }
        }

        // Keep clear of other solid props (extra breathing room for towering trees & full-size cars)
        const mySpan = opts.colW ? Math.max(opts.colW, opts.colH) * 0.5 : (opts.colRadius || 24);
        const minSep = mySpan + (kind.startsWith('tree') ? 70 : 34);
        if (opts.solid !== false) {
          for (const pr of props) {
            if (!pr.solid) continue;
            const otherSpan = pr.colW ? Math.max(pr.colW, pr.colH) * 0.5 : pr.colRadius;
            if (Math.hypot(pr.x - wx, pr.y - wy) < minSep + otherSpan) return false;
          }
        }

        const isTree = kind.startsWith('tree');
        const isChoppable = isTree || kind === 'stump' || kind === 'logPile';
        props.push({
          kind,
          x: wx,
          y: wy,
          colRadius: opts.colRadius || 24,
          colW: opts.colW || 0,
          colH: opts.colH || 0,
          solid: opts.solid !== false,
          variant: opts.variant || 0,
          hp: isTree ? 60 : isChoppable ? 35 : 0,
          maxHp: isTree ? 60 : isChoppable ? 35 : 0,
          woodYield: isTree ? 4 : kind === 'logPile' ? 3 : kind === 'stump' ? 2 : 0,
          hitFlash: 0
        });
        return true;
      }

      // =====================================================================
      // 3. HANDCRAFTED STARTER CHUNK (0, 0) — IVOR'S HOMESTEAD + POLICE POST!
      // =====================================================================
      if (cx === 0 && cy === 0) {
        // Ivor's Safe House (north-west quadrant, right above spawn!)
        const homeTmpl = {
          ...BUILDING_TEMPLATES.cottage,
          name: 'Ivorova Kuća',
          w: 8,
          h: 6,
          loot: [
            { kind: 'vest', amount: 35, label: 'Pancirni Prsluk (+35)' },
            { kind: 'ammo', amount: 28, label: '+28 Metaka' },
            { kind: 'medkit', amount: 45, label: '+45 HP Medkit', inCrate: true },
            { kind: 'wood', amount: 5, label: '+5 Drva za barikadu' }
          ]
        };
        addBuilding(1, 2, homeTmpl, 'Ivorova Kuća', [
          { lx: 5, ly: 7 },
          { lx: 8, ly: 5 }
        ]);
        // Connect Ivor's front door down to the sidewalk with cobblestones
        setTile(4, 8, T.COBBLE, 0);
        setTile(5, 8, T.COBBLE, 1);

        // Abandoned overgrown garden bed to the south-west
        addGarden(2, 16, 5, 3);
        setTile(7, 15, T.STEPPING);
        setTile(8, 15, T.STEPPING);

        // Pond in south-west meadow
        addPond(2, 20, 3, 2);

        // Outdoor workbench, log pile & bunker/mine in north-east yard!
        tryAddProp('logPile', 16, 4, { colW: 86, colH: 42 });
        tryAddProp('workbench', 18, 4, { colW: 96, colH: 42 });
        tryAddProp('rockMine', 21, 5, { colW: 136, colH: 72 });
        setTile(19, 6, T.STEPPING);
        setTile(20, 7, T.STEPPING);

        // Starter Clinic in south-east quadrant (explore further sectors for Police/Armory guns!)
        addBuilding(15, 16, {
          ...BUILDING_TEMPLATES.clinic,
          w: 8,
          h: 6
        }, 'Gradska Klinika', [
          { lx: 19, ly: 16 },
          { lx: 15, ly: 19 }
        ]);

        // Pond in north-east corner
        addPond(16, 7, 2, 2);

        // Full 1:1 scale abandoned cars on the 4-tile main road (plenty of lane room to pass!)
        tryAddProp('car', 18, 10, { allowRoad: true, colW: 194, colH: 64, variant: 1 }); // Police cruiser!
        tryAddProp('car', 4, 13, { allowRoad: true, colW: 194, colH: 64, variant: 0 });  // Red sedan!

        // Street starter pickups (Tactical Helmet right by the road!)
        pickups.push(
          { x: (baseTx + 11.5) * TILE_SIZE, y: (baseTy + 11.5) * TILE_SIZE, kind: 'helmet', amount: 25, label: 'Taktička Kaciga (+25)', bobPhase: 0 },
          { x: (baseTx + 14.5) * TILE_SIZE, y: (baseTy + 8.5) * TILE_SIZE, kind: 'wood', amount: 3, label: '+3 Drva', bobPhase: 1.5 }
        );
      } else if (isForest) {
        // ===================================================================
        // 4A. DEEP WILDERNESS FOREST BIOME (dense woods, ponds, rare cabins!)
        // ===================================================================
        if (rng() < 0.24) {
          const isArmoryCabin = rng() < 0.10;
          const bTmpl = isArmoryCabin ? BUILDING_TEMPLATES.armory : BUILDING_TEMPLATES.cabin;
          const b = { ...bTmpl, w: Math.min(8, bTmpl.w), h: Math.min(6, bTmpl.h) };
          const qx = 3 + Math.floor(rng() * 11);
          const qy = 3 + Math.floor(rng() * 11);
          addBuilding(qx, qy, b, isArmoryCabin ? 'Šumski Bunker & Oružarnica' : 'Šumska Koliba');
        }

        // Forest ponds, log piles, stone caves & workbenches
        if (rng() < 0.72) {
          const px = 2 + Math.floor(rng() * 16);
          const py = 2 + Math.floor(rng() * 16);
          addPond(px, py, 2 + Math.floor(rng() * 3), 2 + Math.floor(rng() * 3));
        }
        if (rng() < 0.65) {
          tryAddProp('rockMine', 2 + Math.floor(rng() * 20), 2 + Math.floor(rng() * 20), { colW: 136, colH: 72 });
        }
        if (rng() < 0.78) {
          tryAddProp('logPile', 2 + Math.floor(rng() * 20), 2 + Math.floor(rng() * 20), { colW: 86, colH: 42 });
        }
        if (rng() < 0.35) {
          tryAddProp('workbench', 2 + Math.floor(rng() * 20), 2 + Math.floor(rng() * 20), { colW: 96, colH: 42 });
        }

        // Forest survival pickups (wood, herbs, food, water, occasional scrap)
        const forestDrops = 2 + Math.floor(rng() * 2);
        for (let i = 0; i < forestDrops; i++) {
          const sx = 2 + Math.floor(rng() * (CHUNK_SIZE - 4));
          const sy = 2 + Math.floor(rng() * (CHUNK_SIZE - 4));
          const t = getLocal(sx, sy);
          if (t === T.GRASS || t === T.GRASS_DARK || t === T.STEPPING) {
            const r = rng();
            const loot =
              r < 0.34 ? { kind: 'wood', amount: 3, label: '+3 Drva' }
              : r < 0.62 ? { kind: 'herb', amount: 2, label: '+2 Šumsko bilje' }
              : r < 0.78 ? { kind: 'food', amount: 1, label: 'Konzerva hrane' }
              : r < 0.90 ? { kind: 'water', amount: 1, label: 'Boca vode' }
              : { kind: 'scrap', amount: 2, label: '+2 Metalni otpad' };
            pickups.push({
              x: (baseTx + sx + 0.5) * TILE_SIZE,
              y: (baseTy + sy + 0.5) * TILE_SIZE,
              ...loot,
              bobPhase: rng() * 6
            });
          }
        }
      } else {
        // ===================================================================
        // 4B. TOWN DISTRICT CHUNKS (central 3x3 town around spawn!)
        // ===================================================================
        let chosenBuildingA = null;
        let chosenBuildingB = null;

        // Weighted town building selection (Police & Armory are now genuinely RARE!)
        function pickTownBuilding() {
          const r = rng();
          if (r < 0.34) return BUILDING_TEMPLATES.cottage;
          if (r < 0.56) return BUILDING_TEMPLATES.cabin;
          if (r < 0.72) return BUILDING_TEMPLATES.market;
          if (r < 0.84) return BUILDING_TEMPLATES.clinic;
          if (r < 0.94) return BUILDING_TEMPLATES.police; // 10% rare!
          return BUILDING_TEMPLATES.armory;               // 6% very rare!
        }

        if (cx === -1 && cy === 0) {
          chosenBuildingA = BUILDING_TEMPLATES.clinic;
          chosenBuildingB = BUILDING_TEMPLATES.cottage;
        } else if (cx === 1 && cy === 0) {
          chosenBuildingA = BUILDING_TEMPLATES.cottage;
          chosenBuildingB = BUILDING_TEMPLATES.cabin;
        } else if (cx === 0 && cy === 1) {
          chosenBuildingA = BUILDING_TEMPLATES.market;
          chosenBuildingB = BUILDING_TEMPLATES.cottage;
        } else if (cx === 0 && cy === -1) {
          chosenBuildingA = BUILDING_TEMPLATES.cottage;
          chosenBuildingB = BUILDING_TEMPLATES.clinic;
        } else {
          const roll = rng();
          if (roll < 0.78) {
            chosenBuildingA = pickTownBuilding();
          }
          if (roll < 0.42) {
            chosenBuildingB = pickTownBuilding();
          }
        }

        // Place buildings safely in quadrants (keeping clear of central 4-tile roads 9..14)
        if (chosenBuildingA) {
          const b = { ...chosenBuildingA, w: Math.min(8, chosenBuildingA.w), h: Math.min(6, chosenBuildingA.h) };
          const qx = rng() < 0.5 ? 1 : 15;
          const qy = 2;
          addBuilding(qx, qy, b);
        }
        if (chosenBuildingB) {
          const b = { ...chosenBuildingB, w: Math.min(8, chosenBuildingB.w), h: Math.min(6, chosenBuildingB.h) };
          const qx = rng() < 0.5 ? 15 : 1;
          const qy = 16;
          addBuilding(qx, qy, b, null, [
            { lx: qx + Math.floor(b.w / 2), ly: qy },
            { lx: qx + Math.floor(b.w / 2), ly: qy + b.h - 1 }
          ]);
        }

        // Ponds, gardens, stone bunkers/mines, workbenches & log piles
        if (rng() < 0.65) {
          const px = rng() < 0.5 ? 2 + Math.floor(rng() * 4) : 16 + Math.floor(rng() * 3);
          const py = rng() < 0.5 ? 3 + Math.floor(rng() * 3) : 17 + Math.floor(rng() * 3);
          addPond(px, py, 2 + Math.floor(rng() * 3), 2 + Math.floor(rng() * 2));
        }

        if (rng() < 0.5) {
          const gx = rng() < 0.5 ? 2 : 16;
          const gy = rng() < 0.5 ? 16 : 3;
          addGarden(gx, gy, 4 + Math.floor(rng() * 2), 2 + Math.floor(rng() * 2));
        }

        if (rng() < 0.55) {
          tryAddProp('rockMine', 2 + Math.floor(rng() * 20), 2 + Math.floor(rng() * 20), { colW: 136, colH: 72 });
        }

        if (rng() < 0.55) {
          tryAddProp('logPile', 2 + Math.floor(rng() * 20), 2 + Math.floor(rng() * 20), { colW: 86, colH: 42 });
        }

        if (rng() < 0.45) {
          tryAddProp('workbench', 2 + Math.floor(rng() * 20), 2 + Math.floor(rng() * 20), { colW: 96, colH: 42 });
        }

        // Full-size cars along paved town roads
        if (hasHorizRoad && rng() < 0.7) {
          tryAddProp('car', 3 + Math.floor(rng() * 5), rng() < 0.5 ? 10 : 13, { allowRoad: true, colW: 194, colH: 64, variant: Math.floor(rng() * 3) });
        }
        if (hasHorizRoad && rng() < 0.55) {
          tryAddProp('car', 16 + Math.floor(rng() * 5), rng() < 0.5 ? 10 : 13, { allowRoad: true, colW: 194, colH: 64, variant: Math.floor(rng() * 3) });
        }

        // Occasional outdoor street pickup (scrap, food, water, ammo, wood)
        if (rng() < 0.75) {
          const sx = 2 + Math.floor(rng() * (CHUNK_SIZE - 4));
          const sy = 2 + Math.floor(rng() * (CHUNK_SIZE - 4));
          const t = getLocal(sx, sy);
          if (t === T.GRASS || t === T.GRASS_DARK || t === T.COBBLE || t === T.SIDEWALK) {
            const r = rng();
            const loot =
              r < 0.28 ? { kind: 'scrap', amount: 2, label: '+2 Metalni otpad' }
              : r < 0.46 ? { kind: 'food', amount: 1, label: 'Konzerva hrane' }
              : r < 0.64 ? { kind: 'water', amount: 1, label: 'Boca vode' }
              : r < 0.80 ? { kind: 'ammo', amount: 16, label: '+16 Metaka' }
              : r < 0.92 ? { kind: 'wood', amount: 3, label: '+3 Drva' }
              : { kind: 'herb', amount: 2, label: '+2 Ljekovito bilje' };
            pickups.push({
              x: (baseTx + sx + 0.5) * TILE_SIZE,
              y: (baseTy + sy + 0.5) * TILE_SIZE,
              ...loot,
              bobPhase: rng() * 6
            });
          }
        }
      }

      // =====================================================================
      // 5. TOWERING FOREST TREES, BUSHES, STUMPS & GROUND DETAILS
      // =====================================================================
      const treeCount = isForest ? 42 + Math.floor(rng() * 16) : cx === 0 && cy === 0 ? 12 : 14 + Math.floor(rng() * 10);
      const treeKinds = isForest
        ? ['treePine', 'treePine', 'treeOak', 'treeOak', 'treeBirch', 'treeAutumn']
        : ['treeOak', 'treeOak', 'treeBirch', 'treeAutumn', 'treePine'];
      for (let i = 0; i < treeCount; i++) {
        const tx = 1 + Math.floor(rng() * (CHUNK_SIZE - 2));
        const ty = 1 + Math.floor(rng() * (CHUNK_SIZE - 2));
        if (cx === 0 && cy === 0 && tx >= 2 && tx <= 9 && ty >= 7 && ty <= 10) continue;
        const kind = treeKinds[Math.floor(rng() * treeKinds.length)];
        tryAddProp(kind, tx, ty, { colRadius: 26 });
      }

      const bushCount = isForest ? 18 + Math.floor(rng() * 10) : 9 + Math.floor(rng() * 7);
      for (let i = 0; i < bushCount; i++) {
        const tx = 1 + Math.floor(rng() * (CHUNK_SIZE - 2));
        const ty = 1 + Math.floor(rng() * (CHUNK_SIZE - 2));
        if (cx === 0 && cy === 0 && tx >= 2 && tx <= 9 && ty >= 7 && ty <= 10) continue;
        tryAddProp(rng() < 0.45 ? 'bushFlower' : 'bush', tx, ty, { colRadius: 22 });
      }

      const stumpCount = isForest ? 6 + Math.floor(rng() * 5) : 2 + Math.floor(rng() * 3);
      for (let i = 0; i < stumpCount; i++) {
        tryAddProp('stump', 1 + Math.floor(rng() * (CHUNK_SIZE - 2)), 1 + Math.floor(rng() * (CHUNK_SIZE - 2)), { colRadius: 16 });
      }

      // Non-blocking decorative wildflowers & red-capped mushrooms!
      const flowerCount = isForest ? 28 + Math.floor(rng() * 14) : 16 + Math.floor(rng() * 12);
      for (let i = 0; i < flowerCount; i++) {
        const fx = Math.floor(rng() * CHUNK_SIZE);
        const fy = Math.floor(rng() * CHUNK_SIZE);
        tryAddProp('flower', fx, fy, {
          solid: false,
          colRadius: 0,
          variant: Math.floor(rng() * 3),
          ox: (rng() - 0.5) * 28,
          oy: (rng() - 0.5) * 28
        });
      }

      const chunk = {
        cx,
        cy,
        key,
        biome: isForest ? 'forest' : 'city',
        tiles,
        tileVar,
        buildings,
        doors,
        crates,
        barrels,
        pickups,
        props
      };
      chunks.set(key, chunk);
      return chunk;
    }

    function getChunk(cx, cy) {
      const key = `${cx},${cy}`;
      let c = chunks.get(key);
      if (!c) c = generateChunk(cx, cy);
      return c;
    }

    function getActiveChunks(wx, wy, radius = 2) {
      const ccx = tileToChunk(Math.floor(wx / TILE_SIZE));
      const ccy = tileToChunk(Math.floor(wy / TILE_SIZE));
      const list = [];
      for (let dy = -radius; dy <= radius; dy++) {
        for (let dx = -radius; dx <= radius; dx++) {
          list.push(getChunk(ccx + dx, ccy + dy));
        }
      }
      return list;
    }

    function getTile(tx, ty) {
      const cx = tileToChunk(tx);
      const cy = tileToChunk(ty);
      const lx = tileToLocal(tx);
      const ly = tileToLocal(ty);
      return getChunk(cx, cy).tiles[ly * CHUNK_SIZE + lx];
    }

    function getTileVar(tx, ty) {
      const cx = tileToChunk(tx);
      const cy = tileToChunk(ty);
      const lx = tileToLocal(tx);
      const ly = tileToLocal(ty);
      return getChunk(cx, cy).tileVar[ly * CHUNK_SIZE + lx];
    }

    function getDoorAt(tx, ty) {
      const cx = tileToChunk(tx);
      const cy = tileToChunk(ty);
      const c = getChunk(cx, cy);
      for (const d of c.doors) {
        if (d.tx === tx && d.ty === ty) return d;
      }
      return null;
    }

    function isTileBlocked(tx, ty, isZombie = false) {
      const t = getTile(tx, ty);
      if (isSolidTile(t)) return true;
      const door = getDoorAt(tx, ty);
      if (door) {
        if (door.barricadeHp > 0) return true;
        if (!door.open) return true;
      }
      return false;
    }

    function isProjectileBlocked(tx, ty) {
      const t = getTile(tx, ty);
      if (isProjectileBlockingTile(t)) return true;
      const door = getDoorAt(tx, ty);
      if (door && (door.barricadeHp > 0 || !door.open)) return true;
      return false;
    }

    // Full circle collision against both terrain tiles & solid Y-sorted props (trees, rocks, cars, bushes)
    function isCircleBlocked(wx, wy, r, isZombie = false) {
      const minTx = Math.floor((wx - r) / TILE_SIZE);
      const maxTx = Math.floor((wx + r) / TILE_SIZE);
      const minTy = Math.floor((wy - r) / TILE_SIZE);
      const maxTy = Math.floor((wy + r) / TILE_SIZE);
      for (let ty = minTy; ty <= maxTy; ty++) {
        for (let tx = minTx; tx <= maxTx; tx++) {
          if (isTileBlocked(tx, ty, isZombie)) return true;
        }
      }

      // Check solid props in overlapping chunks (radius 1 around tile)
      const ccx = tileToChunk(Math.floor(wx / TILE_SIZE));
      const ccy = tileToChunk(Math.floor(wy / TILE_SIZE));
      for (let dy = -1; dy <= 1; dy++) {
        for (let dx = -1; dx <= 1; dx++) {
          const c = getChunk(ccx + dx, ccy + dy);
          for (const pr of c.props) {
            if (!pr.solid) continue;
            if (pr.colW > 0 && pr.colH > 0) {
              // Exact circle-vs-AABB collision for realistic full-size cars, workbenches, bunkers & log piles!
              const halfW = pr.colW * 0.5;
              const halfH = pr.colH * 0.5;
              const closestX = Math.max(pr.x - halfW, Math.min(wx, pr.x + halfW));
              const closestY = Math.max(pr.y - halfH, Math.min(wy, pr.y + halfH));
              const ddx = wx - closestX;
              const ddy = wy - closestY;
              if (ddx * ddx + ddy * ddy < r * r) return true;
            } else {
              const ddx = wx - pr.x;
              const ddy = wy - pr.y;
              const minD = r + pr.colRadius;
              if (ddx * ddx + ddy * ddy < minD * minD) return true;
            }
          }
          for (const cr of c.crates) {
            if (cr.opened) continue;
            const ddx = wx - cr.x;
            const ddy = wy - cr.y;
            const minD = r + 24;
            if (ddx * ddx + ddy * ddy < minD * minD) return true;
          }
        }
      }
      return false;
    }

    function getBuildingAtPixel(px, py) {
      const tx = Math.floor(px / TILE_SIZE);
      const ty = Math.floor(py / TILE_SIZE);
      const c = getChunk(tileToChunk(tx), tileToChunk(ty));
      for (const b of c.buildings) {
        if (tx >= b.x && tx < b.x + b.w && ty >= b.y && ty < b.y + b.h) return b;
      }
      return null;
    }

    function getBiomeAtPixel(px, py) {
      const tx = Math.floor(px / TILE_SIZE);
      const ty = Math.floor(py / TILE_SIZE);
      return getChunk(tileToChunk(tx), tileToChunk(ty)).biome || 'city';
    }

    function setTileWorld(tx, ty, tileType, variant = 0) {
      const cx = tileToChunk(tx);
      const cy = tileToChunk(ty);
      const lx = tileToLocal(tx);
      const ly = tileToLocal(ty);
      const c = getChunk(cx, cy);
      c.tiles[ly * CHUNK_SIZE + lx] = tileType;
      c.tileVar[ly * CHUNK_SIZE + lx] = variant;
    }

    function addDoorWorld(tx, ty) {
      const cx = tileToChunk(tx);
      const cy = tileToChunk(ty);
      const c = getChunk(cx, cy);
      if (getDoorAt(tx, ty)) return false;
      setTileWorld(tx, ty, T.FLOOR_WOOD, 0);
      c.doors.push({
        tx,
        ty,
        open: false,
        barricadeHp: 0,
        maxBarricadeHp: 120,
        buildingId: null
      });
      return true;
    }

    function hasWaterAdjacent(px, py) {
      const ptx = Math.floor(px / TILE_SIZE);
      const pty = Math.floor(py / TILE_SIZE);
      for (let dy = -1; dy <= 1; dy++) {
        for (let dx = -1; dx <= 1; dx++) {
          if (getTile(ptx + dx, pty + dy) === T.WATER) return true;
        }
      }
      return false;
    }

    function addPickup(pickup) {
      const tx = Math.floor(pickup.x / TILE_SIZE);
      const ty = Math.floor(pickup.y / TILE_SIZE);
      const c = getChunk(tileToChunk(tx), tileToChunk(ty));
      c.pickups.push(pickup);
    }

    // Pre-generate the initial 3x3 region around spawn
    for (let dy = -1; dy <= 1; dy++) {
      for (let dx = -1; dx <= 1; dx++) {
        getChunk(dx, dy);
      }
    }

    return {
      TILE_SIZE,
      CHUNK_SIZE,
      T,
      chunks,
      getChunk,
      getActiveChunks,
      getTile,
      getTileVar,
      getDoorAt,
      isTileBlocked,
      isProjectileBlocked,
      isCircleBlocked,
      getBuildingAtPixel,
      getBiomeAtPixel,
      setTileWorld,
      addDoorWorld,
      hasWaterAdjacent,
      addPickup
    };
  }

  window.DeadBlockWorld = {
    TILE_SIZE,
    CHUNK_SIZE,
    T,
    createWorld
  };
})();
