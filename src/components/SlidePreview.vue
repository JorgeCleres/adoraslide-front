<template>
  <div class="slide-preview">
    <!-- Canvas -->
    <div class="canvas-frame">
      <v-stage :config="stageConfig" ref="stageRef" @click="onStageClick" @tap="onStageClick">
        <v-layer ref="layerRef">
          <!-- Background -->
          <v-rect :config="bgRectConfig" />
          <v-image v-if="bgImg" :config="bgImgConfig" />
          <v-rect v-if="overlayConfig" :config="overlayConfig" />
          <v-rect v-if="gradientConfig" :config="gradientConfig" />

          <!-- Main text (draggable) -->
          <v-text
            v-if="!mainIsPlaceholder"
            :config="mainTextConfig"
            @dragend="onTextDragEnd($event, mainElement)"
          />

          <!-- Secondary text (draggable) -->
          <v-text
            v-if="secondaryText"
            :config="secondaryTextConfig"
            @dragend="onTextDragEnd($event, secondaryElement)"
          />

          <!-- Logos (draggable + selectable for resize) -->
          <v-image
            v-for="(logo, i) in renderedLogos"
            :key="'logo-' + i + '-' + logo.id"
            :config="logo.config"
            @click="selectLogo(i)"
            @tap="selectLogo(i)"
            @dragstart="selectLogo(i)"
            @dragend="onLogoDragEnd($event, i)"
            @transformend="onLogoTransformEnd($event, i)"
          />

          <!-- Transformer for resizing selected logo -->
          <v-transformer ref="transformerRef" :config="transformerConfig" />
        </v-layer>
      </v-stage>
    </div>

    <!-- Navigation -->
    <div class="nav" v-if="slides.length > 0">
      <button class="nav-btn" @click="prev" :disabled="currentSlide === 0">‹</button>
      <div class="nav-info">
        <span class="nav-current">{{ currentSlide + 1 }}</span>
        <span class="nav-sep">/</span>
        <span class="nav-total">{{ slides.length }}</span>
        <span class="nav-label">{{ currentSlideLabel }}</span>
      </div>
      <button class="nav-btn" @click="next" :disabled="currentSlide >= slides.length - 1">›</button>
    </div>

    <p class="drag-hint">
      Arraste o texto e os logos para posicionar. Clique num logo para redimensionar.
    </p>
  </div>
</template>

<script setup>
import { ref, computed, watch, nextTick } from 'vue';
import { getLayout, CANVAS_W, CANVAS_H } from '../models/presentation.js';

const props = defineProps({
  slides: { type: Array, default: () => [] },
  currentSlide: { type: Number, default: 0 },
  theme: { type: Object, required: true }
});

const emit = defineEmits(['update:currentSlide', 'update:logoPosition', 'update:textPosition']);
const stageRef = ref(null);
const layerRef = ref(null);
const transformerRef = ref(null);
const selectedLogoIndex = ref(null);

const W = CANVAS_W;
const H = CANVAS_H;
const stageConfig = { width: W, height: H };

const transformerConfig = {
  rotateEnabled: false,
  keepRatio: true,
  enabledAnchors: ['top-left', 'top-right', 'bottom-left', 'bottom-right'],
  borderStroke: '#10b981',
  borderStrokeWidth: 1.5,
  anchorStroke: '#10b981',
  anchorFill: '#ffffff',
  anchorSize: 10,
  boundBoxFunc: (oldBox, newBox) => {
    if (newBox.width < 20 || newBox.height < 20) return oldBox;
    return newBox;
  }
};

const slide = computed(() => props.slides[props.currentSlide] || null);

const currentSlideLabel = computed(() => {
  if (!slide.value) return '';
  const labels = { cover: 'Capa', songCover: 'Subcapa', lyrics: 'Letra', notice: 'Aviso', verse: 'Versículo', blank: 'Slide' };
  return labels[slide.value.type] || '';
});

const resolvedTheme = computed(() => slide.value?.theme || props.theme);

// Deselect logo when slide changes
watch(() => props.currentSlide, () => {
  selectedLogoIndex.value = null;
  updateTransformer();
});

const mainElement = computed(() => {
  if (!slide.value) return 'text';
  switch (slide.value.type) {
    case 'cover': return 'title';
    case 'songCover': return 'title';
    case 'lyrics': return 'text';
    case 'notice': return 'title';
    case 'verse': return 'text';
    case 'blank': return 'content';
    default: return 'text';
  }
});

const secondaryElement = computed(() => {
  if (!slide.value) return null;
  switch (slide.value.type) {
    case 'cover': return 'subtitle';
    case 'songCover': return 'subtitle';
    case 'verse': return 'reference';
    case 'notice': return 'content';
    default: return null;
  }
});

// === Background ===
const bgColor = computed(() => resolvedTheme.value.background?.color || '#1a1a2e');
const bgRectConfig = computed(() => ({ x: 0, y: 0, width: W, height: H, fill: bgColor.value }));

const bgImg = ref(null);
const bgImgUrl = computed(() => resolvedTheme.value.background?.image || null);
const bgImgFit = computed(() => resolvedTheme.value.background?.imageFit || 'cover');

watch(bgImgUrl, (url) => {
  if (url) {
    const img = new window.Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => { bgImg.value = img; };
    img.onerror = () => { bgImg.value = null; };
    img.src = url;
  } else {
    bgImg.value = null;
  }
}, { immediate: true });

const bgImgConfig = computed(() => {
  if (!bgImg.value) return {};
  const img = bgImg.value;
  const ir = img.width / img.height;
  const cr = W / H;
  let w, h, x, y;
  if (bgImgFit.value === 'contain') {
    if (ir > cr) { w = W; h = W / ir; } else { h = H; w = H * ir; }
  } else {
    if (ir > cr) { h = H; w = H * ir; } else { w = W; h = W / ir; }
  }
  x = (W - w) / 2;
  y = (H - h) / 2;
  return { x, y, width: w, height: h, image: img, listening: false };
});

const overlayConfig = computed(() => {
  const o = resolvedTheme.value.background?.overlay;
  if (!o) return null;
  return { x: 0, y: 0, width: W, height: H, fill: o.color || '#000', opacity: o.opacity != null ? o.opacity : 0.4, listening: false };
});

const gradientConfig = computed(() => {
  const g = resolvedTheme.value.background?.gradient;
  if (!g) return null;
  const hex = (g.color || '#000000').replace('#', '');
  const r = parseInt(hex.substring(0, 2), 16);
  const gg = parseInt(hex.substring(2, 4), 16);
  const b = parseInt(hex.substring(4, 6), 16);
  const op = g.opacity != null ? g.opacity : 0.7;

  let start = { x: 0, y: 0 };
  let end = { x: 0, y: H };
  if (g.direction === 'horizontal') end = { x: W, y: 0 };
  else if (g.direction === 'diagonal') end = { x: W, y: H };

  return {
    x: 0, y: 0, width: W, height: H,
    listening: false,
    fillLinearGradientStartPoint: start,
    fillLinearGradientEndPoint: end,
    fillLinearGradientColorStops: [0, `rgba(${r},${gg},${b},0)`, 1, `rgba(${r},${gg},${b},${op})`]
  };
});

// === Main text ===
const mainContent = computed(() => {
  if (!slide.value) return '';
  switch (slide.value.type) {
    case 'cover': return slide.value.title || '';
    case 'songCover': return slide.value.title || '';
    case 'lyrics': return slide.value.text || '';
    case 'notice': return slide.value.title || '';
    case 'verse': return slide.value.text || '';
    case 'blank': return slide.value.content || '';
    default: return '';
  }
});

const mainIsPlaceholder = computed(() => !mainContent.value.trim());

const mainTextConfig = computed(() => {
  if (!slide.value) return { x: 0, y: 0, width: 0, height: 0, text: '' };
  const font = resolvedTheme.value.font || {};
  const titleFont = resolvedTheme.value.titleFont || {};
  const isTitle = ['cover', 'songCover', 'notice'].includes(slide.value.type);
  const pos = getLayout(resolvedTheme.value, slide.value.type, mainElement.value);

  return {
    x: pos.x, y: pos.y, width: pos.w, height: pos.h,
    text: mainContent.value,
    fontSize: isTitle ? (titleFont.size || 44) : (font.size || 36),
    fontFamily: font.family || 'Arial',
    fill: isTitle ? (titleFont.color || '#fff') : (font.color || '#fff'),
    fontStyle: (isTitle || font.bold) ? 'bold' : 'normal',
    align: font.align || 'center',
    verticalAlign: 'middle',
    lineHeight: 1.4,
    draggable: true
  };
});

// === Secondary text ===
const secondaryText = computed(() => {
  if (!slide.value) return null;
  switch (slide.value.type) {
    case 'cover': return slide.value.subtitle || null;
    case 'songCover': return slide.value.author ? `Composição: ${slide.value.author}` : null;
    case 'verse': return slide.value.reference || null;
    case 'notice': return slide.value.content || null;
    default: return null;
  }
});

const secondaryTextConfig = computed(() => {
  if (!slide.value || !secondaryElement.value) return {};
  const subtitleFont = resolvedTheme.value.subtitleFont || {};
  const font = resolvedTheme.value.font || {};
  const pos = getLayout(resolvedTheme.value, slide.value.type, secondaryElement.value);

  return {
    x: pos.x, y: pos.y, width: pos.w, height: pos.h,
    text: secondaryText.value || '',
    fontSize: subtitleFont.size || 24,
    fontFamily: font.family || 'Arial',
    fill: subtitleFont.color || '#10b981',
    fontStyle: subtitleFont.bold ? 'bold' : 'normal',
    align: 'center',
    verticalAlign: 'middle',
    draggable: true
  };
});

// === Logos ===
const renderedLogos = ref([]);
const currentLogos = computed(() => resolvedTheme.value?.logos || []);

watch(currentLogos, (logos) => {
  if (!logos || !logos.length) { renderedLogos.value = []; selectedLogoIndex.value = null; return; }
  const result = [];
  for (let i = 0; i < logos.length; i++) {
    const logo = logos[i];
    const existing = renderedLogos.value.find(r => r.id === logo.url && r.loaded);
    const baseConfig = {
      x: logo.x, y: logo.y, width: logo.width, height: logo.height,
      draggable: true, name: 'logo-' + i
    };
    if (existing) {
      result.push({ ...existing, config: { ...baseConfig, image: existing.config.image } });
    } else {
      const img = new window.Image();
      img.crossOrigin = 'anonymous';
      const entry = { id: logo.url, loaded: false, config: { ...baseConfig, image: null } };
      img.onload = () => { entry.loaded = true; entry.config.image = img; renderedLogos.value = [...renderedLogos.value]; };
      img.src = logo.url;
      result.push(entry);
    }
  }
  renderedLogos.value = result;
}, { immediate: true, deep: true });

// === Selection / Transformer ===
function selectLogo(i) {
  selectedLogoIndex.value = i;
  updateTransformer();
}

function onStageClick(e) {
  // Clicar fora dos logos desseleciona
  const name = e.target?.name?.();
  if (!name || !name.startsWith('logo-')) {
    selectedLogoIndex.value = null;
    updateTransformer();
  }
}

function updateTransformer() {
  nextTick(() => {
    const tr = transformerRef.value?.getNode();
    const stage = stageRef.value?.getNode();
    if (!tr || !stage) return;
    if (selectedLogoIndex.value == null) {
      tr.nodes([]);
      tr.getLayer()?.batchDraw();
      return;
    }
    const node = stage.findOne('.logo-' + selectedLogoIndex.value);
    if (node) {
      tr.nodes([node]);
      tr.getLayer()?.batchDraw();
    }
  });
}

// === Drag / Transform handlers ===
function onTextDragEnd(e, element) {
  if (!slide.value || !element) return;
  const node = e.target;
  emit('update:textPosition', {
    slideType: slide.value.type,
    element,
    x: Math.round(node.x()),
    y: Math.round(node.y())
  });
}

function onLogoDragEnd(e, index) {
  const node = e.target;
  emit('update:logoPosition', {
    index, bgType: slide.value?.bgType,
    x: Math.round(node.x()), y: Math.round(node.y()),
    width: Math.round(node.width() * node.scaleX()),
    height: Math.round(node.height() * node.scaleY())
  });
}

function onLogoTransformEnd(e, index) {
  const node = e.target;
  const newW = Math.max(20, Math.round(node.width() * node.scaleX()));
  const newH = Math.max(20, Math.round(node.height() * node.scaleY()));
  // Reset scale e aplica nas dimensões reais
  node.scaleX(1);
  node.scaleY(1);
  emit('update:logoPosition', {
    index,
    bgType: slide.value?.bgType,
    x: Math.round(node.x()),
    y: Math.round(node.y()),
    width: newW,
    height: newH
  });
}

function prev() { if (props.currentSlide > 0) emit('update:currentSlide', props.currentSlide - 1); }
function next() { if (props.currentSlide < props.slides.length - 1) emit('update:currentSlide', props.currentSlide + 1); }
</script>

<style scoped>
.slide-preview {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 12px;
  width: 100%;
}

.canvas-frame {
  border: 1px solid var(--border);
  border-radius: 10px;
  overflow: hidden;
  box-shadow: var(--shadow-lg);
  background: #000;
  max-width: 100%;
  /* Escala no mobile */
  transform-origin: top center;
}

@media (max-width: 768px) {
  .canvas-frame {
    transform: scale(0.5);
    margin-bottom: -135px; /* compensa o espaço do scale */
  }
}

.nav {
  display: flex;
  align-items: center;
  gap: 14px;
}

.nav-btn {
  width: 34px;
  height: 34px;
  border-radius: 50%;
  border: 1px solid var(--border);
  background: var(--bg-card);
  color: var(--text-secondary);
  font-size: 18px;
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
  transition: all 0.2s;
  box-shadow: var(--shadow-sm);
}

.nav-btn:hover:not(:disabled) {
  border-color: var(--accent);
  color: var(--accent);
}

.nav-btn:disabled {
  opacity: 0.2;
  cursor: not-allowed;
}

.nav-info {
  display: flex;
  align-items: baseline;
  gap: 3px;
}

.nav-current {
  font-size: 16px;
  font-weight: 700;
  color: var(--text-primary);
}

.nav-sep { color: var(--text-muted); font-size: 12px; }
.nav-total { font-size: 13px; color: var(--text-muted); }

.nav-label {
  font-size: 10px;
  color: var(--text-muted);
  margin-left: 8px;
  padding: 2px 8px;
  background: var(--bg-input);
  border-radius: 4px;
  border: 1px solid var(--border);
}

.drag-hint {
  font-size: 11px;
  color: var(--text-muted);
  font-style: italic;
}
</style>
