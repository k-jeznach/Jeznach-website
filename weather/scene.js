// Pixel-art weather scene. The landscape is painted at low resolution as a brightness from 0 to 4 plus a
// material; an ordered (Bayer) dither then maps both onto a small palette. Three stacked canvases are used:
// the landscape, the smoothly moving vehicles, and the foreground with trees and precipitation.
window.PixelWeatherScene = (() => {
  const art = document.querySelector(".pixel-weather-art");
  const holder = document.getElementById("pixel-scene");
  const [backCanvas, vehicleCanvas, frontCanvas] = holder.querySelectorAll("canvas");
  const back = backCanvas.getContext("2d");
  const vehicles = vehicleCanvas.getContext("2d");
  const front = frontCanvas.getContext("2d");

  const W = 304;
  const H = 168;
  const GROUND = 108;
  const ROAD = 126;
  const ROAD_HEIGHT = 14;
  const WHEELS = ROAD + 8; // where the bus touches the road
  const LAMPS = [88, 136];
  const FRAME_MS = 1000 / 14;
  const BUS_SPEED = 9; // scene pixels per second
  const PLANE_SPEED = 9;
  const PLANE_Y = 53;
  const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map((value) => (value + 0.5) / 16);
  const { bus: BUS, plane: PLANE } = window.PixelVehicles;

  // Materials choose the colour ramp. Tones 0–4 are dithered; WARM and the values above are solid colours.
  const SKY = 0;
  const LEAF = 1;
  const WALL = 2;
  const ROOF = 3;
  const BLOCK = 4;
  const ASPHALT = 5;
  const CLOUD = 6;
  const ORB = 7;
  const MATERIALS = 8;
  const WARM = 5;
  const GLASS = 6;
  const RED = 7;
  const CREAM = 8;
  const TONES = 9;

  // Rain and snow use one ramp for every material: [five tones, window light, dark glass, bus red, bus cream].
  const WET = {
    day: ["#16212a", "#2c3f4b", "#4a6470", "#8aa39d", "#e6e5cb", "#f0dca0", "#3d5560", "#c94a48", "#dfe0d6"],
    dawn: ["#231f2b", "#443a47", "#75606a", "#bd9488", "#f6dfbb", "#ffdc94", "#5a4d5c", "#cc4d48", "#f2dfca"],
    sunset: ["#211b29", "#46323f", "#7d4f55", "#c98767", "#fbdca6", "#ffd98a", "#5d4150", "#cb453f", "#f5d9b5"],
    dusk: ["#141726", "#272b43", "#434764", "#7a7896", "#d6ccc6", "#f8d28e", "#333852", "#863c48", "#9c94a0"],
    night: ["#080f19", "#12202f", "#21374a", "#3f596b", "#c9cdb8", "#f8d27a", "#1a2937", "#5a2733", "#56606c"]
  };
  const DRY_SKY = {
    day: ["#1c5f94", "#2a7cad", "#4a9dc0", "#84c0cf", "#d2e8dc"],
    dawn: ["#5b5a86", "#8f6f92", "#c98486", "#eda777", "#fbd9a0"],
    sunset: ["#4c3a68", "#8c4768", "#c9585a", "#ee8a55", "#fdcc83"],
    dusk: ["#1d2145", "#343362", "#574b7e", "#85638f", "#bd8a9c"],
    night: ["#0a1426", "#10203a", "#1a3150", "#2c4a69", "#5d7c93"]
  };
  const DRY = {
    [LEAF]: ["#14352f", "#1f5140", "#2f6f4b", "#58935a", "#a9c47a"],
    [WALL]: ["#5b3b36", "#96603f", "#c68d55", "#e6bd7a", "#fae6b0"],
    [ROOF]: ["#4a2a33", "#77383a", "#a64f3d", "#cb7350", "#eeaa78"],
    [BLOCK]: ["#3c3a45", "#5d565d", "#82787a", "#a99f98", "#d9cfbe"],
    [ASPHALT]: ["#23292f", "#343d42", "#4b565a", "#77807b", "#d8c48a"],
    [CLOUD]: ["#5d8098", "#8fabb6", "#bccbc9", "#e4e6d6", "#fffaea"]
  };
  const ORB_RAMP = ["#35445a", "#c2a968", "#ead99d", "#f8e2a0", "#fff7d8"];
  const DRY_LIGHT = {
    day: [1, 1, 1],
    dawn: [0.98, 0.76, 0.72],
    sunset: [0.96, 0.63, 0.6],
    dusk: [0.5, 0.45, 0.66],
    night: [0.27, 0.34, 0.5]
  };
  const LAMP_TINT = [0.42, 0.5, 0.6, 0.75, 0.9, 0, 0.5, 0.4, 0.75];
  // How much daylight reaches the scene: tone * gain + lift.
  const WET_DAYLIGHT = {
    day: { sky: [1, 0.75], land: [1, 0] },
    dawn: { sky: [1, 0.2], land: [1, 0.1] },
    sunset: { sky: [1, 0.1], land: [1, 0] },
    dusk: { sky: [0.85, 0], land: [0.8, 0] },
    night: { sky: [0.68, 0], land: [0.7, 0] }
  };
  const LEAF_LIFT = { day: 0.9, dawn: 0.4, sunset: 0.3, dusk: 0.1, night: 0 };

  const LIGHTNESS = [0.3, 0.59, 0.11];
  const channelsOf = (hex) => [1, 3, 5].map((at) => parseInt(hex.slice(at, at + 2), 16));
  const pack = ([red, green, blue]) =>
    (255 << 24 | Math.round(blue) << 16 | Math.round(green) << 8 | Math.round(red)) >>> 0;
  const mix = (from, to, share) => from.map((channel, index) => channel + (to[index] - channel) * share);

  [backCanvas, frontCanvas].forEach((canvas) => {
    canvas.width = W;
    canvas.height = H;
  });
  const backImage = back.createImageData(W, H);
  const backPixels = new Uint32Array(backImage.data.buffer);
  const frontImage = front.createImageData(W, H);
  const frontPixels = new Uint32Array(frontImage.data.buffer);
  const tone = new Float32Array(W * H);
  const light = new Float32Array(W * H);
  const material = new Uint8Array(W * H);

  let seed = 110;
  function random() {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  }

  // Horizontally tiling noise, so the clouds can drift forever.
  const lattice = Array.from({ length: 4096 }, random);
  function noise(x, y, period) {
    const x0 = Math.floor(x);
    const y0 = Math.floor(y);
    const ease = (value) => value * value * (3 - 2 * value);
    const fx = ease(x - x0);
    const fy = ease(y - y0);
    const at = (column, row) => lattice[(((column % period) + period) % period + row * 67) & 4095];
    const top = at(x0, y0) + (at(x0 + 1, y0) - at(x0, y0)) * fx;
    const bottom = at(x0, y0 + 1) + (at(x0 + 1, y0 + 1) - at(x0, y0 + 1)) * fx;
    return top + (bottom - top) * fy;
  }

  const SKY_W = W * 2;
  const overcast = new Float32Array(SKY_W * GROUND);
  for (let y = 0; y < GROUND; y += 1) {
    for (let x = 0; x < SKY_W; x += 1) {
      const u = x / SKY_W;
      const cloud = noise(u * 12, y / 17, 12) * 0.55 + noise(u * 30, y / 8 + 9, 30) * 0.3 +
        noise(u * 76, y / 4 + 31, 76) * 0.15;
      const height = y / GROUND;
      overcast[y * SKY_W + x] = Math.max(0.1, Math.min(3.3, 0.35 + height * height * 2.5 + (cloud - 0.45) * 3.4));
    }
  }

  // Fair-weather clouds: overlapping puffs on a flat base, lit from above. NaN is open sky.
  const cumulus = new Float32Array(SKY_W * GROUND).fill(NaN);
  [[40, 60, 34], [128, 44, 22], [214, 66, 40], [318, 52, 30], [398, 72, 24], [462, 46, 38], [560, 62, 28]].forEach(([centre, base, half]) => {
    const puffs = Array.from({ length: 9 }, (_, index) => {
      const offset = (index / 8 - 0.5) * 2;
      return [centre + offset * half * 0.82, base - 2, (1 - Math.abs(offset) * 0.62) * half * (0.3 + random() * 0.16)];
    });
    const top = base - half * 0.5;
    for (let y = Math.max(0, Math.floor(top - 6)); y <= base; y += 1) {
      for (let x = centre - half - 8; x <= centre + half + 8; x += 1) {
        let depth = 0;
        puffs.forEach(([px, py, radius]) => {
          depth = Math.max(depth, radius - Math.hypot(x - px, (y - py) * 1.15));
        });
        if (depth <= 0) continue;
        const column = (x + SKY_W) % SKY_W;
        const shade = 4.1 - (y - top) / (base - top) * 2.4 - depth * 0.05 + (noise(x / 5, y / 4, 512) - 0.5) * 1.2;
        cumulus[y * SKY_W + column] = Math.max(0.8, Math.min(4, shade));
      }
    }
  });

  const STARS = Array.from({ length: 60 }, () => ({
    x: Math.floor(random() * W), y: Math.floor(random() * random() * 86), phase: random() * 6, large: random() < 0.2
  }));

  // Static layers: NaN means transparent.
  const land = new Float32Array(W * H).fill(NaN);
  const landMaterial = new Uint8Array(W * H);
  const foreground = new Float32Array(W * H).fill(NaN);
  let brush = LEAF;

  function put(layer, x, y, value) {
    if (x < 0 || x >= W || y < 0 || y >= H) return;
    layer[y * W + x] = value;
    if (layer === land) landMaterial[y * W + x] = brush;
  }

  function box(layer, x, y, width, height, value) {
    for (let row = y; row < y + height; row += 1) {
      for (let column = x; column < x + width; column += 1) put(layer, column, row, value);
    }
  }

  function spruce(layer, x, base, height, value) {
    for (let row = 0; row < height; row += 1) {
      const half = Math.floor(row * 0.24 + (row % 4) * 0.6);
      for (let dx = -half; dx <= half; dx += 1) {
        if (Math.abs(dx) === half && half > 1 && random() < 0.35) continue;
        put(layer, x + dx, base - height + row, value + (dx < 0 && value > 0 ? 0.35 : 0));
      }
    }
    box(layer, x, base, 1, 2, value);
  }

  function leafyTree(layer, x, base, radius, value) {
    box(layer, x, base - radius, 2, radius, 0.3);
    for (let dy = -radius; dy <= radius; dy += 1) {
      for (let dx = -radius; dx <= radius; dx += 1) {
        if (Math.hypot(dx, dy * 1.1) > radius - random() * 1.6) continue;
        put(layer, x + dx, base - radius * 2 + dy, value + (dx + dy < -radius * 0.3 ? 0.6 : 0));
      }
    }
  }

  function gable(x, base, width, wall, roof, value, roofValue) {
    brush = WALL;
    box(land, x, base - wall, width, wall, value);
    box(land, x + Math.round(width * 0.8), base - wall, width - Math.round(width * 0.8), wall, value - 0.45);
    box(land, x, base - wall, width, 1, value - 1);
    brush = ROOF;
    for (let row = 0; row < roof; row += 1) {
      const half = Math.round((row + 1) / roof * (width / 2 + 2));
      const y = base - wall - roof + row;
      const tile = row % 3 === 2 ? roofValue + 0.5 : roofValue;
      const centre = Math.round(x + width / 2);
      box(land, centre - half, y, half, 1, tile + 0.3);
      box(land, centre, y, half, 1, tile);
    }
  }

  const WINDOWS = [];
  function windowPane(x, y, width, height) {
    WINDOWS.push([x, y, width, height]);
    box(land, x, y, width, height, WARM);
    if (width > 3) box(land, x + Math.floor(width / 2), y, 1, height, 1);
  }

  function chimney(x, y, height) {
    brush = ROOF;
    box(land, x, y, 3, height, 0.8);
  }

  function buildLand() {
    for (let x = 0; x < W; x += 1) {
      const far = Math.round(80 - 16 * Math.exp(-(((x - 104) / 46) ** 2)) - 9 * Math.exp(-(((x - 262) / 50) ** 2)) + noise(x / 9, 3, 64) * 4);
      const near = Math.round(96 - 9 * Math.exp(-(((x - 30) / 44) ** 2)) - 7 * Math.exp(-(((x - 190) / 60) ** 2)) + noise(x / 6, 12, 64) * 4);
      for (let y = far; y < GROUND; y += 1) put(land, x, y, 1.55 + (y - far) / 40 + noise(x / 5, y / 4 + 40, 64) * 0.5);
      for (let y = near; y < GROUND; y += 1) put(land, x, y, 1.05 + (y - near) / 26);
      for (let y = GROUND; y < H; y += 1) {
        put(land, x, y, 1.15 - (y - GROUND) / 70 + (noise(x / 16, y / 3 + 70, 64) - 0.5) * 1.3);
      }
    }
    for (let x = 2; x < W; x += 5 + Math.floor(random() * 7)) spruce(land, x, GROUND, 9 + Math.floor(random() * 13), 0.65);
    [[28, 8], [66, 9], [94, 7], [141, 8]].forEach(([x, radius]) => leafyTree(land, x, GROUND, radius, 0.7));
    [[277, 34], [288, 42], [299, 36]].forEach(([x, height]) => spruce(land, x, GROUND, height, 0.3));
    // Soft contact shadow under the tree line and the buildings.
    for (let x = 0; x < W; x += 1) for (let y = 0; y < 3; y += 1) put(land, x, GROUND + y, 0.35 + y * 0.25);

    gable(152, GROUND, 16, 9, 8, 2.4, 1);
    windowPane(155, 102, 3, 3);
    windowPane(162, 102, 3, 3);

    brush = BLOCK;
    box(land, 177, 73, 24, 35, 2);
    box(land, 197, 73, 4, 35, 1.4);
    box(land, 175, 70, 28, 3, 0.6);
    box(land, 180, 67, 4, 3, 0.6);
    for (let row = 0; row < 4; row += 1) {
      for (let column = 0; column < 3; column += 1) {
        if ((row * 3 + column) % 5 === 3) box(land, 180 + column * 6, 76 + row * 7, 3, 4, 0.7);
        else windowPane(180 + column * 6, 76 + row * 7, 3, 4);
      }
      box(land, 177, 81 + row * 7, 20, 1, 1.5);
    }
    box(land, 186, 103, 4, 5, 0.5);

    chimney(226, 79, 8);
    gable(206, GROUND, 27, 15, 14, 3, 1);
    windowPane(211, 97, 5, 5);
    box(land, 223, 98, 5, 10, 1);

    chimney(260, 87, 7);
    gable(240, GROUND, 28, 12, 13, 2.4, 0.8);
    windowPane(245, 99, 5, 4);
    windowPane(258, 99, 5, 4);

    brush = LEAF;
    for (let tuft = 0; tuft < 90; tuft += 1) {
      const x = Math.floor(random() * W);
      const y = GROUND + 3 + Math.floor(random() * 46);
      box(land, x, y, 1, 2, 2);
      put(land, x + 1, y + 1, 2);
    }

    brush = ASPHALT;
    box(land, 0, ROAD, W, ROAD_HEIGHT, 1);
    box(land, 0, ROAD, W, 1, 2);
    box(land, 0, ROAD + ROAD_HEIGHT - 1, W, 1, 1.8);
    for (let x = 6; x < W; x += 26) box(land, x, ROAD + 6, 11, 1, 3);
    LAMPS.forEach((x) => {
      box(land, x, ROAD - 26, 1, 26, 0);
      box(land, x, ROAD - 27, 7, 1, 0);
      box(land, x + 4, ROAD - 26, 4, 1, 3);
    });
  }

  function buildForeground() {
    for (let x = 0; x < W; x += 1) {
      const centre = (x - W * 0.52) / (W * 0.5);
      const bank = Math.round(155 - 20 * Math.abs(centre) ** 2.4 + noise(x / 7, 20, 64) * 5);
      const blade = random() < 0.4 ? Math.floor(random() * 7) : 0;
      for (let y = bank - blade; y < H; y += 1) put(foreground, x, y, y > bank + 4 ? 0 : 0.2);
    }
    [[36, 30], [48, 44], [61, 27], [76, 17], [234, 17], [250, 28], [266, 22], [283, 40], [297, 30]]
      .forEach(([x, height]) => spruce(foreground, x, 154, height, 0.01));
  }

  // Puddles sit on the road and in dips of the lawn: centre, half-width, half-height.
  const PUDDLES = [
    [24, ROAD + 3, 13, 1.6], [70, ROAD + 10, 19, 2.3], [116, ROAD + 3, 14, 1.7], [158, ROAD + 10, 23, 2.5],
    [204, ROAD + 3, 16, 1.8], [226, ROAD + 10, 15, 2], [274, ROAD + 9, 16, 2.1],
    [112, 146, 17, 2.4], [186, 148, 21, 2.8], [174, 117, 13, 1.7], [54, 118, 12, 1.5], [236, 116, 11, 1.5]
  ];
  const puddle = new Uint8Array(W * H);
  function buildPuddles() {
    PUDDLES.forEach(([cx, cy, rx, ry], number) => {
      for (let y = Math.floor(cy - ry); y <= cy + ry; y += 1) {
        const edge = rx * Math.sqrt(Math.max(0, 1 - ((y - cy) / (ry + 0.4)) ** 2));
        const from = Math.round(cx - edge + noise(y * 0.8, number, 64) * 6 - 3);
        const to = Math.round(cx + edge + noise(y * 0.8, number + 20, 64) * 6 - 3);
        for (let x = Math.max(0, from); x <= Math.min(W - 1, to); x += 1) puddle[y * W + x] = 1;
      }
    });
  }

  buildLand();
  buildPuddles();
  buildForeground();

  const state = { condition: "", phase: "day", intensity: 0, sun: { x: 115, y: 38 }, moon: 0.5 };
  const drops = [];
  let ripples = [];
  let splashes = [];
  let frame = 0;
  let clock = 0; // seconds of animation, drives the vehicles
  let colors = new Uint32Array(MATERIALS * TONES * 2);
  const LIT = MATERIALS * TONES;

  const isDark = () => state.phase === "night" || state.phase === "dusk";
  const isWet = () => ["rain-risk", "rain", "snow"].includes(state.condition);
  const busPosition = () => (155 + clock * BUS_SPEED) % (W + 140) - 60;
  const planePosition = () => W + 40 - (150 + clock * PLANE_SPEED) % (W + 160);

  function buildColors() {
    const { phase } = state;
    const lamp = channelsOf(WET[phase][WARM]);
    const grey = (color) => {
      const lightness = color.reduce((sum, channel, index) => sum + channel * LIGHTNESS[index], 0);
      return mix(color, [lightness * 0.8, lightness * 0.87, lightness * 0.9], state.condition === "cloudy" ? 0.55 : 0);
    };
    for (let index = 0; index < MATERIALS; index += 1) {
      const solids = WET[phase].slice(WARM).map(channelsOf);
      let ramp;
      if (isWet()) ramp = WET[phase].slice(0, 5).map(channelsOf);
      else if (index === ORB) ramp = ORB_RAMP.map(channelsOf);
      else if (index === SKY) ramp = DRY_SKY[phase].map(channelsOf).map(grey);
      else ramp = DRY[index].map(channelsOf).map((color) => grey(color.map((channel, at) => channel * DRY_LIGHT[phase][at])));
      // Moon seas and shadow blend into whatever the sky looks like.
      if (index === ORB && !isWet()) ramp[0] = mix(channelsOf(DRY_SKY[phase][1]), ramp[0], 0.6);
      [...ramp, ...solids].forEach((color, level) => {
        colors[index * TONES + level] = pack(color);
        colors[LIT + index * TONES + level] = pack(mix(color, lamp, LAMP_TINT[level]));
      });
    }
  }

  function paintSky() {
    const drift = Math.floor(frame / 9);
    const [gain, lift] = WET_DAYLIGHT[state.phase].sky;
    const grey = state.condition === "cloudy";
    const wet = isWet();
    const partly = state.condition === "partly";
    for (let y = 0; y < GROUND; y += 1) {
      const height = y / GROUND;
      for (let x = 0; x < W; x += 1) {
        const index = y * W + x;
        const source = y * SKY_W + (x + drift) % SKY_W;
        if (wet || grey) {
          tone[index] = overcast[source] * gain + lift + (grey ? -0.45 : 0);
          material[index] = grey ? CLOUD : SKY;
        } else {
          tone[index] = 0.2 + height * 3.9;
          material[index] = SKY;
        }
      }
    }
    if (wet || grey) return;
    paintOrb();
    if (!partly) return;
    for (let y = 0; y < GROUND; y += 1) {
      for (let x = 0; x < W; x += 1) {
        const value = cumulus[y * SKY_W + (x + drift) % SKY_W];
        if (Number.isNaN(value)) continue;
        tone[y * W + x] = value;
        material[y * W + x] = CLOUD;
      }
    }
  }

  // Sun, or moon in its current phase with stars.
  function paintOrb() {
    const night = state.phase === "night";
    if (isDark()) {
      STARS.forEach(({ x, y, phase, large }) => {
        const bright = Math.sin(frame * 0.12 + phase) > -0.4;
        const index = y * W + x;
        material[index] = ORB;
        tone[index] = bright ? 4 : 1;
        if (large && bright && x + 1 < W) {
          material[index + 1] = ORB;
          tone[index + 1] = 3;
        }
      });
      if (!night) return;
    }
    const { x: cx, y: cy } = night ? { x: 150, y: 34 } : state.sun;
    const radius = night ? 10 : 11;
    const reach = night ? 30 : 58;
    const terminator = Math.cos(state.moon * Math.PI * 2);
    for (let y = Math.max(0, Math.floor(cy - reach)); y < Math.min(GROUND, cy + reach); y += 1) {
      for (let x = Math.max(0, Math.floor(cx - reach)); x < Math.min(W, cx + reach); x += 1) {
        const dx = x - cx;
        const dy = y - cy;
        const distance = Math.hypot(dx, dy);
        const index = y * W + x;
        if (distance > radius) {
          if (distance < reach && material[index] === SKY) {
            tone[index] += (night ? 0.9 : 1.5) * (1 - (distance - radius) / (reach - radius)) ** 2;
          }
          continue;
        }
        material[index] = ORB;
        if (!night) {
          tone[index] = 3.75 - (dx + dy + radius) / radius * 0.45;
          continue;
        }
        const half = Math.sqrt(Math.max(0, radius * radius - dy * dy));
        const lit = state.moon < 0.5 ? dx > terminator * half : dx < -terminator * half;
        const crater = [[-5, -4, 1.6], [3, -3, 1.2], [-2, 2, 1.9], [5, 3, 1.4], [-4, 6, 1.2]]
          .some(([x0, y0, size]) => Math.hypot(dx - x0, dy - y0) < size);
        tone[index] = !lit ? 0 : crater ? 1.5 : 3.2;
      }
    }
  }

  function paintLand() {
    const wet = isWet();
    const [gain, lift] = wet ? WET_DAYLIGHT[state.phase].land : [1, 0];
    const leafLift = wet ? lift : LEAF_LIFT[state.phase] * (state.condition === "cloudy" ? 0.55 : 1);
    const windowTone = state.phase === "day" ? GLASS : WARM;
    for (let index = 0; index < W * H; index += 1) {
      const value = land[index];
      if (Number.isNaN(value)) continue;
      material[index] = landMaterial[index];
      tone[index] = value === WARM ? windowTone : value * gain + (landMaterial[index] === LEAF ? leafLift : lift);
    }
  }

  function shine(x, y, amount) {
    if (x < 0 || x >= W || y < 0 || y >= H) return;
    const index = y * W + x;
    light[index] = Math.min(1, Math.max(light[index], amount));
  }

  function paintLights() {
    light.fill(0);
    const busX = Math.round(busPosition());
    if (!isDark()) {
      // By day the bus only throws a shadow, deeper when the sun is out.
      const depth = ["clear", "partly"].includes(state.condition) ? 0.9 : 0.6;
      for (let x = Math.max(0, busX); x < Math.min(W, busX + BUS.width); x += 1) {
        for (let y = WHEELS - 2; y < WHEELS + 2; y += 1) tone[y * W + x] = Math.max(0, tone[y * W + x] - depth);
      }
      return;
    }
    LAMPS.forEach((lamp) => {
      const centre = lamp + 5.5;
      const top = ROAD - 26;
      for (let x = lamp + 4; x < lamp + 8; x += 1) tone[top * W + x] = WARM;
      for (let dy = -8; dy <= 8; dy += 1) {
        for (let dx = -8; dx <= 8; dx += 1) shine(Math.round(centre + dx), top + dy, 0.75 * (1 - Math.hypot(dx, dy) / 8));
      }
      for (let y = top + 1; y < ROAD + 6; y += 1) {
        const depth = (y - top) / 32;
        const half = 2 + depth * 15;
        for (let dx = -half; dx <= half; dx += 1) {
          shine(Math.round(centre + dx), y, (0.95 - depth * 0.5) * (1 - (Math.abs(dx) / (half + 1)) ** 2));
        }
      }
      for (let dy = -6; dy <= 6; dy += 1) {
        for (let dx = -26; dx <= 26; dx += 1) shine(Math.round(centre + dx), ROAD + 5 + dy, 1.05 * (1 - Math.hypot(dx / 26, dy / 7)));
      }
    });
    // Windows of the houses and the block spill a little light around them.
    WINDOWS.forEach(([left, top, width, height]) => {
      for (let y = top - 3; y < top + height + 4; y += 1) {
        for (let x = left - 3; x < left + width + 3; x += 1) {
          const dx = Math.max(left - x, 0, x - left - width + 1);
          const dy = Math.max(top - y, 0, y - top - height + 1);
          shine(x, y, 0.5 - Math.hypot(dx, dy) * 0.14);
        }
      }
    });
  }

  // Kept apart from the lamps, so the bus is lit by them but not by its own headlights.
  function paintHeadlights() {
    if (!isDark()) return;
    const nose = Math.round(busPosition() + BUS.width) - 1;
    for (let distance = 0; distance < 46; distance += 1) {
      const upper = WHEELS - 5 - Math.floor(distance / 9);
      const lower = WHEELS - 3 + Math.floor(distance / 6);
      for (let y = upper; y <= lower; y += 1) shine(nose + distance, y, 1.1 * (1 - distance / 46));
    }
    for (let dx = 2; dx < BUS.width - 2; dx += 1) {
      for (let dy = 0; dy < 4; dy += 1) shine(nose - dx, WHEELS + dy, 0.4 - dy * 0.09);
    }
  }

  // Puddles mirror the sky, the street lamps and the passing bus.
  function paintPuddles() {
    const x0 = Math.round(busPosition());
    const [gain, lift] = WET_DAYLIGHT[state.phase].sky;
    for (let y = GROUND; y < H; y += 1) {
      const onRoad = y >= ROAD && y < ROAD + ROAD_HEIGHT;
      const shift = Math.round(Math.sin(y * 1.7 + frame * 0.25));
      for (let x = 0; x < W; x += 1) {
        const index = y * W + x;
        if (!puddle[index]) continue;
        let value = (2.5 + (noise(x / 9 + frame * 0.02, y, 64) - 0.5) * 1.1) * gain + lift;
        if (onRoad && y >= WHEELS && x + shift >= x0 && x + shift < x0 + BUS.width) {
          // The lowest part of the bus comes first in its reflection: shadow, red skirt, cream stripe.
          value = [0.6, 0.6, RED, CREAM][Math.min(3, y - WHEELS)];
          if (value >= RED && (x + y) % 3 === 0) value = 1.6;
        } else if (isDark() && LAMPS.some((lamp) => Math.abs(x + shift - lamp - 5.5) < 2)) {
          value = WARM;
        }
        tone[index] = value;
      }
    }
  }

  function colorAt(value, threshold) {
    return value >= WARM ? value : Math.max(0, Math.min(4, Math.floor(value + threshold)));
  }

  function drawBack() {
    paintSky();
    paintLand();
    paintLights();
    updateBusLight();
    paintHeadlights();
    if (state.condition === "rain") paintPuddles();
    for (let y = 0; y < H; y += 1) {
      for (let x = 0; x < W; x += 1) {
        const index = y * W + x;
        const threshold = BAYER[(y & 3) * 4 + (x & 3)];
        backPixels[index] = colors[(light[index] > threshold ? LIT : 0) + material[index] * TONES + colorAt(tone[index], threshold)];
      }
    }
    back.putImageData(backImage, 0, 0);
  }

  function plot(x, y, color) {
    if (x >= 0 && x < W && y >= 0 && y < H) frontPixels[y * W + x] = colors[color];
  }

  // At night water is dim until it falls through a beam of light.
  function plotWater(x, y, near) {
    if (x < 0 || x >= W || y < 0 || y >= H) return;
    if (state.phase !== "night") plot(x, y, near ? 4 : 3);
    else if (light[y * W + x] > 0.25) plot(x, y, near ? WARM : LIT + 3);
    else plot(x, y, near ? 3 : 2);
  }

  function drawFront() {
    const lift = isWet() ? 0 : LEAF_LIFT[state.phase] * (state.condition === "cloudy" ? 0.4 : 0.7);
    for (let y = 0; y < H; y += 1) {
      for (let x = 0; x < W; x += 1) {
        const index = y * W + x;
        const value = foreground[index];
        // The daylight on the front trees fades out towards the bottom edge.
        frontPixels[index] = Number.isNaN(value) ? 0 :
          colors[LEAF * TONES + colorAt(value + lift * Math.min(1, (H - y) / 40), BAYER[(y & 3) * 4 + (x & 3)])];
      }
    }
    if (state.condition === "rain") drawRain();
    if (state.condition === "snow") drawSnow();
    front.putImageData(frontImage, 0, 0);
  }

  function resetDrop(drop, anywhere) {
    drop.near = random() < 0.6;
    drop.length = drop.near ? 6 + Math.floor(random() * 4) : 3 + Math.floor(random() * 3);
    drop.speed = drop.near ? 8 + random() * 3 : 5 + random() * 2;
    drop.end = drop.near ? 124 + random() * 32 : GROUND + random() * 24;
    drop.y = anywhere ? random() * drop.end : -random() * 30;
    drop.x = random() * (W + 60);
  }

  function updateRain() {
    // 45% chance of rain now is a shower, 90% a downpour.
    const wanted = Math.round(120 + Math.max(0, Math.min(1, (state.intensity - 0.45) / 0.45)) * 160);
    while (drops.length < wanted) {
      const drop = {};
      resetDrop(drop, true);
      drops.push(drop);
    }
    drops.length = wanted;
    drops.forEach((drop) => {
      drop.y += drop.speed;
      drop.x -= drop.speed / 3;
      if (drop.y < drop.end) return;
      const x = Math.round(drop.x);
      const y = Math.round(drop.end);
      if (x >= 0 && x < W && Number.isNaN(foreground[y * W + x])) {
        if (puddle[y * W + x]) ripples.push({ x, y, age: 0 });
        else splashes.push({ x, y, age: 0, near: drop.near });
      }
      resetDrop(drop, false);
    });
    // Wheels throw water when they cross a puddle.
    [9, 26].forEach((wheel) => {
      const x = Math.round(busPosition()) + wheel;
      if (x >= 0 && x < W && (puddle[(WHEELS + 1) * W + x] || puddle[(WHEELS + 2) * W + x])) {
        splashes.push({ x: x - 3 - Math.floor(random() * 4), y: WHEELS + 1, age: 0, near: true });
      }
    });
    ripples = ripples.filter((ripple) => (ripple.age += 1) < 9);
    splashes = splashes.filter((splash) => (splash.age += 1) < 5);
  }

  function drawRain() {
    ripples.forEach(({ x, y, age }) => {
      const radius = 1 + age * 0.7;
      for (let point = 0; point < 20; point += 1) {
        const angle = point / 20 * Math.PI * 2;
        const px = Math.round(x + Math.cos(angle) * radius);
        const py = Math.round(y + Math.sin(angle) * radius * 0.3);
        if (px >= 0 && px < W && puddle[py * W + px] && Number.isNaN(foreground[py * W + px])) plotWater(px, py, age < 5);
      }
    });
    // A flat spot on impact, then two droplets jumping apart.
    splashes.forEach(({ x, y, age, near }) => {
      if (age === 1) {
        for (let dx = -1; dx <= 1; dx += 1) plotWater(x + dx, y, near);
        return;
      }
      const rise = age === 4 ? 0 : near ? age : 1;
      plotWater(x - age, y - rise, near);
      plotWater(x + age, y - rise, near);
      if (near && age === 2) plotWater(x, y - 2, near);
    });
    drops.forEach((drop) => {
      for (let step = 0; step < drop.length; step += 1) {
        plotWater(Math.round(drop.x + step / 3), Math.round(drop.y) - step, drop.near);
      }
    });
  }

  const flakes = Array.from({ length: 170 }, () => ({
    x: random() * W, y: random() * 158, speed: 0.5 + random() * 0.9, sway: random() * 6, large: random() < 0.3
  }));

  function updateSnow() {
    flakes.forEach((flake) => {
      flake.y += flake.speed;
      flake.x -= 0.25 + Math.sin(frame * 0.08 + flake.sway) * 0.35;
      if (flake.y > 158) flake.y = -2;
      if (flake.x < 0) flake.x += W;
    });
  }

  function drawSnow() {
    flakes.forEach((flake) => {
      const x = Math.round(flake.x);
      const y = Math.round(flake.y);
      plot(x, y, flake.large ? 4 : 3);
      if (flake.large) {
        plot(x + 1, y, 4);
        plot(x, y + 1, 4);
        plot(x + 1, y + 1, 4);
      }
    });
  }

  // Vehicles: painted at screen resolution on every display frame.
  let scale = 0;
  let sprites = null;
  let spriteKey = "";
  const LIGHT_TOP = WHEELS - 18;
  const LIGHT_HEIGHT = 22;
  const lightCanvas = document.createElement("canvas");
  lightCanvas.width = W;
  lightCanvas.height = LIGHT_HEIGHT;
  const lightContext = lightCanvas.getContext("2d");
  const lightImage = lightContext.createImageData(W, LIGHT_HEIGHT);
  const lightPixels = new Uint32Array(lightImage.data.buffer);
  const litBus = document.createElement("canvas");

  // Dithered mask of the lamplight along the road; the bus shows its lit colours only inside it.
  function updateBusLight() {
    if (!isDark()) return;
    for (let y = 0; y < LIGHT_HEIGHT; y += 1) {
      for (let x = 0; x < W; x += 1) {
        const amount = light[(y + LIGHT_TOP) * W + x];
        lightPixels[y * W + x] = amount > BAYER[(y & 3) * 4 + (x & 3)] ? 0xffffffff : 0;
      }
    }
    lightContext.putImageData(lightImage, 0, 0);
  }

  function prepareSprites() {
    const key = [scale, state.phase, isWet()].join();
    if (key === spriteKey) return;
    spriteKey = key;
    const options = { phase: state.phase, wet: isWet(), scale, bayer: BAYER };
    sprites = {
      bus: window.PixelVehicles.sprite("bus", options),
      lit: window.PixelVehicles.sprite("bus", { ...options, lamplit: true }),
      plane: window.PixelVehicles.sprite("plane", options)
    };
    litBus.width = sprites.bus.width;
    litBus.height = sprites.bus.height;
  }

  function drawVehicles() {
    vehicles.clearRect(0, 0, vehicleCanvas.width, vehicleCanvas.height);
    const planeX = planePosition() * scale;
    vehicles.drawImage(sprites.plane, planeX, PLANE_Y * scale);
    if (Math.floor(clock * 1.6) % 2 === 0) {
      vehicles.fillStyle = isDark() ? "#ff8a70" : "#f2a45f";
      vehicles.fillRect(planeX + PLANE.width * 0.58 * scale, (PLANE_Y + PLANE.height * 0.78) * scale, scale, scale);
    }

    const x = busPosition() * scale;
    const y = (WHEELS + 1 - BUS.height) * scale;
    vehicles.drawImage(sprites.bus, x, y);
    if (!isDark()) return;
    const context = litBus.getContext("2d");
    context.globalCompositeOperation = "copy";
    context.imageSmoothingEnabled = false;
    context.drawImage(lightCanvas, -x, LIGHT_TOP * scale - y, W * scale, LIGHT_HEIGHT * scale);
    context.globalCompositeOperation = "source-in";
    context.drawImage(sprites.lit, 0, 0);
    vehicles.drawImage(litBus, x, y);
  }

  // Scale by whole device pixels only; uneven scaling would turn the dither into moiré.
  function resize() {
    const ratio = window.devicePixelRatio || 1;
    const next = Math.max(1, Math.ceil(art.clientWidth * ratio / W), Math.ceil(art.clientHeight * ratio / H));
    holder.style.width = `${W * next / ratio}px`;
    holder.style.height = `${H * next / ratio}px`;
    if (next === scale) return;
    scale = next;
    vehicleCanvas.width = W * scale;
    vehicleCanvas.height = H * scale;
  }

  function advance() {
    frame += 1;
    if (state.condition === "rain") updateRain();
    if (state.condition === "snow") updateSnow();
  }

  function drawAll() {
    prepareSprites();
    drawBack();
    drawFront();
    drawVehicles();
  }

  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  let ready = false;
  let visible = true;
  let request = 0;
  let previous = 0;
  let pending = 0;

  function tick(now) {
    request = window.requestAnimationFrame(tick);
    const elapsed = Math.min(100, now - previous);
    previous = now;
    clock += elapsed / 1000;
    pending += elapsed;
    if (pending >= FRAME_MS) {
      pending %= FRAME_MS;
      advance();
      drawBack();
      drawFront();
    }
    drawVehicles();
  }

  function schedule() {
    window.cancelAnimationFrame(request);
    if (!ready || !visible || reducedMotion.matches) return;
    previous = window.performance.now();
    request = window.requestAnimationFrame(tick);
  }

  new ResizeObserver(() => {
    resize();
    if (ready) drawAll();
  }).observe(art);
  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    schedule();
  }).observe(art);
  reducedMotion.addEventListener("change", schedule);

  // sun: scene position; moon: fraction of the lunar cycle, 0 = new, 0.5 = full.
  function update(next) {
    const changed = next.condition !== state.condition;
    Object.assign(state, next);
    buildColors();
    // Start mid-shower, with drops all over the scene.
    if (changed) for (let step = 0; step < 60; step += 1) advance();
    resize();
    ready = true;
    drawAll();
    schedule();
  }

  return { update };
})();
