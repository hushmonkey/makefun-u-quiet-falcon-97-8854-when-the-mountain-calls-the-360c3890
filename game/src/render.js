// ASCII rendering on canvas

import { MAP_W, MAP_H, TILES, SCREEN_TITLE, SCREEN_PLAY, SCREEN_ENCOUNTER, SCREEN_OVER, SCREEN_WIN, REGION_NAMES, QUEST_DESC, GEAR_DESC } from './config.js';

const MONO = '"JetBrains Mono", "Fira Code", "Consolas", monospace';
const CELL_W = 10;
const CELL_H = 18;
const MAP_OFFSET_X = 20;
const MAP_OFFSET_Y = 60;
const LOG_MAX_LINES = 10;

const TILE_COLORS = {
  [TILES.wall]: '#5a6a7a',
  [TILES.floor]: '#8a9ab8',
  [TILES.path]: '#c8b48a',
  [TILES.player]: '#ffffff',
  [TILES.gear]: '#ffb84d',
  [TILES.clue]: '#6ee7e0',
  [TILES.objective]: '#ff7ad9',
  [TILES.beast]: '#ff8a5e',
  [TILES.cursed]: '#f26d6d',
  [TILES.relic]: '#ffd75e',
  [TILES.entrance]: '#9be15d',
  [TILES.exit]: '#ffd75e',
  [TILES.changed]: '#a8c8e8',
  [TILES.danger]: '#ff6b6b',
  [TILES.safe]: '#7bd88a',
};

const DEFAULT_COLOR = '#c8c8d0';
const HP_GOOD = '#7bd88a';
const HP_BAD = '#f26d6d';
const TEXT_COLOR = '#e8eef4';
const MUTED_COLOR = '#8fa3b8';
const DIM_COLOR = '#54657a';
const ACCENT_COLOR = '#ffd75e';
const BG_COLOR = '#0a0a0f';
const PANEL_COLOR = '#171e28';
const PANEL_LINE = '#2e3a4a';

function wrap(text, width, ctx) {
  const words = String(text).split(/\s+/).filter(Boolean);
  const lines = [];
  let line = '';
  for (const word of words) {
    const testLine = line ? `${line} ${word}` : word;
    if (ctx.measureText(testLine).width > width) {
      lines.push(line);
      line = word;
    } else {
      line = testLine;
    }
  }
  if (line) lines.push(line);
  return lines;
}

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  let viewScale = 1;
  let viewX = 0;
  let viewY = 0;

  function resize() {
    const ratio = window.devicePixelRatio || 1;
    const w = Math.round(window.innerWidth * ratio);
    const h = Math.round(window.innerHeight * ratio);
    canvas.width = w;
    canvas.height = h;

    const mapWidth = MAP_W * CELL_W;
    const mapHeight = MAP_H * CELL_H;
    viewScale = Math.min(w / (mapWidth + 40), h / (mapHeight + 120));
    viewX = (w - (mapWidth + 40) * viewScale) / 2;
    viewY = (h - (mapHeight + 120) * viewScale) / 2;
  }

  function text(value, x, y, size, color, align = 'left', weight = '') {
    ctx.font = `${weight} ${size}px ${MONO}`;
    ctx.fillStyle = color;
    ctx.textAlign = align;
    ctx.textBaseline = 'top';
    ctx.fillText(value, x, y);
  }

  function panel(x, y, w, h) {
    ctx.fillStyle = PANEL_COLOR;
    ctx.fillRect(x, y, w, h);
    ctx.strokeStyle = PANEL_LINE;
    ctx.lineWidth = 2;
    ctx.strokeRect(x + 1, y + 1, w - 2, h - 2);
  }

  function drawTile(ch, x, y, isPlayer = false, playerBlink = false) {
    const px = MAP_OFFSET_X + x * CELL_W;
    const py = MAP_OFFSET_Y + y * CELL_H;
    const color = TILE_COLORS[ch] || DEFAULT_COLOR;

    if (isPlayer) {
      // Blinking effect
      if (!playerBlink) {
        ctx.fillStyle = 'rgba(255,255,255,0.3)';
        ctx.beginPath();
        ctx.arc(px + CELL_W / 2, py + CELL_H / 2, Math.max(CELL_W, CELL_H) / 2, 0, Math.PI * 2);
        ctx.fill();
      }
      text('@', px + CELL_W / 2, py, CELL_H, '#ffffff', 'center', 'bold');
      return;
    }

    text(ch, px + CELL_W / 2, py, CELL_H, color, 'center');
  }

  function drawMap(state) {
    const mapWidth = MAP_W * CELL_W;
    const mapHeight = MAP_H * CELL_H;

    // Background
    ctx.fillStyle = BG_COLOR;
    ctx.fillRect(MAP_OFFSET_X - 10, MAP_OFFSET_Y - 10, mapWidth + 20, mapHeight + 20);

    // Draw tiles
    for (let y = 0; y < MAP_H; y++) {
      for (let x = 0; x < MAP_W; x++) {
        const ch = state.grid[y][x];
        const isPlayer = x === state.player.x && y === state.player.y;
        drawTile(ch, x, y, isPlayer, state.playerBlink);
      }
    }

    // Region border indicators
    ctx.fillStyle = ACCENT_COLOR;
    const currentRegion = state.currentRegion;
    if (currentRegion >= 3) {
      text('▲', MAP_OFFSET_X + mapWidth / 2, MAP_OFFSET_Y - 28, 20, ACCENT_COLOR, 'center', 'bold');
    }
    if (currentRegion < REGIONS - 1) {
      text('▼', MAP_OFFSET_X + mapWidth / 2, MAP_OFFSET_Y + mapHeight + 8, 20, ACCENT_COLOR, 'center', 'bold');
    }
    if (currentRegion % 3 > 0) {
      text('◀', MAP_OFFSET_X - 28, MAP_OFFSET_Y + mapHeight / 2, 20, ACCENT_COLOR, 'center', 'bold');
    }
    if (currentRegion % 3 < 2) {
      text('▶', MAP_OFFSET_X + mapWidth + 18, MAP_OFFSET_Y + mapHeight / 2, 20, ACCENT_COLOR, 'center', 'bold');
    }
  }

  function drawHud(state) {
    const mapWidth = MAP_W * CELL_W;
    let y = MAP_OFFSET_Y + MAP_H * CELL_H + 20;

    // Top HUD bar
    text('WHEN THE MOUNTAIN CALLS', MAP_OFFSET_X, y, 22, TEXT_COLOR, 'left', 'bold');
    text(`Seed: ${state.seed}`, MAP_OFFSET_X + mapWidth - 20, y, 18, ACCENT_COLOR, 'right');
    y += 28;

    text(`Region ${state.currentRegion + 1}/${REGIONS} — ${REGION_NAMES[state.currentRegion]}`, MAP_OFFSET_X, y, 18, ACCENT_COLOR, 'left', 'bold');
    y += 24;

    text(`Quest: ${state.quest ? QUEST_DESC[state.quest.type] : '—'}`, MAP_OFFSET_X, y, 16, TEXT_COLOR);
    y += 22;

    if (state.quest && state.quest.clueText) {
      text(`Clue: ${state.quest.trueClueFound ? state.quest.clueText : 'Seek the cairn in the foothills'}`, MAP_OFFSET_X, y, 14, state.quest.trueClueFound ? '#6ee7e0' : MUTED_COLOR);
      y += 20;
    }

    // HP bar
    const hpPercent = state.player.hp / state.player.maxHp;
    const hpColor = hpPercent > 0.3 ? HP_GOOD : HP_BAD;
    text(`HP: ${state.player.hp}/${state.player.maxHp}`, MAP_OFFSET_X, y, 16, hpColor, 'left', 'bold');
    // HP visual bar
    const barWidth = 100;
    ctx.fillStyle = '#2a2a3a';
    ctx.fillRect(MAP_OFFSET_X + 80, y + 2, barWidth, 12);
    ctx.fillStyle = hpColor;
    ctx.fillRect(MAP_OFFSET_X + 80, y + 2, barWidth * hpPercent, 12);
    ctx.strokeStyle = PANEL_LINE;
    ctx.strokeRect(MAP_OFFSET_X + 80, y + 2, barWidth, 12);

    // Gear
    const gearStr = state.gear.length > 0 ? state.gear.map(g => `◇ ${g}`).join('  ') : 'None';
    text(`Gear: ${gearStr}`, MAP_OFFSET_X + 220, y, 14, TEXT_COLOR);

    y += 24;

    text('Arrows/WASD move · E/Enter/Space confirm · 1-4 choose · R restart', MAP_OFFSET_X, y, 13, DIM_COLOR);
  }

  function drawLog(state) {
    const x = MAP_OFFSET_X;
    const y = MAP_OFFSET_Y + MAP_H * CELL_H + 140;
    const w = MAP_W * CELL_W;
    const h = 120;

    panel(x, y, w, h);

    let lineY = y + 10;
    text('LOG', x + 10, lineY, 14, DIM_COLOR, 'left', 'bold');
    lineY += 20;

    const lines = state.log.slice(-LOG_MAX_LINES);
    for (let i = 0; i < lines.length; i++) {
      const opacity = i === lines.length - 1 ? 1 : 0.7;
      const color = i === lines.length - 1 ? TEXT_COLOR : MUTED_COLOR;
      const wrapped = wrap(lines[i], w - 20, ctx);
      for (const part of wrapped) {
        ctx.fillStyle = color;
        ctx.globalAlpha = opacity;
        ctx.font = `13px ${MONO}`;
        ctx.textAlign = 'left';
        ctx.textBaseline = 'top';
        ctx.fillText(part, x + 10, lineY);
        ctx.globalAlpha = 1;
        lineY += 18;
        if (lineY > y + h - 20) break;
      }
      if (lineY > y + h - 20) break;
    }
  }

  function drawEncounter(state) {
    if (!state.encounter) return;

    const x = MAP_OFFSET_X;
    const mapWidth = MAP_W * CELL_W;
    const y = MAP_OFFSET_Y + MAP_H * CELL_H + 280;
    const w = mapWidth;
    const h = 140;

    panel(x, y, w, h);

    let lineY = y + 10;
    const enc = state.encounter;
    text(`⚔ ENCOUNTER — Danger: ${enc.danger}/5`, x + 10, lineY, 16, ACCENT_COLOR, 'left', 'bold');
    lineY += 22;

    const wrapped = wrap(enc.text, w - 20, ctx);
    for (const part of wrapped) {
      text(part, x + 10, lineY, 14, TEXT_COLOR);
      lineY += 20;
    }

    lineY += 8;
    text('Choose your action:', x + 10, lineY, 14, DIM_COLOR, 'left', 'bold');
    lineY += 22;

    const choices = ['fight', 'flee', 'parley', 'sneak'];
    for (let i = 0; i < choices.length; i++) {
      const choice = choices[i];
      const prefix = i === state.encounterChoice ? '► ' : '  ';
      const key = `${i + 1}. `;
      const color = i === state.encounterChoice ? ACCENT_COLOR : TEXT_COLOR;
      text(`${prefix}${key}${choice.toUpperCase()}`, x + 20, lineY, 15, color);
      lineY += 20;
    }
  }

  function drawTitle(state, best) {
    ctx.fillStyle = BG_COLOR;
    ctx.fillRect(0, 0, canvas.width / viewScale, canvas.height / viewScale);

    let y = 120;
    text('WHEN THE MOUNTAIN CALLS', canvas.width / viewScale / 2, y, 48, TEXT_COLOR, 'center', 'bold');
    y += 70;

    text('THE ASCII ROGUELIKE', canvas.width / viewScale / 2, y, 28, ACCENT_COLOR, 'center', 'bold');
    y += 40;

    const lines = [
      'Nine connected regions. One seed. One quest.',
      'Recover the Star Relic, break the Ancient Curse, or drive out the Mountain Beast.',
      'Gear gates the danger. The true clue awaits in the foothills.',
      'Backtrack, and the pass changes. Death ends the run.',
      '',
      `Seed: ${state.seed} — Quest: ${state.quest ? QUEST_DESC[state.quest.type] : 'Unknown'}`,
      best > 0 ? `Best run: ${best} turns home.` : 'No run completed yet.',
      '',
      'Arrows / WASD move · E / Enter / Space confirm · 1-4 choose · R restart',
    ];

    for (const line of lines) {
      text(line, canvas.width / viewScale / 2, y, line ? 18 : 10, line ? MUTED_COLOR : TEXT_COLOR, 'center');
      y += 28;
    }

    y += 20;
    text('Press Space, Enter, or Click to Begin', canvas.width / viewScale / 2, y, 24, ACCENT_COLOR, 'center', 'bold');
    text('Original ASCII art by the author, CC0. No itch.io pack used.', canvas.width / viewScale / 2, canvas.height / viewScale - 40, 13, DIM_COLOR, 'center');
  }

  function drawOver(state, won) {
    const overlayX = MAP_OFFSET_X + 40;
    const overlayY = MAP_OFFSET_Y + 60;
    const overlayW = MAP_W * CELL_W - 80;
    const overlayH = MAP_H * CELL_H - 120;

    ctx.fillStyle = 'rgba(10,10,15,0.9)';
    ctx.fillRect(overlayX, overlayY, overlayW, overlayH);
    ctx.strokeStyle = PANEL_LINE;
    ctx.lineWidth = 3;
    ctx.strokeRect(overlayX, overlayY, overlayW, overlayH);

    let y = overlayY + 40;
    const title = won ? 'QUEST COMPLETE — THE PASS IS OPEN' : 'THE MOUNTAIN CLAIMS YOU';
    text(title, overlayX + overlayW / 2, y, 30, won ? HP_GOOD : HP_BAD, 'center', 'bold');
    y += 50;

    // Outcome lines
    const lines = [
      `Seed: ${state.seed}`,
      `Quest: ${state.quest ? QUEST_DESC[state.quest.type] : 'Unknown'} — ${won ? 'COMPLETE' : 'UNFINISHED'}`,
      `Turns: ${state.turnCount}`,
      `Gear carried: ${state.gear.length > 0 ? state.gear.join(', ') : 'None'}`,
      '',
      'The pass remembers your passing:',
    ];

    // Backtrack changes
    if (state.backtrackHistory && state.backtrackHistory.length > 1) {
      lines.push('• Paths shifted. New fissures opened.');
      lines.push('• The mountain awakens where you walked.');
    } else {
      lines.push('• Nothing changed — you did not return.');
    }

    lines.push('', 'Press Space or R for a new seed.');

    for (const line of lines) {
      const color = line.startsWith('•') ? ACCENT_COLOR : (line.startsWith('Seed') || line.startsWith('Quest') || line.startsWith('Turns') || line.startsWith('Gear') ? TEXT_COLOR : MUTED_COLOR);
      const weight = line.startsWith('Seed') || line.startsWith('Quest') || line.startsWith('Turns') || line.startsWith('Gear') ? 'bold' : '';
      text(line, overlayX + overlayW / 2, y, line ? 16 : 10, color, 'center', weight);
      y += 24;
    }
  }

  function draw(state, screen, best, playerBlink) {
    state.playerBlink = playerBlink;

    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.fillStyle = BG_COLOR;
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.setTransform(viewScale, 0, 0, viewScale, viewX, viewY);

    if (screen === SCREEN_TITLE) {
      drawTitle(state, best);
      return;
    }

    drawMap(state);
    drawHud(state);
    drawLog(state);

    if (screen === SCREEN_ENCOUNTER) {
      drawEncounter(state);
    }

    if (screen === SCREEN_OVER || screen === SCREEN_WIN) {
      drawOver(state, screen === SCREEN_WIN);
    }
  }

  resize();
  window.addEventListener('resize', resize);
  return { draw };
}