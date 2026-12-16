import crypto from "node:crypto";
import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import sharp from "sharp";
import * as simpleIcons from "simple-icons";
import subsetFont from "subset-font";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.dirname(__dirname);
const configPath = path.join(__dirname, "config.json");
const dataPath = path.join(__dirname, "data", "github.json");
const avatarPath = path.join(__dirname, "avatar.jpg");
const cardsDir = path.join(__dirname, "cards");
const readmePath = path.join(rootDir, "README.md");

const FONT_REGULAR_PATH = path.join(
  rootDir,
  "node_modules",
  "@fontsource",
  "jetbrains-mono",
  "files",
  "jetbrains-mono-latin-400-normal.woff2"
);
const FONT_BOLD_PATH = path.join(
  rootDir,
  "node_modules",
  "@fontsource",
  "jetbrains-mono",
  "files",
  "jetbrains-mono-latin-700-normal.woff2"
);

const THEMES = {
  light: {
    card: "#FBF3EC",
    cardAlt: "#F6EAE0",
    border: "#EAD3CC",
    text: "#1E0B0C",
    muted: "#7A5E5A",
    squares: ["#F1E2DD", "#F7C6BF", "#F08A80", "#E1141A", "#9A0B10"],
    portrait: ["#F1E2DD", "#F6D5CF", "#F2B5AD", "#EA877E", "#DD4A46", "#C3171E", "#8A080D"],
    langColors: ["#E1141A", "#9A0B10", "#F08A80", "#C84B31", "#7A5E5A", "#D97757"],
    accent: "#E1141A",
    accentStrong: "#9A0B10",
  },
  dark: {
    card: "#140A0B",
    cardAlt: "#1B0E10",
    border: "#2E1A1C",
    text: "#FBF3EC",
    muted: "#A98F8B",
    squares: ["#24100F", "#5A0D12", "#9A1218", "#E1141A", "#FF5A5E"],
    portrait: ["#24100F", "#FF9A9C", "#F05A5F", "#D42A30", "#A61A20", "#7A1318", "#520D11"],
    langColors: ["#FF5A5E", "#E1141A", "#9A1218", "#F08A80", "#A98F8B", "#C84B31"],
    accent: "#E1141A",
    accentStrong: "#FF5A5E",
  },
};

const PIXEL_FONT_5X7 = {
  A: ["01110", "10001", "10001", "11111", "10001", "10001", "10001"],
  B: ["11110", "10001", "10001", "11110", "10001", "10001", "11110"],
  C: ["01111", "10000", "10000", "10000", "10000", "10000", "01111"],
  D: ["11110", "10001", "10001", "10001", "10001", "10001", "11110"],
  E: ["11111", "10000", "10000", "11110", "10000", "10000", "11111"],
  F: ["11111", "10000", "10000", "11110", "10000", "10000", "10000"],
  G: ["01111", "10000", "10000", "10111", "10001", "10001", "01110"],
  H: ["10001", "10001", "10001", "11111", "10001", "10001", "10001"],
  I: ["11111", "00100", "00100", "00100", "00100", "00100", "11111"],
  J: ["00111", "00010", "00010", "00010", "10010", "10010", "01100"],
  K: ["10001", "10010", "10100", "11000", "10100", "10010", "10001"],
  L: ["10000", "10000", "10000", "10000", "10000", "10000", "11111"],
  M: ["10001", "11011", "10101", "10101", "10001", "10001", "10001"],
  N: ["10001", "11001", "10101", "10011", "10001", "10001", "10001"],
  O: ["01110", "10001", "10001", "10001", "10001", "10001", "01110"],
  P: ["11110", "10001", "10001", "11110", "10000", "10000", "10000"],
  Q: ["01110", "10001", "10001", "10001", "10101", "10010", "01101"],
  R: ["11110", "10001", "10001", "11110", "10100", "10010", "10001"],
  S: ["01111", "10000", "10000", "01110", "00001", "00001", "11110"],
  T: ["11111", "00100", "00100", "00100", "00100", "00100", "00100"],
  U: ["10001", "10001", "10001", "10001", "10001", "10001", "01110"],
  V: ["10001", "10001", "10001", "10001", "10001", "01010", "00100"],
  W: ["10001", "10001", "10001", "10101", "10101", "11011", "10001"],
  X: ["10001", "10001", "01010", "00100", "01010", "10001", "10001"],
  Y: ["10001", "10001", "01010", "00100", "00100", "00100", "00100"],
  Z: ["11111", "00001", "00010", "00100", "01000", "10000", "11111"],
  " ": ["00000", "00000", "00000", "00000", "00000", "00000", "00000"],
  "-": ["00000", "00000", "00000", "11111", "00000", "00000", "00000"],
  ".": ["00000", "00000", "00000", "00000", "00000", "00100", "00100"],
};

const SAMPLE_WEEKS = (() => {
  const weeks = [];
  const base = new Date("2025-12-21T00:00:00Z");
  for (let w = 0; w < 53; w++) {
    const days = [];
    for (let d = 0; d < 7; d++) {
      const dt = new Date(base.getTime() + (w * 7 + d) * 86400000);
      const iso = dt.toISOString().slice(0, 10);
      const seed = ((w * 37 + d * 13 + 7) % 11);
      const streakHighlight = w >= 22 && w <= 24;
      const count = streakHighlight ? 4 : seed > 7 ? 3 : seed > 5 ? 2 : seed > 2 ? 1 : 0;
      days.push({ date: iso, contributionCount: count });
    }
    weeks.push({ contributionDays: days });
  }
  return weeks;
})();

const SAMPLE_DATA = {
  isSample: true,
  stats: { commits: 240, prs: 14, issues: 8, stars: 6, repos: 11 },
  languages: [
    { name: "Python", percent: 44 },
    { name: "TypeScript", percent: 24 },
    { name: "C++", percent: 16 },
    { name: "JavaScript", percent: 10 },
    { name: "HTML/CSS", percent: 6 },
  ],
  totalContributions: 312,
  currentStreak: { count: 5, start: "2026-12-12", end: "2026-12-16" },
  longestStreak: { count: 21, start: "2026-05-24", end: "2026-06-13" },
  weeks: SAMPLE_WEEKS,
};

function esc(str) {
  return String(str)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&apos;");
}

function seededUnit(seed) {
  const x = Math.sin(seed * 12.9898 + 78.233) * 43758.5453;
  return x - Math.floor(x);
}

function shortHash(text) {
  return crypto.createHash("sha1").update(text).digest("hex").slice(0, 7);
}

function wrapText(text, maxChars, maxLines = 2) {
  const words = text.split(/\s+/);
  const lines = [];
  let cur = "";
  for (const w of words) {
    const next = cur ? `${cur} ${w}` : w;
    if (next.length <= maxChars) {
      cur = next;
    } else {
      if (cur) lines.push(cur);
      cur = w;
      if (lines.length === maxLines) break;
    }
  }
  if (cur && lines.length < maxLines) lines.push(cur);
  if (lines.length === maxLines && words.join(" ").length > lines.join(" ").length) {
    const last = lines[maxLines - 1];
    lines[maxLines - 1] = last.length > 3 ? `${last.slice(0, maxChars - 1)}…` : last;
  }
  return lines;
}

function formatDateShort(iso) {
  if (!iso) return "—";
  const dt = new Date(`${iso}T00:00:00Z`);
  if (Number.isNaN(dt.getTime())) return iso;
  return dt.toLocaleDateString("en-US", { month: "short", day: "numeric", timeZone: "UTC" });
}

function getIconMarkup(iconKey, size, fill) {
  if (iconKey === "linkedin") {
    const s = size / 24;
    return `<g transform="scale(${s.toFixed(4)})" fill="none" stroke="${fill}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="2" y="2" width="20" height="20" rx="4"/><path d="M8 11v5M8 8v.01M12 16v-5M16 16v-3a2 2 0 0 0-4 0"/></g>`;
  }
  if (iconKey === "portfolio") {
    const s = size / 24;
    return `<g transform="scale(${s.toFixed(4)})" fill="none" stroke="${fill}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><path d="M3.6 9h16.8M3.6 15h16.8M12 3a14.5 14.5 0 0 0 0 18M12 3a14.5 14.5 0 0 1 0 18"/></g>`;
  }
  const icon = simpleIcons[iconKey];
  if (icon?.path) {
    const s = size / 24;
    return `<g transform="scale(${s.toFixed(4)})"><path d="${icon.path}" fill="${fill}"/></g>`;
  }
  const s = size / 24;
  return `<g transform="scale(${s.toFixed(4)})" fill="none" stroke="${fill}" stroke-width="2"><rect x="4" y="4" width="16" height="16" rx="3"/><path d="M9 9h6v6H9z"/></g>`;
}

async function embedFonts(fontBuffers, bodyText) {
  const uniqueChars = Array.from(new Set((bodyText + " 0123456789abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ.-_/:()[]→").split(""))).join("");
  const [regSub, boldSub] = await Promise.all([
    subsetFont(fontBuffers.regular, uniqueChars, { targetFormat: "woff2" }),
    subsetFont(fontBuffers.bold, uniqueChars, { targetFormat: "woff2" }),
  ]);
  return `
    @font-face {
      font-family: 'JetBrains Mono';
      font-style: normal;
      font-weight: 400;
      src: url(data:font/woff2;base64,${regSub.toString("base64")}) format('woff2');
    }
    @font-face {
      font-family: 'JetBrains Mono';
      font-style: normal;
      font-weight: 700;
      src: url(data:font/woff2;base64,${boldSub.toString("base64")}) format('woff2');
    }
  `;
}

async function wrapSvg({ width, height, theme, css, content, fontBuffers, textForSubset }) {
  const fontCss = await embedFonts(fontBuffers, textForSubset);
  const t = THEMES[theme];
  return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" role="img">
  <style>
    ${fontCss}
    svg {
      font-family: 'JetBrains Mono', ui-monospace, SFMono-Regular, Menlo, monospace;
      shape-rendering: geometricPrecision;
    }
    .title { font-weight: 700; fill: ${t.text}; }
    .body { font-weight: 400; fill: ${t.text}; }
    .muted { font-weight: 400; fill: ${t.muted}; }
    .muted-bold { font-weight: 700; fill: ${t.muted}; }
    ${css}
    @media (prefers-reduced-motion: reduce) {
      *, *::before, *::after {
        animation: none !important;
        opacity: 1 !important;
        transform: none !important;
        stroke-dashoffset: 0 !important;
      }
    }
  </style>
  <rect x="0.5" y="0.5" width="${width - 1}" height="${height - 1}" rx="16" fill="${t.card}" stroke="${t.border}" stroke-width="1"/>
  ${content}
</svg>`;
}

async function loadPortraitGrid() {
  const { data } = await sharp(avatarPath)
    .resize(40, 40, { fit: "cover", position: "attention" })
    .removeAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });

  const grid = [];
  for (let row = 0; row < 40; row++) {
    for (let col = 0; col < 40; col++) {
      const idx = (row * 40 + col) * 3;
      const r = data[idx];
      const g = data[idx + 1];
      const b = data[idx + 2];
      const luma = 0.299 * r + 0.587 * g + 0.114 * b;

      // Suppress the warm orange/white wall lettering outside the subject silhouette
      const dx = (col - 19.5) / 14.5;
      const dy = (row - 23.0) / 19.5;
      const dist = Math.sqrt(dx * dx + dy * dy);
      const isWarmWall = r - b > 36 && luma > 130 && row < 29 && (col < 10 || col > 27 || row < 6);
      const isBrightWallLetter = luma > 195 && row < 24 && (col < 11 || col > 26);

      if (isWarmWall || isBrightWallLetter || (dist > 1.28 && luma > 125)) {
        grid.push({ row, col, level: 0 });
        continue;
      }

      // Map darkness (hair/glasses/blazer) -> higher accent intensity, shirt/skin -> softer shades
      const darkness = Math.max(0, Math.min(1, (220 - luma) / 195));
      const level = Math.min(6, Math.max(1, Math.round(darkness * 5) + 1));
      grid.push({ row, col, level });
    }
  }
  return grid;
}

function buildNameGrid(name) {
  const letters = name.toUpperCase().split("");
  const letterCols = letters.length * 5 + Math.max(0, letters.length - 1);
  const cols = Math.max(51, letterCols + 4);
  const rows = 11;
  const startCol = Math.floor((cols - letterCols) / 2);
  const startRow = 2;
  const lit = new Set();

  letters.forEach((ch, li) => {
    const bmp = PIXEL_FONT_5X7[ch] ?? PIXEL_FONT_5X7[" "];
    const colBase = startCol + li * 6;
    for (let r = 0; r < 7; r++) {
      for (let c = 0; c < 5; c++) {
        if (bmp[r][c] === "1") {
          lit.add(`${startRow + r}:${colBase + c}`);
        }
      }
    }
  });

  return { cols, rows, lit };
}

async function renderHeader(theme, config, portraitGrid, fontBuffers) {
  const t = THEMES[theme];
  const width = 1280;
  const height = 420;
  const cells = [];

  // Left: 40x40 portrait
  const pX = 42;
  const pY = 30;
  const pStep = 9;
  const pSize = 7.4;
  for (const { row, col, level } of portraitGrid) {
    const x = pX + col * pStep;
    const y = pY + row * pStep;
    const fill = t.portrait[level];
    if (level === 0) {
      cells.push(`<rect x="${x}" y="${y}" width="${pSize}" height="${pSize}" rx="1.8" fill="${fill}" opacity="0.55"/>`);
    } else {
      const delay = ((row + col) * 0.028).toFixed(2);
      cells.push(
        `<rect class="px" style="animation-delay:${delay}s" x="${x}" y="${y}" width="${pSize}" height="${pSize}" rx="1.8" fill="${fill}"/>`
      );
    }
  }

  // Right: pixel name grid
  const { cols, rows, lit } = buildNameGrid(config.name);
  const nX = 436;
  const nY = 58;
  const nStep = 14.8;
  const nSize = 11.4;
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const x = (nX + c * nStep).toFixed(1);
      const y = (nY + r * nStep).toFixed(1);
      const isLit = lit.has(`${r}:${c}`);
      const bgLevel = seededUnit(r * 101 + c * 37) > 0.72 ? 1 : 0;
      cells.push(`<rect x="${x}" y="${y}" width="${nSize}" height="${nSize}" rx="2.5" fill="${t.squares[bgLevel]}"/>`);
      if (isLit) {
        const delay = (0.35 + c * 0.04).toFixed(2);
        const sweepDelay = (2.1 + c * 0.03).toFixed(2);
        cells.push(
          `<rect class="name-px" style="animation-delay:${delay}s" x="${x}" y="${y}" width="${nSize}" height="${nSize}" rx="2.5" fill="${t.accent}"/>`
        );
        cells.push(
          `<rect class="name-sweep" style="animation-delay:${sweepDelay}s" x="${x}" y="${y}" width="${nSize}" height="${nSize}" rx="2.5" fill="${t.accentStrong}"/>`
        );
      }
    }
  }

  const metaHtml = `
    <g class="meta-fade">
      <text x="438" y="274" font-size="23" class="title">${esc(config.role)}</text>
      <rect x="438" y="302" width="12" height="12" rx="3" fill="${t.accent}"/>
      <text x="460" y="313" font-size="16" class="muted">${esc(config.location)}</text>
      <rect x="438" y="346" width="800" height="1" fill="${t.border}"/>
      <text x="438" y="376" font-size="13.5" class="muted">@${esc(config.username)} · B.Tech CSE (2024–2028) · UTM Malaysia Exchange Scholar</text>
    </g>
  `;

  const css = `
    @keyframes popCell {
      0% { opacity: 0; transform: scale(0.4); }
      7%, 85% { opacity: 1; transform: scale(1); }
      93%, 100% { opacity: 0; transform: scale(0.4); }
    }
    @keyframes lightName {
      0% { opacity: 0; transform: scale(0.5); }
      8%, 85% { opacity: 1; transform: scale(1); }
      93%, 100% { opacity: 0; transform: scale(0.5); }
    }
    @keyframes sweepGlow {
      0%, 10% { opacity: 0; }
      18% { opacity: 1; }
      30%, 84% { opacity: 0.35; }
      93%, 100% { opacity: 0; }
    }
    @keyframes fadeMeta {
      0% { opacity: 0; transform: translateY(6px); }
      14%, 85% { opacity: 1; transform: translateY(0); }
      93%, 100% { opacity: 0; transform: translateY(6px); }
    }
    .px { transform-box: fill-box; transform-origin: center; animation: popCell 12s ease-out infinite both; }
    .name-px { transform-box: fill-box; transform-origin: center; animation: lightName 12s ease-out infinite both; }
    .name-sweep { animation: sweepGlow 12s ease-in-out infinite both; }
    .meta-fade { animation: fadeMeta 12s ease-out infinite both; animation-delay: 0.9s; }
  `;

  const textForSubset = `${config.role}${config.location}@${config.username} · B.Tech CSE (2024–2028) · UTM Malaysia Exchange Scholar`;
  return wrapSvg({
    width,
    height,
    theme,
    css,
    content: `${cells.join("\n")}\n${metaHtml}`,
    fontBuffers,
    textForSubset,
  });
}

async function renderAbout(theme, config, fontBuffers) {
  const t = THEMES[theme];
  const width = 1280;
  const commits = config.about;
  const rowH = 44;
  const startY = 98;
  const height = startY + commits.length * rowH + 26;
  const lineLen = (commits.length - 1) * rowH;

  let textForSubset = "about git log --graph (HEAD -> main)";
  const rowsHtml = commits
    .map((c, i) => {
      const y = startY + i * rowH;
      const hash = shortHash(c.message + c.date);
      const delay = (0.25 + i * 0.24).toFixed(2);
      const isHead = i === 0;
      const headLabel = isHead ? "(HEAD -> main)" : "";
      const msgX = isHead ? 286 : 162;
      textForSubset += `${hash}${headLabel}${c.message}${c.date}`;
      return `
        <g class="commit-row" style="animation-delay:${delay}s">
          <rect x="61" y="${y - 7}" width="14" height="14" rx="4" fill="${isHead ? t.accentStrong : t.accent}" stroke="${t.card}" stroke-width="2"/>
          <text x="92" y="${y + 5}" font-size="14" fill="${t.accentStrong}" font-weight="700">${hash}</text>
          ${isHead ? `<text x="162" y="${y + 5}" font-size="13.5" fill="${t.muted}" font-weight="700">(HEAD -&gt; main)</text>` : ""}
          <text x="${msgX}" y="${y + 5}" font-size="15" class="body">${esc(c.message)}</text>
          <text x="1238" y="${y + 5}" font-size="13.5" text-anchor="end" class="muted">${esc(c.date)}</text>
        </g>
      `;
    })
    .join("\n");

  const content = `
    <rect x="34" y="28" width="12" height="12" rx="3" fill="${t.accent}"/>
    <text x="56" y="39" font-size="16" class="title">about</text>
    <text x="128" y="39" font-size="14" class="muted">git log --graph</text>
    <rect x="34" y="56" width="1212" height="1" fill="${t.border}"/>
    <line class="branch-line" x1="68" y1="${startY}" x2="68" y2="${startY + lineLen}" stroke="${t.accent}" stroke-width="2.5" stroke-dasharray="${lineLen}" stroke-linecap="round"/>
    ${rowsHtml}
  `;

  const css = `
    @keyframes drawBranch {
      0% { stroke-dashoffset: ${lineLen}; opacity: 0.4; }
      22%, 86% { stroke-dashoffset: 0; opacity: 1; }
      94%, 100% { stroke-dashoffset: ${lineLen}; opacity: 0; }
    }
    @keyframes showCommit {
      0% { opacity: 0; transform: translateX(-8px); }
      7%, 86% { opacity: 1; transform: translateX(0); }
      94%, 100% { opacity: 0; transform: translateX(-8px); }
    }
    .branch-line { animation: drawBranch 12s ease-out infinite both; }
    .commit-row { animation: showCommit 12s ease-out infinite both; }
  `;

  return wrapSvg({ width, height, theme, css, content, fontBuffers, textForSubset });
}

async function renderStack(theme, config, fontBuffers) {
  const t = THEMES[theme];
  const width = 1280;
  const cols = 8;
  const tools = config.stack.slice(0, 16);
  const rows = Math.ceil(tools.length / cols);
  const tileW = 138;
  const tileH = 104;
  const gap = 14;
  const startX = 34;
  const startY = 78;
  const height = startY + rows * tileH + (rows - 1) * gap + 32;

  let textForSubset = `stack ls ~/stack | wc -l ${tools.length}`;
  const tilesHtml = tools
    .map((tool, i) => {
      const r = Math.floor(i / cols);
      const c = i % cols;
      const x = startX + c * (tileW + gap);
      const y = startY + r * (tileH + gap);
      const delay = (0.15 + i * 0.08).toFixed(2);
      textForSubset += tool.name;
      const iconMarkup = getIconMarkup(tool.icon, 32, t.text);
      return `
        <g class="tile" style="animation-delay:${delay}s">
          <rect x="${x}" y="${y}" width="${tileW}" height="${tileH}" rx="12" fill="${t.cardAlt}" stroke="${t.border}" stroke-width="1"/>
          <g transform="translate(${x + (tileW - 32) / 2}, ${y + 22})">${iconMarkup}</g>
          <text x="${x + tileW / 2}" y="${y + 80}" font-size="13" text-anchor="middle" class="body">${esc(tool.name)}</text>
        </g>
      `;
    })
    .join("\n");

  const content = `
    <rect x="34" y="28" width="12" height="12" rx="3" fill="${t.accent}"/>
    <text x="56" y="39" font-size="16" class="title">stack</text>
    <text x="124" y="39" font-size="14" class="muted">ls ~/stack | wc -l</text>
    <text x="1244" y="39" font-size="14" text-anchor="end" fill="${t.accentStrong}" font-weight="700">${tools.length}</text>
    <rect x="34" y="54" width="1212" height="1" fill="${t.border}"/>
    ${tilesHtml}
  `;

  const css = `
    @keyframes flipTile {
      0% { opacity: 0; transform: scaleY(0.15); }
      7%, 86% { opacity: 1; transform: scaleY(1); }
      94%, 100% { opacity: 0; transform: scaleY(0.15); }
    }
    .tile { transform-box: fill-box; transform-origin: center; animation: flipTile 12s ease-out infinite both; }
  `;

  return wrapSvg({ width, height, theme, css, content, fontBuffers, textForSubset });
}

async function renderStats(theme, data, fontBuffers) {
  const t = THEMES[theme];
  const width = 630;
  const height = 360;
  const metrics = [
    { label: "Commits", val: data.stats.commits },
    { label: "PRs", val: data.stats.prs },
    { label: "Issues", val: data.stats.issues },
    { label: "Stars", val: data.stats.stars },
    { label: "Repos", val: data.stats.repos },
  ];
  const maxVal = Math.max(10, ...metrics.map((m) => m.val));
  const maxBlocks = 11;
  const colW = 98;
  const startX = 48;
  const baseLineY = 294;
  const blockW = 46;
  const blockH = 14;
  const blockGap = 4;

  let textForSubset = "stats github metrics Sample data";
  const towersHtml = metrics
    .map((m, ci) => {
      const cx = startX + ci * (colW + 10) + colW / 2;
      const blocks =
        m.val === 0
          ? 1
          : Math.min(maxBlocks, Math.max(1, Math.round((Math.log10(m.val + 1) / Math.log10(maxVal + 1)) * (maxBlocks - 1)) + 1));
      textForSubset += `${m.label}${m.val}`;
      const stack = [];
      for (let b = 0; b < blocks; b++) {
        const bx = cx - blockW / 2;
        const by = baseLineY - (b + 1) * (blockH + blockGap);
        const shadeIdx = Math.min(4, 1 + Math.floor((b / Math.max(1, blocks - 1)) * 3.5));
        const delay = (0.15 + ci * 0.14 + b * 0.045).toFixed(2);
        stack.push(
          `<rect class="drop-block" style="animation-delay:${delay}s" x="${bx}" y="${by}" width="${blockW}" height="${blockH}" rx="3.5" fill="${t.squares[shadeIdx]}"/>`
        );
      }
      const topY = baseLineY - blocks * (blockH + blockGap) - 12;
      const valDelay = (0.2 + ci * 0.14 + blocks * 0.045).toFixed(2);
      return `
        ${stack.join("\n")}
        <text class="val-pop" style="animation-delay:${valDelay}s" x="${cx}" y="${topY}" font-size="16" text-anchor="middle" fill="${t.text}" font-weight="700">${m.val}</text>
        <text x="${cx}" y="322" font-size="13" text-anchor="middle" class="muted">${esc(m.label)}</text>
      `;
    })
    .join("\n");

  const sampleBadge = data.isSample
    ? `<rect x="498" y="22" width="102" height="22" rx="6" fill="${t.cardAlt}" stroke="${t.border}"/><text x="549" y="37" font-size="11" text-anchor="middle" class="muted">Sample data</text>`
    : `<text x="596" y="39" font-size="13" text-anchor="end" class="muted">log scale</text>`;

  const content = `
    <rect x="30" y="28" width="12" height="12" rx="3" fill="${t.accent}"/>
    <text x="52" y="39" font-size="16" class="title">stats</text>
    <text x="116" y="39" font-size="13" class="muted">github activity</text>
    ${sampleBadge}
    <rect x="30" y="54" width="570" height="1" fill="${t.border}"/>
    <line x1="34" y1="${baseLineY + 2}" x2="596" y2="${baseLineY + 2}" stroke="${t.border}" stroke-width="1"/>
    ${towersHtml}
  `;

  const css = `
    @keyframes dropIn {
      0% { opacity: 0; transform: translateY(-22px); }
      7%, 85% { opacity: 1; transform: translateY(0); }
      93%, 100% { opacity: 0; transform: translateY(-10px); }
    }
    @keyframes popVal {
      0% { opacity: 0; }
      7%, 85% { opacity: 1; }
      93%, 100% { opacity: 0; }
    }
    .drop-block { animation: dropIn 12s cubic-bezier(0.22, 1, 0.36, 1) infinite both; }
    .val-pop { animation: popVal 12s ease-out infinite both; }
  `;

  return wrapSvg({ width, height, theme, css, content, fontBuffers, textForSubset });
}

function allocate100Squares(languages) {
  const top = languages.slice(0, 5);
  const restPct = Math.max(0, 100 - top.reduce((s, l) => s + l.percent, 0));
  const list = restPct > 0.5 && languages.length > 5 ? [...top, { name: "Other", percent: restPct }] : top;
  const totalPct = list.reduce((s, l) => s + l.percent, 0) || 1;
  const raw = list.map((l) => ({ ...l, exact: (l.percent / totalPct) * 100 }));
  const counts = raw.map((r) => Math.floor(r.exact));
  let remaining = 100 - counts.reduce((a, b) => a + b, 0);
  const order = raw
    .map((r, i) => ({ i, frac: r.exact - Math.floor(r.exact) }))
    .sort((a, b) => b.frac - a.frac);
  for (let k = 0; k < remaining; k++) {
    counts[order[k % order.length].i] += 1;
  }
  return raw.map((r, i) => ({ name: r.name, percent: r.percent, count: counts[i] }));
}

async function renderLanguages(theme, data, fontBuffers) {
  const t = THEMES[theme];
  const width = 630;
  const height = 360;
  const items = allocate100Squares(data.languages);
  const cellsColor = [];
  items.forEach((item, idx) => {
    const color = t.langColors[idx % t.langColors.length];
    for (let k = 0; k < item.count; k++) cellsColor.push(color);
  });
  while (cellsColor.length < 100) cellsColor.push(t.squares[0]);

  const gX = 36;
  const gY = 82;
  const step = 24;
  const sq = 19;
  const gridHtml = [];
  for (let i = 0; i < 100; i++) {
    const r = Math.floor(i / 10);
    const c = i % 10;
    const x = gX + c * step;
    const y = gY + r * step;
    const delay = (0.1 + i * 0.022).toFixed(2);
    gridHtml.push(`<rect x="${x}" y="${y}" width="${sq}" height="${sq}" rx="4" fill="${t.squares[0]}"/>`);
    gridHtml.push(
      `<rect class="lang-sq" style="animation-delay:${delay}s" x="${x}" y="${y}" width="${sq}" height="${sq}" rx="4" fill="${cellsColor[i]}"/>`
    );
  }

  let textForSubset = "languages 10x10 1% / sq Sample data";
  const legendHtml = items
    .map((item, idx) => {
      const y = 104 + idx * 38;
      const color = t.langColors[idx % t.langColors.length];
      const pctText = `${Math.round(item.percent)}%`;
      textForSubset += `${item.name}${pctText}`;
      const delay = (0.4 + idx * 0.16).toFixed(2);
      return `
        <g class="legend-row" style="animation-delay:${delay}s">
          <rect x="314" y="${y - 12}" width="14" height="14" rx="4" fill="${color}"/>
          <text x="338" y="${y}" font-size="14.5" class="body">${esc(item.name)}</text>
          <text x="594" y="${y}" font-size="14.5" text-anchor="end" class="muted-bold">${pctText}</text>
        </g>
      `;
    })
    .join("\n");

  const sampleBadge = data.isSample
    ? `<rect x="498" y="22" width="102" height="22" rx="6" fill="${t.cardAlt}" stroke="${t.border}"/><text x="549" y="37" font-size="11" text-anchor="middle" class="muted">Sample data</text>`
    : `<text x="596" y="39" font-size="13" text-anchor="end" class="muted">1 sq = 1%</text>`;

  const content = `
    <rect x="30" y="28" width="12" height="12" rx="3" fill="${t.accent}"/>
    <text x="52" y="39" font-size="16" class="title">languages</text>
    <text x="156" y="39" font-size="13" class="muted">10x10 grid</text>
    ${sampleBadge}
    <rect x="30" y="54" width="570" height="1" fill="${t.border}"/>
    ${gridHtml.join("\n")}
    ${legendHtml}
  `;

  const css = `
    @keyframes fillSq {
      0% { opacity: 0; transform: scale(0.35); }
      7%, 85% { opacity: 1; transform: scale(1); }
      93%, 100% { opacity: 0; transform: scale(0.35); }
    }
    @keyframes fadeLeg {
      0% { opacity: 0; transform: translateX(6px); }
      7%, 85% { opacity: 1; transform: translateX(0); }
      93%, 100% { opacity: 0; transform: translateX(6px); }
    }
    .lang-sq { transform-box: fill-box; transform-origin: center; animation: fillSq 12s ease-out infinite both; }
    .legend-row { animation: fadeLeg 12s ease-out infinite both; }
  `;

  return wrapSvg({ width, height, theme, css, content, fontBuffers, textForSubset });
}

async function renderStreak(theme, data, fontBuffers) {
  const t = THEMES[theme];
  const width = 1280;
  const height = 296;
  const weeks = data.weeks.slice(-53);
  const maxCount = Math.max(1, ...weeks.flatMap((w) => w.contributionDays.map((d) => d.contributionCount)));

  const lStart = data.longestStreak.start;
  const lEnd = data.longestStreak.end;

  const gX = 36;
  const gY = 86;
  const step = 16;
  const sq = 12.5;
  const cells = [];
  let streakStep = 0;

  weeks.forEach((w, wi) => {
    w.contributionDays.forEach((d, di) => {
      const x = gX + wi * step;
      const y = gY + di * step;
      const inLongest = lStart && lEnd && d.date >= lStart && d.date <= lEnd && d.contributionCount > 0;
      const level =
        d.contributionCount === 0
          ? 0
          : Math.min(3, Math.max(1, Math.ceil((d.contributionCount / maxCount) * 3)));
      const baseDelay = (0.08 + wi * 0.02).toFixed(2);
      cells.push(`<rect x="${x}" y="${y}" width="${sq}" height="${sq}" rx="3" fill="${t.squares[0]}"/>`);
      if (level > 0) {
        cells.push(
          `<rect class="cal-sq" style="animation-delay:${baseDelay}s" x="${x}" y="${y}" width="${sq}" height="${sq}" rx="3" fill="${t.squares[level]}"/>`
        );
      }
      if (inLongest) {
        const sDelay = (1.35 + streakStep * 0.06).toFixed(2);
        streakStep += 1;
        cells.push(
          `<rect class="streak-sq" style="animation-delay:${sDelay}s" x="${x}" y="${y}" width="${sq}" height="${sq}" rx="3" fill="${t.accentStrong}"/>`
        );
      }
    });
  });

  const cRange =
    data.currentStreak.count > 0
      ? `${formatDateShort(data.currentStreak.start)} – ${formatDateShort(data.currentStreak.end)}`
      : "No active streak";
  const lRange =
    data.longestStreak.count > 0
      ? `${formatDateShort(data.longestStreak.start)} – ${formatDateShort(data.longestStreak.end)}`
      : "—";

  const statsX = 918;
  const textForSubset = `streak 53 weeks longest run Total Contributions ${data.totalContributions} Current Streak ${data.currentStreak.count} days ${cRange} Longest Streak ${data.longestStreak.count} days ${lRange} Sample data`;

  const sampleBadge = data.isSample
    ? `<rect x="1142" y="22" width="104" height="22" rx="6" fill="${t.cardAlt}" stroke="${t.border}"/><text x="1194" y="37" font-size="11" text-anchor="middle" class="muted">Sample data</text>`
    : `<text x="1244" y="39" font-size="13" text-anchor="end" class="muted">53 weeks · longest run</text>`;

  const content = `
    <rect x="34" y="28" width="12" height="12" rx="3" fill="${t.accent}"/>
    <text x="56" y="39" font-size="16" class="title">streak</text>
    <text x="132" y="39" font-size="14" class="muted">contribution calendar</text>
    ${sampleBadge}
    <rect x="34" y="54" width="1212" height="1" fill="${t.border}"/>
    ${cells.join("\n")}
    <text x="36" y="230" font-size="12.5" class="muted">Every active square builds the year; highlighted blocks mark the longest streak.</text>
    <rect x="${statsX}" y="84" width="326" height="54" rx="10" fill="${t.cardAlt}" stroke="${t.border}"/>
    <text x="${statsX + 16}" y="106" font-size="12.5" class="muted">Total Contributions</text>
    <text x="${statsX + 310}" y="118" font-size="20" text-anchor="end" class="title">${data.totalContributions}</text>
    <text x="${statsX + 16}" y="124" font-size="11.5" class="muted">past 12 months</text>

    <rect x="${statsX}" y="148" width="326" height="54" rx="10" fill="${t.cardAlt}" stroke="${t.border}"/>
    <text x="${statsX + 16}" y="170" font-size="12.5" class="muted">Current Streak</text>
    <text x="${statsX + 310}" y="182" font-size="20" text-anchor="end" class="title">${data.currentStreak.count}d</text>
    <text x="${statsX + 16}" y="188" font-size="11.5" class="muted">${esc(cRange)}</text>

    <rect x="${statsX}" y="212" width="326" height="54" rx="10" fill="${t.cardAlt}" stroke="${t.accent}"/>
    <text x="${statsX + 16}" y="234" font-size="12.5" fill="${t.accentStrong}" font-weight="700">Longest Streak</text>
    <text x="${statsX + 310}" y="246" font-size="20" text-anchor="end" fill="${t.accentStrong}" font-weight="700">${data.longestStreak.count}d</text>
    <text x="${statsX + 16}" y="252" font-size="11.5" class="muted">${esc(lRange)}</text>
  `;

  const css = `
    @keyframes calPop {
      0% { opacity: 0; }
      7%, 85% { opacity: 1; }
      93%, 100% { opacity: 0; }
    }
    @keyframes streakLit {
      0% { opacity: 0; transform: scale(0.4); }
      7%, 85% { opacity: 1; transform: scale(1); }
      93%, 100% { opacity: 0; transform: scale(0.4); }
    }
    .cal-sq { animation: calPop 12s ease-out infinite both; }
    .streak-sq { transform-box: fill-box; transform-origin: center; animation: streakLit 12s ease-out infinite both; }
  `;

  return wrapSvg({ width, height, theme, css, content, fontBuffers, textForSubset });
}

async function renderProjectsHeader(theme, config, fontBuffers) {
  const t = THEMES[theme];
  const width = 1280;
  const height = 66;
  const count = config.projects.length;
  const textForSubset = `projects ${count} featured repositories`;
  const content = `
    <rect x="34" y="27" width="12" height="12" rx="3" fill="${t.accent}"/>
    <text x="56" y="38" font-size="16" class="title">projects</text>
    <text x="150" y="38" font-size="14" class="muted">featured repositories</text>
    <text x="1244" y="38" font-size="14" text-anchor="end" fill="${t.accentStrong}" font-weight="700">${count} repos</text>
  `;
  return wrapSvg({ width, height, theme, css: "", content, fontBuffers, textForSubset });
}

async function renderProjectCard(theme, project, index, fontBuffers) {
  const t = THEMES[theme];
  const width = 630;
  const height = 216;
  const lines = wrapText(project.description, 52, 2);
  let textForSubset = `${project.name}${lines.join("")}${project.language}${project.tags.join("")}↗`;

  const tagRects = [];
  let tx = 30;
  for (const tag of project.tags.slice(0, 3)) {
    const tw = tag.length * 8.2 + 22;
    tagRects.push(
      `<rect x="${tx}" y="156" width="${tw}" height="26" rx="7" fill="${t.cardAlt}" stroke="${t.border}"/>`,
      `<text x="${tx + tw / 2}" y="173" font-size="12" text-anchor="middle" class="muted">${esc(tag)}</text>`
    );
    tx += tw + 10;
  }

  const miniSquares = [0, 1, 2, 3].map((k) => {
    const x = 532 + k * 17;
    const delay = (0.2 + index * 0.15 + k * 0.08).toFixed(2);
    return `<rect class="proj-sq" style="animation-delay:${delay}s" x="${x}" y="28" width="12" height="12" rx="3" fill="${t.squares[k + 1]}"/>`;
  });

  const content = `
    <g class="proj-card" style="animation-delay:${(index * 0.12).toFixed(2)}s">
      <rect x="30" y="28" width="12" height="12" rx="3" fill="${t.accent}"/>
      <text x="52" y="39" font-size="17" class="title">${esc(project.name)}</text>
      ${miniSquares.join("\n")}
      <text x="30" y="84" font-size="14" class="body">${esc(lines[0] || "")}</text>
      <text x="30" y="106" font-size="14" class="body">${esc(lines[1] || "")}</text>
      ${tagRects.join("\n")}
      <circle cx="510" cy="169" r="5" fill="${t.accentStrong}"/>
      <text x="522" y="173" font-size="12.5" class="muted">${esc(project.language)}</text>
      <text x="598" y="174" font-size="14" text-anchor="end" fill="${t.accentStrong}" font-weight="700">↗</text>
    </g>
  `;

  const css = `
    @keyframes projPop {
      0% { opacity: 0; transform: translateY(6px); }
      8%, 86% { opacity: 1; transform: translateY(0); }
      94%, 100% { opacity: 0; transform: translateY(6px); }
    }
    @keyframes sqPulse {
      0% { opacity: 0; transform: scale(0.4); }
      8%, 86% { opacity: 1; transform: scale(1); }
      94%, 100% { opacity: 0; transform: scale(0.4); }
    }
    .proj-card { animation: projPop 12s ease-out infinite both; }
    .proj-sq { transform-box: fill-box; transform-origin: center; animation: sqPulse 12s ease-out infinite both; }
  `;

  return wrapSvg({ width, height, theme, css, content, fontBuffers, textForSubset });
}

async function renderLinkCard(theme, link, index, fontBuffers) {
  const t = THEMES[theme];
  const width = 300;
  const height = 104;
  const delay = (0.1 + index * 0.12).toFixed(2);
  const iconMarkup = getIconMarkup(link.icon, 26, t.accentStrong);
  const textForSubset = `${link.label}${link.handle}↗`;

  const content = `
    <g class="link-pop" style="animation-delay:${delay}s">
      <rect x="20" y="24" width="52" height="52" rx="12" fill="${t.cardAlt}" stroke="${t.border}"/>
      <g transform="translate(33, 37)">${iconMarkup}</g>
      <text x="88" y="45" font-size="16" class="title">${esc(link.label)}</text>
      <text x="88" y="68" font-size="12.5" class="muted">${esc(link.handle)}</text>
      <text x="278" y="56" font-size="15" text-anchor="end" fill="${t.accentStrong}" font-weight="700">↗</text>
    </g>
  `;

  const css = `
    @keyframes linkPop {
      0% { opacity: 0; transform: scale(0.95); }
      8%, 86% { opacity: 1; transform: scale(1); }
      94%, 100% { opacity: 0; transform: scale(0.95); }
    }
    .link-pop { transform-box: fill-box; transform-origin: center; animation: linkPop 12s ease-out infinite both; }
  `;

  return wrapSvg({ width, height, theme, css, content, fontBuffers, textForSubset });
}

async function renderFooter(theme, fontBuffers) {
  const t = THEMES[theme];
  const width = 1280;
  const height = 104;
  const barCount = 24;
  const barX = 330;
  const barY = 44;
  const barStep = 21;
  const barCells = [];
  for (let i = 0; i < barCount; i++) {
    const x = barX + i * barStep;
    const delay = (0.2 + i * 0.08).toFixed(2);
    const shade = i > barCount - 5 ? t.accentStrong : t.accent;
    barCells.push(`<rect x="${x}" y="${barY}" width="16" height="16" rx="4" fill="${t.squares[0]}"/>`);
    barCells.push(
      `<rect class="prog-sq" style="animation-delay:${delay}s" x="${x}" y="${barY}" width="16" height="16" rx="4" fill="${shade}"/>`
    );
  }

  const textForSubset = "$ git push origin main Everything up-to-date";
  const content = `
    <rect x="34" y="46" width="12" height="12" rx="3" fill="${t.accent}"/>
    <text x="58" y="57" font-size="15.5" class="body">$ git push origin main</text>
    ${barCells.join("\n")}
    <text class="done-text" x="1244" y="57" font-size="15" text-anchor="end" fill="${t.accentStrong}" font-weight="700">Everything up-to-date</text>
  `;

  const css = `
    @keyframes fillBar {
      0% { opacity: 0; transform: scale(0.4); }
      7%, 86% { opacity: 1; transform: scale(1); }
      94%, 100% { opacity: 0; transform: scale(0.4); }
    }
    @keyframes showDone {
      0%, 17% { opacity: 0; }
      24%, 86% { opacity: 1; }
      94%, 100% { opacity: 0; }
    }
    .prog-sq { transform-box: fill-box; transform-origin: center; animation: fillBar 12s ease-out infinite both; }
    .done-text { animation: showDone 12s ease-out infinite both; }
  `;

  return wrapSvg({ width, height, theme, css, content, fontBuffers, textForSubset });
}

function pictureTag(name, alt, widthAttr) {
  return `<picture>
  <source media="(prefers-color-scheme: dark)" srcset="profile/cards/${name}-dark.svg" />
  <source media="(prefers-color-scheme: light)" srcset="profile/cards/${name}-light.svg" />
  <img src="profile/cards/${name}-dark.svg" alt="${esc(alt)}" width="${widthAttr}" />
</picture>`;
}

function buildReadme(config) {
  const projectPairs = [
    [0, 1],
    [2, 3],
  ]
    .map(([a, b]) =>
      [a, b]
        .map((idx) => {
          const p = config.projects[idx];
          return `<a href="${p.url}">\n${pictureTag(`project-${idx}`, `${p.name} — ${p.description}`, "49%")}\n</a>`;
        })
        .join("\n")
    )
    .join("\n<br />\n");

  const linkRow = config.links
    .map((l, idx) => `<a href="${l.url}">\n${pictureTag(`link-${idx}`, `${l.label} (${l.handle})`, "23%")}\n</a>`)
    .join("\n");

  return `<div align="center">

${pictureTag("header", `${config.name} — ${config.role}`, "100%")}

<br />

${pictureTag("about", `About ${config.name} as a git log`, "100%")}

<br />

${pictureTag("stack", `Technical stack of ${config.name}`, "100%")}

<br />

${pictureTag("stats", `GitHub statistics for @${config.username}`, "49%")}
${pictureTag("languages", `Top languages used by @${config.username}`, "49%")}

<br />

${pictureTag("streak", `Contribution calendar and streak for @${config.username}`, "100%")}

<br />

${pictureTag("projects-header", "Featured projects", "100%")}

${projectPairs}

<br />

${linkRow}

<br />

${pictureTag("footer", "git push origin main — Everything up-to-date", "100%")}

</div>
`;
}

async function main() {
  const config = JSON.parse(await fs.readFile(configPath, "utf8"));
  let data = SAMPLE_DATA;
  try {
    const raw = JSON.parse(await fs.readFile(dataPath, "utf8"));
    data = { ...raw, isSample: false };
    console.log(`Loaded fetched GitHub data from ${dataPath}`);
  } catch {
    console.log("No fetched data found; rendering cards with sample data labels.");
  }

  const [regular, bold, portraitGrid] = await Promise.all([
    fs.readFile(FONT_REGULAR_PATH),
    fs.readFile(FONT_BOLD_PATH),
    loadPortraitGrid(),
  ]);
  const fontBuffers = { regular, bold };

  await fs.mkdir(cardsDir, { recursive: true });

  for (const theme of ["light", "dark"]) {
    const outputs = [
      ["header", await renderHeader(theme, config, portraitGrid, fontBuffers)],
      ["about", await renderAbout(theme, config, fontBuffers)],
      ["stack", await renderStack(theme, config, fontBuffers)],
      ["stats", await renderStats(theme, data, fontBuffers)],
      ["languages", await renderLanguages(theme, data, fontBuffers)],
      ["streak", await renderStreak(theme, data, fontBuffers)],
      ["projects-header", await renderProjectsHeader(theme, config, fontBuffers)],
      ["footer", await renderFooter(theme, fontBuffers)],
    ];

    for (let i = 0; i < config.projects.length; i++) {
      outputs.push([`project-${i}`, await renderProjectCard(theme, config.projects[i], i, fontBuffers)]);
    }
    for (let i = 0; i < config.links.length; i++) {
      outputs.push([`link-${i}`, await renderLinkCard(theme, config.links[i], i, fontBuffers)]);
    }

    await Promise.all(
      outputs.map(([name, svg]) => fs.writeFile(path.join(cardsDir, `${name}-${theme}.svg`), svg, "utf8"))
    );
  }

  const readme = buildReadme(config);
  await fs.writeFile(readmePath, readme, "utf8");
  console.log(`Rendered ${2 * (8 + config.projects.length + config.links.length)} SVG cards and updated README.md`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
