<template>
  <div class="bg-editor">
    <div class="bg-tabs">
      <button :class="['bg-tab', { active: mode === 'upload' }]" @click="mode = 'upload'">Imagem</button>
      <button :class="['bg-tab', { active: mode === 'color' }]" @click="mode = 'color'">Cor</button>
    </div>

    <!-- Image upload -->
    <div v-if="mode === 'upload'">
      <div class="upload-zone" @click="$refs.bgInput.click()">
        <input ref="bgInput" type="file" accept="image/*" hidden @change="handleUpload" />
        <div v-if="!bg.image" class="upload-empty">
          <span class="upload-icon">📁</span>
          <span>Enviar imagem de fundo</span>
          <small>PNG, JPG, WEBP até 15MB</small>
        </div>
        <div v-else class="upload-filled">
          <img :src="bg.image" alt="bg" />
          <button class="remove-btn" @click.stop="removeImage">✕</button>
        </div>
      </div>

      <div v-if="bg.image" class="form-group" style="margin-top:10px">
        <label>Ajuste da imagem</label>
        <select v-model="bg.imageFit" @change="emit">
          <option value="cover">Preencher (cover)</option>
          <option value="contain">Ajustar (contain)</option>
        </select>
      </div>
    </div>

    <!-- Solid color -->
    <div v-else class="form-group">
      <div class="color-picker">
        <input type="color" v-model="bg.color" @input="emit" />
        <span class="color-hex">{{ bg.color }}</span>
      </div>
    </div>

    <!-- Base color behind image -->
    <div v-if="mode === 'upload'" class="form-group" style="margin-top:10px">
      <label>Cor base (atrás da imagem)</label>
      <div class="color-picker">
        <input type="color" v-model="bg.color" @input="emit" />
        <span class="color-hex">{{ bg.color }}</span>
      </div>
    </div>

    <!-- Overlay -->
    <label class="toggle-row">
      <input type="checkbox" :checked="!!bg.overlay" @change="toggleOverlay" />
      <span>Cor sobre a imagem (overlay)</span>
    </label>

    <div v-if="bg.overlay" class="sub-panel">
      <div class="form-group">
        <label>Cor</label>
        <div class="color-picker">
          <input type="color" v-model="bg.overlay.color" @input="emit" />
          <span class="color-hex">{{ bg.overlay.color }}</span>
        </div>
      </div>
      <div class="form-group">
        <div class="range-header">
          <label>Opacidade</label>
          <span class="range-value">{{ Math.round(bg.overlay.opacity * 100) }}%</span>
        </div>
        <input type="range" min="0" max="100" :value="bg.overlay.opacity * 100"
               @input="bg.overlay.opacity = $event.target.value / 100; emit()" />
      </div>
    </div>

    <!-- Gradient -->
    <label class="toggle-row">
      <input type="checkbox" :checked="!!bg.gradient" @change="toggleGradient" />
      <span>Degradê sobre a imagem</span>
    </label>

    <div v-if="bg.gradient" class="sub-panel">
      <div class="form-group">
        <label>Cor do degradê</label>
        <div class="color-picker">
          <input type="color" v-model="bg.gradient.color" @input="emit" />
          <span class="color-hex">{{ bg.gradient.color }}</span>
        </div>
      </div>
      <div class="form-group">
        <label>Direção</label>
        <select v-model="bg.gradient.direction" @change="emit">
          <option value="vertical">Vertical (cima → baixo)</option>
          <option value="horizontal">Horizontal</option>
          <option value="diagonal">Diagonal</option>
        </select>
      </div>
      <div class="form-group">
        <div class="range-header">
          <label>Intensidade</label>
          <span class="range-value">{{ Math.round(bg.gradient.opacity * 100) }}%</span>
        </div>
        <input type="range" min="0" max="100" :value="bg.gradient.opacity * 100"
               @input="bg.gradient.opacity = $event.target.value / 100; emit()" />
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref } from 'vue';
import api from '../api.js';

const props = defineProps({
  // objeto de background (mutável)
  bg: { type: Object, required: true }
});
const emitFn = defineEmits(['update']);

const mode = ref(props.bg.image ? 'upload' : 'color');

function emit() { emitFn('update'); }

async function handleUpload(event) {
  const file = event.target.files[0];
  if (!file) return;
  try {
    const fd = new FormData();
    fd.append('image', file);
    const res = await api.post('/api/upload', fd);
    props.bg.image = res.data.file.url;
    emit();
  } catch (err) {
    alert('Erro ao enviar imagem: ' + (err.response?.data?.error || err.message));
  }
}

function removeImage() {
  props.bg.image = null;
  emit();
}

function toggleOverlay(e) {
  props.bg.overlay = e.target.checked ? { color: '#000000', opacity: 0.4 } : null;
  emit();
}

function toggleGradient(e) {
  props.bg.gradient = e.target.checked ? { color: '#000000', opacity: 0.7, direction: 'vertical' } : null;
  emit();
}
</script>

<style scoped>
.bg-tabs {
  display: flex;
  gap: 4px;
  margin-bottom: 12px;
  background: var(--bg-input);
  padding: 3px;
  border-radius: var(--radius-sm);
}

.bg-tab {
  flex: 1;
  padding: 7px;
  border: none;
  border-radius: 4px;
  background: transparent;
  color: var(--text-secondary);
  font-size: 12px;
  font-weight: 500;
  cursor: pointer;
}

.bg-tab.active {
  background: var(--bg-card);
  color: var(--text-primary);
  box-shadow: var(--shadow-sm);
}

.upload-zone {
  border: 1.5px dashed var(--border);
  border-radius: var(--radius);
  cursor: pointer;
  transition: all 0.2s;
  overflow: hidden;
}

.upload-zone:hover {
  border-color: var(--accent);
  background: var(--accent-soft);
}

.upload-empty {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 5px;
  padding: 22px 16px;
  color: var(--text-muted);
  font-size: 12px;
}

.upload-icon { font-size: 20px; }
.upload-empty small { font-size: 10px; }

.upload-filled { position: relative; }
.upload-filled img { width: 100%; height: 84px; object-fit: cover; display: block; }

.remove-btn {
  position: absolute;
  top: 6px; right: 6px;
  width: 22px; height: 22px;
  border-radius: 50%;
  border: none;
  background: var(--danger);
  color: white;
  font-size: 11px;
  cursor: pointer;
}

.color-picker { display: flex; align-items: center; gap: 10px; }
.color-picker input[type="color"] {
  width: 30px; height: 30px;
  border: 2px solid var(--border);
  border-radius: 6px;
  padding: 2px;
  cursor: pointer;
  background: none;
}
.color-hex { font-size: 11px; color: var(--text-muted); font-family: monospace; }

.toggle-row {
  display: flex;
  align-items: center;
  gap: 8px;
  cursor: pointer;
  font-size: 12px;
  color: var(--text-secondary);
  padding: 8px 0;
}
.toggle-row input[type="checkbox"] { width: 15px; height: 15px; accent-color: var(--accent); }

.sub-panel {
  padding: 10px 0 4px 24px;
  border-left: 2px solid var(--border);
  margin-left: 6px;
  margin-bottom: 8px;
}

.range-header { display: flex; justify-content: space-between; align-items: center; margin-bottom: 6px; }
.range-header label { margin-bottom: 0; }
.range-value { font-size: 12px; font-weight: 600; color: var(--accent); }
</style>
