<template>
  <div class="app">
    <!-- Header -->
    <header class="header">
      <div class="header-left">
        <img src="/logo.svg" alt="AdoraSlide" class="brand-logo" />
        <h1 class="brand-name">AdoraSlide</h1>
        <span class="separator desktop-only">|</span>
        <input
          class="presentation-title desktop-only"
          v-model="presentation.title"
          placeholder="Nome da apresentação"
        />
      </div>

      <div class="header-right">
        <span class="slide-info desktop-only">{{ slides.length }} slides</span>
        <button class="header-btn desktop-only" @click="newPresentation" title="Nova apresentação">
          Novo
        </button>
        <button class="theme-toggle" @click="toggleTheme" :title="isDark ? 'Tema claro' : 'Tema escuro'">
          <span v-if="isDark">☀️</span>
          <span v-else>🌙</span>
        </button>
        <button class="header-btn" @click="showSupport = true" title="Suporte / Feedback">
          📩 <span class="desktop-only">Suporte</span>
        </button>
        <button class="btn-export" @click="exportPptx" :disabled="exporting || slides.length === 0">
          <span v-if="!exporting">⬇ <span class="desktop-only">Exportar PPTX</span></span>
          <span v-else>...</span>
        </button>
      </div>
    </header>

    <!-- Mobile tabs -->
    <div class="mobile-tabs">
      <button :class="['mtab', { active: mobileView === 'structure' }]" @click="mobileView = 'structure'">Estrutura</button>
      <button :class="['mtab', { active: mobileView === 'preview' }]" @click="mobileView = 'preview'">Preview</button>
      <button :class="['mtab', { active: mobileView === 'props' }]" @click="mobileView = 'props'">Aparência</button>
    </div>

    <!-- Main layout -->
    <main class="main">
      <!-- Left: Structure -->
      <aside :class="['col-left', { 'mobile-hidden': mobileView !== 'structure' }]">
        <StructurePanel
          :blocks="presentation.blocks"
          :selected-block-id="selectedBlockId"
          :total-slides="slides.length"
          @select="selectBlock"
          @add="addBlock"
          @remove="removeBlock"
          @move="moveBlock"
        />
      </aside>

      <!-- Center: Preview -->
      <section :class="['col-center', { 'mobile-hidden': mobileView !== 'preview' }]">
        <div class="preview-wrapper">
          <SlidePreview
            :slides="slides"
            :current-slide="currentSlide"
            :theme="presentation.theme"
            @update:currentSlide="currentSlide = $event"
            @update:logoPosition="handleLogoPosition"
            @update:textPosition="handleTextPosition"
          />
        </div>

        <div class="preview-footer">
          <button class="btn-generate" @click="exportPptx" :disabled="exporting || slides.length === 0">
            {{ exporting ? 'Gerando...' : '⬇ Gerar e Baixar PPTX' }}
          </button>
          <p class="footer-hint">{{ slides.length }} slides • {{ songCount }} música{{ songCount !== 1 ? 's' : '' }}</p>
        </div>
      </section>

      <!-- Right: Properties -->
      <aside :class="['col-right', { 'mobile-hidden': mobileView !== 'props' }]">
        <PropertiesPanel
          :block="selectedBlock"
          :theme="presentation.theme"
          @update="handleBlockUpdate"
        />
      </aside>
    </main>

    <!-- Support / Feedback -->
    <SupportModal v-model="showSupport" />
  </div>
</template>

<script setup>
import { ref, computed, onMounted, watch } from 'vue';
import api from './api.js';
import StructurePanel from './components/StructurePanel.vue';
import SlidePreview from './components/SlidePreview.vue';
import PropertiesPanel from './components/PropertiesPanel.vue';
import SupportModal from './components/SupportModal.vue';
import {
  createPresentation,
  createCoverBlock,
  createSongBlock,
  createNoticeBlock,
  createVerseBlock,
  createBlankBlock,
  bgTypeForBlock,
  generateSlides
} from './models/presentation.js';
import { composeBackground } from './utils/backgroundComposer.js';

const isDark = ref(false);
const exporting = ref(false);
const currentSlide = ref(0);
const selectedBlockId = ref(null);
const mobileView = ref('preview');
const showSupport = ref(false);

// === Persistência local ===
const STORAGE_KEY = 'adoraslide-presentation-v1';

function loadSaved() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const data = JSON.parse(raw);
    // Valida estrutura mínima (evita carregar schema antigo/corrompido)
    if (!data || !data.theme || !data.theme.styles || !Array.isArray(data.blocks)) {
      return null;
    }
    return data;
  } catch {
    return null;
  }
}

const presentation = ref(loadSaved() || createPresentation());

// Auto-save (debounced)
let saveTimer = null;
watch(presentation, () => {
  clearTimeout(saveTimer);
  saveTimer = setTimeout(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(presentation.value));
    } catch (e) {
      console.warn('Não foi possível salvar localmente:', e);
    }
  }, 400);
}, { deep: true });

function newPresentation() {
  if (!confirm('Começar uma nova apresentação? O trabalho atual será descartado.')) return;
  presentation.value = createPresentation();
  selectedBlockId.value = presentation.value.blocks[0]?.id || null;
  currentSlide.value = 0;
}

const slides = computed(() => generateSlides(presentation.value));

const songCount = computed(() =>
  presentation.value.blocks.filter(b => b.type === 'song').length
);

const selectedBlock = computed(() => {
  if (!selectedBlockId.value) return null;
  return presentation.value.blocks.find(b => b.id === selectedBlockId.value) || null;
});

function selectBlock(id) {
  selectedBlockId.value = id;
  const idx = slides.value.findIndex(s => s.blockId === id);
  if (idx >= 0) currentSlide.value = idx;
}

function addBlock(type) {
  let block;
  switch (type) {
    case 'cover': block = createCoverBlock(); break;
    case 'song': block = createSongBlock(); break;
    case 'notice': block = createNoticeBlock(); break;
    case 'verse': block = createVerseBlock(); break;
    case 'blank': block = createBlankBlock(); break;
    default: return;
  }
  presentation.value.blocks.push(block);
  selectedBlockId.value = block.id;
}

function removeBlock(id) {
  const idx = presentation.value.blocks.findIndex(b => b.id === id);
  if (idx < 0) return;
  presentation.value.blocks.splice(idx, 1);
  if (selectedBlockId.value === id) {
    selectedBlockId.value = presentation.value.blocks[0]?.id || null;
  }
}

function moveBlock({ index, direction }) {
  const blocks = presentation.value.blocks;
  const targetIdx = direction === 'up' ? index - 1 : index + 1;
  if (targetIdx < 0 || targetIdx >= blocks.length) return;
  const [moved] = blocks.splice(index, 1);
  blocks.splice(targetIdx, 0, moved);
}

function handleBlockUpdate() {
  presentation.value = { ...presentation.value };
}

// Logo dragged in preview -> updates the style of the slide's phase
function handleLogoPosition({ index, bgType, x, y, width, height }) {
  const theme = presentation.value.theme;
  const style = bgType ? theme.styles?.[bgType] : null;
  const arr = style?.logos;
  if (arr && arr[index]) {
    arr[index] = { ...arr[index], x, y, width, height };
    presentation.value = { ...presentation.value };
  }
}

// Text dragged in preview -> save by slide type (cover unique, lyrics shared pattern)
function handleTextPosition({ slideType, element, x, y }) {
  const theme = presentation.value.theme;
  if (!theme.layouts) theme.layouts = {};
  if (!theme.layouts[slideType]) theme.layouts[slideType] = {};
  const existing = theme.layouts[slideType][element] || {};
  theme.layouts[slideType][element] = { ...existing, x, y };
  presentation.value = { ...presentation.value };
}

function toggleTheme() {
  isDark.value = !isDark.value;
  document.documentElement.setAttribute('data-theme', isDark.value ? 'dark' : 'light');
  localStorage.setItem('theme', isDark.value ? 'dark' : 'light');
}

onMounted(() => {
  const saved = localStorage.getItem('theme');
  if (saved === 'dark') {
    isDark.value = true;
    document.documentElement.setAttribute('data-theme', 'dark');
  }
  // Seleciona o primeiro bloco
  if (presentation.value.blocks.length > 0) {
    selectedBlockId.value = presentation.value.blocks[0].id;
  }
});

// Export PPTX
async function exportPptx() {
  if (slides.value.length === 0) return;
  exporting.value = true;

  try {
    // Compose backgrounds (image + overlay + gradient) into data URLs
    // so the export matches the preview exactly. Dedupe identical
    // backgrounds to keep the payload small.
    const compositeMap = new Map();
    const composites = [];
    const exportSlides = [];

    for (const s of slides.value) {
      const theme = s.theme || presentation.value.theme;
      const composite = await composeBackground(theme.background);
      let bgRef = -1;
      if (composite) {
        if (compositeMap.has(composite)) {
          bgRef = compositeMap.get(composite);
        } else {
          bgRef = composites.length;
          composites.push(composite);
          compositeMap.set(composite, bgRef);
        }
      }
      exportSlides.push({ ...s, bgRef });
    }

    const response = await api.post('/api/generate/pptx', {
      presentation: presentation.value,
      slides: exportSlides,
      composites
    }, { responseType: 'blob' });

    const url = window.URL.createObjectURL(new Blob([response.data]));
    const link = document.createElement('a');
    link.href = url;
    link.download = `${presentation.value.title || 'apresentacao'}.pptx`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    window.URL.revokeObjectURL(url);
  } catch (error) {
    console.error('Export error:', error);
    alert('Erro ao gerar apresentação.');
  } finally {
    exporting.value = false;
  }
}
</script>

<style scoped>
.header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 0 16px;
  height: 50px;
  background: var(--bg-secondary);
  border-bottom: 1px solid var(--border);
  box-shadow: var(--shadow-sm);
  z-index: 10;
}

.header-left {
  display: flex;
  align-items: center;
  gap: 10px;
}

.brand-logo {
  width: 30px;
  height: 30px;
  border-radius: 6px;
}

.header-left h1 {
  font-size: 14px;
  font-weight: 700;
  color: var(--text-primary);
}

.separator {
  color: var(--border);
  font-weight: 300;
}

.presentation-title {
  border: none;
  background: none;
  font-size: 13px;
  color: var(--text-secondary);
  font-weight: 500;
  width: 200px;
  padding: 4px 8px;
  border-radius: 4px;
  transition: all 0.2s;
}

.presentation-title:focus {
  outline: none;
  background: var(--bg-input);
  color: var(--text-primary);
}

.header-right {
  display: flex;
  align-items: center;
  gap: 10px;
}

.slide-info {
  font-size: 11px;
  color: var(--text-muted);
  padding: 3px 10px;
  background: var(--bg-input);
  border-radius: 10px;
}

.theme-toggle {
  width: 32px;
  height: 32px;
  border: 1px solid var(--border);
  border-radius: 6px;
  background: var(--bg-input);
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 14px;
  transition: all 0.2s;
}

.theme-toggle:hover {
  border-color: var(--accent);
}

.header-btn {
  padding: 7px 12px;
  border: 1px solid var(--border);
  border-radius: 6px;
  background: var(--bg-input);
  color: var(--text-secondary);
  font-size: 12px;
  font-weight: 500;
  cursor: pointer;
  transition: all 0.2s;
}

.header-btn:hover {
  border-color: var(--accent);
  color: var(--accent);
}

.btn-export {
  padding: 7px 14px;
  border: 1px solid var(--accent);
  border-radius: 6px;
  background: transparent;
  color: var(--accent);
  font-size: 12px;
  font-weight: 600;
  cursor: pointer;
  transition: all 0.2s;
}

.btn-export:hover:not(:disabled) {
  background: var(--accent);
  color: white;
}

.btn-export:disabled {
  opacity: 0.4;
  cursor: not-allowed;
}

/* Layout */
.main {
  display: flex;
  height: calc(100vh - 50px);
  overflow: hidden;
}

.col-left {
  width: 240px;
  min-width: 240px;
  border-right: 1px solid var(--border);
  overflow: hidden;
}

.col-center {
  flex: 1;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  background: var(--bg-primary);
  overflow: hidden;
}

.col-right {
  width: 300px;
  min-width: 300px;
  border-left: 1px solid var(--border);
  overflow-y: auto;
  background: var(--bg-secondary);
}

.preview-wrapper {
  flex: 1;
  display: flex;
  align-items: center;
  justify-content: center;
  width: 100%;
  padding: 20px;
}

.preview-footer {
  padding: 12px 16px;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 6px;
}

.btn-generate {
  padding: 10px 24px;
  border: none;
  border-radius: var(--radius);
  background: linear-gradient(135deg, var(--accent), #0ea5e9);
  color: white;
  font-size: 13px;
  font-weight: 600;
  cursor: pointer;
  transition: all 0.3s;
  box-shadow: 0 4px 14px rgba(16, 185, 129, 0.2);
}

.btn-generate:hover:not(:disabled) {
  transform: translateY(-1px);
  box-shadow: 0 6px 20px rgba(16, 185, 129, 0.3);
}

.btn-generate:disabled {
  opacity: 0.4;
  cursor: not-allowed;
  transform: none;
}

.footer-hint {
  font-size: 10px;
  color: var(--text-muted);
}

/* === MOBILE === */
.mobile-tabs {
  display: none;
}

.desktop-only {
  display: inline;
}

@media (max-width: 768px) {
  .desktop-only {
    display: none !important;
  }

  .brand-name {
    font-size: 13px !important;
  }

  .header {
    padding: 0 10px;
    height: 44px;
  }

  .mobile-tabs {
    display: flex;
    border-bottom: 1px solid var(--border);
    background: var(--bg-secondary);
  }

  .mtab {
    flex: 1;
    padding: 10px 8px;
    border: none;
    border-bottom: 2px solid transparent;
    background: transparent;
    color: var(--text-secondary);
    font-size: 12px;
    font-weight: 500;
    cursor: pointer;
    transition: all 0.2s;
  }

  .mtab.active {
    color: var(--accent);
    border-bottom-color: var(--accent);
  }

  .main {
    height: calc(100vh - 44px - 40px);
  }

  .col-left,
  .col-center,
  .col-right {
    width: 100% !important;
    min-width: 0 !important;
    border: none !important;
  }

  .mobile-hidden {
    display: none !important;
  }

  .col-center {
    padding: 12px;
  }

  .preview-wrapper {
    padding: 0;
  }

  .preview-footer {
    padding: 10px;
  }

  .btn-generate {
    font-size: 12px;
    padding: 9px 18px;
  }
}
</style>
