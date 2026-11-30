// Vẽ khung hình video cổ phong lên canvas 1080×1920. Mọi thứ đều vẽ bằng code, không dùng ảnh.
// Bố cục chừa chỗ cho giao diện TikTok: ~130px trên cùng, ~380px dưới cùng, ~140px mép phải.

export const VIDEO_W = 1080;
export const VIDEO_H = 1920;

export type SegmentKind = "title" | "body" | "outro";
export type Segment = { kind: SegmentKind; text: string; start: number; end: number };

export type SceneInfo = {
  storyTitle: string;
  chapterLabel: string; // "Chương 3"
  chapterTitle: string;
  outroHeadline: string; // "Đọc tiếp Chương 4"
  domain: string;
  duration: number;
  fonts: { serif: string; sans: string };
};

const C = {
  paper: "#f4ead6",
  paper2: "#eadbbd",
  paper3: "#fbf6ea",
  ink: "#2a1712",
  inkSoft: "#5b4336",
  son: "#9b1c1c",
  sonDark: "#6b0f13",
  sonDeep: "#4a090c",
  sonLight: "#c23a2b",
  gold: "#c9a14a",
  goldDark: "#8d6a22",
  goldLight: "#e9d29a",
};

// Khung cuộn giấy chứa phụ đề
const PANEL = { x: 100, y: 500, w: 880, h: 920 };
const TEXT_BOX = { x: 170, y: 570, w: 740, h: 780 };
const FADE = 0.28;

type Canvas2D = CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D;

function makeCanvas(w: number, h: number) {
  const c = new OffscreenCanvas(w, h);
  const ctx = c.getContext("2d");
  if (!ctx) throw new Error("Trình duyệt không hỗ trợ canvas");
  return [c, ctx] as const;
}

/** Số ngẫu nhiên có hạt giống: mỗi lần dựng video ra cùng một khung cảnh */
function seeded(seed: number) {
  return () => {
    seed |= 0;
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Ngắt dòng theo từ cho vừa chiều rộng */
function wrap(ctx: Canvas2D, text: string, maxWidth: number) {
  const lines: string[] = [];
  let line = "";
  for (const word of text.split(/\s+/).filter(Boolean)) {
    const test = line ? `${line} ${word}` : word;
    if (ctx.measureText(test).width > maxWidth && line) {
      lines.push(line);
      line = word;
    } else {
      line = test;
    }
  }
  if (line) lines.push(line);
  return lines;
}

/** Chọn cỡ chữ lớn nhất mà đoạn chữ vẫn vừa khung */
function fitText(ctx: Canvas2D, text: string, font: (size: number) => string, sizes: number[], maxWidth: number, maxHeight: number, lineHeight = 1.5) {
  for (const size of sizes) {
    ctx.font = font(size);
    const lines = wrap(ctx, text, maxWidth);
    if (lines.length * size * lineHeight <= maxHeight) return { size, lines };
  }
  const size = sizes[sizes.length - 1];
  ctx.font = font(size);
  return { size, lines: wrap(ctx, text, maxWidth) };
}

function roundRect(ctx: Canvas2D, x: number, y: number, w: number, h: number, r: number) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
}

function drawSeal(ctx: Canvas2D, cx: number, cy: number, size: number, serif: string) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(-0.05);
  roundRect(ctx, -size / 2, -size / 2, size, size, 4);
  ctx.fillStyle = C.sonLight;
  ctx.fill();
  ctx.lineWidth = 3;
  ctx.strokeStyle = C.goldLight;
  ctx.stroke();
  ctx.strokeStyle = "rgba(107,15,19,0.7)";
  ctx.lineWidth = 2;
  ctx.strokeRect(-size / 2 + 5, -size / 2 + 5, size - 10, size - 10);
  ctx.fillStyle = C.paper3;
  ctx.font = `700 ${size * 0.6}px ${serif}, "Microsoft YaHei", "SimSun", serif`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText("夢", 0, size * 0.03);
  ctx.restore();
}

/** Lớp nền tĩnh: trời đêm, trăng, đầu trang (logo + tên truyện), khung chân trang */
function buildBackground(info: SceneInfo) {
  const [c, ctx] = makeCanvas(VIDEO_W, VIDEO_H);
  const { serif, sans } = info.fonts;

  const sky = ctx.createLinearGradient(0, 0, 0, VIDEO_H);
  sky.addColorStop(0, "#14070a");
  sky.addColorStop(0.45, C.sonDeep);
  sky.addColorStop(0.8, "#2b0d0c");
  sky.addColorStop(1, "#120806");
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, VIDEO_W, VIDEO_H);

  // trăng
  const moon = { x: 930, y: 105, r: 58 }; // đặt cao để không đè lên tên truyện
  const glow = ctx.createRadialGradient(moon.x, moon.y, moon.r * 0.6, moon.x, moon.y, moon.r * 3.2);
  glow.addColorStop(0, "rgba(233,210,154,0.35)");
  glow.addColorStop(1, "rgba(233,210,154,0)");
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, VIDEO_W, 700);
  const disc = ctx.createRadialGradient(moon.x - 20, moon.y - 20, 10, moon.x, moon.y, moon.r);
  disc.addColorStop(0, "#fff6dc");
  disc.addColorStop(1, "#e3c787");
  ctx.fillStyle = disc;
  ctx.beginPath();
  ctx.arc(moon.x, moon.y, moon.r, 0, Math.PI * 2);
  ctx.fill();

  // sao lấp lánh nhẹ
  const rand = seeded(7);
  for (let i = 0; i < 70; i++) {
    ctx.fillStyle = `rgba(251,246,234,${0.15 + rand() * 0.35})`;
    ctx.beginPath();
    ctx.arc(rand() * VIDEO_W, rand() * 480, rand() * 1.8 + 0.4, 0, Math.PI * 2);
    ctx.fill();
  }

  // đầu trang: con dấu + tên web
  ctx.textBaseline = "middle";
  ctx.font = `600 30px ${sans}`;
  ctx.letterSpacing = "8px";
  const brand = "MỘNG LINH CÁC";
  const brandW = ctx.measureText(brand).width;
  const sealSize = 56;
  const startX = (VIDEO_W - (sealSize + 22 + brandW)) / 2;
  drawSeal(ctx, startX + sealSize / 2, 190, sealSize, serif);
  ctx.fillStyle = C.gold;
  ctx.textAlign = "left";
  ctx.fillText(brand, startX + sealSize + 22, 192);
  ctx.letterSpacing = "0px";

  // tên truyện
  ctx.textAlign = "center";
  ctx.shadowColor = "rgba(0,0,0,0.6)";
  ctx.shadowBlur = 18;
  const title = fitText(ctx, info.storyTitle, (s) => `700 ${s}px ${serif}`, [68, 60, 54, 48], 900, 170, 1.2);
  ctx.font = `700 ${title.size}px ${serif}`;
  ctx.fillStyle = C.goldLight;
  const lines = title.lines.slice(0, 2);
  const titleTop = 330 - ((lines.length - 1) * title.size * 1.2) / 2;
  lines.forEach((l, i) => ctx.fillText(l, VIDEO_W / 2, titleTop + i * title.size * 1.2));
  ctx.shadowBlur = 0;

  // hoa văn ngăn cách dưới tên truyện
  const divY = 440;
  ctx.strokeStyle = "rgba(201,161,74,0.7)";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(300, divY);
  ctx.lineTo(500, divY);
  ctx.moveTo(580, divY);
  ctx.lineTo(780, divY);
  ctx.stroke();
  ctx.fillStyle = C.gold;
  ctx.save();
  ctx.translate(VIDEO_W / 2, divY);
  ctx.rotate(Math.PI / 4);
  ctx.fillRect(-9, -9, 18, 18);
  ctx.restore();
  return c;
}

/** Cuộn giấy có trục gỗ, viền nhũ vàng và chữ "夢" chìm */
function buildPanel(info: SceneInfo) {
  const [c, ctx] = makeCanvas(VIDEO_W, VIDEO_H);
  const { x, y, w, h } = PANEL;

  ctx.save();
  ctx.shadowColor = "rgba(0,0,0,0.55)";
  ctx.shadowBlur = 50;
  ctx.shadowOffsetY = 16;
  const paper = ctx.createLinearGradient(0, y, 0, y + h);
  paper.addColorStop(0, C.paper3);
  paper.addColorStop(0.5, C.paper);
  paper.addColorStop(1, C.paper2);
  ctx.fillStyle = paper;
  ctx.fillRect(x, y, w, h);
  ctx.restore();

  // vân giấy dó
  const rand = seeded(42);
  for (let i = 0; i < 2600; i++) {
    ctx.fillStyle = `rgba(91,67,54,${rand() * 0.06})`;
    ctx.fillRect(x + rand() * w, y + rand() * h, rand() * 3 + 1, rand() * 1.5 + 0.5);
  }
  // ố vàng ở mép
  const edge = ctx.createRadialGradient(x + w / 2, y + h / 2, h * 0.35, x + w / 2, y + h / 2, h * 0.75);
  edge.addColorStop(0, "rgba(141,106,34,0)");
  edge.addColorStop(1, "rgba(141,106,34,0.22)");
  ctx.fillStyle = edge;
  ctx.fillRect(x, y, w, h);

  // chữ chìm
  ctx.fillStyle = "rgba(155,28,28,0.05)";
  ctx.font = `700 560px ${info.fonts.serif}, "Microsoft YaHei", "SimSun", serif`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText("夢", x + w / 2, y + h / 2 + 20);

  // viền đôi + góc hoa văn
  ctx.strokeStyle = C.gold;
  ctx.lineWidth = 3;
  ctx.strokeRect(x + 22, y + 36, w - 44, h - 72);
  ctx.lineWidth = 1.2;
  ctx.strokeRect(x + 32, y + 46, w - 64, h - 92);
  ctx.fillStyle = C.son;
  for (const [cx, cy] of [
    [x + 22, y + 36],
    [x + w - 22, y + 36],
    [x + 22, y + h - 36],
    [x + w - 22, y + h - 36],
  ]) {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(Math.PI / 4);
    ctx.fillRect(-8, -8, 16, 16);
    ctx.restore();
  }

  // trục cuộn trên và dưới
  for (const ry of [y - 22, y + h - 22]) {
    const rod = ctx.createLinearGradient(0, ry, 0, ry + 44);
    rod.addColorStop(0, C.sonDeep);
    rod.addColorStop(0.45, C.sonLight);
    rod.addColorStop(1, C.sonDeep);
    ctx.fillStyle = rod;
    roundRect(ctx, x - 30, ry, w + 60, 44, 10);
    ctx.fill();
    ctx.strokeStyle = C.goldDark;
    ctx.lineWidth = 2;
    ctx.stroke();
    for (const ex of [x - 46, x + w + 46]) {
      const cap = ctx.createRadialGradient(ex - 5, ry + 17, 2, ex, ry + 22, 24);
      cap.addColorStop(0, C.goldLight);
      cap.addColorStop(1, C.goldDark);
      ctx.fillStyle = cap;
      ctx.beginPath();
      ctx.arc(ex, ry + 22, 24, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  return c;
}

/** Một dải núi thủy mặc, rộng gấp đôi khung hình và nối liền hai đầu để trôi vô tận */
function buildMountain(seed: number, baseY: number, amp: number, color: string, alpha: number) {
  const width = VIDEO_W * 2;
  const [c, ctx] = makeCanvas(width, VIDEO_H);
  const rand = seeded(seed);
  const waves = [1, 2, 3, 5, 8, 13].map((k) => ({ k, a: amp / k ** 0.8, p: rand() * Math.PI * 2 }));
  const ridge = (px: number) => baseY - waves.reduce((s, wv) => s + wv.a * Math.sin((2 * Math.PI * wv.k * px) / width + wv.p), 0);

  ctx.beginPath();
  ctx.moveTo(0, VIDEO_H);
  for (let px = 0; px <= width; px += 6) ctx.lineTo(px, ridge(px));
  ctx.lineTo(width, VIDEO_H);
  ctx.closePath();
  const fill = ctx.createLinearGradient(0, baseY - amp * 2, 0, VIDEO_H);
  fill.addColorStop(0, color);
  fill.addColorStop(0.55, color);
  fill.addColorStop(1, "rgba(18,8,6,0.95)");
  ctx.globalAlpha = alpha;
  ctx.fillStyle = fill;
  ctx.fill();
  return c;
}

type Petal = { x: number; y: number; speed: number; sway: number; swayF: number; phase: number; rot: number; spin: number; size: number; color: string; front: boolean };

function makePetals() {
  const rand = seeded(2024);
  const colors = ["#f3c1c4", "#e7a3a8", "#d9686f", "#f7dede", "#c94b55"];
  return Array.from({ length: 38 }, (_, i): Petal => ({
    x: rand() * VIDEO_W,
    y: rand() * VIDEO_H,
    speed: 45 + rand() * 60,
    sway: 20 + rand() * 50,
    swayF: 0.4 + rand() * 0.8,
    phase: rand() * Math.PI * 2,
    rot: rand() * Math.PI * 2,
    spin: (rand() - 0.5) * 2.4,
    size: 10 + rand() * 14,
    color: colors[Math.floor(rand() * colors.length)],
    front: i % 4 === 0,
  }));
}

function drawPetal(ctx: Canvas2D, p: Petal, t: number) {
  const span = VIDEO_H + 120;
  const y = ((p.y + p.speed * t) % span) - 60;
  const x = (((p.x + t * 18 + Math.sin(t * p.swayF + p.phase) * p.sway) % (VIDEO_W + 80)) + VIDEO_W + 80) % (VIDEO_W + 80) - 40;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(p.rot + p.spin * t);
  ctx.scale(1, 0.35 + 0.65 * Math.abs(Math.cos(t * p.swayF * 1.7 + p.phase))); // lật cánh
  ctx.globalAlpha = p.front ? 0.9 : 0.7;
  ctx.fillStyle = p.color;
  const s = p.size;
  ctx.beginPath();
  ctx.moveTo(0, -s);
  ctx.quadraticCurveTo(s * 0.9, -s * 0.2, 0, s);
  ctx.quadraticCurveTo(-s * 0.9, -s * 0.2, 0, -s);
  ctx.fill();
  ctx.restore();
}

/** Vẽ nội dung một phân đoạn (câu truyện, màn mở đầu hoặc màn kết) lên một lớp riêng */
function buildSegmentLayer(info: SceneInfo, seg: Segment) {
  const { w, h } = TEXT_BOX;
  const [c, ctx] = makeCanvas(w, h);
  const { serif, sans } = info.fonts;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  const cx = w / 2;

  if (seg.kind === "body") {
    const { size, lines } = fitText(ctx, seg.text, (s) => `400 ${s}px ${serif}`, [56, 52, 48, 44, 40, 36], w, h);
    const lh = size * 1.5;
    ctx.font = `400 ${size}px ${serif}`;
    ctx.fillStyle = C.ink;
    const top = h / 2 - ((lines.length - 1) * lh) / 2;
    lines.forEach((l, i) => ctx.fillText(l, cx, top + i * lh));
    return c;
  }

  if (seg.kind === "title") {
    ctx.fillStyle = C.son;
    ctx.font = `600 44px ${sans}`;
    ctx.letterSpacing = "6px";
    ctx.fillText(info.chapterLabel.toUpperCase(), cx, info.chapterTitle ? h / 2 - 140 : h / 2);
    ctx.letterSpacing = "0px";
    if (info.chapterTitle) {
      const { size, lines } = fitText(ctx, info.chapterTitle, (s) => `700 ${s}px ${serif}`, [76, 68, 60, 52], w - 40, 300, 1.3);
      ctx.font = `700 ${size}px ${serif}`;
      ctx.fillStyle = C.ink;
      const top = h / 2 + 10 - ((lines.length - 1) * size * 1.3) / 2;
      lines.forEach((l, i) => ctx.fillText(l, cx, top + i * size * 1.3));
      ctx.fillStyle = C.gold;
      ctx.fillRect(cx - 90, h / 2 - 85, 180, 3);
    }
    return c;
  }

  // màn kết: mời đọc tiếp trên web
  ctx.fillStyle = C.inkSoft;
  ctx.font = `400 42px ${serif}`;
  ctx.fillText("Muốn biết chuyện gì xảy ra tiếp?", cx, h / 2 - 230);
  const head = fitText(ctx, info.outroHeadline, (s) => `700 ${s}px ${serif}`, [80, 72, 64, 56, 50], w - 20, 100, 1.2);
  ctx.font = `700 ${head.size}px ${serif}`;
  ctx.fillStyle = C.son;
  const headTop = h / 2 - 110 - ((head.lines.length - 1) * head.size * 1.2) / 2;
  head.lines.forEach((l, i) => ctx.fillText(l, cx, headTop + i * head.size * 1.2));
  ctx.fillStyle = C.inkSoft;
  ctx.font = `400 40px ${serif}`;
  ctx.fillText("tại", cx, h / 2 + 10);

  {
    const dom = fitText(ctx, info.domain || "Mộng Linh Các", (s) => `700 ${s}px ${sans}`, [52, 46, 40, 34, 30], w - 120, 80, 1);
    ctx.font = `700 ${dom.size}px ${sans}`;
    const dw = Math.min(w - 20, ctx.measureText(dom.lines[0]).width + 80);
    roundRect(ctx, cx - dw / 2, h / 2 + 60, dw, 104, 52);
    ctx.fillStyle = C.son;
    ctx.fill();
    ctx.strokeStyle = C.gold;
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.fillStyle = C.goldLight;
    ctx.fillText(dom.lines.join(" "), cx, h / 2 + 113);
  }
  ctx.fillStyle = C.inkSoft;
  ctx.font = `500 36px ${sans}`;
  ctx.fillText("Hoặc tìm “Mộng Linh Các” trên Google", cx, h / 2 + 250);
  return c;
}

export function createScene(ctx: CanvasRenderingContext2D, info: SceneInfo, segments: Segment[]) {
  const background = buildBackground(info);
  const panel = buildPanel(info);
  const mountains = [
    { img: buildMountain(11, 1330, 90, "#3a1612", 0.75), speed: 6 },
    { img: buildMountain(23, 1520, 110, "#24100d", 0.9), speed: 14 },
    { img: buildMountain(37, 1700, 120, "#150907", 1), speed: 26 },
  ];
  const petals = makePetals();
  const layers = new Map<number, OffscreenCanvas>();
  const starts = segments.map((s) => s.start);

  function layer(i: number) {
    let l = layers.get(i);
    if (!l) {
      l = buildSegmentLayer(info, segments[i]);
      layers.set(i, l);
      // chỉ giữ vài lớp gần nhất cho đỡ tốn bộ nhớ
      for (const k of layers.keys()) if (k < i - 1 || k > i + 1) layers.delete(k);
    }
    return l;
  }

  /** Phân đoạn đang hiện: câu gần nhất đã bắt đầu (giữ nguyên chữ trong lúc ngừng giữa hai câu) */
  function activeIndex(t: number) {
    let lo = 0;
    let hi = starts.length - 1;
    let ans = -1;
    while (lo <= hi) {
      const mid = (lo + hi) >> 1;
      if (starts[mid] <= t) {
        ans = mid;
        lo = mid + 1;
      } else hi = mid - 1;
    }
    return ans;
  }

  function drawFooter() {
    const label = info.domain ? `ĐỌC TRỌN BỘ TẠI  ${info.domain}` : "ĐỌC TRỌN BỘ TẠI MỘNG LINH CÁC";
    ctx.font = `600 32px ${info.fonts.sans}`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    const w = Math.min(VIDEO_W - 120, ctx.measureText(label).width + 70);
    roundRect(ctx, (VIDEO_W - w) / 2, 1478, w, 66, 33);
    ctx.fillStyle = "rgba(20,7,10,0.6)";
    ctx.fill();
    ctx.strokeStyle = "rgba(201,161,74,0.8)";
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.fillStyle = C.goldLight;
    ctx.fillText(label, VIDEO_W / 2, 1512, VIDEO_W - 160);
  }

  return function draw(t: number) {
    ctx.globalAlpha = 1;
    ctx.drawImage(background, 0, 0);

    for (const m of mountains) {
      const off = (t * m.speed) % (VIDEO_W * 2);
      ctx.drawImage(m.img, -off, 0);
      ctx.drawImage(m.img, VIDEO_W * 2 - off, 0);
    }

    // sương trôi
    for (let i = 0; i < 3; i++) {
      const mx = ((t * (10 + i * 6) + i * 500) % (VIDEO_W + 900)) - 450;
      const my = 1380 + i * 150;
      const mist = ctx.createRadialGradient(mx, my, 20, mx, my, 420);
      mist.addColorStop(0, "rgba(251,246,234,0.09)");
      mist.addColorStop(1, "rgba(251,246,234,0)");
      ctx.fillStyle = mist;
      ctx.fillRect(mx - 420, my - 420, 840, 840);
    }

    for (const p of petals) if (!p.front) drawPetal(ctx, p, t);
    ctx.globalAlpha = 1;
    ctx.drawImage(panel, 0, 0);

    // chữ: hiện dần câu mới, câu cũ mờ đi
    const i = activeIndex(t);
    if (i >= 0) {
      const k = Math.min(1, (t - segments[i].start) / FADE);
      if (k < 1 && i > 0) {
        ctx.globalAlpha = 1 - k;
        ctx.drawImage(layer(i - 1), TEXT_BOX.x, TEXT_BOX.y);
      }
      ctx.globalAlpha = k;
      ctx.drawImage(layer(i), TEXT_BOX.x, TEXT_BOX.y + (1 - k) * 14);
      ctx.globalAlpha = 1;
    }

    // thanh tiến độ dưới cuộn giấy
    const barX = PANEL.x + 40;
    const barW = PANEL.w - 80;
    ctx.fillStyle = "rgba(201,161,74,0.25)";
    ctx.fillRect(barX, 1452, barW, 5);
    ctx.fillStyle = C.gold;
    ctx.fillRect(barX, 1452, barW * Math.min(1, t / info.duration), 5);

    drawFooter();
    for (const p of petals) if (p.front) drawPetal(ctx, p, t);

    // mở màn từ tối
    if (t < 0.8) {
      ctx.globalAlpha = 1 - t / 0.8;
      ctx.fillStyle = "#000";
      ctx.fillRect(0, 0, VIDEO_W, VIDEO_H);
    }
    ctx.globalAlpha = 1;
  };
}

/** Lấy tên font đã nạp bằng next/font (Noto Serif, Be Vietnam Pro) và chờ font tải xong để canvas vẽ đúng dấu tiếng Việt */
export async function loadVideoFonts() {
  const css = getComputedStyle(document.documentElement);
  const serif = css.getPropertyValue("--font-noto-serif").trim() || "serif";
  const sans = css.getPropertyValue("--font-be-vietnam").trim() || "sans-serif";
  const sample = "Chương Mộng Linh Các ạẠđĐ";
  await Promise.all(
    [`400 40px ${serif}`, `600 40px ${serif}`, `700 40px ${serif}`, `500 40px ${sans}`, `600 40px ${sans}`, `700 40px ${sans}`].map((f) =>
      document.fonts.load(f, sample).catch(() => []),
    ),
  );
  return { serif, sans };
}
