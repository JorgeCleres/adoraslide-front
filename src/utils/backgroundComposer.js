/**
 * Compõe o fundo de um slide (cor base + imagem + overlay + degradê)
 * num canvas offscreen e retorna um data URL PNG.
 *
 * Isso garante que o PPTX exportado seja pixel-perfect igual ao preview,
 * já que overlay e degradê não têm suporte confiável no PptxGenJS.
 */

const EXPORT_W = 1920;
const EXPORT_H = 1080;

const _cache = new Map();

function loadImage(url) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = reject;
    img.src = url;
  });
}

function drawImageCover(ctx, img, w, h, fit) {
  const ir = img.width / img.height;
  const cr = w / h;
  let dw, dh, dx, dy;

  if (fit === 'contain') {
    if (ir > cr) { dw = w; dh = w / ir; } else { dh = h; dw = h * ir; }
    dx = (w - dw) / 2;
    dy = (h - dh) / 2;
  } else {
    // cover
    if (ir > cr) { dh = h; dw = h * ir; } else { dw = w; dh = w / ir; }
    dx = (w - dw) / 2;
    dy = (h - dh) / 2;
  }
  ctx.drawImage(img, dx, dy, dw, dh);
}

function applyGradient(ctx, gradient, w, h) {
  const { color, opacity, direction } = gradient;
  let g;
  if (direction === 'horizontal') {
    g = ctx.createLinearGradient(0, 0, w, 0);
  } else if (direction === 'diagonal') {
    g = ctx.createLinearGradient(0, 0, w, h);
  } else {
    g = ctx.createLinearGradient(0, 0, 0, h); // vertical
  }

  // Degradê de transparente -> cor
  const hex = (color || '#000000').replace('#', '');
  const r = parseInt(hex.substring(0, 2), 16);
  const gg = parseInt(hex.substring(2, 4), 16);
  const b = parseInt(hex.substring(4, 6), 16);
  const op = opacity != null ? opacity : 0.7;

  g.addColorStop(0, `rgba(${r},${gg},${b},0)`);
  g.addColorStop(1, `rgba(${r},${gg},${b},${op})`);

  ctx.fillStyle = g;
  ctx.fillRect(0, 0, w, h);
}

/**
 * Gera uma chave de cache para o background resolvido.
 */
function cacheKey(bg) {
  return JSON.stringify({
    c: bg.color,
    i: bg.image,
    f: bg.imageFit,
    o: bg.overlay,
    g: bg.gradient
  });
}

/**
 * Compõe o fundo e retorna { dataUrl } ou null se for só cor sólida
 * (nesse caso o backend usa a cor direto).
 *
 * @param {Object} bg - background resolvido do tema
 * @returns {Promise<string|null>} dataURL ou null
 */
export async function composeBackground(bg) {
  if (!bg) return null;

  const hasImage = !!bg.image;
  const hasOverlay = !!bg.overlay;
  const hasGradient = !!bg.gradient;

  // Só cor sólida: não precisa compor
  if (!hasImage && !hasOverlay && !hasGradient) {
    return null;
  }

  const key = cacheKey(bg);
  if (_cache.has(key)) return _cache.get(key);

  const canvas = document.createElement('canvas');
  canvas.width = EXPORT_W;
  canvas.height = EXPORT_H;
  const ctx = canvas.getContext('2d');

  // 1. Cor base
  ctx.fillStyle = bg.color || '#000000';
  ctx.fillRect(0, 0, EXPORT_W, EXPORT_H);

  // 2. Imagem
  if (hasImage) {
    try {
      const img = await loadImage(bg.image);
      drawImageCover(ctx, img, EXPORT_W, EXPORT_H, bg.imageFit || 'cover');
    } catch (e) {
      console.warn('Erro ao carregar imagem de fundo:', e);
    }
  }

  // 3. Overlay (cor sólida com opacidade)
  if (hasOverlay) {
    const op = bg.overlay.opacity != null ? bg.overlay.opacity : 0.4;
    ctx.globalAlpha = op;
    ctx.fillStyle = bg.overlay.color || '#000000';
    ctx.fillRect(0, 0, EXPORT_W, EXPORT_H);
    ctx.globalAlpha = 1;
  }

  // 4. Degradê
  if (hasGradient) {
    applyGradient(ctx, bg.gradient, EXPORT_W, EXPORT_H);
  }

  const dataUrl = canvas.toDataURL('image/png');
  _cache.set(key, dataUrl);
  return dataUrl;
}

export function clearComposeCache() {
  _cache.clear();
}
