/* 모든 버전(maintweet-v4의 페이지 · MP3, 이 저장소의 백코폰 · 슬라이드폰)이 같이 쓰는 색 설정 + 번지는 하트 배경 */
(() => {
  "use strict";
  // 기본 = 주신 이미지 톤(하늘색 + 흰 하트) 고정, 그 외엔 2색 그라데이션
  const IMAGE_TONE = { mode: "image", name: "기본", a: "#9fd9f0", b: "#d3f0fb" };
  const GRADIENTS = [
    { name: "슈팅스타", a: "#9fd9f0", b: "#ffc4df" },
    { name: "블루레몬", a: "#7ab8ff", b: "#ffe680" },
    { name: "모노톤", a: "#b9bec8", b: "#eceef2" },
  ];
  const DEFAULT_COLORS = { ...IMAGE_TONE };

  // 예전 버전 색 설정(테마/단색 등)은 기본 이미지 톤으로
  const normalizeColors = (c) => {
    if (!c || !["image", "gradient"].includes(c.mode)) return { ...DEFAULT_COLORS };
    if (c.name === "레몬소다") return { ...c, name: "블루레몬" };
    return c;
  };
  const PATTERNS = ["grid", "dots"];
  const normalizePattern = (p) => (PATTERNS.includes(p) ? p : "grid");
  // 배경 무늬 모양: 하트(기본) / 별
  const SHAPES = ["heart", "star"];
  const normalizeShape = (s) => (SHAPES.includes(s) ? s : "heart");
  let currentShape = "heart";
  const setShape = (s) => { currentShape = normalizeShape(s); };


  const HEART = "M0 0.78C-0.14 0.64-1 0.2-1-0.3C-1-0.72-0.64-0.96-0.31-0.93C-0.13-0.91-0.04-0.8 0-0.66C0.04-0.8 0.13-0.91 0.31-0.93C0.64-0.96 1-0.72 1-0.3C1 0.2 0.14 0.64 0 0.78Z";
  // 통통한 별 (꼭짓점 5개, 위쪽이 뾰족) — 하트처럼 가운데가 0,0
  const STAR = (() => {
    const pts = [];
    for (let i = 0; i < 10; i++) {
      const r = i % 2 === 0 ? 1 : 0.5;
      const ang = -Math.PI / 2 + (i * Math.PI) / 5;
      pts.push(`${(r * Math.cos(ang)).toFixed(3)} ${(r * Math.sin(ang) + 0.1).toFixed(3)}`);
    }
    return "M" + pts.join("L") + "Z";
  })();
  const SPARK = "M0-1C0.08-0.08 0.08-0.08 1 0C0.08 0.08 0.08 0.08 0 1C-0.08 0.08-0.08 0.08-1 0C-0.08-0.08-0.08-0.08 0-1Z";

  /* ---------- 색 섞기: OKLCH(색상환을 따라 이어지게)로 섞어서 탁해지지 않게 ---------- */
  const hexToRgb = (h) => { h = h.replace("#", ""); if (h.length === 3) h = [...h].map((c) => c + c).join(""); const n = parseInt(h, 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; };
  const toLin = (c) => { c /= 255; return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; };
  const fromLin = (c) => { const v = c <= 0.0031308 ? 12.92 * c : 1.055 * c ** (1 / 2.4) - 0.055; return Math.round(Math.min(1, Math.max(0, v)) * 255); };
  const toOklch = (hex) => {
    const [r, g, b] = hexToRgb(hex).map(toLin);
    const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
    const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
    const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
    const L = 0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s;
    const A = 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s;
    const B = 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s;
    return [L, Math.hypot(A, B), (Math.atan2(B, A) * 180) / Math.PI];
  };
  const fromOklch = ([L, C, H]) => {
    const A = C * Math.cos((H * Math.PI) / 180), B = C * Math.sin((H * Math.PI) / 180);
    const l = (L + 0.3963377774 * A + 0.2158037573 * B) ** 3;
    const m = (L - 0.1055613458 * A - 0.0638541728 * B) ** 3;
    const s = (L - 0.0894841775 * A - 1.291485548 * B) ** 3;
    const r = 4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s;
    const g = -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s;
    const b = -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s;
    return "#" + [r, g, b].map((v) => fromLin(v).toString(16).padStart(2, "0")).join("");
  };
  const mixColor = (a, b, t) => {
    const p = toOklch(a), q = toOklch(b);
    // 회색에 가까운 색은 색상각이 의미 없어서 상대 색상을 따라가요
    if (p[1] < 0.02) p[2] = q[2];
    if (q[1] < 0.02) q[2] = p[2];
    let dh = q[2] - p[2];
    if (dh > 180) dh -= 360;
    if (dh < -180) dh += 360;
    // 색상 차이가 큰 두 색은 중간을 살짝 밝고 옅게 (진한 청록·연두 같은 튀는 색 대신 파스텔로 이어지게)
    const bump = Math.sin(Math.PI * t) * Math.min(1, Math.max(0, (Math.abs(dh) - 60) / 120));
    const L = p[0] + (q[0] - p[0]) * t + 0.05 * bump;
    const C = (p[1] + (q[1] - p[1]) * t) * (1 - 0.6 * bump);
    return fromOklch([Math.min(0.98, L), C, p[2] + dh * t]);
  };
  const lighten = (c, t) => mixColor(c, "#ffffff", t);
  // 배경용: 두 색을 직접 섞지 않고 흰빛을 거쳐서 넘어가요 (분홍↔하늘 사이 보라, 하늘↔노랑 사이 녹색이 안 끼게)
  // t 0 → 색 1, 0.5 → 거의 흰색, 1 → 색 2
  const bgMix = (a, b, t) => (t <= 0.5 ? lighten(a, (t / 0.5) * 0.9) : lighten(b, ((1 - t) / 0.5) * 0.9));

  function heartBackground(a, b, fixed, shape = currentShape) {
    const W = 1600, H = 1000, cx = 800, cy = 470;
    // 하트는 가로로 살짝 넓게, 별은 같은 비율로
    const isStar = normalizeShape(shape) === "star";
    const SHAPE = isStar ? STAR : HEART;
    const tf = (s) => (isStar ? `translate(${cx} ${cy + 20}) scale(${s * 0.98})` : `translate(${cx} ${cy}) scale(${s * 1.22} ${s})`);
    let hearts = "", base = a, defs = "";
    if (fixed) {
      // 기본 톤: 하늘색과 흰 하트가 번갈아 번지는 원래 모양
      [980, 800, 630, 470, 330, 200].forEach((s, i) => {
        hearts += `<path d="${SHAPE}" fill="${i % 2 === 0 ? "#ffffff" : a}" transform="${tf(s)}"/>`;
      });
    } else {
      // 그라데이션: 바깥 색 1 → 안쪽 색 2로 링마다 조금씩, 사이사이 옅은 링으로 하트 모양이 보이게
      // 바탕: 왼쪽 위 색 1 → 오른쪽 아래 색 2 (가운데가 가려져도 가장자리에서 두 색이 다 보이게)
      const stops = [0, 0.25, 0.5, 0.75, 1].map((t) => `<stop offset="${t}" stop-color="${bgMix(a, b, t)}"/>`).join("");
      defs += `<linearGradient id="lg" x1="0" y1="0" x2="1" y2="1">${stops}</linearGradient>`;
      base = "url(#lg)";
      // 하트 링: 바깥 색 1 → 중간쯤에서 이미 색 2 (가운데 작은 하트에만 색 2가 몰리지 않게)
      const sizes = [1040, 900, 770, 650, 540, 440, 350, 270, 195, 125];
      sizes.forEach((s, i) => {
        const c = bgMix(a, b, Math.min(1, i / 7));
        // 별은 링 대비를 더 크게 (모양이 또렷하게)
        const fill = i % 2 === 0 ? lighten(c, isStar ? 0.88 : 0.7) : c;
        hearts += `<path d="${SHAPE}" fill="${fill}" transform="${tf(s)}"/>`;
      });
    }
    // 반짝이 (고정 위치 → 캡처해도 그대로)
    const spots = [[1000, 70, 16], [1030, 110, 11], [1012, 145, 7], [700, 400, 22], [1100, 860, 18], [1180, 940, 13], [1230, 970, 9], [380, 180, 12], [260, 760, 15], [1380, 300, 10], [520, 900, 9],
      [430, 90, 9], [560, 230, 14], [330, 470, 32], [470, 640, 10], [620, 780, 28], [760, 120, 10], [880, 560, 12], [960, 330, 40], [1150, 230, 17], [1270, 520, 32], [1320, 700, 11], [1440, 880, 16], [1210, 80, 9], [850, 950, 12], [400, 960, 10], [1480, 480, 13]];
    // 큰 반짝이는 은은한 빛무리를 두르고 (참고 이미지처럼), 작은 건 콕콕
    const sparks = spots.map(([x, y, r]) => `<path d="${SPARK}" fill="#fff" transform="translate(${x} ${y}) scale(${r})"/>`).join("");
    const halos = spots.filter(([, , r]) => r >= 14).map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r * 0.55}" fill="#fff" opacity="0.75"/>`).join("");
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMid slice">`
      + `<defs>${defs}<filter id="f" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="${isStar ? (fixed ? 13 : 15) : fixed ? 26 : 30}"/></filter>`
      + `<filter id="g" x="-100%" y="-100%" width="300%" height="300%"><feGaussianBlur stdDeviation="2" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter>`
      + `<filter id="h" x="-200%" y="-200%" width="500%" height="500%"><feGaussianBlur stdDeviation="7"/></filter></defs>`
      + `<rect width="${W}" height="${H}" fill="${base}"/>`
      + `<g filter="url(#f)">${hearts}</g><g filter="url(#h)">${halos}</g><g filter="url(#g)">${sparks}</g></svg>`;
    return `url("data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}")`;
  }

  function applyColors(c) {
    const root = document.documentElement;
    root.style.setProperty("--a", c.a);
    root.style.setProperty("--b", c.b);
    root.style.setProperty("--bg-image", heartBackground(c.a, c.b, c.mode === "image"));
    document.querySelector('meta[name="theme-color"]')?.setAttribute("content", c.a);
  }

  // 메인 페이지에 저장된 색 그대로 불러오기
  const savedColors = () => {
    try { return normalizeColors((JSON.parse(localStorage.getItem("maintweet-v4")) || {}).colors); }
    catch { return { ...DEFAULT_COLORS }; }
  };

  const savedShape = () => {
    try { return normalizeShape((JSON.parse(localStorage.getItem("maintweet-v4")) || {}).bgShape); }
    catch { return "heart"; }
  };

  const savedPattern = () => {
    try { return normalizePattern((JSON.parse(localStorage.getItem("maintweet-v4")) || {}).pattern); }
    catch { return "grid"; }
  };

  window.MT = { IMAGE_TONE, GRADIENTS, DEFAULT_COLORS, normalizeColors, normalizePattern, heartBackground, applyColors, savedColors, savedPattern, mixColor, normalizeShape, setShape, savedShape };
})();
