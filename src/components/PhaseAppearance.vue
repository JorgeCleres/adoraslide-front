<template>
  <div class="phase-appearance">
    <!-- TEMPLATES RÁPIDOS -->
    <section class="section">
      <div class="section-title">Templates rápidos</div>
      <div class="presets-grid">
        <button
          v-for="preset in presets"
          :key="preset.id"
          class="preset-card"
          @click="applyPresetStyle(preset)"
          :title="preset.name"
        >
          <div class="preset-swatch">
            <span :style="{ background: preset.swatch[0] }"></span>
            <span :style="{ background: preset.swatch[1] }"></span>
          </div>
          <span class="preset-name">{{ preset.name }}</span>
        </button>
      </div>
    </section>

    <!-- FUNDO -->
    <section class="section">
      <div class="section-title">Fundo</div>
      <BackgroundEditor :bg="phaseStyle.background" @update="emit" />
    </section>

    <!-- LOGOS -->
    <section class="section">
      <div class="section-title">Logos</div>
      <LogosEditor :logos="phaseStyle.logos" @update="emit" />
    </section>

    <!-- TIPOGRAFIA -->
    <section class="section">
      <div class="section-title">Tipografia da letra/texto</div>

      <div class="form-group">
        <label>Fonte</label>
        <select v-model="phaseStyle.font.family" @change="emit">
          <option value="Arial">Arial</option>
          <option value="Verdana">Verdana</option>
          <option value="Georgia">Georgia</option>
          <option value="Times New Roman">Times New Roman</option>
          <option value="Calibri">Calibri</option>
          <option value="Impact">Impact</option>
          <option value="Trebuchet MS">Trebuchet MS</option>
          <option value="Tahoma">Tahoma</option>
        </select>
      </div>

      <div class="form-group">
        <div class="range-header">
          <label>Tamanho</label>
          <span class="range-value">{{ phaseStyle.font.size }}px</span>
        </div>
        <input type="range" min="16" max="72" v-model.number="phaseStyle.font.size" @input="emit" />
      </div>

      <div class="form-group">
        <label>Cor do texto</label>
        <div class="color-picker">
          <input type="color" v-model="phaseStyle.font.color" @input="emit" />
          <span class="color-hex">{{ phaseStyle.font.color }}</span>
        </div>
      </div>

      <div class="form-group">
        <label>Alinhamento</label>
        <div class="align-group">
          <button :class="['align-btn', { active: phaseStyle.font.align === 'left' }]"
                  @click="phaseStyle.font.align = 'left'; emit()">⬅</button>
          <button :class="['align-btn', { active: phaseStyle.font.align === 'center' }]"
                  @click="phaseStyle.font.align = 'center'; emit()">⬛</button>
          <button :class="['align-btn', { active: phaseStyle.font.align === 'right' }]"
                  @click="phaseStyle.font.align = 'right'; emit()">➡</button>
        </div>
      </div>

      <label class="toggle-row">
        <input type="checkbox" v-model="phaseStyle.font.bold" @change="emit" />
        <span>Negrito</span>
      </label>
    </section>

    <!-- TÍTULO / SUBTÍTULO -->
    <section class="section">
      <div class="section-title">Título e subtítulo</div>

      <div class="form-group">
        <div class="range-header">
          <label>Tamanho do título</label>
          <span class="range-value">{{ phaseStyle.titleFont.size }}px</span>
        </div>
        <input type="range" min="24" max="80" v-model.number="phaseStyle.titleFont.size" @input="emit" />
      </div>

      <div class="form-group">
        <label>Cor do título</label>
        <div class="color-picker">
          <input type="color" v-model="phaseStyle.titleFont.color" @input="emit" />
          <span class="color-hex">{{ phaseStyle.titleFont.color }}</span>
        </div>
      </div>

      <div class="form-group">
        <div class="range-header">
          <label>Tamanho do subtítulo</label>
          <span class="range-value">{{ phaseStyle.subtitleFont.size }}px</span>
        </div>
        <input type="range" min="12" max="48" v-model.number="phaseStyle.subtitleFont.size" @input="emit" />
      </div>

      <div class="form-group">
        <label>Cor do subtítulo</label>
        <div class="color-picker">
          <input type="color" v-model="phaseStyle.subtitleFont.color" @input="emit" />
          <span class="color-hex">{{ phaseStyle.subtitleFont.color }}</span>
        </div>
      </div>
    </section>

    <!-- APLICAR A TODAS -->
    <section class="section no-border">
      <button class="btn-apply-all" @click="$emit('apply-all')">
        ⎘ Aplicar esta aparência a todas as fases
      </button>
      <p class="apply-hint">Copia fundo, logos e fontes desta fase para capa, música, aviso, etc.</p>
    </section>
  </div>
</template>

<script setup>
import BackgroundEditor from './BackgroundEditor.vue';
import LogosEditor from './LogosEditor.vue';
import { PRESETS, applyPreset } from '../models/presets.js';

const props = defineProps({
  phaseStyle: { type: Object, required: true }
});
const emitFn = defineEmits(['update', 'apply-all']);

const presets = PRESETS;

function emit() { emitFn('update'); }

function applyPresetStyle(preset) {
  applyPreset(props.phaseStyle, preset);
  emit();
}
</script>

<style scoped>
.phase-appearance { display: flex; flex-direction: column; }

.section {
  margin-bottom: 16px;
  padding-bottom: 16px;
  border-bottom: 1px solid var(--border);
}
.section.no-border { border-bottom: none; }

.section-title {
  font-size: 11px;
  font-weight: 700;
  color: var(--text-muted);
  letter-spacing: 0.06em;
  text-transform: uppercase;
  margin-bottom: 12px;
}

/* Presets */
.presets-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 8px; }
.preset-card {
  display: flex; flex-direction: column; gap: 6px;
  padding: 8px;
  border: 1px solid var(--border);
  border-radius: var(--radius-sm);
  background: var(--bg-input);
  cursor: pointer;
  transition: all 0.2s;
}
.preset-card:hover { border-color: var(--accent); transform: translateY(-1px); }
.preset-swatch { display: flex; height: 28px; border-radius: 4px; overflow: hidden; }
.preset-swatch span { flex: 1; }
.preset-name {
  font-size: 10px; color: var(--text-secondary); text-align: center;
  white-space: nowrap; overflow: hidden; text-overflow: ellipsis;
}

/* color */
.color-picker { display: flex; align-items: center; gap: 10px; }
.color-picker input[type="color"] {
  width: 30px; height: 30px;
  border: 2px solid var(--border);
  border-radius: 6px; padding: 2px; cursor: pointer; background: none;
}
.color-hex { font-size: 11px; color: var(--text-muted); font-family: monospace; }

.toggle-row {
  display: flex; align-items: center; gap: 8px;
  cursor: pointer; font-size: 12px; color: var(--text-secondary); padding: 8px 0;
}
.toggle-row input[type="checkbox"] { width: 15px; height: 15px; accent-color: var(--accent); }

.range-header { display: flex; justify-content: space-between; align-items: center; margin-bottom: 6px; }
.range-header label { margin-bottom: 0; }
.range-value { font-size: 12px; font-weight: 600; color: var(--accent); }

.align-group { display: flex; gap: 4px; }
.align-btn {
  width: 38px; height: 34px;
  border: 1px solid var(--border); border-radius: var(--radius-sm);
  background: var(--bg-input); color: var(--text-muted);
  cursor: pointer; font-size: 13px;
}
.align-btn.active { background: var(--accent); border-color: var(--accent); color: white; }

.btn-apply-all {
  width: 100%;
  padding: 10px;
  border: 1px solid var(--accent);
  border-radius: var(--radius-sm);
  background: transparent;
  color: var(--accent);
  font-size: 12px;
  font-weight: 600;
  cursor: pointer;
  transition: all 0.2s;
}
.btn-apply-all:hover { background: var(--accent); color: white; }
.apply-hint { font-size: 10px; color: var(--text-muted); margin-top: 6px; text-align: center; }
</style>
