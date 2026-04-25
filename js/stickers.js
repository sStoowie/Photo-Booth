/* ============================================================
   꽃길 Photo Booth — Stickers & Emoji Burst
   ============================================================ */

// ── State ──────────────────────────────────────────────────────
let stickers        = [];    // { id, emoji, x, y, size }
let selectedSticker = null;
let dragState       = null;

// ── Sticker Definitions ────────────────────────────────────────
const STICKER_LIST = [
  '🌸', '🌺', '🌷', '🌹', '💐', '🌻', '🌼', '🍓',
  '🎀', '✨', '💫', '⭐', '🌟', '💝', '💖', '💕',
  '🦋', '🐱', '🐶', '🐰', '🐻', '🍰', '🧁', '🍭',
  '🎵', '🎶', '🌈', '☁️', '⚡', '🔮', '👑', '🎠',
];

// ── Build Picker ───────────────────────────────────────────────
function buildStickerPicker() {
  const picker = document.getElementById('sticker-picker');
  STICKER_LIST.forEach(emoji => {
    const btn       = document.createElement('button');
    btn.className   = 'sticker-btn';
    btn.textContent = emoji;
    btn.title       = 'Add sticker';
    btn.onclick     = () => addStickerToStrip(emoji);
    picker.appendChild(btn);
  });
}

// ── Add Sticker ────────────────────────────────────────────────
function addStickerToStrip(emoji) {
  const paper = document.getElementById('strip-paper');
  const rect  = paper.getBoundingClientRect();
  const id    = Date.now();
  const size  = 36;

  // Place randomly in the upper part of the strip
  const x = Math.random() * (rect.width  - 80) + 20;
  const y = Math.random() * (rect.height * 0.6) + 40;

  const data = { id, emoji, x, y, size };
  stickers.push(data);
  renderSticker(data);
}

// ── Render Sticker DOM Element ─────────────────────────────────
function renderSticker(data) {
  const paper = document.getElementById('strip-paper');

  const el          = document.createElement('div');
  el.className      = 'sticker-on-strip';
  el.id             = `sticker-${data.id}`;
  el.textContent    = data.emoji;
  el.style.left     = data.x + 'px';
  el.style.top      = data.y + 'px';
  el.style.fontSize = data.size + 'px';

  // Click → select
  el.addEventListener('click', e => {
    e.stopPropagation();
    selectSticker(data.id);
  });

  // Mouse drag
  el.addEventListener('mousedown', e => {
    e.preventDefault();
    selectSticker(data.id);
    const pr     = document.getElementById('strip-paper').getBoundingClientRect();
    dragState    = {
      id:      data.id,
      offsetX: e.clientX - pr.left - data.x,
      offsetY: e.clientY - pr.top  - data.y,
    };
    el.style.cursor = 'grabbing';
  });

  // Scroll wheel → resize
  el.addEventListener('wheel', e => {
    e.preventDefault();
    const d = stickers.find(s => s.id === data.id);
    if (!d) return;
    d.size            = Math.max(16, Math.min(100, d.size + (e.deltaY < 0 ? 4 : -4)));
    el.style.fontSize = d.size + 'px';
  }, { passive: false });

  // Touch drag
  el.addEventListener('touchstart', e => {
    e.preventDefault();
    selectSticker(data.id);
    const pr  = document.getElementById('strip-paper').getBoundingClientRect();
    const t   = e.touches[0];
    dragState = {
      id:      data.id,
      offsetX: t.clientX - pr.left - data.x,
      offsetY: t.clientY - pr.top  - data.y,
    };
  }, { passive: false });

  paper.appendChild(el);
}

// ── Global Mouse/Touch Move & Up ───────────────────────────────
document.addEventListener('mousemove', e => {
  if (!dragState) return;
  const paper = document.getElementById('strip-paper');
  const rect  = paper.getBoundingClientRect();
  const d     = stickers.find(s => s.id === dragState.id);
  if (!d) return;

  d.x = e.clientX - rect.left - dragState.offsetX;
  d.y = e.clientY - rect.top  - dragState.offsetY;

  const el = document.getElementById(`sticker-${d.id}`);
  if (el) { el.style.left = d.x + 'px'; el.style.top = d.y + 'px'; }
});

document.addEventListener('mouseup', () => {
  if (!dragState) return;
  const el = document.getElementById(`sticker-${dragState.id}`);
  if (el) el.style.cursor = 'grab';
  dragState = null;
});

document.addEventListener('touchmove', e => {
  if (!dragState) return;
  e.preventDefault();
  const paper = document.getElementById('strip-paper');
  const rect  = paper.getBoundingClientRect();
  const t     = e.touches[0];
  const d     = stickers.find(s => s.id === dragState.id);
  if (!d) return;

  d.x = t.clientX - rect.left - dragState.offsetX;
  d.y = t.clientY - rect.top  - dragState.offsetY;

  const el = document.getElementById(`sticker-${d.id}`);
  if (el) { el.style.left = d.x + 'px'; el.style.top = d.y + 'px'; }
}, { passive: false });

document.addEventListener('touchend', () => { dragState = null; });

// ── Select / Deselect ──────────────────────────────────────────
function selectSticker(id) {
  deselectSticker();
  selectedSticker = id;
  const el = document.getElementById(`sticker-${id}`);
  if (el) el.classList.add('selected');
  document.getElementById('sticker-controls').style.display = 'block';
}

function deselectSticker() {
  if (selectedSticker !== null) {
    const el = document.getElementById(`sticker-${selectedSticker}`);
    if (el) el.classList.remove('selected');
    selectedSticker = null;
  }
  document.getElementById('sticker-controls').style.display = 'none';
}

function deleteSelected() {
  if (selectedSticker === null) return;
  const el = document.getElementById(`sticker-${selectedSticker}`);
  if (el) el.remove();
  stickers        = stickers.filter(s => s.id !== selectedSticker);
  selectedSticker = null;
  document.getElementById('sticker-controls').style.display = 'none';
}

// ── Emoji Burst ────────────────────────────────────────────────
const BURST_SETS = [
  ['🌸', '💖', '✨', '🌟', '💕'],
  ['🎀', '🌺', '💫', '⭐', '🌷'],
  ['🦋', '💝', '🌸', '✨', '💐'],
  ['👑', '🌟', '💖', '🎵', '✿'],
];
let burstSetIndex = 0;

function triggerEmojiBurst(originX, originY) {
  const emojis = BURST_SETS[burstSetIndex % BURST_SETS.length];
  burstSetIndex++;

  const count = 16;

  for (let i = 0; i < count; i++) {
    const el        = document.createElement('div');
    el.className    = 'emoji-burst-particle';
    el.textContent  = emojis[i % emojis.length];

    const angle = (i / count) * 360 + (Math.random() * 20 - 10);
    const dist  = 80 + Math.random() * 160;
    const rad   = (angle * Math.PI) / 180;
    const tx    = Math.round(Math.cos(rad) * dist);
    const ty    = Math.round(Math.sin(rad) * dist);
    const rot   = Math.round(Math.random() * 360 - 180);
    const dur   = (0.8 + Math.random() * 0.5).toFixed(2);
    const dly   = (Math.random() * 0.12).toFixed(2);
    const size  = Math.round(20 + Math.random() * 16);

    el.style.cssText += `
      left: ${originX}px;
      top:  ${originY}px;
      font-size: ${size}px;
      --tx:  ${tx}px;
      --ty:  ${ty}px;
      --rot: ${rot}deg;
      --dur: ${dur}s;
      animation-delay: ${dly}s;
    `;

    document.body.appendChild(el);
    setTimeout(() => el.remove(), (parseFloat(dur) + parseFloat(dly) + 0.1) * 1000);
  }
}

// ── Capture Badge ──────────────────────────────────────────────
const BADGE_MESSAGES = ['✿ Cute! ✿', '💖 Perfect! 💖', '🌸 Lovely! 🌸', '✨ Amazing! ✨'];

function showCaptureBadge(photoIndex) {
  const el        = document.createElement('div');
  el.className    = 'capture-badge';
  el.textContent  = BADGE_MESSAGES[photoIndex % BADGE_MESSAGES.length];
  document.body.appendChild(el);
  setTimeout(() => el.remove(), 950);
}
