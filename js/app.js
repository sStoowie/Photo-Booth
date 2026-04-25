/* ============================================================
   꽃길 Photo Booth — App Logic (camera, session, capture)
   ============================================================ */

// ── State ──────────────────────────────────────────────────────
let stream           = null;
let capturedPhotos   = [];   // array of data URLs
let mode             = 'camera'; // 'camera' | 'upload'
let uploadedDataURLs = [];
let isSessionRunning = false;

// ── Init ───────────────────────────────────────────────────────
window.addEventListener('DOMContentLoaded', () => {
  // Set date in strip footer
  const d = new Date();
  document.getElementById('strip-date').textContent =
    d.toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' });

  // Build sticker picker
  buildStickerPicker();

  // Spawn floating sparkles
  spawnSparkles();

  // Start camera by default
  startCamera();

  // Keyboard: Delete selected sticker
  document.addEventListener('keydown', e => {
    if ((e.key === 'Delete' || e.key === 'Backspace') && selectedSticker !== null) {
      deleteSelected();
    }
  });

  // Click strip paper background → deselect sticker
  document.getElementById('strip-paper').addEventListener('click', e => {
    if (!e.target.closest('.sticker-on-strip')) {
      deselectSticker();
    }
  });
});

// ── Floating Sparkles ──────────────────────────────────────────
function spawnSparkles() {
  const chars = ['✿', '♡', '★', '✦', '◆', '♪', '✸', '❋'];
  for (let i = 0; i < 12; i++) {
    const s = document.createElement('span');
    s.className = 'sparkle';
    s.textContent = chars[i % chars.length];
    s.style.left            = Math.random() * 100 + 'vw';
    s.style.animationDelay  = Math.random() * 4 + 's';
    s.style.animationDuration = (3 + Math.random() * 4) + 's';
    s.style.fontSize        = (12 + Math.random() * 12) + 'px';
    document.body.appendChild(s);
  }
}

// ── Camera ─────────────────────────────────────────────────────
async function startCamera() {
  try {
    stream = await navigator.mediaDevices.getUserMedia({
      video: { facingMode: 'user', width: { ideal: 1280 }, height: { ideal: 960 } },
      audio: false,
    });
    document.getElementById('camera-view').srcObject = stream;
    setStatus('');
  } catch (err) {
    setStatus('⚠️ Camera not available. Please use Upload mode.');
    switchTab('upload');
  }
}

function stopCamera() {
  if (stream) {
    stream.getTracks().forEach(t => t.stop());
    stream = null;
  }
}

// ── Tab Switching ──────────────────────────────────────────────
function switchTab(newMode) {
  mode = newMode;
  document.getElementById('tab-camera').classList.toggle('active', newMode === 'camera');
  document.getElementById('tab-upload').classList.toggle('active', newMode === 'upload');

  const video       = document.getElementById('camera-view');
  const placeholder = document.getElementById('upload-placeholder');

  if (newMode === 'camera') {
    video.style.display       = 'block';
    placeholder.style.display = 'none';
    startCamera();
  } else {
    video.style.display       = 'none';
    placeholder.style.display = 'flex';
    stopCamera();
  }
}

// ── Upload ─────────────────────────────────────────────────────
function handleUpload(e) {
  const files = Array.from(e.target.files).slice(0, 4);
  if (!files.length) return;

  Promise.all(files.map(readFileAsDataURL)).then(dataURLs => {
    uploadedDataURLs = dataURLs;
    fillStripFromUpload(dataURLs);
    updateUploadPlaceholder('Upload complete! Tap to replace your photos');
    setStatus('✨ Upload complete! Your strip is ready — add stickers or download.');
  });
}

function updateUploadPlaceholder(message) {
  document.getElementById('upload-placeholder').innerHTML = `
    <span style="font-size:48px;">🌸</span>
    <p style="font-weight:700;color:#a389f4;font-size:15px;">${message}</p>
    <p style="font-size:12px;color:#c4a0d0;">JPG, PNG, WebP supported</p>
    <input type="file" id="file-input" accept="image/*" multiple style="display:none;" onchange="handleUpload(event)">
  `;
}

function fillStripFromUpload(dataURLs) {
  capturedPhotos = [];
  const slots = [0, 1, 2, 3];
  const normalized = dataURLs.length === 1
    ? Array(4).fill(dataURLs[0])
    : dataURLs.concat(Array(4 - dataURLs.length).fill(dataURLs[dataURLs.length - 1]));

  slots.forEach(index => {
    const dataURL = normalized[index];
    capturedPhotos[index] = dataURL;
    const slot = document.getElementById(`slot-${index}`);
    slot.innerHTML = `<img src="${dataURL}" style="width:100%;height:100%;object-fit:cover;">`;
    slot.classList.add('captured');
    setTimeout(() => slot.classList.remove('captured'), 500);
  });

  document.getElementById('sticker-section').style.display  = 'block';
  document.getElementById('download-section').style.display = 'block';
  document.getElementById('reset-btn').style.display        = 'inline-flex';
}

function readFileAsDataURL(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = ev => resolve(ev.target.result);
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

// ── Session ────────────────────────────────────────────────────
async function startSession() {
  if (isSessionRunning) return;
  if (mode === 'upload' && !uploadedDataURLs.length) {
    setStatus('Please upload a photo first!');
    return;
  }

  isSessionRunning = true;
  capturedPhotos   = [];
  clearStrip();

  document.getElementById('start-btn').disabled      = true;
  document.getElementById('sticker-section').style.display  = 'none';
  document.getElementById('download-section').style.display = 'none';
  document.getElementById('reset-btn').style.display        = 'none';

  for (let i = 0; i < 4; i++) {
    updateDot(i, 'active');
    await countdown();
    await capturePhoto(i);
    updateDot(i, 'done');
    await delay(600);
  }

  setStatus('✿ Your photo strip is ready! Add stickers ✿');
  document.getElementById('sticker-section').style.display  = 'block';
  document.getElementById('download-section').style.display = 'block';
  document.getElementById('start-btn').disabled             = false;
  document.getElementById('reset-btn').style.display        = 'inline-flex';
  isSessionRunning = false;

  // Grand finale emoji burst
  await delay(100);
  const strip = document.getElementById('strip-paper');
  const sr    = strip.getBoundingClientRect();
  const points = [
    [sr.left + sr.width * 0.25, sr.top + sr.height * 0.3],
    [sr.left + sr.width * 0.75, sr.top + sr.height * 0.3],
    [sr.left + sr.width * 0.5,  sr.top + sr.height * 0.6],
  ];
  points.forEach(([x, y], i) => {
    setTimeout(() => triggerEmojiBurst(x, y), i * 180);
  });
}

// ── Countdown ──────────────────────────────────────────────────
async function countdown() {
  const overlay = document.getElementById('countdown-overlay');
  const numEl   = document.getElementById('countdown-num');
  const smileEl = document.getElementById('smile-text');

  overlay.style.display = 'flex';
  smileEl.style.display = 'none';

  for (let n = 3; n >= 1; n--) {
    numEl.textContent     = n;
    numEl.style.animation = 'none';
    void numEl.offsetWidth; // force reflow to restart animation
    numEl.style.animation = 'popIn 0.6s cubic-bezier(0.175,0.885,0.32,1.275)';
    await delay(900);
  }

  numEl.style.display   = 'none';
  smileEl.style.display = 'block';
  await delay(500);
  overlay.style.display = 'none';
  numEl.style.display   = 'block';
}

// ── Capture Photo ──────────────────────────────────────────────
async function capturePhoto(index) {
  // White flash effect
  const flash = document.getElementById('flash');
  flash.classList.add('flash-on');
  setTimeout(() => flash.classList.remove('flash-on'), 200);

  let dataURL;

  if (mode === 'camera') {
    const video  = document.getElementById('camera-view');

    // Use a fresh offscreen canvas each capture to avoid tainted state
    const offscreen   = document.createElement('canvas');
    offscreen.width   = video.videoWidth  || 640;
    offscreen.height  = video.videoHeight || 480;

    const ctx = offscreen.getContext('2d');
    ctx.save();
    ctx.scale(-1, 1);
    ctx.drawImage(video, -offscreen.width, 0, offscreen.width, offscreen.height);
    ctx.restore();

    dataURL = offscreen.toDataURL('image/jpeg', 0.92);
  } else {
    dataURL = uploadedDataURLs[index] || uploadedDataURLs[0];
  }

  // Place photo into strip slot
  capturedPhotos[index]  = dataURL;
  const slot             = document.getElementById(`slot-${index}`);
  slot.innerHTML         = `<img src="${dataURL}" style="width:100%;height:100%;object-fit:cover;">`;
  slot.classList.add('captured');
  setTimeout(() => slot.classList.remove('captured'), 500);

  // Emoji burst from center of the captured slot
  const slotRect = slot.getBoundingClientRect();
  const cx = slotRect.left + slotRect.width  / 2;
  const cy = slotRect.top  + slotRect.height / 2;
  triggerEmojiBurst(cx, cy);
  showCaptureBadge(index);
}

// ── Strip Management ───────────────────────────────────────────
function clearStrip() {
  for (let i = 0; i < 4; i++) {
    document.getElementById(`slot-${i}`).innerHTML = `<span class="empty-icon">📷</span>`;
  }
  document.querySelectorAll('.sticker-on-strip').forEach(el => el.remove());
  stickers         = [];
  selectedSticker  = null;
  document.getElementById('sticker-controls').style.display = 'none';
  for (let i = 0; i < 4; i++) updateDot(i, 'none');
}

function resetSession() {
  clearStrip();
  capturedPhotos   = [];
  uploadedDataURLs = [];

  document.getElementById('sticker-section').style.display  = 'none';
  document.getElementById('download-section').style.display = 'none';
  document.getElementById('reset-btn').style.display        = 'none';
  document.getElementById('start-btn').disabled             = false;
  setStatus('');

  if (mode === 'upload') {
    document.getElementById('upload-placeholder').innerHTML = `
      <span style="font-size:48px">🌸</span>
      <p style="font-weight:700;color:#a389f4;font-size:15px;">Click to upload photos</p>
      <p style="font-size:12px;color:#c4a0d0;">JPG, PNG, WebP supported</p>
      <input type="file" id="file-input" accept="image/*" multiple style="display:none;" onchange="handleUpload(event)">
    `;
  }
}

// ── Download / Export ──────────────────────────────────────────
async function downloadStrip() {
  if (capturedPhotos.length < 4) {
    setStatus('Please complete a photo session first!');
    return;
  }

  setStatus('Generating your photo strip… ✨');

  const paper     = document.getElementById('strip-paper');
  const paperRect = paper.getBoundingClientRect();
  const slotRect  = document.getElementById('slot-0').getBoundingClientRect();

  const SCALE   = 3;
  const PAD     = 14 * SCALE;
  const PHOTO_W = Math.round((paperRect.width - 28) * SCALE);
  const PHOTO_H = Math.round(slotRect.height * SCALE);
  const GAP     = 6  * SCALE;
  const HEADER  = 56 * SCALE;

  const CANVAS_W = Math.round(paperRect.width  * SCALE);
  const CANVAS_H = Math.round(paperRect.height * SCALE);

  const canvas  = document.createElement('canvas');
  canvas.width  = CANVAS_W;
  canvas.height = CANVAS_H;
  const ctx = canvas.getContext('2d');

  // White strip background
  ctx.fillStyle = '#ffffff';
  roundRect(ctx, 0, 0, CANVAS_W, CANVAS_H, 16 * SCALE);
  ctx.fill();

  // Header
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ff85a1';
  ctx.font      = `bold ${18 * SCALE}px serif`;
  ctx.fillText('Booth', CANVAS_W / 2, PAD + 18 * SCALE);
  ctx.font      = `${8 * SCALE}px sans-serif`;
  ctx.fillStyle = '#c4a0d0';
  ctx.fillText('✿ memories forever ✿', CANVAS_W / 2, PAD + 32 * SCALE);

  // Load & draw 4 photos
  const imgs = await Promise.all(capturedPhotos.map(loadImage));
  for (let i = 0; i < 4; i++) {
    const y = HEADER + i * (PHOTO_H + GAP);
    ctx.save();
    roundRect(ctx, PAD, y, PHOTO_W, PHOTO_H, 8 * SCALE);
    ctx.clip();
    drawCover(ctx, imgs[i], PAD, y, PHOTO_W, PHOTO_H);
    ctx.restore();
  }

  // Footer date
  const footerY = HEADER + 4 * (PHOTO_H + GAP) + 8 * SCALE;
  ctx.fillStyle  = '#d4a8e8';
  ctx.font       = `${7 * SCALE}px sans-serif`;
  ctx.textAlign  = 'center';
  ctx.fillText(
    new Date().toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' }),
    CANVAS_W / 2,
    footerY
  );

  // Draw stickers on top
  ctx.textBaseline = 'top';
  ctx.textAlign    = 'left';
  for (const s of stickers) {
    ctx.font = `${s.size * SCALE}px serif`;
    ctx.fillText(s.emoji, s.x * SCALE, s.y * SCALE);
  }

  // Trigger download
  const link      = document.createElement('a');
  link.download   = 'korean-photobooth.png';
  link.href       = canvas.toDataURL('image/png');
  link.click();
  setStatus('✿ Downloaded! Enjoy your memories ✿');
}

// ── Helpers ────────────────────────────────────────────────────
function loadImage(src) {
  return new Promise((res, rej) => {
    const img  = new Image();
    img.onload  = () => res(img);
    img.onerror = rej;
    img.src     = src;
  });
}

/** Draw image centered & cropped to fill (object-fit: cover) */
function drawCover(ctx, img, x, y, w, h) {
  const iAR = img.width / img.height;
  const cAR = w / h;
  let sw, sh, sx, sy;
  if (iAR > cAR) {
    sh = img.height; sw = sh * cAR;
    sx = (img.width - sw) / 2; sy = 0;
  } else {
    sw = img.width; sh = sw / cAR;
    sx = 0; sy = (img.height - sh) / 2;
  }
  ctx.drawImage(img, sx, sy, sw, sh, x, y, w, h);
}

/** Canvas rounded rectangle path helper */
function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y,     x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h,     x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y,         x + r, y);
  ctx.closePath();
}

function updateDot(index, state) {
  const dot = document.getElementById(`dot-${index}`);
  dot.className = 'progress-dot';
  if (state === 'done')   dot.classList.add('done');
  if (state === 'active') dot.classList.add('active');
}

function setStatus(msg) {
  document.getElementById('status-msg').textContent = msg;
}

function delay(ms) {
  return new Promise(r => setTimeout(r, ms));
}
