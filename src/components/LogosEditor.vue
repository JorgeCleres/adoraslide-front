<template>
  <div class="logos-editor">
    <div class="upload-zone small" @click="$refs.logoInput.click()">
      <input ref="logoInput" type="file" accept="image/*" hidden @change="handleUpload" />
      <div class="upload-empty compact">
        <span>+ Adicionar logo</span>
      </div>
    </div>

    <div v-if="uploading" class="status-msg">Enviando...</div>

    <div v-if="logos.length" class="logos-grid">
      <div v-for="(logo, i) in logos" :key="i" class="logo-card">
        <img :src="logo.url" alt="logo" />
        <div class="logo-meta">
          <span>Logo {{ i + 1 }}</span>
          <small>x:{{ logo.x }} y:{{ logo.y }}</small>
        </div>
        <button class="remove-btn-sm" @click="removeLogo(i)">✕</button>
      </div>
      <p class="hint">Arraste no preview para posicionar/redimensionar</p>
    </div>
  </div>
</template>

<script setup>
import { ref } from 'vue';
import api from '../api.js';
import { CANVAS_W, CANVAS_H } from '../models/presentation.js';

const props = defineProps({
  // array de logos (mutável)
  logos: { type: Array, required: true }
});
const emitFn = defineEmits(['update']);

const uploading = ref(false);

function emit() { emitFn('update'); }

async function handleUpload(event) {
  const file = event.target.files[0];
  if (!file) return;
  uploading.value = true;
  try {
    const fd = new FormData();
    fd.append('image', file);
    const res = await api.post('/api/upload', fd);
    const url = res.data.file.url;
    const img = new window.Image();
    img.onload = () => {
      const w = 120;
      const h = Math.round(w * (img.naturalHeight / img.naturalWidth));
      props.logos.push({ url, x: CANVAS_W - w - 30, y: CANVAS_H - h - 30, width: w, height: h });
      emit();
    };
    img.onerror = () => {
      props.logos.push({ url, x: 800, y: 450, width: 120, height: 60 });
      emit();
    };
    img.src = url;
  } catch (err) {
    alert('Erro ao enviar logo: ' + (err.response?.data?.error || err.message));
  } finally {
    uploading.value = false;
    event.target.value = '';
  }
}

function removeLogo(i) {
  props.logos.splice(i, 1);
  emit();
}
</script>

<style scoped>
.upload-zone {
  border: 1.5px dashed var(--border);
  border-radius: var(--radius);
  cursor: pointer;
  transition: all 0.2s;
  overflow: hidden;
  margin-bottom: 8px;
}

.upload-zone:hover {
  border-color: var(--accent);
  background: var(--accent-soft);
}

.upload-empty.compact {
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 13px;
  color: var(--text-muted);
  font-size: 12px;
}

.logos-grid { display: flex; flex-direction: column; gap: 6px; }
.logo-card {
  display: flex; align-items: center; gap: 10px;
  padding: 8px;
  background: var(--bg-input);
  border: 1px solid var(--border);
  border-radius: var(--radius-sm);
}
.logo-card img { width: 32px; height: 32px; object-fit: contain; background: white; border-radius: 4px; padding: 2px; }
.logo-meta { flex: 1; display: flex; flex-direction: column; }
.logo-meta span { font-size: 12px; color: var(--text-primary); }
.logo-meta small { font-size: 10px; color: var(--text-muted); font-family: monospace; }
.remove-btn-sm {
  border: none; background: none; color: var(--text-muted);
  cursor: pointer; font-size: 14px; padding: 4px; border-radius: 4px;
}
.remove-btn-sm:hover { color: var(--danger); background: rgba(239,68,68,0.1); }

.hint { font-size: 11px; color: var(--text-muted); font-style: italic; margin-top: 6px; }
.status-msg { font-size: 12px; color: var(--accent); padding: 4px 0; }
</style>
