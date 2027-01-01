// Ultra-Detail Gritty 16/32-bit Pixel-Art Generator — TRUE 1:1 HUMAN SCALE!
// Scale: 1 meter = 50 world pixels (1 art pixel = 1 world unit -> ZERO stretching, max crisp detail!)
//   - Human / Zombies: 64x96 px (~1.76m tall) — scaled to ~1/7 of screen height
//   - Terrain Tiles:   80x80 px (~1.6m x 1.6m)
//   - Cars / Police:  224x116 px (~4.5m long x 2.3m footprint — realistically MUCH larger than a human!)
//   - Mature Trees:   240x310 px / 184x340 px (~6m-7m tall towering forest trees!)
//   - Props & Gear:   Barrels 36x52, Crates 56x58, Bushes 76x66, Workbench 112x68, Bunker/Mine 176x148

(function () {
  function makeCanvas(w, h, drawFn) {
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    const ctx = c.getContext('2d');
    ctx.imageSmoothingEnabled = false;
    drawFn(ctx, w, h);
    return c;
  }

  function px(c, x, y, w, h, color) {
    c.fillStyle = color;
    c.fillRect(Math.floor(x), Math.floor(y), Math.floor(w), Math.floor(h));
  }

  function hash2d(x, y, seed = 1) {
    let n = Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(seed, 1442695041);
    n = (n ^ (n >>> 13)) * 1274126177;
    return ((n ^ (n >>> 16)) >>> 0) / 4294967296;
  }

  function fillOval(c, cx, cy, rx, ry, color) {
    c.fillStyle = color;
    const x0 = Math.floor(cx - rx);
    const x1 = Math.ceil(cx + rx);
    const y0 = Math.floor(cy - ry);
    const y1 = Math.ceil(cy + ry);
    for (let y = y0; y <= y1; y++) {
      for (let x = x0; x <= x1; x++) {
        const dx = (x - cx) / rx;
        const dy = (y - cy) / ry;
        if (dx * dx + dy * dy <= 1.0) c.fillRect(x, y, 1, 1);
      }
    }
  }

  function addOutline(srcCanvas, outlineColor = '#0d1015', thickness = 1) {
    const w = srcCanvas.width;
    const h = srcCanvas.height;
    const out = document.createElement('canvas');
    out.width = w;
    out.height = h;
    const octx = out.getContext('2d');
    const sctx = srcCanvas.getContext('2d');
    const data = sctx.getImageData(0, 0, w, h).data;

    function isOpaque(x, y) {
      if (x < 0 || y < 0 || x >= w || y >= h) return false;
      return data[(y * w + x) * 4 + 3] > 20;
    }

    octx.fillStyle = outlineColor;
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        if (!isOpaque(x, y)) {
          let hit = false;
          for (let d = 1; d <= thickness && !hit; d++) {
            if (isOpaque(x - d, y) || isOpaque(x + d, y) || isOpaque(x, y - d) || isOpaque(x, y + d)) {
              hit = true;
            }
          }
          if (hit) octx.fillRect(x, y, 1, 1);
        }
      }
    }
    octx.drawImage(srcCanvas, 0, 0);
    return out;
  }

  // =========================================================================
  // 1. HIGH-RES TERRAIN TILES (80 x 80 native pixel art = 1.6m x 1.6m)
  // =========================================================================
  const TS = 80;

  function makeGrassVariant(seed) {
    return makeCanvas(TS, TS, (c) => {
      px(c, 0, 0, TS, TS, '#384f31');
      // Realistic organic soil + moss + grass micro-texture
      for (let y = 0; y < TS; y += 2) {
        for (let x = 0; x < TS; x += 2) {
          const r = hash2d(x, y, seed);
          if (r < 0.14) px(c, x, y, 2, 2, '#2d4027');
          else if (r < 0.24) px(c, x, y, 2, 2, '#33472d');
          else if (r > 0.88) px(c, x, y, 2, 2, '#435e3a');
          else if (r > 0.84) px(c, x, y, 2, 1, '#524b37'); // dry earth/straw
          else if (r > 0.82) px(c, x, y, 1, 1, '#5d6b47'); // sunlit dew blade
        }
      }
      // Fine realistic grass clumps with base shadow
      const tufts = 12 + Math.floor(hash2d(seed, 9, 11) * 9);
      for (let i = 0; i < tufts; i++) {
        const tx = 4 + Math.floor(hash2d(i, seed, 3) * (TS - 10));
        const ty = 5 + Math.floor(hash2d(i, seed, 7) * (TS - 10));
        px(c, tx - 1, ty + 3, 6, 2, '#23331e'); // tiny tuft shadow
        px(c, tx, ty, 1, 4, '#2c4026');
        px(c, tx + 2, ty - 1, 1, 5, '#4b6940');
        px(c, tx + 4, ty + 1, 1, 3, '#3b5433');
        px(c, tx + 2, ty - 2, 1, 2, '#627d4e');
      }
    });
  }

  function makeDarkGrassVariant(seed) {
    return makeCanvas(TS, TS, (c) => {
      px(c, 0, 0, TS, TS, '#263b27');
      for (let y = 0; y < TS; y += 2) {
        for (let x = 0; x < TS; x += 2) {
          const r = hash2d(x, y, seed + 50);
          if (r < 0.2) px(c, x, y, 2, 2, '#1d2e1e');
          else if (r > 0.85) px(c, x, y, 2, 2, '#2f4a31');
          else if (r > 0.82) px(c, x, y, 2, 1, '#3b3729'); // pine needle litter
        }
      }
      for (let i = 0; i < 10; i++) {
        const tx = 4 + Math.floor(hash2d(i, seed, 21) * (TS - 10));
        const ty = 5 + Math.floor(hash2d(i, seed, 27) * (TS - 10));
        px(c, tx, ty + 2, 5, 2, '#162417');
        px(c, tx + 1, ty, 1, 4, '#365438');
        px(c, tx + 3, ty - 1, 1, 4, '#456945');
      }
    });
  }

  function makeCobbleTile(seed) {
    return makeCanvas(TS, TS, (c) => {
      px(c, 0, 0, TS, TS, '#3d372f');
      // Moss specks between cobblestones
      for (let i = 0; i < 28; i++) {
        const gx = Math.floor(hash2d(i, seed, 101) * (TS - 4));
        const gy = Math.floor(hash2d(i, seed, 107) * (TS - 4));
        px(c, gx, gy, 3, 2, '#344f2e');
      }
      const tones = ['#8c806f', '#7e7363', '#998c7a', '#706658', '#857968'];
      for (let row = 0; row < 5; row++) {
        const sy = row * 16 + 1;
        const off = (row % 2) * 8;
        for (let col = -1; col < 5; col++) {
          const sx = col * 19 + off + 1;
          const sw = 16 + ((row + col + seed) % 3);
          const sh = 13;
          const base = tones[Math.abs(row * 5 + col + seed) % tones.length];
          px(c, sx, sy, sw, sh, '#2e2923');
          px(c, sx + 1, sy + 1, sw - 2, sh - 2, base);
          px(c, sx + 2, sy + 1, sw - 4, 2, '#a89c8a');
          px(c, sx + 2, sy + sh - 2, sw - 3, 1, '#574e43');
        }
      }
    });
  }

  function makeWaterTile(frame) {
    return makeCanvas(TS, TS, (c) => {
      px(c, 0, 0, TS, TS, '#254a57');
      for (let y = 0; y < TS; y += 8) {
        if ((y / 8) % 2 === 0) px(c, 0, y, TS, 4, '#2b5563');
      }
      const off = frame * 10;
      const ripples = [[8, 12, 16], [42, 24, 18], [16, 44, 14], [52, 58, 16], [24, 68, 12]];
      for (const [rx, ry, rw] of ripples) {
        const x = (rx + off) % (TS - 12);
        px(c, x, ry, rw, 2, '#477d8c');
        px(c, x + 3, ry + 2, Math.floor(rw * 0.5), 1, '#6aa0b0');
        px(c, (x + 12) % (TS - 10), ry + 6, Math.floor(rw * 0.6), 2, '#1c3942');
      }
    });
  }

  function makeGardenTile(stage) {
    return makeCanvas(TS, TS, (c) => {
      px(c, 0, 0, TS, TS, '#423023');
      px(c, 2, 2, TS - 4, TS - 4, '#59402e');
      px(c, 4, 4, TS - 8, TS - 8, '#634733');
      for (let y = 8; y < TS - 8; y += 10) {
        px(c, 5, y, TS - 10, 2, '#473324');
        px(c, 5, y + 2, TS - 10, 2, '#70513b');
      }
      if (stage === 0) {
        fillOval(c, 28, 30, 8, 5, '#2f522a');
        fillOval(c, 52, 52, 9, 5, '#3b6132');
        px(c, 26, 26, 4, 5, '#4f7a44');
        px(c, 50, 47, 4, 5, '#6b643d');
      } else if (stage === 1) {
        for (const [cx, cy] of [[26, 28], [54, 52]]) {
          fillOval(c, cx, cy + 4, 14, 9, '#203d22');
          fillOval(c, cx, cy, 12, 8, '#366337');
          fillOval(c, cx, cy - 2, 8, 6, '#50824d');
          px(c, cx - 2, cy - 4, 4, 2, '#6ea368');
        }
      } else {
        for (const [cx, cy] of [[28, 30], [54, 54]]) {
          fillOval(c, cx, cy + 5, 14, 9, '#224024');
          fillOval(c, cx, cy, 12, 10, '#8f4717');
          fillOval(c, cx, cy - 1, 9, 8, '#b35f20');
          px(c, cx - 4, cy - 5, 3, 6, '#cf7d32');
          px(c, cx - 1, cy - 11, 3, 5, '#314f29');
        }
      }
    });
  }

  const TILES = {
    grass: [makeGrassVariant(1), makeGrassVariant(2), makeGrassVariant(3), makeGrassVariant(4)],
    grassDark: [makeDarkGrassVariant(1), makeDarkGrassVariant(2)],
    cobble: [makeCobbleTile(1), makeCobbleTile(2)],
    steppingStone: makeCanvas(TS, TS, (c) => {
      c.drawImage(makeGrassVariant(7), 0, 0);
      fillOval(c, 28, 26, 18, 12, '#353a38');
      fillOval(c, 28, 24, 16, 10, '#666b68');
      fillOval(c, 25, 21, 10, 5, '#7e8480');
      fillOval(c, 54, 56, 16, 10, '#353a38');
      fillOval(c, 54, 54, 14, 8, '#666b68');
      fillOval(c, 51, 52, 9, 4, '#7e8480');
    }),
    water: [makeWaterTile(0), makeWaterTile(1)],
    garden: [makeGardenTile(0), makeGardenTile(1), makeGardenTile(2)],

    road: makeCanvas(TS, TS, (c) => {
      px(c, 0, 0, TS, TS, '#262a31');
      // Fine weathered asphalt aggregate noise
      for (let y = 0; y < TS; y += 2) {
        for (let x = 0; x < TS; x += 2) {
          const r = hash2d(x, y, 77);
          if (r < 0.18) px(c, x, y, 2, 2, '#1f2228');
          else if (r > 0.88) px(c, x, y, 2, 1, '#333842');
          else if (r > 0.84) px(c, x, y, 1, 1, '#414754');
        }
      }
      // Subtle dark tire wear tracks & tar cracks
      px(c, 0, 14, TS, 6, 'rgba(15, 17, 22, 0.24)');
      px(c, 0, 58, TS, 6, 'rgba(15, 17, 22, 0.24)');
      px(c, 14, 24, 12, 2, '#14171c');
      px(c, 26, 26, 9, 2, '#14171c');
      px(c, 35, 28, 7, 1, '#14171c');
      px(c, 52, 56, 11, 2, '#14171c');
      px(c, 47, 58, 7, 1, '#14171c');
    }),
    roadLineH: makeCanvas(TS, TS, (c) => {
      c.drawImage(makeCanvas(TS, TS, (cc) => {
        px(cc, 0, 0, TS, TS, '#2a2e36');
        for (let y = 0; y < TS; y += 2) {
          for (let x = 0; x < TS; x += 2) {
            if (hash2d(x, y, 81) < 0.15) px(cc, x, y, 2, 2, '#22252c');
          }
        }
      }), 0, 0);
      px(c, 10, 36, 52, 8, '#a38936');
      px(c, 18, 38, 10, 4, '#2a2e36'); // weathered chipped paint
      px(c, 32, 37, 24, 2, '#bda248');
    }),
    roadLineV: makeCanvas(TS, TS, (c) => {
      c.drawImage(makeCanvas(TS, TS, (cc) => {
        px(cc, 0, 0, TS, TS, '#2a2e36');
        for (let y = 0; y < TS; y += 2) {
          for (let x = 0; x < TS; x += 2) {
            if (hash2d(x, y, 83) < 0.15) px(cc, x, y, 2, 2, '#22252c');
          }
        }
      }), 0, 0);
      px(c, 36, 10, 8, 52, '#a38936');
      px(c, 38, 22, 4, 9, '#2a2e36');
      px(c, 37, 34, 2, 22, '#bda248');
    }),
    sidewalk: makeCanvas(TS, TS, (c) => {
      px(c, 0, 0, TS, TS, '#666c78');
      px(c, 0, 0, TS, 3, '#7d8594');
      px(c, 0, 39, TS, 2, '#484d57');
      px(c, 0, 78, TS, 2, '#3a3e47');
      px(c, 39, 0, 2, TS, '#484d57');
      px(c, 78, 0, 2, TS, '#3a3e47');
      px(c, 3, 3, 35, 35, '#707785');
      px(c, 42, 42, 35, 35, '#6d7482');
      // Subtle pavement cracks
      px(c, 12, 16, 10, 2, '#484d57');
      px(c, 22, 18, 6, 2, '#484d57');
      px(c, 54, 58, 9, 2, '#484d57');
    }),
    floorWood: makeCanvas(TS, TS, (c) => {
      px(c, 0, 0, TS, TS, '#6b4d34');
      for (let y = 0; y < TS; y += 16) {
        px(c, 0, y, TS, 2, '#7d5b3e');
        px(c, 0, y + 14, TS, 2, '#473220');
        px(c, 10, y + 6, 18, 2, '#5c412b');
        px(c, 44, y + 9, 20, 2, '#78573b');
      }
      px(c, 24, 0, 2, 16, '#473220');
      px(c, 56, 16, 2, 16, '#473220');
      px(c, 16, 32, 2, 16, '#473220');
      px(c, 48, 48, 2, 16, '#473220');
      px(c, 30, 64, 2, 16, '#473220');
    }),
    floorTile: makeCanvas(TS, TS, (c) => {
      px(c, 0, 0, TS, TS, '#7a8790');
      px(c, 0, 0, 40, 40, '#8a98a3');
      px(c, 40, 40, 40, 40, '#8a98a3');
      px(c, 0, 39, TS, 2, '#59646d');
      px(c, 39, 0, 2, TS, '#59646d');
      px(c, 8, 12, 6, 3, '#68747d');
      px(c, 54, 58, 7, 3, '#68747d');
    }),
    floorPolice: makeCanvas(TS, TS, (c) => {
      px(c, 0, 0, TS, TS, '#3c4a5c');
      px(c, 0, 0, 40, 40, '#47576b');
      px(c, 40, 40, 40, 40, '#47576b');
      px(c, 0, 39, TS, 2, '#2b3545');
      px(c, 39, 0, 2, TS, '#2b3545');
    }),
    wallTimber: makeCanvas(TS, TS, (c) => {
      px(c, 0, 0, TS, TS, '#ab9d85');
      px(c, 0, 0, TS, 8, '#332216');
      px(c, 0, 8, TS, 4, '#877a65');
      // Heavy oak beams
      px(c, 0, 8, 9, 54, '#4a3220');
      px(c, 2, 8, 4, 54, '#61422b');
      px(c, TS - 9, 8, 9, 54, '#4a3220');
      px(c, TS - 7, 8, 4, 54, '#61422b');
      px(c, 0, 34, TS, 7, '#4a3220');
      px(c, 0, 36, TS, 2, '#61422b');
      // Weathering & plaster cracks
      px(c, 24, 18, 4, 9, '#877a65');
      px(c, 48, 46, 9, 3, '#7a6e5b');
      // Stone foundation
      px(c, 0, 62, TS, 18, '#4a4947');
      for (let x = 2; x < TS - 4; x += 26) {
        px(c, x, 64, 22, 11, '#63615e');
        px(c, x + 1, 64, 20, 2, '#787672');
      }
      px(c, 0, TS - 3, TS, 3, '#191817');
    }),
    wallWindow: makeCanvas(TS, TS, (c) => {
      px(c, 0, 0, TS, TS, '#ab9d85');
      px(c, 0, 0, TS, 8, '#332216');
      px(c, 0, 8, 7, 54, '#4a3220');
      px(c, TS - 7, 8, 7, 54, '#4a3220');
      px(c, 0, 62, TS, 18, '#4a4947');
      for (let x = 2; x < TS - 4; x += 26) px(c, x, 64, 22, 11, '#63615e');
      px(c, 0, TS - 3, TS, 3, '#191817');
      // Detailed dark broken window + wooden board nailed across!
      px(c, 16, 14, 48, 40, '#332216');
      px(c, 20, 18, 40, 32, '#1b2836');
      px(c, 22, 20, 16, 12, '#2d4359');
      px(c, 42, 34, 16, 14, '#111921');
      px(c, 38, 18, 4, 32, '#4a3220');
      px(c, 20, 32, 40, 4, '#4a3220');
      // Wooden board nailed diagonally/horizontally
      px(c, 14, 37, 52, 8, '#704e30');
      px(c, 14, 37, 52, 2, '#8a633e');
      px(c, 18, 40, 3, 3, '#1d2026');
      px(c, 58, 40, 3, 3, '#1d2026');
    }),
    wallBrick: makeCanvas(TS, TS, (c) => {
      px(c, 0, 0, TS, TS, '#452421');
      px(c, 0, 0, TS, 8, '#2b1614');
      for (let row = 0; row < 6; row++) {
        const y = 10 + row * 11;
        const off = (row % 2) * 11;
        for (let x = -10; x < TS; x += 22) {
          px(c, x + off + 2, y, 19, 9, row % 2 === 0 ? '#6b3933' : '#5c302b');
          px(c, x + off + 2, y, 19, 2, '#7d453e');
        }
      }
      px(c, 0, TS - 4, TS, 4, '#1c0e0c');
    }),
    wallStone: makeCanvas(TS, TS, (c) => {
      px(c, 0, 0, TS, TS, '#2c3747');
      px(c, 0, 0, TS, 8, '#1b232e');
      const blocks = [
        [2, 10, 36, 18], [41, 10, 37, 18],
        [2, 31, 24, 18], [29, 31, 49, 18],
        [2, 52, 42, 22], [47, 52, 31, 22]
      ];
      for (const [bx, by, bw, bh] of blocks) {
        px(c, bx, by, bw, bh, '#425166');
        px(c, bx + 2, by + 2, bw - 4, 3, '#576982');
      }
      px(c, 0, TS - 4, TS, 4, '#131921');
    }),
    // Pure-wood seamless solid block wall (80 x 80 — no bright top overhang, connects cleanly into a real house!)
    wallLog3D: makeCanvas(TS, TS, (c) => {
      // Solid dark-brown timber base
      px(c, 0, 0, TS, TS, '#2b1b0f');
      // 5 tightly-fitted horizontal dark oak planks spanning edge-to-edge
      for (let row = 0; row < 5; row++) {
        const ly = row * 16;
        px(c, 0, ly + 1, TS, 14, row % 2 === 0 ? '#57381f' : '#4f331c');
        px(c, 0, ly + 1, TS, 2, '#694426');     // subtle wood grain highlight
        px(c, 0, ly + 13, TS, 2, '#382313');    // deep plank seam
        // Subtle staggered vertical plank joints
        const jx = (row % 2 === 0) ? 26 : 52;
        px(c, jx, ly + 1, 2, 14, '#331f10');
        px(c, 8 + (row * 13) % 44, ly + 6, 14, 2, '#452b17');
      }
      // Crisp dark border frame on top & bottom edges for a clean solid block feel
      px(c, 0, 0, TS, 3, '#21140b');
      px(c, 0, TS - 3, TS, 3, '#1c1109');
      // Subtle iron corner rivets
      px(c, 3, 5, 3, 3, '#1c2029');
      px(c, TS - 6, 5, 3, 3, '#1c2029');
      px(c, 3, TS - 8, 3, 3, '#1c2029');
      px(c, TS - 6, TS - 8, 3, 3, '#1c2029');
    }),
    doorClosed: makeCanvas(TS, TS, (c) => {
      // Realistic full-size wooden house door (slightly taller visually than a 1.76m human!)
      px(c, 0, 0, TS, TS, '#2b1e15');
      px(c, 8, 2, TS - 16, TS - 6, '#4d3422');
      px(c, 12, 6, TS - 24, TS - 14, '#66452e');
      // Plank grain & seams
      for (let x = 22; x < TS - 16; x += 12) {
        px(c, x, 6, 2, TS - 14, '#422c1d');
      }
      // Heavy iron hinges & crossbars
      px(c, 12, 18, TS - 24, 5, '#242933');
      px(c, 12, 56, TS - 24, 5, '#242933');
      // Brass doorknob & lockplate
      px(c, TS - 24, 36, 6, 10, '#363c47');
      px(c, TS - 23, 39, 5, 5, '#bda044');
      // Stone doorstep
      px(c, 4, TS - 7, TS - 8, 7, '#676c75');
      px(c, 6, TS - 7, TS - 12, 2, '#838994');
    }),
    doorBarricade: makeCanvas(TS, TS, (c) => {
      px(c, 0, 0, TS, TS, '#2e1f15');
      px(c, 6, 4, TS - 12, TS - 8, '#4a3220');
      const planks = [[2, 10, TS - 4, 14], [2, 32, TS - 4, 14], [2, 54, TS - 4, 14]];
      for (const [bx, by, bw, bh] of planks) {
        px(c, bx, by, bw, bh, '#21150d');
        px(c, bx + 2, by + 2, bw - 4, bh - 4, '#966f40');
        px(c, bx + 2, by + 2, bw - 4, 3, '#b08754');
        px(c, bx + 9, by + 5, 4, 4, '#21252e');
        px(c, bx + bw - 13, by + 5, 4, 4, '#21252e');
      }
    }),
    fence: makeCanvas(TS, TS, (c) => {
      for (let x = 4; x < TS - 4; x += 14) {
        px(c, x + 2, 22, 6, 4, '#473122');
        px(c, x, 26, 10, 48, '#332218');
        px(c, x + 2, 26, 6, 44, '#6b4c36');
        px(c, x + 2, 26, 2, 42, '#825e45');
      }
      px(c, 0, 36, TS, 7, '#332218');
      px(c, 0, 38, TS, 3, '#614430');
      px(c, 0, 56, TS, 7, '#332218');
      px(c, 0, 58, TS, 3, '#614430');
    }),
    table: makeCanvas(TS, TS, (c) => {
      px(c, 8, 12, TS - 16, TS - 24, '#2b1b11');
      px(c, 10, 14, TS - 20, TS - 34, '#69472d');
      px(c, 12, 16, TS - 24, 5, '#825b3b');
      px(c, 10, TS - 24, TS - 20, 7, '#4f3520');
      px(c, 12, TS - 17, 8, 10, '#2b1b11');
      px(c, TS - 20, TS - 17, 8, 10, '#2b1b11');
    })
  };

  // =========================================================================
  // 2. MASSIVE 1:1 SCALE ENVIRONMENT PROPS (native pixel art — 1 px = 1 world u!)
  // =========================================================================

  // TOWERING FOREST TREES: 240 x 310 px (~6.2m tall = 3.5x a human's height!!)
  function makeMassiveTree(palette, seed) {
    const base = makeCanvas(240, 310, (c) => {
      // Heavy gnarled trunk & wide root flare
      px(c, 100, 175, 40, 108, palette.trunkDark);
      px(c, 106, 175, 28, 105, palette.trunkMid);
      px(c, 111, 180, 12, 95, palette.trunkLight);
      // Sweeping roots gripping the ground
      px(c, 82, 268, 28, 22, palette.trunkDark);
      px(c, 88, 268, 20, 16, palette.trunkMid);
      px(c, 130, 268, 28, 22, palette.trunkDark);
      px(c, 132, 268, 20, 16, palette.trunkMid);
      px(c, 102, 276, 36, 18, palette.trunkMid);
      // Deep vertical bark crevices
      for (let i = 0; i < 9; i++) {
        const bx = 104 + Math.floor(hash2d(i, seed, 5) * 30);
        const by = 185 + Math.floor(hash2d(i, seed, 9) * 75);
        px(c, bx, by, 3, 18, palette.trunkDark);
      }
      // Heavy lower boughs extending into canopy
      px(c, 74, 168, 36, 16, palette.trunkDark);
      px(c, 130, 166, 36, 16, palette.trunkDark);

      // Massive multi-tiered leafy canopy (~220px wide x 190px tall!)
      const blobs = [
        [68, 152, 54, 44], [172, 152, 54, 44], [120, 164, 68, 48],
        [56, 114, 52, 46], [184, 114, 52, 46], [120, 112, 74, 56],
        [82, 72, 54, 44], [158, 72, 54, 44], [120, 56, 62, 44]
      ];
      for (const [bx, by, rx, ry] of blobs) fillOval(c, bx, by + 10, rx, ry, palette.leafDeep);
      for (const [bx, by, rx, ry] of blobs) fillOval(c, bx, by, rx - 3, ry - 3, palette.leafDark);
      for (const [bx, by, rx, ry] of blobs) fillOval(c, bx, by - 9, rx - 8, ry - 8, palette.leafMid);

      const hiBlobs = [
        [92, 66, 34, 24], [148, 60, 36, 24], [64, 112, 30, 22],
        [174, 108, 30, 22], [120, 98, 42, 26], [120, 42, 34, 20]
      ];
      for (const [bx, by, rx, ry] of hiBlobs) fillOval(c, bx, by - 10, rx, ry, palette.leafLight);

      // Rich high-density pixel foliage clusters & leaf dither
      for (let i = 0; i < 650; i++) {
        const lx = 20 + Math.floor(hash2d(i, seed, 31) * 200);
        const ly = 16 + Math.floor(hash2d(i, seed, 37) * 176);
        const dx = (lx - 120) / 102;
        const dy = (ly - 108) / 90;
        if (dx * dx + dy * dy < 0.88) {
          const r = hash2d(i, seed, 41);
          if (ly < 95 && r > 0.52) px(c, lx, ly, 4, 4, palette.leafBright);
          else if (ly > 142 && r < 0.48) px(c, lx, ly, 5, 4, palette.leafDeep);
          else px(c, lx, ly, 4, 3, r > 0.5 ? palette.leafLight : palette.leafDark);
        }
      }
    });
    return addOutline(base, '#0b140d', 2);
  }

  // TOWERING PINE TREE: 184 x 340 px (~6.8m tall!)
  function makeMassivePine() {
    const base = makeCanvas(184, 340, (c) => {
      px(c, 78, 250, 28, 74, '#3b291d');
      px(c, 84, 250, 14, 72, '#543c2c');
      px(c, 70, 312, 44, 14, '#3b291d');
      const tiers = [
        [92, 266, 78, 60],
        [92, 214, 68, 56],
        [92, 164, 58, 54],
        [92, 118, 46, 50],
        [92, 74, 34, 46],
        [92, 38, 22, 34]
      ];
      for (const [cx, cy, w, h] of tiers) {
        for (let dy = 0; dy < h; dy++) {
          const halfW = Math.max(2, Math.round((dy / h) * w));
          // Jagged pine needle edges
          const jag = ((dy % 5 === 0) ? 4 : 0);
          px(c, cx - halfW - jag, cy - h + dy, (halfW + jag) * 2, 1, dy > h - 10 ? '#12291a' : '#1c3e26');
          if (dy < h - 8) px(c, cx - Math.round(halfW * 0.72), cy - h + dy, Math.round(halfW * 1.25), 1, '#2b5734');
          if (dy < h * 0.55) px(c, cx - Math.round(halfW * 0.35), cy - h + dy, Math.round(halfW * 0.65), 1, '#417344');
        }
      }
    });
    return addOutline(base, '#0b140d', 2);
  }

  // REALISTIC 1:1 SCALE CARS: 224 x 116 px (~4.5m long — properly towers in bulk over a 1.76m human!!)
  function makeRealisticCar(bodyColor, darkColor, hiColor, isPolice = false) {
    const base = makeCanvas(224, 116, (c) => {
      // Heavy rubber tires with alloy rims (4 tires visible in 3/4 view)
      const wheels = [[34, 86, 36, 22], [154, 86, 36, 22]];
      for (const [wx, wy, ww, wh] of wheels) {
        fillOval(c, wx + ww / 2, wy + wh / 2, ww / 2, wh / 2, '#14171c');
        fillOval(c, wx + ww / 2, wy + wh / 2, ww / 2 - 5, wh / 2 - 4, '#474f5c');
        fillOval(c, wx + ww / 2, wy + wh / 2, 5, 4, '#7d8899');
      }

      // Lower chassis skirt & metal bumpers
      px(c, 10, 62, 204, 34, darkColor);
      px(c, 8, 72, 16, 20, '#2a2f38'); // rear bumper
      px(c, 200, 72, 16, 20, '#2a2f38'); // front bumper
      px(c, 14, 46, 196, 42, bodyColor);

      // Hood & Trunk 3/4 top planes
      px(c, 16, 44, 38, 16, hiColor); // trunk top
      px(c, 152, 44, 56, 18, hiColor); // front hood top
      px(c, 156, 46, 46, 6, bodyColor); // hood crease

      // Cabin greenhouse (roof + pillars + front/rear windshields + side windows!)
      px(c, 48, 14, 108, 38, darkColor);
      px(c, 54, 16, 96, 20, isPolice ? '#d8dee8' : hiColor); // roof panel
      px(c, 58, 18, 88, 6, isPolice ? '#eef3fa' : hiColor);
      // Rear & front windshields
      px(c, 46, 20, 14, 28, '#2d4454');
      px(c, 146, 20, 18, 28, '#365266');
      px(c, 150, 22, 8, 14, '#567c96'); // glass reflection
      // Side doors windows (front + rear door glass with B-pillar!)
      px(c, 64, 34, 34, 20, '#253845');
      px(c, 104, 34, 36, 20, '#2b4252');
      px(c, 68, 36, 12, 8, '#46677d');
      px(c, 108, 36, 14, 8, '#4c7087');
      // Door seams & handles
      px(c, 62, 54, 2, 34, darkColor);
      px(c, 100, 34, 4, 54, darkColor);
      px(c, 142, 54, 2, 34, darkColor);
      px(c, 74, 62, 10, 4, '#22262e'); // rear door handle
      px(c, 114, 62, 10, 4, '#22262e'); // front door handle
      // Side mirror
      px(c, 140, 46, 10, 7, darkColor);

      if (isPolice) {
        // White police doors & red/blue lightbar on roof!
        px(c, 64, 56, 76, 30, '#cfd6e0');
        px(c, 86, 65, 32, 10, '#233554'); // POLICE badge bar
        px(c, 92, 8, 24, 10, '#1e242e');
        px(c, 94, 9, 9, 8, '#d92b2b');
        px(c, 105, 9, 9, 8, '#266cd9');
      } else {
        // Gritty apocalypse rust & scratches
        px(c, 28, 74, 14, 6, '#573623');
        px(c, 168, 66, 16, 7, '#573623');
        px(c, 118, 78, 12, 4, '#4a2e1e');
      }

      // Metallic clearcoat specular reflections across hood, roof & glass
      px(c, 158, 46, 40, 2, '#d6dce6'); // crisp metallic hood glint
      px(c, 60, 17, 74, 2, isPolice ? '#ffffff' : '#d6dce6'); // roof highlight
      // Diagonal cracked windshield glare lines
      for (let i = 0; i < 14; i++) {
        px(c, 148 + Math.floor(i * 0.7), 22 + i, 2, 2, '#8ab4cf');
        px(c, 68 + Math.floor(i * 0.7), 35 + i, 2, 1, '#6f96b0');
        px(c, 108 + Math.floor(i * 0.7), 35 + i, 2, 1, '#78a0ba');
      }
      // Headlights, front grille & taillights
      px(c, 206, 56, 8, 14, '#cfc074');
      px(c, 208, 58, 4, 8, '#fff7cc');
      px(c, 206, 72, 6, 10, '#16191f');
      px(c, 10, 56, 6, 14, '#9e2323');
      px(c, 10, 58, 3, 6, '#e04141');

      // Wheel arches over tires
      px(c, 30, 82, 44, 6, '#1c2029');
      px(c, 150, 82, 44, 6, '#1c2029');
    });
    return addOutline(base, '#0c0e12', 2);
  }

  function makeBush(hasBerries) {
    // 76 x 66 px (~1.3m chest-high dense bush)
    const base = makeCanvas(76, 66, (c) => {
      fillOval(c, 38, 40, 32, 20, '#142e1d');
      fillOval(c, 24, 34, 18, 15, '#1e4229');
      fillOval(c, 52, 34, 18, 15, '#1e4229');
      fillOval(c, 38, 28, 24, 17, '#2b5933');
      fillOval(c, 28, 22, 14, 10, '#3d7040');
      fillOval(c, 48, 24, 13, 9, '#3d7040');
      px(c, 24, 16, 8, 4, '#51874f');
      px(c, 44, 19, 7, 4, '#51874f');
      if (hasBerries) {
        for (const [fx, fy] of [[20, 32], [36, 24], [52, 34], [30, 40], [46, 28]]) {
          px(c, fx, fy, 4, 4, '#8c2626');
          px(c, fx, fy, 2, 2, '#b83939');
        }
      }
    });
    return addOutline(base, '#0c140e', 2);
  }

  function makeStump() {
    const base = makeCanvas(56, 46, (c) => {
      px(c, 15, 16, 26, 22, '#4a3527');
      px(c, 19, 16, 18, 20, '#634835');
      px(c, 8, 32, 12, 8, '#4a3527');
      px(c, 36, 32, 12, 8, '#4a3527');
      fillOval(c, 28, 16, 14, 7, '#997a56');
      fillOval(c, 28, 16, 9, 4, '#7d6143');
      fillOval(c, 28, 16, 4, 2, '#57412b');
    });
    return addOutline(base, '#140f0b', 2);
  }

  function makeLogPile() {
    // 104 x 64 px (~2m stacked firewood logs)
    const base = makeCanvas(104, 64, (c) => {
      const logs = [[10, 36], [34, 38], [22, 22], [44, 24], [32, 10]];
      for (const [lx, ly] of logs) {
        px(c, lx, ly, 44, 18, '#634e3a');
        px(c, lx + 2, ly + 2, 40, 6, '#80674f');
        px(c, lx + 2, ly + 12, 40, 4, '#453628');
        fillOval(c, lx + 42, ly + 9, 8, 8, '#b39a78');
        fillOval(c, lx + 42, ly + 9, 5, 5, '#8c7659');
        px(c, lx + 41, ly + 8, 2, 2, '#5c4b37');
      }
    });
    return addOutline(base, '#17110d', 2);
  }

  function makeWorkbench() {
    // 112 x 68 px (~2.2m wide outdoor survival workbench)
    const base = makeCanvas(112, 68, (c) => {
      px(c, 12, 34, 10, 28, '#3b281a');
      px(c, 90, 34, 10, 28, '#3b281a');
      px(c, 16, 46, 80, 6, '#4d3523');
      px(c, 6, 18, 100, 20, '#66472e');
      px(c, 8, 20, 96, 6, '#7d593b');
      px(c, 8, 28, 96, 2, '#4a3220');
      // Tools: handsaw, hammer, wrench, ammo scraps
      px(c, 22, 12, 24, 8, '#7a8491');
      px(c, 18, 14, 8, 6, '#59351d');
      px(c, 58, 16, 18, 6, '#949eab');
      px(c, 72, 20, 14, 4, '#663e23');
      px(c, 84, 12, 12, 8, '#3c4d32'); // small metal tin
    });
    return addOutline(base, '#120d09', 2);
  }

  function makeRockMine() {
    // 176 x 148 px (~3.5m craggy rock bunker/mine entrance — towering over player!)
    const base = makeCanvas(176, 148, (c) => {
      fillOval(c, 88, 82, 76, 56, '#3e444d');
      fillOval(c, 64, 58, 44, 34, '#545c69');
      fillOval(c, 114, 64, 42, 32, '#4b535e');
      fillOval(c, 88, 46, 38, 26, '#67707d');
      fillOval(c, 62, 44, 20, 12, '#7b8594');
      // Heavy timber-framed dark bunker/mine tunnel entrance (~96px tall!)
      px(c, 60, 62, 56, 76, '#141318');
      px(c, 52, 56, 12, 82, '#57361f');
      px(c, 112, 56, 12, 82, '#57361f');
      px(c, 48, 48, 80, 12, '#6b4327');
      px(c, 56, 38, 64, 12, '#572620');
      // Rubble & rails inside entrance
      px(c, 72, 120, 12, 8, '#6a7482');
      px(c, 92, 124, 14, 8, '#555e6b');
    });
    return addOutline(base, '#101318', 2);
  }

  function makeGroundDetail(variant) {
    return makeCanvas(36, 36, (c) => {
      if (variant === 0) {
        px(c, 8, 18, 7, 5, '#5e5b56');
        px(c, 9, 18, 4, 2, '#7a766f');
        px(c, 22, 24, 6, 4, '#524f4a');
        px(c, 17, 11, 4, 4, '#734d27');
      } else if (variant === 1) {
        px(c, 12, 16, 2, 10, '#294a26');
        px(c, 10, 13, 6, 4, '#9e8c4c');
        px(c, 23, 20, 2, 8, '#294a26');
        px(c, 21, 17, 6, 4, '#827961');
      } else {
        px(c, 11, 20, 4, 6, '#bfb39b');
        px(c, 9, 16, 8, 4, '#853228');
        px(c, 23, 24, 4, 6, '#bfb39b');
        px(c, 21, 20, 8, 4, '#75472a');
      }
    });
  }

  function makeCrate() {
    // 56 x 58 px (~1.1m wooden military supply crate)
    const base = makeCanvas(56, 58, (c) => {
      px(c, 4, 6, 48, 46, '#4a311b');
      px(c, 8, 10, 40, 38, '#7a552f');
      px(c, 10, 12, 36, 5, '#91683c');
      px(c, 8, 22, 40, 2, '#52361d');
      px(c, 8, 36, 40, 2, '#52361d');
      // Outer frame & diagonal crossbrace
      px(c, 6, 8, 44, 6, '#614123');
      px(c, 6, 44, 44, 6, '#52361d');
      px(c, 6, 8, 6, 42, '#614123');
      px(c, 44, 8, 6, 42, '#614123');
      for (let i = 0; i < 28; i++) px(c, 13 + i, 14 + i, 6, 4, '#694625');
      // Metal corner brackets & rivets
      for (const [bx, by] of [[7, 9], [45, 9], [7, 45], [45, 45]]) {
        px(c, bx, by, 4, 4, '#2a303b');
        px(c, bx + 1, by + 1, 2, 2, '#525c6e');
      }
    });
    return addOutline(base, '#120d09', 2);
  }

  function makeBarrel() {
    // 38 x 54 px (~0.95m tall realistic red 200L fuel drum — waist-high on player!)
    const base = makeCanvas(38, 54, (c) => {
      fillOval(c, 19, 44, 14, 6, '#661711');
      px(c, 5, 11, 28, 34, '#99241c');
      px(c, 8, 11, 9, 34, '#b83227');
      px(c, 10, 11, 3, 32, '#d45246');
      px(c, 26, 11, 7, 34, '#731912');
      // Ribs & yellow hazard band
      px(c, 5, 22, 28, 9, '#c49e35');
      px(c, 8, 24, 8, 5, '#deba52');
      px(c, 5, 19, 28, 2, '#57130d');
      px(c, 5, 34, 28, 2, '#57130d');
      fillOval(c, 19, 11, 14, 6, '#444b57');
      fillOval(c, 19, 11, 11, 4, '#687182');
      px(c, 23, 9, 4, 3, '#20242c');
    });
    return addOutline(base, '#0e1015', 2);
  }

  const PROPS = {
    treeOak: makeMassiveTree({
      trunkDark: '#382a20', trunkMid: '#544134', trunkLight: '#6e5747',
      leafDeep: '#112917', leafDark: '#1b4022', leafMid: '#2c5e2f', leafLight: '#447a38', leafBright: '#609446'
    }, 0),
    treeBirch: makeMassiveTree({
      trunkDark: '#473f36', trunkMid: '#695f55', trunkLight: '#877d72',
      leafDeep: '#17331c', leafDark: '#264a25', leafMid: '#3b6630', leafLight: '#54803a', leafBright: '#709948'
    }, 1),
    treeAutumn: makeMassiveTree({
      trunkDark: '#382419', trunkMid: '#523828', trunkLight: '#694935',
      leafDeep: '#3d2010', leafDark: '#633516', leafMid: '#874d1d', leafLight: '#ab6927', leafBright: '#c48333'
    }, 2),
    treePine: makeMassivePine(),
    bush: makeBush(false),
    bushFlower: makeBush(true),
    stump: makeStump(),
    logPile: makeLogPile(),
    workbench: makeWorkbench(),
    rockMine: makeRockMine(),
    flowers: [makeGroundDetail(0), makeGroundDetail(1), makeGroundDetail(2)],
    crate: makeCrate(),
    barrel: makeBarrel(),
    cars: [
      makeRealisticCar('#782929', '#4d1818', '#963838', false),
      makeRealisticCar('#232b38', '#151a24', '#374357', true),
      makeRealisticCar('#55593b', '#383b26', '#6e734e', false)
    ]
  };

  function fromGrid(grid, palette) {
    const h = grid.length;
    const w = grid[0].length;
    return makeCanvas(w, h, (c) => {
      for (let y = 0; y < h; y++) {
        const row = grid[y];
        for (let x = 0; x < w; x++) {
          const ch = row[x];
          if (ch !== '.' && palette[ch]) {
            c.fillStyle = palette[ch];
            c.fillRect(x, y, 1, 1);
          }
        }
      }
    });
  }

  // =========================================================================
  // 3. HAND-CRAFTED PIXEL-ART SURVIVOR + VEST & HELMET (24x32 crisp pixel art!)
  //    Inspired by modern indie pixel art (dynamic bent-leg stance, sculpted
  //    face/jaw/ear/eyebrows, camo survival gear, rich pixel-by-pixel shading!)
  // =========================================================================
  // 10 DISTINCT HAND-CRAFTED SURVIVOR SKINS (each with unique palette + smooth walk cycle!)
  const SKIN_DEFS = [
    {
      id: 'soldier',
      name: 'Vojnik',
      pal: {
        h: '#2a1d15', H: '#473224', l: '#634734',
        r: '#7d2622', R: '#a63630',
        s: '#e8bc99', S: '#d4a17d', d: '#b07e5d',
        b: '#5c4132', B: '#3d2a20', e: '#161a24', w: '#eef2f7',
        j: '#3d4f34', J: '#536947', k: '#293624', c: '#4a4332',
        u: '#242b33', p: '#2f3924', P: '#485738', g: '#c7a446',
        t: '#262d38', T: '#384354', n: '#4d5b70',
        o: '#1b1d24', O: '#36322f', m: '#15181f'
      }
    },
    {
      id: 'swat',
      name: 'SWAT',
      pal: {
        h: '#151a24', H: '#222b3b', l: '#37455e',
        r: '#1e3c6e', R: '#3362b0',
        s: '#e3b896', S: '#cfa07c', d: '#a87a59',
        b: '#2b2522', B: '#1a1715', e: '#11141c', w: '#eef2f7',
        j: '#1f2838', J: '#2e3c54', k: '#141a24', c: '#263247',
        u: '#141820', p: '#181e29', P: '#283245', g: '#98a6bf',
        t: '#181e29', T: '#252e40', n: '#384661',
        o: '#12151c', O: '#252a36', m: '#0c0e14'
      }
    },
    {
      id: 'arctic',
      name: 'Polarni',
      pal: {
        h: '#3d332a', H: '#615244', l: '#877564',
        r: '#2e6f8c', R: '#4da3c7',
        s: '#f0cbb0', S: '#ddb092', d: '#b88a6e',
        b: '#5c4b3d', B: '#3d3128', e: '#161a24', w: '#ffffff',
        j: '#c4d1de', J: '#e1ebf5', k: '#8b9cad', c: '#a4b7c9',
        u: '#3a4b5c', p: '#4a6075', P: '#6d8aa6', g: '#4fa3cc',
        t: '#3b4a59', T: '#51667a', n: '#6f879e',
        o: '#222830', O: '#424c59', m: '#171b21'
      }
    },
    {
      id: 'desert',
      name: 'Pustinjak',
      pal: {
        h: '#362718', H: '#543e27', l: '#75583a',
        r: '#9e6c2c', R: '#c98e40',
        s: '#deb087', S: '#c7966d', d: '#9e704c',
        b: '#473321', B: '#2e2014', e: '#171412', w: '#f5efe6',
        j: '#9c865e', J: '#baa377', k: '#6e5c3e', c: '#826b46',
        u: '#473a28', p: '#5c4a30', P: '#7d6644', g: '#d9b54a',
        t: '#594832', T: '#756044', n: '#947b59',
        o: '#33271a', O: '#52402b', m: '#211911'
      }
    },
    {
      id: 'crimson',
      name: 'Plaćenik',
      pal: {
        h: '#1a1518', H: '#2e252a', l: '#4a3d44',
        r: '#8f1d24', R: '#c92a34',
        s: '#e8bc99', S: '#d4a17d', d: '#b07e5d',
        b: '#3b2c26', B: '#241a16', e: '#16141a', w: '#eef2f7',
        j: '#782226', J: '#9e2e34', k: '#4d1417', c: '#5c1b20',
        u: '#1c1c24', p: '#292429', P: '#423a42', g: '#d9a841',
        t: '#1f222b', T: '#303542', n: '#454c5e',
        o: '#17161a', O: '#302b2e', m: '#0f0e12'
      }
    },
    {
      id: 'shadow',
      name: 'Sjena',
      pal: {
        h: '#12151c', H: '#1e2430', l: '#313a4d',
        r: '#197a82', R: '#2ec4cf',
        s: '#d9b398', S: '#c2987c', d: '#9c745a',
        b: '#262b36', B: '#161921', e: '#10141c', w: '#a3f7ff',
        j: '#1c2029', J: '#2c3240', k: '#11141a', c: '#222a38',
        u: '#10131a', p: '#161b24', P: '#242d3b', g: '#2ec4cf',
        t: '#151821', T: '#222736', n: '#333b4f',
        o: '#0e1017', O: '#212633', m: '#090b10'
      }
    },
    {
      id: 'medic',
      name: 'Bolničar',
      pal: {
        h: '#4a3520', H: '#6e5132', l: '#947049',
        r: '#b82525', R: '#e33b3b',
        s: '#f0c7a8', S: '#d9ab8b', d: '#b58667',
        b: '#694e34', B: '#473422', e: '#161a24', w: '#ffffff',
        j: '#d4dce6', J: '#edf2f7', k: '#9aa8b8', c: '#b82e2e',
        u: '#244d5c', p: '#8c2323', P: '#bd3333', g: '#e8edf5',
        t: '#243c4a', T: '#335569', n: '#48728a',
        o: '#1c2229', O: '#36414d', m: '#13171c'
      }
    },
    {
      id: 'firefighter',
      name: 'Vatrogasac',
      pal: {
        h: '#2b1f18', H: '#473328', l: '#664a3b',
        r: '#c2361b', R: '#e85031',
        s: '#e3b694', S: '#cc9b78', d: '#a67656',
        b: '#4a3527', B: '#2e2017', e: '#17161a', w: '#f5f2eb',
        j: '#2d313b', J: '#424857', k: '#1c1f26', c: '#d9b532',
        u: '#7d2219', p: '#3d3326', P: '#5c4d38', g: '#f2cf44',
        t: '#242730', T: '#363b47', n: '#d9b532',
        o: '#16171c', O: '#2f323b', m: '#0e0f14'
      }
    },
    {
      id: 'veteran',
      name: 'Veteran',
      pal: {
        h: '#595f6b', H: '#828a99', l: '#aeb7c7',
        r: '#a67c22', R: '#deb041',
        s: '#e0b392', S: '#c79775', d: '#a17354',
        b: '#6e7582', B: '#4a5059', e: '#161a24', w: '#ffffff',
        j: '#262320', J: '#3d3731', k: '#171513', c: '#9e7724',
        u: '#1f1c18', p: '#3b301f', P: '#5c4a2e', g: '#f0c551',
        t: '#242220', T: '#383430', n: '#544e47',
        o: '#171513', O: '#332e29', m: '#0f0d0c'
      }
    },
    {
      id: 'hazmat',
      name: 'Hazmat',
      pal: {
        h: '#2d331c', H: '#444d2b', l: '#62703e',
        r: '#3d6e26', R: '#60a83b',
        s: '#e6bc9c', S: '#cfa180', d: '#ab7e5e',
        b: '#3b4228', B: '#252919', e: '#141a14', w: '#d9ff70',
        j: '#b59d28', J: '#d9be3b', k: '#7d6b18', c: '#4c5e28',
        u: '#242b1c', p: '#3d4a26', P: '#586b37', g: '#8fe64c',
        t: '#6e6019', T: '#948124', n: '#bda633',
        o: '#1d2117', O: '#363d2b', m: '#12140e'
      }
    }
  ];

  function makePlayerFrame(frameIdx, palette) {
    // Smooth, natural 4-frame walk cycle (grounded stride, no awkward wide leg splits!)
    const bob = frameIdx === 1 || frameIdx === 3;
    const topPad = bob ? ['........................'] : [];
    const headTorso = [
      '........hHHHlHh.........',
      '.......hHHlHHlHh........',
      '......hHrrrrrrrHh.......',
      '......hHRRRRRRRHh.......',
      '......hhssssssssd.......',
      '......dSseSseSSSd.......',
      '.....dSSseSseSSSd.......',
      '.....dSSssssssSSd.......',
      '......dSbBBBBbbSd.......',
      '.......dBbbwwbbB........',
      '........dBBBBBd.........',
      '........ddddd...........',
      '.....pP.uukkkku.........',
      '....pPPpkJjjcjjk........',
      '....pPgpkjJJjjck........',
      '....pPPpkjcjJjjk........',
      '....pPPpkJjjcJjk........',
      '....ppPpkjJjjcjk........',
      '.....pp.kmmggmmk........',
      '........tTTttTTt........'
    ];

    const legsByFrame = [
      // Frame 0: Clean upright standing stance
      [
        '........tTTttTTt........',
        '........tTnttTnt........',
        '........tTTttTTt........',
        '........tTt..tTt........',
        '........tTt..tTt........',
        '........oOo..oOo........',
        '.......mOOo..oOOm.......',
        '.......mmmm..mmmm.......'
      ],
      // Frame 1: Natural left step forward, right foot slightly back
      [
        '........tTTttTTt........',
        '.......tTnt..tTnt.......',
        '.......tTTt..tTTt.......',
        '.......tTt....tTt.......',
        '.......oOo....tTt.......',
        '......mOOo....oOo.......',
        '......mmmm....oOOm......',
        '..............mmmm......'
      ],
      // Frame 2: Passing stride (feet neatly aligned)
      [
        '........tTTttTTt........',
        '........tTnttTnt........',
        '........tTTttTTt........',
        '........tTTttTTt........',
        '........tTt..tTt........',
        '........oOo..oOo........',
        '.......mOOo..oOOm.......',
        '.......mmmm..mmmm.......'
      ],
      // Frame 3: Natural right step forward, left foot slightly back
      [
        '........tTTttTTt........',
        '.......tTnt..tTnt.......',
        '.......tTTt..tTTt.......',
        '.......tTt....tTt.......',
        '.......tTt....oOo.......',
        '.......oOo....oOOm......',
        '......mOOo....mmmm......',
        '......mmmm..............'
      ]
    ];

    const raw = [...topPad, ...headTorso, ...legsByFrame[frameIdx]];
    while (raw.length < 32) raw.push('........................');
    return fromGrid(raw.slice(0, 32), palette);
  }

  // EQUIPPED BALLISTIC KEVLAR VEST OVERLAY (exact 24x32 alignment!)
  function makeVestOverlay(bob) {
    const VEST_PAL = {
      v: '#1a2029', // vest dark border/straps
      V: '#2c3647', // vest body
      p: '#415069', // ceramic armor plate
      P: '#5a6e8f', // plate top highlight
      m: '#202733', // MOLLE pouch dark
      c: '#8a9bb5'  // pouch clip
    };
    const topPad = bob ? ['........................'] : [];
    const rows = [
      '........................',
      '........................',
      '........................',
      '........................',
      '........................',
      '........................',
      '........................',
      '........................',
      '........................',
      '........................',
      '........................',
      '........................',
      '........vv....vv........',
      '........vVVVVVVv........',
      '.......vVpPPPPpVv.......',
      '.......vVppppppVv.......',
      '.......vVmmVVmmVv.......',
      '.......vVcmVVmcVv.......',
      '.......vVVVVVVVVv.......'
    ];
    const grid = [...topPad, ...rows];
    while (grid.length < 32) grid.push('........................');
    return fromGrid(grid.slice(0, 32), VEST_PAL);
  }

  // EQUIPPED CAMO MILITARY TACTICAL HELMET + GOGGLES (inspired by soldier #5 in reference!)
  function makeHelmetOverlay(bob) {
    const HELM_PAL = {
      d: '#1e291d', // helmet dark olive
      m: '#334530', // helmet mid olive
      l: '#4c6646', // helmet camo light
      b: '#473e2d', // camo brown patch
      s: '#171c22', // goggle strap / rim
      g: '#385c75', // goggle lens
      G: '#78b4d6'  // goggle lens glint
    };
    const topPad = bob ? ['........................'] : [];
    const rows = [
      '.......dmmllmmbd........',
      '......dmlmmmmllmd.......',
      '......dmbmmllmbmd.......',
      '......dsGgsdsGgsd.......',
      '......dsggsdsggsd.......',
      '......dd.......dd.......',
      '......d.................',
      '......d.................',
      '.......s.......s........',
      '........s.....s.........'
    ];
    const grid = [...topPad, ...rows];
    while (grid.length < 32) grid.push('........................');
    return fromGrid(grid.slice(0, 32), HELM_PAL);
  }

  // =========================================================================
  // 4. MATCHING-DENSITY PIXEL ARMS + HANDS GRIPPING EACH WEAPON (scaled 3x!)
  // =========================================================================
  function makeWeaponWithHands(id) {
    const HAND_PAL = {
      o: '#12151c', // subtle crisp dark edge
      j: '#3d4f34', // camo olive sleeve
      J: '#536947', // sleeve highlight
      k: '#293624', // sleeve shadow
      g: '#24211f', // tactical fingerless glove
      s: '#d4a17d', // skin fingers
      S: '#e8bc99', // skin highlight
      w: '#7a522e', // wood dark
      W: '#a67443', // wood light
      t: '#22262e', // dark grip tape / metal dark
      m: '#495261', // gunmetal mid
      M: '#7d8a9e', // gunmetal highlight
      n: '#2b313d', // gunmetal shadow
      r: '#8f9aa8'  // spikes / sight
    };

    if (id === 'axe' || id === 'bat') {
      const spr = fromGrid([
        '..................MMM...',
        '.................MMrMM..',
        '................MMmMMM..',
        '....JJJggttWWWWWWmnn....',
        '...kjjjgsggwwwwwwwww....',
        '...kkkkggggt............',
        '........................',
        '........................'
      ], HAND_PAL);
      return { spr, ax: 4, ay: 4, muzzleDist: 62, scale: 3 };
    }

    if (id === 'pistol') {
      const spr = fromGrid([
        '........................',
        '.........MMMMMMMMMMo....',
        '.........mmmmmmmmmmn....',
        '..JJJJgggnnn............',
        '.kjjjjgsggn.............',
        '.kkkkkgggg..............',
        '........................'
      ], HAND_PAL);
      return { spr, ax: 3, ay: 4, muzzleDist: 52, scale: 3 };
    }

    if (id === 'shotgun') {
      const spr = fromGrid([
        '..........................',
        '..........MMMMMMMMMMMMMMn.',
        '....WWWWW.mmmmmmmmmmmmmmn.',
        '..JJwwwwwgnnnWWWWWnnnn....',
        '.kjjjkkgsggkjjgsgg........',
        '.kkkkkkkggkkkkkgg.........',
        '..........................'
      ], HAND_PAL);
      return { spr, ax: 3, ay: 4, muzzleDist: 70, scale: 3 };
    }

    if (id === 'smg') {
      const spr = fromGrid([
        '......................',
        '.......MMMMMMMMn......',
        '.......mmmmmmmmnnnn...',
        '..JJJJgnnnnnnnnn......',
        '.kjjjgsggkgggsg.......',
        '.kkkkkgg..nn.gg.......',
        '..........nn..........',
        '..........tt..........'
      ], HAND_PAL);
      return { spr, ax: 3, ay: 4, muzzleDist: 56, scale: 3 };
    }

    // AK-47 Assault Rifle
    const spr = fromGrid([
      '............................',
      '.........................r..',
      '.........MMMMMMMMWWWWWnnnnn.',
      '...WWWWW.mmmmmmmmwwwww......',
      '..Jwwwwwgnnnnnnnn...........',
      '.kjjjjgsggkjjjgsgg..........',
      '.kkkkkkgg..nn.kgg...........',
      '...........nn...............',
      '............tt..............'
    ], HAND_PAL);
    return { spr, ax: 3, ay: 4, muzzleDist: 76, scale: 3 };
  }

  // =========================================================================
  // 5. HAND-CRAFTED PIXEL-ART ZOMBIES (matching top-left #1 reference style!)
  // =========================================================================
  function makeWalkerFrame(frameIdx) {
    const PAL = {
      h: '#141714', // matted dark corpse hair
      H: '#242923', // hair mid
      g: '#526348', // gaunt pale corpse green-grey skin
      G: '#6d8061', // hollow cheekbone highlight
      d: '#2c3627', // deep rotten shadow
      e: '#080908', // pitch-black hollow eye socket
      r: '#ff1e1e', // piercing glowing blood-red eyes / fresh blood
      R: '#5e0c0c', // dark coagulated gore
      w: '#ebe4c5', // exposed jagged teeth / jawbone
      c: '#2e221e', // blood-soaked tattered jacket
      C: '#42302a', // jacket highlight
      k: '#171110', // jacket shadow
      t: '#1a1e26', // torn dark pants
      T: '#292f3b',
      o: '#0e1014',
      O: '#1e2129'
    };
    const topPad = frameIdx === 1 ? ['........................'] : [];
    const body = [
      '.......hHHHhh...........',
      '......hHhhhHHh..........',
      '......dGGGGGGd..........',
      '......dGddddGd..........',
      '.....dGgeGgeGGd.........',
      '.....dGgrGgrGGd.........',
      '......dGggggGd..........',
      '.......dgwRwg...........',
      '.......dRRRRd...........',
      '........dddd............',
      '......kkCCCCkk..........',
      '.....dgkCcRRckggg.......',
      '....dgdkCRrRckGGGGrr....',
      '....dgdkcRRcckddddrr....',
      '....dgdkCccCck..........',
      '.....d.kccccck..........',
      '.......ktttttk..........',
      '.......tTTtTTt..........'
    ];
    const legs = frameIdx === 0 ? [
      '......tTTt.tTTt.........',
      '......tTgt..tTTt........',
      '.....tTTt...tTtt........',
      '.....tTt.....tTt........',
      '.....oOo.....oOo........',
      '....oOOo....oOOo........',
      '....oooo....oooo........'
    ] : [
      '.......tTTttTTt.........',
      '.......tTgttTTt.........',
      '......tTTt..tTTt........',
      '......tTt....tTt........',
      '......oOo....oOo........',
      '.....oOOo...oOOo........',
      '.....oooo...oooo........'
    ];
    const grid = [...topPad, ...body, ...legs];
    while (grid.length < 32) grid.push('........................');
    return fromGrid(grid.slice(0, 32), PAL);
  }

  function makeRunnerFrame(frameIdx) {
    const PAL = {
      h: '#120c0c',
      g: '#616e57',
      G: '#7d8c70',
      d: '#384232',
      e: '#080505',
      r: '#ff1a1a', // blazing feral crimson eyes
      R: '#690b0b', // heavy blood splatter
      c: '#421010', // drenched bloody dark crimson rags
      C: '#631818',
      k: '#210707',
      t: '#14171c',
      T: '#232833',
      o: '#0b0c10'
    };
    const body = [
      '........hhhhhh..........',
      '.......hhGGGGhh.........',
      '.......dGGggGGd.........',
      '.......dgeGgeGd.........',
      '.......dgrGgrGd.........',
      '........dgRRgd..........',
      '.........dddd...........',
      '.......kkCCCCkk.........',
      '......dgkCRrCckgggg.....',
      '.....dgdkCccCckGGGGrr...',
      '.....dgdkcRRcckddddrr...',
      '........kccccck.........',
      '........tTTtTTt.........'
    ];
    const legs = frameIdx === 0 ? [
      '......tTTt...tTTt.......',
      '.....tTTt.....tTTt......',
      '....tTt........tTTt.....',
      '....oo..........ooo.....',
      '...ooo..........ooo.....'
    ] : [
      '........tTTtTTt.........',
      '.......tTTttTTt.........',
      '.......tTt..tTt.........',
      '......ooo....ooo........',
      '......ooo....ooo........'
    ];
    const grid = ['........................', '........................', ...body, ...legs];
    while (grid.length < 30) grid.push('........................');
    return fromGrid(grid.slice(0, 30), PAL);
  }

  function makeBruteFrame(frameIdx) {
    const PAL = {
      d: '#282230',
      p: '#473d54', // monstrous bruised scarred flesh
      P: '#615570',
      e: '#09060d',
      r: '#ff1428', // terrifying glowing red eyes
      R: '#660b0b', // gore
      a: '#12161f', // shattered SWAT armor dark
      A: '#262d3b', // SWAT armor plate
      m: '#5a667a', // steel straps
      t: '#14161c',
      T: '#222630',
      o: '#0a0b0f'
    };
    const topPad = frameIdx === 1 ? ['..............................'] : [];
    const body = [
      '..........dddddddddd..........',
      '.........dPPPPPPPPPPd.........',
      '........dPPppppppppPPd........',
      '........dppeeppppeeppd........',
      '........dpprrpppprrppd........',
      '.........dpppRRRRpppd.........',
      '..........dddddddddd..........',
      '.....ddd..aaaaaaaaaa..ddd.....',
      '....dPPpd.aAAmmmmAAa.dpPPd....',
      '...dPPppdaAAAmRRmAAAadppPPd...',
      '...dPpppdaAAAmRRmAAAadpppPd...',
      '...dPppddaAAAmmmmAAAaddppPd...',
      '...dpppddaAAAAAAAAAAaddpppd...',
      '...dpppd.aaaaaaaaaaaa.dpppd...',
      '...dRRpd..tttttttttt..dpRRd...',
      '...dddd...tTTTttTTTt...dddd...'
    ];
    const legs = frameIdx === 0 ? [
      '.........tTTTt..tTTTt.........',
      '........tTTtt....ttTTt........',
      '........tTTTt....tTTTt........',
      '........tTTt......tTTt........',
      '.......oooo........oooo.......',
      '......ooooo........ooooo......'
    ] : [
      '.........tTTTt..tTTTt.........',
      '.........tTTt....tTTt.........',
      '........tTTTt....tTTTt........',
      '........tTTt......tTTt........',
      '........oooo......oooo........',
      '.......ooooo......ooooo.......'
    ];
    const grid = [...topPad, ...body, ...legs];
    while (grid.length < 38) grid.push('..............................');
    return fromGrid(grid.slice(0, 38), PAL);
  }

  function makeSpitterFrame(frameIdx) {
    const PAL = {
      d: '#40471f', // torn hazmat dark
      y: '#65702f', // hazmat olive-yellow
      Y: '#828f3d', // hazmat highlight
      v: '#161f18', // gas mask visor
      g: '#52b835', // toxic sac
      G: frameIdx === 1 ? '#ccf74a' : '#85e046', // pulsing neon bile
      t: '#262e1e',
      T: '#38452c',
      o: '#151a12'
    };
    const topPad = frameIdx === 1 ? ['........................'] : [];
    const body = [
      '........dddddd..........',
      '.......dYYYYYYd.........',
      '......dYyyyyyyYd........',
      '......dyvvvvvvyd........',
      '......dyvGvvGvyd........',
      '......dyvvvvvvyd........',
      '.......dyyGGyyd.........',
      '........ddGGdd..........',
      '......ddYYYYYYdd........',
      '.....dyydyggyyydyd......',
      '....dyydygGGgyyydyd.....',
      '....dyydyyggyyggdyd.....',
      '....dyydyyyyygGGdyd.....',
      '.....dd.dyyyyyggdd......',
      '........dttttttd........',
      '........tTTttTTt........'
    ];
    const legs = frameIdx === 0 ? [
      '.......tTTt..tTTt.......',
      '......tTTt....tTTt......',
      '......tTt......tTt......',
      '......ooo......ooo......',
      '.....oooo......oooo.....'
    ] : [
      '........tTTttTTt........',
      '.......tTTt..tTTt.......',
      '.......tTt....tTt.......',
      '.......ooo....ooo.......',
      '......oooo....oooo......'
    ];
    const grid = [...topPad, ...body, ...legs];
    while (grid.length < 32) grid.push('........................');
    return fromGrid(grid.slice(0, 32), PAL);
  }

  const PLAYER_SKINS = SKIN_DEFS.map((s) => ({
    id: s.id,
    name: s.name,
    frames: [
      makePlayerFrame(0, s.pal),
      makePlayerFrame(1, s.pal),
      makePlayerFrame(2, s.pal),
      makePlayerFrame(3, s.pal)
    ]
  }));
  const PLAYER_FRAMES = PLAYER_SKINS[0].frames;
  const PLAYER_VEST_FRAMES = [makeVestOverlay(false), makeVestOverlay(true), makeVestOverlay(false), makeVestOverlay(true)];
  const PLAYER_HELMET_FRAMES = [makeHelmetOverlay(false), makeHelmetOverlay(true), makeHelmetOverlay(false), makeHelmetOverlay(true)];

  const WEAPON_HOLD = {
    axe: makeWeaponWithHands('axe'),
    bat: makeWeaponWithHands('axe'),
    pistol: makeWeaponWithHands('pistol'),
    shotgun: makeWeaponWithHands('shotgun'),
    smg: makeWeaponWithHands('smg'),
    rifle: makeWeaponWithHands('rifle')
  };

  const ZOMBIE_SPRITES = {
    walker: [makeWalkerFrame(0), makeWalkerFrame(1)],
    runner: [makeRunnerFrame(0), makeRunnerFrame(1)],
    brute: [makeBruteFrame(0), makeBruteFrame(1)],
    spitter: [makeSpitterFrame(0), makeSpitterFrame(1)]
  };

  // =========================================================================
  // 6. HIGH-RES PICKUP SPRITES (native 1:1 px!)
  // =========================================================================
  const PICKUPS = {
    medkit: addOutline(makeCanvas(40, 34, (c) => {
      px(c, 13, 3, 14, 5, '#94a0b0');
      px(c, 4, 8, 32, 22, '#cbd4e0');
      px(c, 6, 10, 28, 5, '#e6edf5');
      px(c, 6, 25, 28, 3, '#97a3b3');
      px(c, 17, 12, 6, 14, '#b32424');
      px(c, 12, 16, 16, 6, '#b32424');
    }), '#0e1116', 2),

    ammo: addOutline(makeCanvas(40, 34, (c) => {
      px(c, 4, 8, 32, 22, '#304227');
      px(c, 6, 10, 28, 18, '#415934');
      px(c, 6, 10, 28, 4, '#547343');
      for (const bx of [10, 17, 24]) {
        px(c, bx, 16, 5, 9, '#cfa93e');
        px(c, bx, 14, 5, 2, '#edd279');
      }
    }), '#0e1116', 2),

    vest: addOutline(makeCanvas(40, 42, (c) => {
      px(c, 8, 4, 7, 9, '#1b222c');
      px(c, 25, 4, 7, 9, '#1b222c');
      px(c, 6, 11, 28, 25, '#222b38');
      px(c, 10, 14, 20, 13, '#38465c');
      px(c, 12, 15, 16, 4, '#546785');
      for (const mx of [9, 17, 25]) px(c, mx, 28, 6, 7, '#19202b');
    }), '#0b0e14', 2),

    helmet: addOutline(makeCanvas(40, 34, (c) => {
      px(c, 6, 8, 28, 17, '#27332b');
      px(c, 10, 4, 20, 13, '#3a4c40');
      px(c, 13, 6, 12, 5, '#556c5d');
      px(c, 4, 20, 32, 5, '#1b241d');
      px(c, 10, 14, 8, 6, '#345870');
      px(c, 11, 14, 3, 2, '#75b0d4');
      px(c, 22, 14, 8, 6, '#345870');
      px(c, 23, 14, 3, 2, '#75b0d4');
    }), '#0a0f0b', 2),

    grenade: addOutline(makeCanvas(30, 34, (c) => {
      px(c, 11, 3, 7, 5, '#baa03d');
      px(c, 17, 5, 5, 4, '#baa03d');
      fillOval(c, 15, 20, 10, 10, '#334f29');
      fillOval(c, 13, 18, 7, 7, '#496e3b');
      px(c, 6, 18, 18, 2, '#1e3018');
      px(c, 6, 23, 18, 2, '#1e3018');
    }), '#0c120d', 2),

    wood: addOutline(makeCanvas(42, 30, (c) => {
      px(c, 4, 6, 34, 9, '#8a6032');
      px(c, 6, 6, 30, 3, '#a87842');
      px(c, 4, 16, 34, 9, '#704d26');
      px(c, 6, 16, 30, 3, '#8a6032');
      px(c, 31, 8, 6, 5, '#c4ad88');
      px(c, 31, 18, 6, 5, '#c4ad88');
    }), '#140e08', 2),

    weapon: addOutline(makeCanvas(46, 34, (c) => {
      px(c, 4, 6, 38, 22, '#8a6922');
      px(c, 6, 8, 34, 18, '#c29630');
      px(c, 9, 11, 28, 12, '#202633');
      px(c, 12, 14, 22, 4, '#bcc5d4');
      px(c, 14, 18, 5, 4, '#bcc5d4');
    }), '#120e07', 2),

    scrap: addOutline(makeCanvas(36, 34, (c) => {
      // Metal scrap plate + bolts + steel bar
      px(c, 5, 10, 26, 18, '#535e70');
      px(c, 7, 12, 22, 14, '#738299');
      px(c, 7, 12, 22, 3, '#a4b4cc');
      px(c, 10, 16, 4, 4, '#2a313d');
      px(c, 22, 16, 4, 4, '#2a313d');
      px(c, 14, 6, 12, 7, '#647287');
      px(c, 15, 7, 10, 2, '#b4c4db');
    }), '#0d1016', 2),

    herb: addOutline(makeCanvas(34, 34, (c) => {
      // Medicinal forest herbs & bandage cloth
      px(c, 15, 20, 4, 9, '#2b5e2d');
      fillOval(c, 12, 16, 7, 5, '#3b823e');
      fillOval(c, 22, 16, 7, 5, '#4aa34e');
      fillOval(c, 17, 10, 6, 6, '#5ec462');
      px(c, 15, 8, 4, 3, '#97ed9a');
    }), '#0c170d', 2),

    food: addOutline(makeCanvas(34, 36, (c) => {
      // Survival canned beans / rations
      px(c, 7, 6, 20, 24, '#7c8796');
      px(c, 9, 5, 16, 4, '#b8c4d4');
      px(c, 7, 11, 20, 14, '#bf3b2c');
      px(c, 9, 13, 16, 3, '#e35c4b');
      px(c, 11, 17, 12, 5, '#f0d27a');
      px(c, 7, 27, 20, 3, '#586270');
    }), '#120d0d', 2),

    water: addOutline(makeCanvas(32, 38, (c) => {
      // Clean blue survival water bottle
      px(c, 12, 4, 8, 5, '#2b5e8c');
      px(c, 11, 8, 10, 4, '#7ec8f2');
      px(c, 8, 12, 16, 21, '#2d82c4');
      px(c, 10, 14, 12, 17, '#4ca8eb');
      px(c, 11, 15, 4, 13, '#8fd4ff');
      px(c, 8, 20, 16, 5, '#e8f4fc');
    }), '#0b141f', 2),

    gunpowder: addOutline(makeCanvas(34, 36, (c) => {
      // Dark gunpowder canister with crimson hazard band
      px(c, 8, 5, 18, 5, '#3b4252');
      px(c, 11, 3, 12, 3, '#6d788c');
      px(c, 6, 10, 22, 21, '#262933');
      px(c, 8, 12, 18, 17, '#383d4a');
      px(c, 6, 16, 22, 8, '#a62626');
      px(c, 8, 17, 18, 3, '#d63e3e');
      px(c, 14, 18, 6, 4, '#ffe066'); // flame/powder emblem
    }), '#0c0e14', 2),

    gunParts: addOutline(makeCanvas(38, 34, (c) => {
      // Precision machined gun receiver, barrel & bolt spring
      px(c, 4, 10, 22, 9, '#495466');
      px(c, 5, 11, 20, 3, '#8f9eb8');
      px(c, 22, 12, 12, 4, '#606d82');
      px(c, 22, 12, 12, 1, '#bac9e0');
      px(c, 8, 19, 10, 7, '#303745');
      px(c, 10, 20, 6, 4, '#59667d');
      // Brass recoil spring & pins
      px(c, 20, 20, 12, 5, '#b89437');
      px(c, 22, 21, 2, 3, '#f0d06e');
      px(c, 26, 21, 2, 3, '#f0d06e');
      px(c, 30, 21, 2, 3, '#f0d06e');
    }), '#0c0e14', 2),

    mapItem: addOutline(makeCanvas(36, 34, (c) => {
      // Folded survival parchment map with green forest, grey road & red X pin
      px(c, 4, 5, 28, 24, '#bfa878');
      px(c, 6, 7, 8, 20, '#d6c192');
      px(c, 14, 7, 8, 20, '#c4ae7c');
      px(c, 22, 7, 8, 20, '#d6c192');
      // Mini green forest + grey road lines
      px(c, 7, 9, 6, 7, '#4c7a45');
      px(c, 23, 17, 6, 8, '#4c7a45');
      px(c, 6, 16, 24, 3, '#6d7380');
      px(c, 16, 7, 3, 20, '#6d7380');
      // Red X waypoint marker
      px(c, 23, 9, 2, 2, '#d93232');
      px(c, 27, 9, 2, 2, '#d93232');
      px(c, 25, 11, 2, 2, '#d93232');
      px(c, 23, 13, 2, 2, '#d93232');
      px(c, 27, 13, 2, 2, '#d93232');
    }), '#140f0a', 2),

    wallKit: addOutline(makeCanvas(36, 36, (c) => {
      // Solid dark-oak wooden wall block icon
      px(c, 4, 4, 28, 28, '#2b1b0f');
      for (const ly of [6, 13, 20, 27]) {
        px(c, 5, ly, 26, 5, '#593a20');
        px(c, 5, ly, 26, 1, '#704a2a');
        px(c, 5, ly + 4, 26, 1, '#382313');
      }
      px(c, 16, 6, 2, 6, '#331f10');
      px(c, 22, 13, 2, 6, '#331f10');
      px(c, 12, 20, 2, 6, '#331f10');
    }), '#120d09', 2),

    doorKit: addOutline(makeCanvas(34, 38, (c) => {
      px(c, 6, 4, 22, 30, '#4d3422');
      px(c, 9, 7, 16, 24, '#785235');
      px(c, 9, 12, 16, 3, '#262b36');
      px(c, 9, 24, 16, 3, '#262b36');
      px(c, 20, 17, 4, 4, '#d9b54a');
    }), '#120d09', 2),

    floorKit: addOutline(makeCanvas(36, 36, (c) => {
      px(c, 4, 6, 28, 24, '#6b4d34');
      for (let y = 6; y < 30; y += 8) {
        px(c, 4, y, 28, 2, '#8f6948');
        px(c, 4, y + 6, 28, 2, '#473220');
      }
      px(c, 16, 6, 2, 8, '#473220');
      px(c, 24, 14, 2, 8, '#473220');
      px(c, 12, 22, 2, 8, '#473220');
    }), '#120d09', 2),

    trapKit: addOutline(makeCanvas(36, 34, (c) => {
      // Wooden base with gleaming iron spikes
      px(c, 4, 20, 28, 9, '#6e4c2e');
      px(c, 6, 21, 24, 3, '#8f663f');
      for (const sx of [7, 15, 23]) {
        px(c, sx, 11, 5, 10, '#788599');
        px(c, sx + 1, 7, 3, 5, '#cfd9e8');
        px(c, sx + 2, 5, 1, 3, '#ffffff');
      }
    }), '#0d1016', 2)
  };

  // =========================================================================
  // 7. MINECRAFT-STYLE CRISP PIXEL WEAPON ICONS FOR HOTBAR & INVENTORY (32x32)
  // =========================================================================
  const WEAPON_ICONS = {
    // Diagonal survival woodcutter AXE (Minecraft axe style!)
    axe: addOutline(makeCanvas(32, 32, (c) => {
      // Diagonal wooden handle from bottom-left to top-right
      for (let i = 0; i < 19; i++) {
        const x = 6 + i;
        const y = 25 - i;
        px(c, x, y, 3, 3, i < 4 ? '#36261a' : i % 2 === 0 ? '#9e6b3b' : '#7d522b');
        if (i >= 4) px(c, x, y, 1, 1, '#c48d56');
      }
      // Sharp steel axe head at top-right!
      px(c, 18, 5, 9, 6, '#5c687d');
      px(c, 19, 4, 7, 3, '#8f9eb8');
      px(c, 22, 10, 6, 5, '#5c687d');
      px(c, 25, 6, 3, 9, '#b8c7e0');
      px(c, 27, 7, 2, 7, '#eef5ff'); // gleaming sharp edge
    }), '#0c0e14', 1),

    // Crisp 9mm tactical pistol
    pistol: addOutline(makeCanvas(32, 32, (c) => {
      // Slide & barrel
      px(c, 7, 9, 19, 6, '#586478');
      px(c, 8, 9, 17, 2, '#9aa8bf');
      px(c, 7, 13, 19, 2, '#343c4a');
      px(c, 24, 10, 2, 2, '#1a1e26'); // muzzle
      px(c, 8, 8, 2, 1, '#cfd8e8');  // rear sight
      px(c, 23, 8, 2, 1, '#cfd8e8'); // front sight
      // Frame, trigger guard & grip
      px(c, 8, 15, 11, 3, '#2d3340');
      px(c, 13, 17, 4, 4, '#20242e');
      px(c, 14, 18, 2, 2, '#586478'); // trigger
      px(c, 7, 17, 6, 9, '#2a2f3b');
      px(c, 8, 18, 4, 7, '#3f4759');
      px(c, 6, 24, 6, 2, '#1b1f29');
    }), '#0c0e14', 1),

    // Classic pump-action 12G Shotgun
    shotgun: addOutline(makeCanvas(32, 32, (c) => {
      // Long steel barrel + under-barrel tube
      px(c, 11, 11, 18, 3, '#6c788c');
      px(c, 11, 11, 18, 1, '#a9b6cc');
      px(c, 13, 14, 13, 2, '#3c4454');
      // Wooden pump forend
      px(c, 16, 14, 7, 4, '#9c6633');
      px(c, 17, 14, 5, 1, '#bd8348');
      // Receiver
      px(c, 9, 12, 7, 5, '#3b4354');
      px(c, 11, 13, 3, 2, '#7d8a9e');
      // Angled wooden stock
      px(c, 5, 14, 5, 4, '#8a582b');
      px(c, 3, 16, 5, 5, '#784b23');
      px(c, 4, 16, 4, 2, '#a8703b');
      px(c, 2, 17, 2, 5, '#252933'); // buttpad
    }), '#0c0e14', 1),

    // Compact SMG Uzi with vertical magazine
    smg: addOutline(makeCanvas(32, 32, (c) => {
      // Suppressor / barrel tip
      px(c, 23, 11, 6, 3, '#495263');
      px(c, 23, 11, 6, 1, '#7c889e');
      // Boxy Uzi receiver
      px(c, 7, 9, 16, 7, '#3d4554');
      px(c, 8, 9, 14, 2, '#77849c');
      px(c, 10, 12, 6, 2, '#242933');
      // Folding stock stub
      px(c, 4, 10, 3, 5, '#2a303b');
      // Grip + long vertical magazine
      px(c, 12, 16, 5, 6, '#2b313d');
      px(c, 13, 16, 3, 11, '#4c5669');
      px(c, 14, 17, 1, 9, '#7a879e');
      px(c, 12, 26, 5, 2, '#20242e');
    }), '#0c0e14', 1),

    // Iconic AK-47 Assault Rifle
    rifle: addOutline(makeCanvas(32, 32, (c) => {
      // Barrel + front sight post
      px(c, 22, 11, 8, 2, '#5a6578');
      px(c, 22, 11, 8, 1, '#92a0b8');
      px(c, 27, 8, 2, 3, '#5a6578');
      // Wooden upper/lower handguard
      px(c, 16, 11, 6, 4, '#a66b32');
      px(c, 16, 11, 6, 1, '#c98949');
      // Receiver & dust cover
      px(c, 9, 11, 8, 5, '#3b4352');
      px(c, 10, 11, 6, 2, '#69758a');
      // Wooden stock
      px(c, 3, 13, 6, 4, '#8f5928');
      px(c, 2, 14, 4, 5, '#78481f');
      px(c, 3, 13, 5, 1, '#b5763c');
      // Grip
      px(c, 9, 16, 3, 5, '#2b313d');
      // Signature curved banana magazine!
      px(c, 14, 16, 4, 4, '#59422b');
      px(c, 15, 19, 4, 4, '#6e5236');
      px(c, 16, 22, 4, 3, '#473422');
    }), '#0c0e14', 1)
  };

  window.PIXEL_SPRITES = {
    TILES,
    PROPS,
    PLAYER_SKINS,
    PLAYER_FRAMES,
    PLAYER_VEST_FRAMES,
    PLAYER_HELMET_FRAMES,
    WEAPON_HOLD,
    WEAPON_ICONS,
    ZOMBIE_SPRITES,
    PICKUPS
  };
})();
