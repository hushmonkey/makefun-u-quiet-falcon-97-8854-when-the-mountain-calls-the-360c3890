// ASCII Renderer for When the Mountain Calls
import { FIELD, COLORS, TILE, SCREEN, REGION_NAMES, REGIONS, CREDITS } from './config.js';

const MAP_W = FIELD.width;
const MAP_H = FIELD.height;

const VIEW_W = 78; // Visible width
const VIEW_H = 40; // Visible height

// Font sizes
const TILE_SIZE = 14;
const UI_FONT_SIZE = 13;
const TITLE_FONT_SIZE = 28;
const PANEL_FONT_SIZE = 14;

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  let viewScale = 1;
  let viewX = 0;
  let viewY = 0;
  let charW = 0;
  let charH = 0;

  const fonts = new Map();

  function resize() {
    const ratio = window.devicePixelRatio || 1;
    const width = Math.round(window.innerWidth * ratio);
    const height = Math.round(window.innerHeight * ratio);
    canvas.width = width;
    canvas.height = height;

    // Calculate optimal tile size to fit the view
    const maxTileW = width / VIEW_W;
    const maxTileH = height / VIEW_H;
    const tileSize = Math.floor(Math.min(maxTileW, maxTileH));
    viewScale = Math.max(1, tileSize / TILE_SIZE);

    charW = TILE_SIZE * viewScale;
    charH = TILE_SIZE * viewScale * 1.2; // Slightly taller for readability

    viewX = (width - VIEW_W * charW) / 2;
    viewY = (height - VIEW_H * charH) / 2;
  }

  function getFont(size, weight = '400') {
    const key = `${size}_${weight}`;
    if (!fonts.has(key)) {
      fonts.set(key, `${weight} ${size}px 'JetBrains Mono', 'Fira Code', 'Consolas', monospace`);
    }
    return fonts.get(key);
  }

  function drawText(text, x, y, size = UI_FONT_SIZE, color = COLORS.text, align = 'left', baseline = 'top', weight = '400') {
    ctx.font = getFont(size, weight);
    ctx.fillStyle = color;
    ctx.textAlign = align;
    ctx.textBaseline = baseline;
    ctx.fillText(text, x, y);
  }

  function drawTile(ch, x, y, color = COLORS.text, bg = null) {
    const px = viewX + x * charW;
    const py = viewY + y * charH;
    if (bg) {
      ctx.fillStyle = bg;
      ctx.fillRect(px, py, charW, charH);
    }
    drawText(ch, px, py, TILE_SIZE, color);
  }

  function drawRect(x, y, w, h, color) {
    ctx.fillStyle = color;
    ctx.fillRect(viewX + x * charW, viewY + y * charH, w * charW, h * charH);
  }

  function drawPanel(x, y, w, h, title, lines, prompt = '') {
    const px = viewX + x * charW;
    const py = viewY + y * charH;
    const pw = w * charW;
    const ph = h * charH;

    // Background
    ctx.fillStyle = COLORS.panel;
    ctx.fillRect(px, py, pw, ph);
    // Border
    ctx.strokeStyle = COLORS.panelBorder;
    ctx.lineWidth = 2;
    ctx.strokeRect(px, py, pw, ph);

    // Title
    drawText(title, px + pw / 2, py + 30, PANEL_FONT_SIZE + 2, COLORS.text, 'center', 'top', '700');

    // Lines
    for (let i = 0; i < lines.length; i++) {
      drawText(lines[i], px + pw / 2, py + 55 + i * (PANEL_FONT_SIZE + 4), PANEL_FONT_SIZE, COLORS.muted, 'center', 'top');
    }

    // Prompt
    if (prompt) {
      drawText(prompt, px + pw / 2, py + ph - 30, PANEL_FONT_SIZE, COLORS.gear, 'center', 'bottom');
    }
  }

  function getVisibleBounds(state) {
    const { player } = state;
    let minX = Math.max(0, player.x - Math.floor(VIEW_W / 2));
    let maxX = Math.min(MAP_W, minX + VIEW_W);
    if (maxX - minX < VIEW_W) {
      minX = Math.max(0, maxX - VIEW_W);
    }
    let minY = Math.max(0, player.y - Math.floor(VIEW_H / 2));
    let maxY = Math.min(MAP_H, minY + VIEW_H);
    if (maxY - minY < VIEW_H) {
      minY = Math.max(0, maxY - VIEW_H);
    }
    return { minX, maxX, minY, maxY };
  }

  function drawMap(state) {
    const { currentMap, currentTheme, player, currentEntities } = state;
    const { minX, maxX, minY, maxY } = getVisibleBounds(state);

    // Draw background
    ctx.fillStyle = COLORS.bg;
    ctx.fillRect(viewX, viewY, VIEW_W * charW, VIEW_H * charH);

    // Draw map tiles
    for (let y = minY; y < maxY; y++) {
      for (let x = minX; x < maxX; x++) {
        const tile = currentMap[y][x];
        const vx = x - minX;
        const vy = y - minY;

        if (tile === TILE.WALL) {
          drawTile(TILE.WALL, vx, vy, currentTheme.wall, currentTheme.floor);
        } else if (tile === TILE.FLOOR || tile === TILE.PATH) {
          drawTile(TILE.FLOOR, vx, vy, currentTheme.floor);
        } else if (tile === TILE.STAIRS_DOWN) {
          drawTile(TILE.STAIRS_DOWN, vx, vy, COLORS.gear, currentTheme.floor);
        } else if (tile === TILE.STAIRS_UP) {
          drawTile(TILE.STAIRS_UP, vx, vy, COLORS.gear, currentTheme.floor);
        } else if (tile === TILE.ALTAR) {
          drawTile(TILE.ALTAR, vx, vy, COLORS.altar, currentTheme.floor);
        } else if (tile === TILE.DOOR) {
          drawTile(TILE.DOOR, vx, vy, COLORS.gear, currentTheme.floor);
        } else if (tile === TILE.SIGN) {
          drawTile(TILE.SIGN, vx, vy, COLORS.sign, currentTheme.floor);
        }
      }
    }

    // Draw entities (items, chests, enemies)
    for (const entity of currentEntities) {
      if (entity.hp <= 0) continue;
      const vx = entity.x - minX;
      const vy = entity.y - minY;
      if (vx >= 0 && vx < VIEW_W && vy >= 0 && vy < VIEW_H) {
        if (entity.type === 'enemy') {
          drawTile(entity.glyph || TILE.ENEMY, vx, vy, entity.color || COLORS.enemy, currentTheme.floor);
        } else if (entity.type === 'item') {
          drawTile(entity.glyph || TILE.ITEM, vx, vy, entity.color || COLORS.item, currentTheme.floor);
        } else if (entity.type === 'chest') {
          drawTile(entity.opened ? TILE.FLOOR : TILE.CHEST, vx, vy, entity.opened ? currentTheme.floor : COLORS.chest, currentTheme.floor);
        } else if (entity.type === 'sign') {
          drawTile(TILE.SIGN, vx, vy, entity.read ? COLORS.muted : COLORS.sign, currentTheme.floor);
        }
      }
    }

    // Draw player
    const pvx = player.x - minX;
    const pvy = player.y - minY;
    if (pvx >= 0 && pvx < VIEW_W && pvy >= 0 && pvy < VIEW_H) {
      drawTile(TILE.PLAYER, pvx, pvy, COLORS.player, currentTheme.floor);
    }
  }

  function drawHUD(state) {
    const { player, currentRegion, currentFloorIndex, quest, returning } = state;

    // Top bar
    const topY = viewY - 28;
    if (topY > 0) {
      // Region info
      drawText(`Seed: ${state.seed}`, viewX, topY, UI_FONT_SIZE - 1, COLORS.muted);
      drawText(`Region ${currentRegion.index + 1}/${REGIONS}: ${currentRegion.name}`, viewX + 200, topY, UI_FONT_SIZE - 1, COLORS.quest);
      drawText(`Floor ${currentFloorIndex + 1}/${currentRegion.floorCount}`, viewX + 550, topY, UI_FONT_SIZE - 1, COLORS.muted);

      // Quest
      if (quest) {
        drawText(`Quest: ${quest.name}`, viewX, topY - 20, UI_FONT_SIZE - 1, COLORS.quest);
      }

      // Return indicator
      if (returning) {
        drawText('↓ RETURN JOURNEY ↓', viewX + 600, topY, UI_FONT_SIZE, COLORS.danger, 'left', 'top', '700');
      }
    }

    // Bottom stats bar
    const bottomY = viewY + VIEW_H * charH + 10;
    const hpPct = player.hp / player.maxHp;
    const mpPct = player.mp / player.maxMp;

    // HP Bar
    drawText(`HP: ${player.hp}/${player.maxHp}`, viewX, bottomY, UI_FONT_SIZE, COLORS.hp);
    drawRect(80, VIEW_H + 1, Math.floor(20 * hpPct), 1, COLORS.hp);
    drawRect(80, VIEW_H + 1, 20, 1, COLORS.panelBorder);

    // MP Bar
    drawText(`MP: ${player.mp}/${player.maxMp}`, viewX + 250, bottomY, UI_FONT_SIZE, COLORS.mp);
    drawRect(330, VIEW_H + 1, Math.floor(20 * mpPct), 1, COLORS.mp);
    drawRect(330, VIEW_H + 1, 20, 1, COLORS.panelBorder);

    // Stats
    drawText(`ATK: ${player.atk}  DEF: ${player.def}  LVL: ${player.level}  XP: ${player.xp}/${player.level * 50}`, viewX + 500, bottomY, UI_FONT_SIZE - 1, COLORS.text);
    drawText(`Gold: ${player.gold}  Kills: ${player.kills}`, viewX + 900, bottomY, UI_FONT_SIZE - 1, COLORS.gear);
  }

  function drawMessages(state) {
    const { messageLog } = state;
    const startY = viewY + VIEW_H * charH + 35;
    for (let i = 0; i < Math.min(4, messageLog.length); i++) {
      drawText(messageLog[i], viewX, startY + i * (UI_FONT_SIZE + 2), UI_FONT_SIZE - 1, COLORS.muted);
    }
  }

  function drawGear(state) {
    const { gear } = state;
    const startX = viewX + VIEW_W * charW - 200;
    const startY = viewY;

    drawText('GEAR', startX, startY, UI_FONT_SIZE, COLORS.gear, 'right', 'top', '700');

    const slots = ['weapon', 'armor', 'accessory'];
    const slotNames = ['Weapon', 'Armor', 'Acc.'];
    for (let i = 0; i < slots.length; i++) {
      const item = gear[slots[i]];
      const y = startY + 25 + i * 22;
      drawText(slotNames[i] + ':', startX - 180, y, UI_FONT_SIZE - 1, COLORS.muted, 'right');
      if (item) {
        drawText(item.name, startX, y, UI_FONT_SIZE - 1, item.color || COLORS.gear, 'right');
      } else {
        drawText('(empty)', startX, y, UI_FONT_SIZE - 1, COLORS.muted, 'right');
      }
    }
  }

  function drawEncounter(state) {
    const { encounter, encounterEnemy, encounterChoices, player } = state;
    if (!encounter || !encounterEnemy) return;

    const lines = [
      `Enemy: ${encounterEnemy.name}`,
      `HP: ${Math.max(0, encounterEnemy.hp)}/${encounterEnemy.maxHp}`,
      `ATK: ${encounterEnemy.atk}  DEF: ${encounterEnemy.def}`,
      '',
      'Choose your action:',
    ];

    for (let i = 0; i < encounterChoices.length; i++) {
      const c = encounterChoices[i];
      const key = String.fromCharCode(97 + i); // a, b, c...
      lines.push(`[${key}] ${c.name} - ${c.desc}`);
    }

    lines.push('');
    lines.push(`Your HP: ${player.hp}/${player.maxHp}  MP: ${player.mp}/${player.maxMp}`);

    drawPanel(5, 5, 68, lines.length + 2, 'ENCOUNTER', lines, 'Press a-z to choose');
  }

  function drawInventory(state) {
    const { inventory, gear, player } = state;
    const lines = [
      `Level ${player.level}  ATK: ${player.atk}  DEF: ${player.def}`,
      `HP: ${player.hp}/${player.maxHp}  MP: ${player.mp}/${player.maxMp}  Gold: ${player.gold}`,
      '',
      'EQUIPPED:',
      `Weapon: ${gear.weapon ? gear.weapon.name : '(empty)'}`,
      `Armor: ${gear.armor ? gear.armor.name : '(empty)'}`,
      `Accessory: ${gear.accessory ? gear.accessory.name : '(empty)'}`,
      '',
      'INVENTORY:',
    ];

    for (let i = 0; i < inventory.length; i++) {
      const item = inventory[i];
      const key = i < 26 ? String.fromCharCode(97 + i) : String.fromCharCode(48 + (i - 26));
      const action = item.type === 'consumable' ? 'Use' : 'Equip';
      lines.push(`[${key}] ${item.name} (${action}, Drop)`);
    }

    if (inventory.length === 0) {
      lines.push('(empty)');
    }

    lines.push('');
    lines.push('Press key to use/equip, Shift+key to drop, Esc to close');

    drawPanel(3, 3, 72, lines.length + 2, 'INVENTORY', lines);
  }

  function drawTitleScreen(best) {
    const lines = [
      'An ASCII Roguelike',
      '',
      'Arrow Keys / WASD: Move',
      'Space / Enter: Interact / Confirm',
      'I: Inventory    G: Pickup    Z: Wait',
      'D: Descend      U: Ascend    R: Return Journey',
      '',
      'Tactical encounters with real choices.',
      'Gear shapes your strategy.',
      'The return path is not the same.',
      '',
      `Best Run: ${best || '—'}`,
      '',
      'Press Space to begin your ascent.',
    ];
    drawPanel(4, 4, 70, lines.length + 2, 'WHEN THE MOUNTAIN CALLS', lines);
  }

  function drawGameOver(state) {
    const { player, victory } = state;
    const lines = [
      victory ? 'YOU HAVE REACHED THE SUMMIT!' : 'YOU HAVE FALLEN',
      '',
      `Final Level: ${player.level}`,
      `Kills: ${player.kills}`,
      `Gold: ${player.gold}`,
      `Steps: ${player.steps}`,
      `Regions Explored: ${state.mountain.regions.filter(r => r.visited).length}/${REGIONS}`,
      '',
      victory ? 'The mountain accepts your offering.' : 'The mountain claims another.',
      '',
      'Press R to restart, Space for title.',
    ];
    drawPanel(4, 4, 70, lines.length + 2, victory ? 'VICTORY' : 'GAME OVER', lines);
  }

  function drawCredits() {
    const lines = [...CREDITS];
    drawPanel(2, 2, 74, lines.length + 2, 'CREDITS', lines, 'Press any key to return');
  }

  function drawReturnPrompt(state) {
    const lines = [
      'Begin the Return Journey?',
      '',
      'The mountain has changed.',
      'New threats await in the deep.',
      'Better gear may be found...',
      '',
      'Your current gear will be tested.',
    ];
    drawPanel(10, 10, 58, lines.length + 2, 'RETURN JOURNEY', lines, 'Press R to confirm, any other key to cancel');
  }

  /** Main draw function */
  return function draw(state, screen, best) {
    // Clear canvas
    ctx.fillStyle = COLORS.bg;
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // Set transform for tile rendering
    ctx.setTransform(viewScale, 0, 0, viewScale, viewX, viewY);

    switch (screen) {
      case SCREEN.TITLE:
        drawTitleScreen(best);
        break;

      case SCREEN.PLAY:
      case SCREEN.RETURN:
        drawMap(state);
        // Reset transform for UI
        ctx.setTransform(1, 0, 0, 1, 0, 0);
        drawHUD(state);
        drawMessages(state);
        drawGear(state);
        break;

      case SCREEN.ENCOUNTER:
        drawMap(state);
        ctx.setTransform(1, 0, 0, 1, 0, 0);
        drawHUD(state);
        drawEncounter(state);
        break;

      case SCREEN.INVENTORY:
        drawMap(state);
        ctx.setTransform(1, 0, 0, 1, 0, 0);
        drawHUD(state);
        drawInventory(state);
        break;

      case SCREEN.OVER:
      case SCREEN.VICTORY:
        ctx.setTransform(1, 0, 0, 1, 0, 0);
        drawGameOver(state);
        break;

      default:
        ctx.setTransform(1, 0, 0, 1, 0, 0);
        drawTitleScreen(best);
    }
  };
}

export const SCREEN_TITLE = SCREEN.TITLE;
export const SCREEN_PLAY = SCREEN.PLAY;
export const SCREEN_PAUSED = SCREEN.PAUSED;
export const SCREEN_OVER = SCREEN.OVER;
export const SCREEN_VICTORY = SCREEN.VICTORY;
export const SCREEN_INVENTORY = SCREEN.INVENTORY;
export const SCREEN_ENCOUNTER = SCREEN.ENCOUNTER;
export const SCREEN_RETURN = SCREEN.RETURN;