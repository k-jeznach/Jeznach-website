// The route 110 bus and the airplane. Their artwork is finer than the scene, so each is painted into
// a sprite at screen resolution, given the scene's dithered shading, and then moved smoothly.
window.PixelVehicles = (() => {
  // [colour name or value, path, opacity, stroke width]
  const BUS = [
    ["red", "M2 308h70l5 2 2 4v17l-3 2H2l-2-2v-21z"],
    ["body", "M1 309h74l2 2H1zm0 16h77v4H1z"],
    ["body", "M5 307h8l2 1H4zm24-1h14l2 2H27z"],
    ["display", "M1 313h75l2 2v10H1z"],
    ["window", "M2 314h4v10H2zm14 0h8v10h-8zm9 0h8v10h-8zm18 0h8v10h-8zm9 0h8v10h-8zm17 0h6l2 2v8h-8z"],
    ["#dbe7dc", "M3 315h2v1H3zm14 0h6v1h-6zm9 0h6v1h-6zm18 0h6v1h-6zm9 0h6v1h-6zm17 0h4v1h-4z", 0.5],
    ["display", "M7 313h8v19H7zm27 0h8v19h-8zm27 0h7v19h-7z"],
    ["window", "M8 314h3v14H8zm4 0h2v14h-2zm23 0h3v14h-3zm4 0h2v14h-2zm23 0h2v14h-2zm3 0h2v14h-2z"],
    ["#d4b768", "m9 320 2 2m25-2 2 2m27-2 2 2", 1, 0.6],
    ["red", "M2 311h75v1H2z"],
    ["display", "M52 306.5h16v6.5h-16z"],
    ["#5986a3", "M46 309h2v2h-2z"],
    ["red", "M1 331h78v2H1z"],
    ["wheel", "M15.2 332a4.8 4.8 0 1 0 9.6 0a4.8 4.8 0 1 0 -9.6 0z"],
    ["wheel", "M52.2 332a4.8 4.8 0 1 0 9.6 0a4.8 4.8 0 1 0 -9.6 0z"],
    ["#9ca9a8", "M17.1 332a2.9 2.9 0 1 0 5.8 0a2.9 2.9 0 1 0 -5.8 0z"],
    ["#9ca9a8", "M54.1 332a2.9 2.9 0 1 0 5.8 0a2.9 2.9 0 1 0 -5.8 0z"],
    ["wheel", "M18.5 332a1.5 1.5 0 1 0 3 0a1.5 1.5 0 1 0 -3 0z"],
    ["red", "M55.5 332a1.5 1.5 0 1 0 3 0a1.5 1.5 0 1 0 -3 0z"],
    ["light", "M2 329h2v1H2zm72-1h3v2h-3z", 0.68]
  ];
  // Airliner facing right: far wing, fuselage, fin, near wing and engine, back to front.
  const PLANE = [
    ["far", "M53 14.5 43 8.2h3.4L64 14.5z"],
    ["far", "M6 15 1.5 12.2h3L14 15z"],
    ["tail", "M5.5 15.4 1 1h8.2L23 14.2z"],
    ["belly", "M2.7 6.4h12.1l3.1 3H3.6z"],
    ["body", "M3 15.6 15 13.4h65c7 0 12 2.6 14.6 5.8-2.2 3-7.6 4.5-14.6 4.5H31C20.5 23.4 10 20 3 16.8z"],
    ["shine", "M14 13.6 15 13.4h65c4 0 7.4.8 10 2.1H17z"],
    ["belly", "M15.5 20.9h77.2c-2.9 1.9-7.3 2.8-12.7 2.8H31c-5.6-.2-11-1.2-15.5-2.8z"],
    ["window", "M25 16h1.7v2.1h-1.7zM28.6 16h1.7v2.1h-1.7zM32.2 16h1.7v2.1h-1.7zM35.8 16h1.7v2.1h-1.7zM39.4 16h1.7v2.1h-1.7zM43 16h1.7v2.1h-1.7zM46.6 16h1.7v2.1h-1.7zM50.2 16h1.7v2.1h-1.7zM53.8 16h1.7v2.1h-1.7zM57.4 16h1.7v2.1h-1.7zM61 16h1.7v2.1h-1.7zM64.6 16h1.7v2.1h-1.7zM68.2 16h1.7v2.1h-1.7zM71.8 16h1.7v2.1h-1.7zM75.4 16h1.7v2.1h-1.7z"],
    ["shade", "M21.8 15.4h1.4v5h-1.4zm58 0h1.4v5h-1.4z"],
    ["glass", "M84.4 15.3h4.2l3.1 2.3h-6.7z"],
    ["shade", "M4 16.2h13.5L6 20.2H.5z"],
    ["body", "M50 23.6h9.5c2.2 0 3.3 1.3 3.3 2.9s-1.1 2.9-3.3 2.9H52l-5-2.2z"],
    ["tail", "M53.5 23.6h2.5v5.8h-2.5z"],
    ["glass", "M59.8 23.6c2 .1 3 1.4 3 2.9s-1 2.8-3 2.9z"],
    ["shade", "M43 19.6h19.5L35.5 29.2H29z"],
    ["shine", "M62.5 19.6 35.5 29.2h-1.8L59 19.6z"],
    ["tail", "M29 29.2 26.2 23.8h2.3l4.7 5.4z"],
    ["highlight", "M60.5 19.8h2.4v1.6h-2.4z"]
  ];
  const COLORS = {
    bus: {
      body: "#f2efe5", red: "#d74746", window: "#394951", display: "#18242b", light: "#fff0b2", wheel: "#17262e"
    },
    plane: {
      body: "#f2ebd2", shine: "#fffaf0", tail: "#ec8650", belly: "#c94450", window: "#3e6b83", glass: "#2f4c60",
      shade: "#91a3aa", far: "#71838b", highlight: "#f2a45f"
    }
  };
  // Daylight colour that falls on the vehicles. Everything that glows ignores it.
  const AMBIENT = {
    day: [1, 1, 1],
    dawn: [1, 0.85, 0.8],
    sunset: [1, 0.78, 0.7],
    dusk: [0.62, 0.58, 0.76],
    night: [0.34, 0.41, 0.55]
  };
  const LAMP_LIGHT = [1, 0.88, 0.62];
  const SHAPES = {
    bus: { paths: BUS, left: 0, top: 305, width: 79, height: 33 },
    plane: { paths: PLANE, left: 0, top: 0, width: 96, height: 30 }
  };
  const UNIT = 0.45; // scene pixels per artwork unit

  function tint(hex, light) {
    const channels = [1, 3, 5].map((at, index) => Math.round(parseInt(hex.slice(at, at + 2), 16) * light[index]));
    return `rgb(${channels.join(" ")})`;
  }

  // lamplit renders the sprite as it looks under a street lamp instead of in ambient light.
  function sprite(kind, { phase, wet, scale, bayer, lamplit = false }) {
    const { paths, left, top, width, height } = SHAPES[kind];
    const dark = phase === "night" || phase === "dusk";
    const ambient = lamplit ? LAMP_LIGHT : AMBIENT[phase].map((channel) => channel * (wet && !dark ? 0.86 : 1));
    const canvas = document.createElement("canvas");
    canvas.width = Math.ceil(width * UNIT * scale);
    canvas.height = Math.ceil(height * UNIT * scale);
    const context = canvas.getContext("2d");
    context.save();
    context.scale(UNIT * scale, UNIT * scale);
    if (kind === "plane") {
      context.translate(width, 0);
      context.scale(-1, 1);
    }
    context.translate(-left, -top);
    paths.forEach(([name, path, opacity = 1, stroke]) => {
      const glows = dark && (name === "light" || name === "highlight" || name === "window");
      const color = tint(glows ? "#f4cf7c" : COLORS[kind][name] || name, glows ? [1, 1, 1] : ambient);
      context.globalAlpha = opacity;
      if (stroke) {
        context.strokeStyle = color;
        context.lineWidth = stroke;
        context.stroke(new Path2D(path));
      } else {
        context.fillStyle = color;
        context.fill(new Path2D(path));
      }
    });
    context.globalAlpha = 1;
    context.fillStyle = "#ffdf78";
    if (kind === "bus") {
      ["M54.5 307.5h2v4.6h-1.2v-3.4h-.8z", "M58 307.5h2v4.6h-1.2v-3.4H58z", "M62 307.5h4v4.6h-4zm1.2 1.1v2.4h1.6v-2.4z"]
        .forEach((digit) => context.fill(new Path2D(digit), "evenodd"));
    }
    context.restore();

    // Dithered shade: light from above, darker towards the skirt or belly.
    context.globalCompositeOperation = "source-atop";
    const cell = Math.max(1, Math.round(scale / 2));
    const columns = Math.ceil(canvas.width / cell);
    const rows = Math.ceil(canvas.height / cell);
    for (let row = 0; row < rows; row += 1) {
      for (let column = 0; column < columns; column += 1) {
        const down = row / rows;
        // The slim fuselage would drown in heavy dither, so the plane is shaded only from below.
        const shade = kind === "bus"
          ? Math.max(0, down - 0.35) * 0.95 + Math.max(0, 0.4 - column / columns) * 0.5
          : Math.max(0, down - 0.6) * 0.9;
        const threshold = bayer[(row & 3) * 4 + (column & 3)];
        if (shade > threshold) context.fillStyle = "rgb(12 20 34 / 34%)";
        else if (kind === "bus" && !dark && down < 0.3 && 0.45 - down > threshold) context.fillStyle = "rgb(255 248 220 / 30%)";
        else continue;
        context.fillRect(column * cell, row * cell, cell, cell);
      }
    }
    return canvas;
  }

  const size = (kind) => ({ width: SHAPES[kind].width * UNIT, height: SHAPES[kind].height * UNIT });
  return { sprite, bus: size("bus"), plane: size("plane") };
})();
