<template>
  <div class="properties-panel">
    <div v-if="!block" class="empty-state">
      <p>Selecione um bloco para editar</p>
    </div>

    <!-- Cover properties -->
    <div v-else-if="block.type === 'cover'" class="props-content">
      <div class="props-header">
        <span class="props-icon">🎬</span>
        <span>Capa</span>
      </div>

      <section class="section">
        <div class="form-group">
          <label>Título</label>
          <input type="text" v-model="block.title" @input="emitUpdate" placeholder="Culto de Domingo" />
        </div>
        <div class="form-group">
          <label>Subtítulo</label>
          <input type="text" v-model="block.subtitle" @input="emitUpdate" placeholder="Igreja..." />
        </div>
        <div class="form-group">
          <label>Data</label>
          <input type="text" v-model="block.date" @input="emitUpdate" placeholder="20 de Junho, 2026" />
        </div>
      </section>
    </div>

    <!-- Song properties -->
    <div v-else-if="block.type === 'song'" class="props-content">
      <div class="props-header">
        <span class="props-icon">🎵</span>
        <span>Música</span>
      </div>

      <section class="section">
        <div class="section-title">Informações</div>
        <div class="form-group">
          <label>Título</label>
          <input type="text" v-model="block.title" @input="emitUpdate" placeholder="Nome da música" />
        </div>
        <div class="form-group">
          <label>Compositor / Autor</label>
          <input type="text" v-model="block.author" @input="emitUpdate" placeholder="Compositor" />
        </div>
        <label class="toggle-row">
          <input type="checkbox" v-model="block.showSubcover" @change="emitUpdate" />
          <span>Mostrar subcapa da música</span>
        </label>
      </section>

      <section class="section">
        <div class="section-title">Letra</div>
        <div class="form-group">
          <textarea
            v-model="block.lyrics"
            @input="onLyricsInput"
            placeholder="Cole a letra aqui...&#10;&#10;Separe estrofes com linha em branco"
            rows="12"
          ></textarea>
        </div>

        <div class="import-row">
          <button class="btn-sm" @click="$refs.txtInput.click()">
            📄 Importar .txt
          </button>
          <input ref="txtInput" type="file" accept=".txt" hidden @change="handleFileImport" />
        </div>
      </section>

      <section class="section">
        <div class="section-title">Divisão</div>

        <div class="form-group">
          <label>Modo</label>
          <select v-model="block.splitMode" @change="onSplitModeChange">
            <option value="auto">Automático</option>
            <option value="stanza">Por estrofes</option>
            <option value="manual">Manual (---)</option>
          </select>
        </div>

        <div v-if="block.splitMode === 'auto' && !block.customSlides" class="form-group">
          <div class="range-header">
            <label>Linhas por slide</label>
            <span class="range-value">{{ block.linesPerSlide }}</span>
          </div>
          <input type="range" min="1" max="6" v-model.number="block.linesPerSlide" @input="emitUpdate" />
        </div>

        <div v-if="chunkCount > 0" class="chunk-info">
          <span class="chunk-badge">{{ chunkCount }}</span>
          <span>slides de letra</span>
        </div>

        <div v-if="block.customSlides" class="custom-notice">
          <span>✎ Divisão personalizada ativa</span>
          <button class="btn-link" @click="clearCustomSlides">voltar ao automático</button>
        </div>

        <button
          class="btn-edit-split"
          @click="openEditor"
          :disabled="!block.lyrics || !block.lyrics.trim()"
        >
          ✂ Editar divisão visual
        </button>
      </section>
    </div>

    <!-- Notice properties -->
    <div v-else-if="block.type === 'notice'" class="props-content">
      <div class="props-header">
        <span class="props-icon">📢</span>
        <span>Aviso</span>
      </div>

      <section class="section">
        <div class="form-group">
          <label>Título</label>
          <input type="text" v-model="block.title" @input="emitUpdate" placeholder="Título do aviso" />
        </div>
        <div class="form-group">
          <label>Conteúdo</label>
          <textarea v-model="block.content" @input="emitUpdate" placeholder="Texto do aviso..." rows="6"></textarea>
        </div>
      </section>
    </div>

    <!-- Verse properties -->
    <div v-else-if="block.type === 'verse'" class="props-content">
      <div class="props-header">
        <span class="props-icon">📖</span>
        <span>Versículo</span>
      </div>

      <section class="section">
        <div class="form-group">
          <label>Referência</label>
          <input type="text" v-model="block.reference" @input="emitUpdate" placeholder="João 3:16" />
        </div>
        <div class="form-group">
          <label>Texto</label>
          <textarea v-model="block.text" @input="emitUpdate" placeholder="Texto do versículo..." rows="6"></textarea>
        </div>
      </section>
    </div>

    <!-- Blank properties -->
    <div v-else-if="block.type === 'blank'" class="props-content">
      <div class="props-header">
        <span class="props-icon">▢</span>
        <span>Slide em branco</span>
      </div>

      <section class="section">
        <div class="form-group">
          <label>Texto (opcional)</label>
          <textarea v-model="block.content" @input="emitUpdate" placeholder="Texto livre..." rows="4"></textarea>
        </div>
      </section>
    </div>

    <!-- Appearance per phase (everything: templates, bg, logos, fonts) -->
    <div v-if="block" class="props-content">
      <div class="appearance-header">
        <span>Aparência da fase: <strong>{{ typeLabel }}</strong></span>
      </div>
      <PhaseAppearance
        :phase-style="theme.styles[bgType]"
        @update="emitUpdate"
        @apply-all="applyToAll"
      />
    </div>

    <!-- Lyrics visual editor modal (fora da cadeia v-if) -->
    <LyricsEditor
      v-if="editorOpen"
      :initial-chunks="editorChunks"
      @apply="applyCustomSlides"
      @reset="clearCustomSlides"
      @close="editorOpen = false"
    />
  </div>
</template>

<script setup>
import { ref, computed, watch } from 'vue';
import { splitLyrics, bgTypeForBlock } from '../models/presentation.js';
import LyricsEditor from './LyricsEditor.vue';
import PhaseAppearance from './PhaseAppearance.vue';

const props = defineProps({
  block: { type: Object, default: null },
  theme: { type: Object, required: true }
});

const emit = defineEmits(['update']);

// === Appearance per phase ===
const TYPE_LABELS = { cover: 'Capa', song: 'Música', notice: 'Aviso', verse: 'Versículo', blank: 'Branco' };

const bgType = computed(() => props.block ? bgTypeForBlock(props.block.type) : 'cover');
const typeLabel = computed(() => TYPE_LABELS[bgType.value] || '');

function applyToAll() {
  const src = JSON.parse(JSON.stringify(props.theme.styles[bgType.value]));
  for (const key of Object.keys(props.theme.styles)) {
    if (key !== bgType.value) {
      props.theme.styles[key] = JSON.parse(JSON.stringify(src));
    }
  }
  emitUpdate();
}

const useCustomTheme = ref(false);

// Visual lyrics editor
const editorOpen = ref(false);
const editorChunks = ref([]);

function openEditor() {
  const b = props.block;
  // Usa a divisão custom existente, ou gera a partir do automático
  editorChunks.value = (b.customSlides && b.customSlides.length)
    ? [...b.customSlides]
    : splitLyrics(b.lyrics, b.linesPerSlide, b.splitMode);
  editorOpen.value = true;
}

function applyCustomSlides(chunks) {
  props.block.customSlides = chunks;
  editorOpen.value = false;
  emitUpdate();
}

function clearCustomSlides() {
  props.block.customSlides = null;
  editorOpen.value = false;
  emitUpdate();
}

function onLyricsInput() {
  // Editar a letra crua invalida a divisão personalizada
  if (props.block.customSlides) {
    props.block.customSlides = null;
  }
  emitUpdate();
}

function onSplitModeChange() {
  // Trocar de modo invalida divisão custom
  if (props.block.customSlides) {
    props.block.customSlides = null;
  }
  emitUpdate();
}

// Watch block changes (reset visual editor state)
watch(() => props.block, () => {
  editorOpen.value = false;
}, { immediate: true });

const chunkCount = computed(() => {
  if (!props.block || props.block.type !== 'song') return 0;
  if (props.block.customSlides && props.block.customSlides.length) {
    return props.block.customSlides.length;
  }
  return splitLyrics(props.block.lyrics, props.block.linesPerSlide, props.block.splitMode).length;
});

function emitUpdate() {
  emit('update', props.block);
}

function handleFileImport(event) {
  const file = event.target.files[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = (e) => {
    props.block.lyrics = e.target.result;
    emitUpdate();
  };
  reader.readAsText(file);
  event.target.value = '';
}
</script>

<style scoped>
.properties-panel {
  display: flex;
  flex-direction: column;
  height: 100%;
  background: var(--bg-secondary);
  overflow-y: auto;
}

.empty-state {
  flex: 1;
  display: flex;
  align-items: center;
  justify-content: center;
  color: var(--text-muted);
  font-size: 12px;
}

.props-content {
  padding: 0 16px;
}

.props-content:first-child {
  padding-top: 16px;
}

.props-header {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 12px 0;
  font-size: 13px;
  font-weight: 600;
  color: var(--text-primary);
  border-bottom: 1px solid var(--border);
  margin-bottom: 12px;
}

.props-icon {
  font-size: 16px;
}

.section {
  margin-bottom: 16px;
  padding-bottom: 16px;
  border-bottom: 1px solid var(--border);
}

.section:last-child {
  border-bottom: none;
}

.section-title {
  font-size: 11px;
  font-weight: 700;
  color: var(--text-muted);
  letter-spacing: 0.06em;
  text-transform: uppercase;
  margin-bottom: 12px;
}

textarea {
  resize: vertical;
  min-height: 100px;
  font-family: 'Courier New', monospace;
  line-height: 1.6;
  font-size: 12px;
}

.import-row {
  margin-top: 8px;
}

.btn-sm {
  padding: 6px 12px;
  border: 1px solid var(--border);
  border-radius: var(--radius-sm);
  background: var(--bg-input);
  color: var(--text-secondary);
  font-size: 11px;
  cursor: pointer;
  transition: all 0.2s;
}

.btn-sm:hover {
  border-color: var(--accent);
  color: var(--accent);
}

/* Range */
.range-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 6px;
}

.range-header label { margin-bottom: 0; }

.range-value {
  font-size: 13px;
  font-weight: 700;
  color: var(--accent);
}

.chunk-info {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-top: 8px;
  font-size: 12px;
  color: var(--text-secondary);
}

.chunk-badge {
  background: var(--accent);
  color: white;
  padding: 2px 8px;
  border-radius: 8px;
  font-size: 11px;
  font-weight: 700;
}

/* Custom split */
.custom-notice {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-top: 8px;
  padding: 8px 10px;
  background: var(--accent-soft);
  border: 1px solid var(--accent);
  border-radius: var(--radius-sm);
  font-size: 11px;
  color: var(--accent);
}

.btn-link {
  border: none;
  background: none;
  color: var(--text-secondary);
  font-size: 11px;
  cursor: pointer;
  text-decoration: underline;
}

.btn-link:hover {
  color: var(--accent);
}

.btn-edit-split {
  width: 100%;
  margin-top: 10px;
  padding: 9px;
  border: 1px solid var(--accent);
  border-radius: var(--radius-sm);
  background: transparent;
  color: var(--accent);
  font-size: 12px;
  font-weight: 600;
  cursor: pointer;
  transition: all 0.2s;
}

.btn-edit-split:hover:not(:disabled) {
  background: var(--accent);
  color: white;
}

.btn-edit-split:disabled {
  opacity: 0.4;
  cursor: not-allowed;
}

/* Appearance per type */
.appearance-header {
  font-size: 12px;
  color: var(--text-secondary);
  padding: 4px 0 12px;
  margin-bottom: 4px;
  border-bottom: 1px solid var(--border);
}

.appearance-header strong {
  color: var(--accent);
}

.inherit-box {
  padding: 12px;
  background: var(--bg-input);
  border-radius: var(--radius-sm);
  text-align: center;
}

.inherit-box p {
  font-size: 12px;
  color: var(--text-muted);
  margin-bottom: 10px;
}

.btn-enable {
  padding: 8px 14px;
  border: 1px solid var(--accent);
  border-radius: var(--radius-sm);
  background: transparent;
  color: var(--accent);
  font-size: 11px;
  font-weight: 600;
  cursor: pointer;
  transition: all 0.2s;
}

.btn-enable:hover {
  background: var(--accent);
  color: white;
}

.active-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 10px;
  font-size: 11px;
  color: var(--text-secondary);
}

/* Toggle */
.toggle-row {
  display: flex;
  align-items: center;
  gap: 8px;
  cursor: pointer;
  font-size: 12px;
  color: var(--text-secondary);
  padding: 6px 0;
}

.toggle-row input[type="checkbox"] {
  width: 15px;
  height: 15px;
  accent-color: var(--accent);
}

/* Theme overrides */
.theme-overrides {
  margin-top: 12px;
  padding-top: 12px;
  border-top: 1px solid var(--border);
}

.bg-row {
  display: flex;
  align-items: center;
  gap: 10px;
}

.color-picker {
  display: flex;
  align-items: center;
  gap: 8px;
}

.color-picker input[type="color"] {
  width: 28px;
  height: 28px;
  border: 2px solid var(--border);
  border-radius: 6px;
  padding: 2px;
  cursor: pointer;
  background: none;
}

.color-hex {
  font-size: 11px;
  color: var(--text-muted);
  font-family: monospace;
}

.bg-preview {
  position: relative;
  margin-top: 8px;
  border-radius: var(--radius-sm);
  overflow: hidden;
  height: 60px;
}

.bg-preview img {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.remove-mini {
  position: absolute;
  top: 4px;
  right: 4px;
  width: 18px;
  height: 18px;
  border-radius: 50%;
  border: none;
  background: var(--danger);
  color: white;
  font-size: 10px;
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
}
</style>
