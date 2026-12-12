const W = 1280, H = 900, TILE = 48, BX = 280, BY = 138;
const WHITE = '#f5f5e6', GOLD = '#ffb82e', PURPLE = '#593391';
const number = n => String(n).padStart(6, '0');
const surface = () => Object.assign(document.createElement('canvas'), { width: 64, height: 64 });
function polygon(x, y, points) {
  let inside = false;
  for (let i = 0, j = points.length - 1; i < points.length; j = i++) {
    const a = points[i], b = points[j];
    if ((a[1] > y) !== (b[1] > y) && x < (b[0] - a[0]) * (y - a[1]) / (b[1] - a[1]) + a[0]) inside = !inside;
  }
  return inside;
}

// Same 64px procedural textures and lighting equations as src/retro.cpp.
function texture(kind) {
  const canvas = surface(), c = canvas.getContext('2d'), pixels = c.createImageData(64, 64);
  const colors = [[35, 115, 255], [227, 90, 32], [134, 30, 174], [110, 125, 153], [30, 206, 207], [32, 33, 43]];
  for (let iy = 0; iy < 64; iy++) for (let ix = 0; ix < 64; ix++) {
    const x = (ix + .5) * 40 / 64, y = (iy + .5) * 40 / 64;
    let rgb = [0, 0, 0], alpha = 255;
    if (kind === 0) rgb = (ix * 13 + iy * 7) % 89 < 3 ? [74, 158, 65] : [62, 145, 59];
    else if (kind < 3) {
      const stone = kind === 1; alpha = 0;
      if (x >= 5 && y >= 8) { rgb = stone ? [34, 39, 51] : [53, 34, 28]; alpha = 180; }
      if (polygon(x, y, [[33, 8], [39, 3], [39, 31], [33, 37]])) { rgb = stone ? [72, 77, 94] : [105, 55, 33]; alpha = 255; }
      if (polygon(x, y, [[3, 9], [34, 9], [34, 36], [3, 36]])) {
        rgb = stone ? [111, 117, 137] : [157, 82, 43]; alpha = 255;
        if (stone) {
          if ((x >= 6 && x < 9 && y >= 12 && y < 32) || (x >= 10 && x < 29 && y >= 12 && y < 15)) rgb = [142, 149, 168];
          if (y >= 34) rgb = [74, 79, 98];
        } else {
          if ((y >= 19 && y < 22) || (y >= 29 && y < 32) || (x >= 17 && x < 20 && y < 19) ||
              (x >= 9 && x < 12 && y >= 22 && y < 29) || (x >= 25 && x < 28 && y >= 22 && y < 29)) rgb = [101, 56, 38];
          if (x >= 7 && x < 9 && y >= 11 && y < 17) rgb = [202, 131, 77];
        }
      }
      if (polygon(x, y, [[3, 9], [8, 3], [39, 3], [34, 9]])) { rgb = stone ? [169, 176, 194] : [197, 119, 66]; alpha = 255; }
    } else {
      const nx = (ix + .5 - 32) / (64 * .455), ny = (iy + .5 - 32) / (64 * .455), r2 = nx * nx + ny * ny;
      alpha = 0;
      if (r2 < 1.02) {
        const nz = Math.sqrt(Math.max(0, 1 - r2)), diffuse = Math.max(0, -.48 * nx - .55 * ny + .683 * nz);
        const specular = .55 * Math.pow(Math.max(0, -.24 * nx - .32 * ny + .917 * nz), 42);
        rgb = colors[kind - 3].map(v => Math.min(255, v * (.19 + .81 * diffuse) + 255 * specular));
        alpha = 255 * Math.max(0, Math.min(1, (1.015 - Math.sqrt(r2)) * 38));
      }
    }
    pixels.data.set([...rgb.map(Math.floor), Math.floor(alpha)], (iy * 64 + ix) * 4);
  }
  c.putImageData(pixels, 0, 0); return canvas;
}

// Mirror of shadeItemIcon: rounded-card normals, diffuse/specular light and a soft shadow.
async function itemTexture(name) {
  const image = new Image(); image.src = new URL(`./assets/${name}`, import.meta.url).href; await image.decode();
  const canvas = surface(), c = canvas.getContext('2d'); c.drawImage(image, 0, 0, 64, 64);
  const source = c.getImageData(0, 0, 64, 64), target = c.createImageData(64, 64);
  const height = (x, y) => .35 * Math.sqrt(Math.max(0, 1 - Math.pow(Math.abs(x), 8) - Math.pow(Math.abs(y), 8)));
  for (let y = 0; y < 64; y++) for (let x = 0; x < 64; x++) {
    const at = (y * 64 + x) * 4, nx = (x + .5 - 32) / 30, ny = (y + .5 - 32) / 30, e = 1 / 30;
    let normalX = -(height(nx + e, ny) - height(nx - e, ny)) / (2 * e);
    let normalY = -(height(nx, ny + e) - height(nx, ny - e)) / (2 * e);
    const length = Math.hypot(normalX, normalY, 1); normalX /= length; normalY /= length;
    const diffuse = Math.max(0, -.48 * normalX - .55 * normalY + .683 / length);
    const specular = .22 * Math.pow(Math.max(0, -.24 * normalX - .32 * normalY + .917 / length), 42);
    let shadow = 0;
    for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) {
      const sx = x - 2 + dx, sy = y - 3 + dy;
      if (sx >= 0 && sy >= 0 && sx < 64 && sy < 64) shadow += source.data[(sy * 64 + sx) * 4 + 3] / (255 * 25);
    }
    const alpha = source.data[at + 3] / 255, outAlpha = alpha + .28 * shadow * (1 - alpha);
    if (!outAlpha) continue;
    for (let ch = 0; ch < 3; ch++) target.data[at + ch] = Math.floor(Math.min(255, source.data[at + ch] * (.48 + .52 * diffuse) + 255 * specular) * alpha / outAlpha);
    target.data[at + 3] = Math.floor(outAlpha * 255);
  }
  c.putImageData(target, 0, 0); return canvas;
}

export class Renderer {
  constructor(canvas) { this.canvas = canvas; this.c = canvas.getContext('2d', { alpha: false }); this.sprites = []; }
  async init() {
    this.sprites = Array.from({ length: 9 }, (_, i) => texture(i));
    this.sprites.push(...await Promise.all(['item_fire_cross_64.png', 'item_bomb_64.png', 'item_speed_face_64.png'].map(itemTexture)));
    this.darkFloor = surface(); const c = this.darkFloor.getContext('2d');
    c.drawImage(this.sprites[0], 0, 0); c.globalCompositeOperation = 'multiply'; c.fillStyle = 'rgb(222,237,232)'; c.fillRect(0, 0, 64, 64);
  }
  resize(width, height) {
    const scale = Math.min(width / W, height / H), ratio = Math.min(window.devicePixelRatio || 1, 2);
    this.canvas.style.width = `${W * scale}px`; this.canvas.style.height = `${H * scale}px`;
    this.canvas.width = Math.max(1, Math.round(W * scale * ratio)); this.canvas.height = Math.max(1, Math.round(H * scale * ratio));
  }
  rect(x, y, w, h, color) { this.c.fillStyle = color; this.c.fillRect(x, y, w, h); }
  border(x, y, w, h, color = PURPLE) { this.c.strokeStyle = color; this.c.lineWidth = 2; this.c.strokeRect(x, y, w, h); }
  text(x, y, value, size = 17, color = WHITE, centered = false) {
    const c = this.c; c.fillStyle = color; c.font = `${size >= 24 ? 'bold ' : ''}${size}px Consolas, "Courier New", monospace`;
    c.textAlign = centered ? 'center' : 'left'; c.textBaseline = 'alphabetic'; c.fillText(String(value), x, y);
  }
  center(y, value, size = 24, color = WHITE) { this.text(640, y, value, size, color, true); }
  sprite(kind, x, y, w, h = w) {
    this.c.imageSmoothingEnabled = kind >= 3; this.c.drawImage(kind === -1 ? this.darkFloor : this.sprites[kind], x, y, w, h);
  }
  eyes(x, y) { this.rect(x - 10, y - 5, 6, 8, WHITE); this.rect(x + 5, y - 5, 6, 8, WHITE); }
  actor(kind, x, y, size) { this.sprite(kind, x - size / 2, y - size / 2, size); this.eyes(x, y); }
  home() {
    const c = this.c; c.font = 'bold 64px Arial, sans-serif'; c.textAlign = 'center'; c.lineWidth = 6;
    c.strokeStyle = '#432078'; c.strokeText('BOMBERMAN', 640, 201); c.fillStyle = '#ff781a'; c.fillText('BOMBERMAN', 640, 201);
    const tile = 66, left = 145, top = 274;
    for (let y = 0; y < 7; y++) for (let x = 0; x < 15; x++) this.sprite((x + y) % 2 ? -1 : 0, left + x * tile, top + y * tile, tile);
    for (let y = 0; y < 7; y++) for (let x = 0; x < 15; x++) {
      const hard = x === 0 || x === 14 || y === 0 || y === 6 || ([2, 4].includes(y) && [2, 4, 6, 8, 10, 12].includes(x));
      const soft = ([1, 5].includes(y) && [3, 5, 9, 11].includes(x)) || ([2, 4].includes(y) && [1, 7, 13].includes(x));
      if (hard || soft) this.sprite(hard ? 1 : 2, left + x * tile, top + y * tile, tile);
    }
    for (const [x, y, kind, size] of [[2, 1, 4, 53], [6, 1, 5, 53], [3, 3, 3, 56], [13, 5, 4, 53]]) this.actor(kind, left + (x + .5) * tile, top + (y + .5) * tile, size);
    for (const x of [2, 4, 6, 8, 10, 12]) {
      const cx = left + (x + .5) * tile, cy = top + 3.5 * tile;
      this.sprite(x === 2 ? 6 : 8, cx - 25, cy - 25, 50); this.rect(cx + 11, cy - 27, 9, 4, GOLD);
    }
    this.center(784, 'PRESS SPACE BAR TO START', 24, '#e6f05e');
    this.center(817, 'USE ARROWS TO MOVE', 17);
    this.center(840, 'PRESS SPACE BAR FOR A BOMB', 17);
    this.center(863, 'PRESS R FOR RANKING', 17);
    this.center(886, 'N/M: SOUND ON/OFF', 17);
  }
  hud(s, v) {
    this.center(32, 'MY SCORE', 24, '#4fdb73'); this.center(68, number(s.score), 24);
    this.text(144, 32, 'HIGH SCORE', 24, '#f04338', true); this.text(144, 68, number(v.highScore), 24, WHITE, true);
    this.text(1094, 32, 'STAGE', 24, '#4591ff', true); this.text(1094, 68, s.stage, 24, WHITE, true);
    this.center(113, `BOMBERMAN / MAP ${s.mapVariant}/15 / SEED ${s.mapSeed}`, 17, '#bab3cc');
    this.border(BX - 2, BY - 2, 724, 628, '#2e2e3b');
    for (let i = 0; i < s.lives; i++) this.actor(3, 88 + i * 36, 813, 30);
    this.text(74, 852, `LIVES ${s.lives}`, 17, '#c2cce6');
    for (let i = 0; i < 3; i++) {
      const x = 338 + i * 130; this.sprite(9 + i, x, 816 - 43.2 / 2, 43.2);
      const c = this.c; c.fillStyle = WHITE; c.font = '21px Consolas, "Courier New", monospace'; c.textAlign = 'left'; c.textBaseline = 'middle';
      c.fillText(`x${s.player.counts[i]}`, x + 52.8, 816);
    }
    this.text(842, 802, v.paths ? 'F2 PATH ON' : 'F2 PATH', 17, '#e0db5c');
    this.text(1030, 802, v.muted ? 'N/M SOUND OFF' : 'N/M SOUND ON', 17, '#e0db5c');
    this.text(842, 831, 'H HELP / R RANKING / P PAUSE', 17, '#ccccd6');
    this.text(842, 859, 'F3 LAB / F4 NEW', 17, '#a8a8bd');
    this.text(66, 890, s.notice.slice(0, 77), 17, '#c7c787');
  }
  board(s, v) {
    for (let y = 0; y < 13; y++) for (let x = 0; x < 15; x++) this.sprite((x + y) % 2 ? -1 : 0, BX + x * TILE, BY + y * TILE, TILE);
    for (let y = 0; y < 13; y++) for (let x = 0; x < 15; x++) if (s.tiles[y * 15 + x]) this.sprite(s.tiles[y * 15 + x], BX + x * TILE, BY + y * TILE, TILE);
    if (v.paths) {
      for (let i = 0; i < s.distances.length; i++) if (s.distances[i] >= 0) this.rect(BX + i % 15 * TILE + 1, BY + Math.floor(i / 15) * TILE + 1, 46, 46, '#8019a636');
      for (const enemy of s.enemies) if (enemy.alive && enemy.kind === 1 && enemy.path.length) {
        this.c.beginPath(); enemy.path.forEach(([x, y], i) => this.c[i ? 'lineTo' : 'moveTo'](BX + (x + .5) * TILE, BY + (y + .5) * TILE));
        this.c.strokeStyle = '#ffdb40'; this.c.lineWidth = 3; this.c.stroke();
      }
    }
    if (s.exit.revealed) {
      const x = BX + s.exit.x * TILE, y = BY + s.exit.y * TILE;
      this.rect(x + 8, y + 6, 32, 39, '#301c5c'); this.rect(x + 13, y + 10, 22, 34, '#e8c245'); this.rect(x + 18, y + 15, 12, 29, '#4c291f');
      if (s.exit.open) this.border(x + 6, y + 4, 36, 42, '#80f24c'); else this.rect(x + 21, y + 23, 7, 9, GOLD);
    }
    for (const item of s.items) {
      const p = Math.min(1, item.age / .2), size = TILE * .95 * (.5 + .5 * p);
      this.sprite(8 + item.kind, BX + (item.x + .5) * TILE - size / 2, BY + (item.y + .5) * TILE - size / 2 - 5 * Math.sin(p * Math.PI), size);
    }
    for (const bomb of s.bombs) {
      const x = BX + (bomb.x + .5) * TILE, y = BY + (bomb.y + .5) * TILE;
      const size = 35 * (1 + .04 * Math.sin(v.time * (bomb.fuse < 1 ? 24 : 10)));
      this.sprite(8, x - size / 2, y - size / 2, size); this.rect(x + 7, y - 18, 9, 4, GOLD);
      if (bomb.kind) this.rect(x - 5, y - 4, 10, 7, bomb.kind === 2 ? '#66ffff' : '#ff611a');
    }
    for (const f of s.flames) {
      const x = BX + f.x * TILE, y = BY + f.y * TILE;
      this.rect(x + 3, y + 6, 42, 39, '#cf380f'); this.rect(x + 7, y + 8, 34, 33, '#ff700f');
      this.rect(x + 13, y + 11, 22, 23, '#ffe042'); this.rect(x + 19, y + 15, 10, 13, '#fffaaa');
    }
    for (const enemy of s.enemies) if (enemy.alive) this.actor(enemy.kind === 1 ? 5 : 4, BX + enemy.x * TILE, BY + enemy.y * TILE, 38);
    if (s.player.alive && !(s.player.invincible > 0 && Math.floor(v.time * 12) % 2)) this.actor(3, BX + s.player.x * TILE, BY + s.player.y * TILE, 40);
    if (v.paths) for (let i = 0; i < s.distances.length; i++) if (s.distances[i] >= 0) this.text(BX + i % 15 * TILE + 2, BY + Math.floor(i / 15) * TILE + 44, s.distances[i], 17, '#ffffe6');
  }
  modal(x, y, w, h) { this.rect(0, 0, W, H, '#0008'); this.rect(x, y, w, h, '#000'); this.border(x, y, w, h); }
  overlay(s, v) {
    if (v.ranking) {
      this.modal(330, 205, 620, 515); this.center(278, 'RANKING', 42, '#ff8f19');
      for (let i = 0; i < 12; i++) {
        const strength = (i + 1) / 12, a = v.time * 2.7 + i * Math.PI / 6;
        this.c.beginPath(); this.c.arc(640 + 34 * Math.cos(a), 405 + 34 * Math.sin(a), 2.5 + 1.5 * strength, 0, 2 * Math.PI);
        this.c.fillStyle = `rgba(255,166,64,${.18 + .82 * strength})`; this.c.fill();
      }
      this.center(507, 'LOADING...', 24); this.center(550, 'COMING SOON', 17, '#b3b3c2'); this.center(691, 'PRESS ENTER TO EXIT', 17, '#e0de61'); return;
    }
    if (v.help) {
      this.modal(280, 170, 720, 601); this.center(226, 'HOW TO PLAY', 42, '#ff8f19');
      const rows = ['Arrows: move / Space: bomb', 'Single-player campaign / Three lives, three stages',
        'Q: bomb type / E: remote detonation', 'SPACE: start, skip ready, next stage, retry',
        'H/F1: help  R: ranking  ENTER: close ranking', 'P: pause  Esc: home  F4: new campaign',
        'F2: BFS area and distances 0-8 / yellow path', 'F3: labs / F5: screenshot / N: sound on M: off',
        'FIRE: +1 range. Crates reveal the upgrade.', 'BOMB: capacity +1. SPEED: movement speed +.',
        'Orange moves straight. Purple chases with BFS.', 'Broken crates burn. Wait before taking drops.', 'Defeat enemies, reveal the exit, then enter it.'];
      rows.forEach((line, i) => this.text(306, 274 + i * 33, line)); this.center(745, 'H / F1 / ESC  BACK', 17, '#e0de61'); return;
    }
    if (v.menu) return;
    if (v.readyTime > 0) {
      this.modal(355, 318, 570, 224); this.center(385, `STAGE ${s.stage}`, 42, '#4591ff');
      this.center(438, `${s.enemies.filter(e => e.alive).length} ENEMIES / GET READY`, 24, '#eddea6');
      this.center(498, 'SPACE / ENTER TO BEGIN', 17, '#e0de61'); return;
    }
    if (!s.phase) return;
    this.modal(334, 316, 612, 232);
    this.center(380, ['', 'PAUSED', 'STAGE CLEAR!', 'GAME OVER', 'FINAL STAGE CLEAR!'][s.phase], s.phase === 4 ? 36 : 42, '#ffb033');
    this.center(430, `SCORE ${number(s.score)}`, 24);
    this.center(498, s.phase === 1 ? 'P / RESUME' : s.phase === 2 ? s.practice ? 'F3 / NEXT LAB' : 'SPACE / NEXT STAGE' : 'SPACE / PLAY AGAIN', 17, '#dede5c');
  }
  draw(state, view) {
    this.c.setTransform(this.canvas.width / W, 0, 0, this.canvas.height / H, 0, 0);
    this.rect(0, 0, W, H, '#000');
    if (view.menu) this.home(); else { this.hud(state, view); this.board(state, view); }
    this.overlay(state, view);
  }
}
