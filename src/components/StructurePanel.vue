<template>
  <div class="structure-panel">
    <!-- Header -->
    <div class="panel-header">
      <h2>Estrutura</h2>
      <span class="slide-count">{{ totalSlides }} slides</span>
    </div>

    <!-- Block list -->
    <div class="blocks-list">
      <div
        v-for="(block, index) in blocks"
        :key="block.id"
        :class="['block-item', { selected: selectedBlockId === block.id }]"
        @click="$emit('select', block.id)"
      >
        <div class="block-drag" @mousedown="startDrag(index, $event)">⠿</div>

        <div class="block-icon">{{ getBlockIcon(block.type) }}</div>

        <div class="block-info">
          <span class="block-title">{{ getBlockLabel(block) }}</span>
          <span class="block-meta">{{ getBlockMeta(block) }}</span>
        </div>

        <div class="block-actions">
          <button
            v-if="index > 0"
            class="action-btn"
            @click.stop="$emit('move', { index, direction: 'up' })"
            title="Mover para cima"
          >↑</button>
          <button
            v-if="index < blocks.length - 1"
            class="action-btn"
            @click.stop="$emit('move', { index, direction: 'down' })"
            title="Mover para baixo"
          >↓</button>
          <button
            class="action-btn danger"
            @click.stop="$emit('remove', block.id)"
            title="Remover"
          >✕</button>
        </div>
      </div>
    </div>

    <!-- Add block button -->
    <div class="add-section">
      <button class="btn-add" @click="showMenu = !showMenu">
        <span>+</span> Adicionar
      </button>

      <div v-if="showMenu" class="add-menu">
        <button class="menu-item" @click="addBlock('song')">
          <span class="menu-icon">🎵</span> Música
        </button>
        <button class="menu-item" @click="addBlock('cover')">
          <span class="menu-icon">🎬</span> Capa
        </button>
        <button class="menu-item" @click="addBlock('notice')">
          <span class="menu-icon">📢</span> Aviso
        </button>
        <button class="menu-item" @click="addBlock('verse')">
          <span class="menu-icon">📖</span> Versículo
        </button>
        <button class="menu-item" @click="addBlock('blank')">
          <span class="menu-icon">▢</span> Slide em branco
        </button>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref } from 'vue';
import { splitLyrics } from '../models/presentation.js';

const props = defineProps({
  blocks: { type: Array, required: true },
  selectedBlockId: { type: String, default: null },
  totalSlides: { type: Number, default: 0 }
});

const emit = defineEmits(['select', 'add', 'remove', 'move']);

const showMenu = ref(false);

function addBlock(type) {
  emit('add', type);
  showMenu.value = false;
}

function getBlockIcon(type) {
  const icons = {
    cover: '🎬',
    song: '🎵',
    notice: '📢',
    verse: '📖',
    blank: '▢'
  };
  return icons[type] || '▢';
}

function getBlockLabel(block) {
  switch (block.type) {
    case 'cover': return block.title || 'Capa';
    case 'song': return block.title || 'Música';
    case 'notice': return block.title || 'Aviso';
    case 'verse': return block.reference || 'Versículo';
    case 'blank': return 'Slide em branco';
    default: return 'Bloco';
  }
}

function getBlockMeta(block) {
  switch (block.type) {
    case 'cover': return 'Capa • 1 slide';
    case 'song': {
      const chunks = splitLyrics(block.lyrics, block.linesPerSlide, block.splitMode);
      const count = (block.showSubcover ? 1 : 0) + chunks.length;
      return `${block.author || 'Sem autor'} • ${count} slide${count !== 1 ? 's' : ''}`;
    }
    case 'notice': return 'Aviso • 1 slide';
    case 'verse': return 'Versículo • 1 slide';
    case 'blank': return '1 slide';
    default: return '';
  }
}

function startDrag() {
  // Placeholder for future drag-and-drop implementation
}
</script>

<style scoped>
.structure-panel {
  display: flex;
  flex-direction: column;
  height: 100%;
  background: var(--bg-secondary);
}

.panel-header {
  padding: 14px 16px;
  border-bottom: 1px solid var(--border);
  display: flex;
  align-items: center;
  justify-content: space-between;
}

.panel-header h2 {
  font-size: 13px;
  font-weight: 700;
  color: var(--text-primary);
}

.slide-count {
  font-size: 11px;
  color: var(--text-muted);
  background: var(--bg-input);
  padding: 2px 8px;
  border-radius: 10px;
}

/* Global settings */
.global-settings {
  padding: 8px 8px 0;
}

.settings-item {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 10px;
  border-radius: var(--radius-sm);
  border: 1px solid var(--border);
  background: var(--bg-input);
  cursor: pointer;
  transition: all 0.15s;
}

.settings-item:hover {
  border-color: var(--border-hover);
}

.settings-item.selected {
  background: var(--accent-soft);
  border-color: var(--accent);
}

.settings-icon {
  font-size: 16px;
  flex-shrink: 0;
}

.settings-info {
  flex: 1;
  min-width: 0;
}

.settings-title {
  display: block;
  font-size: 12px;
  font-weight: 600;
  color: var(--text-primary);
}

.settings-meta {
  display: block;
  font-size: 10px;
  color: var(--text-muted);
  margin-top: 1px;
}

/* Blocks list */
.blocks-list {
  flex: 1;
  overflow-y: auto;
  padding: 8px;
}

.block-item {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 10px 10px;
  border-radius: var(--radius-sm);
  border: 1px solid transparent;
  cursor: pointer;
  transition: all 0.15s;
  margin-bottom: 4px;
}

.block-item:hover {
  background: var(--bg-input);
  border-color: var(--border);
}

.block-item.selected {
  background: var(--accent-soft);
  border-color: var(--accent);
}

.block-drag {
  color: var(--text-muted);
  font-size: 12px;
  cursor: grab;
  padding: 2px;
  opacity: 0.4;
  user-select: none;
}

.block-item:hover .block-drag {
  opacity: 1;
}

.block-icon {
  font-size: 16px;
  flex-shrink: 0;
}

.block-info {
  flex: 1;
  min-width: 0;
}

.block-title {
  display: block;
  font-size: 12px;
  font-weight: 500;
  color: var(--text-primary);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.block-meta {
  display: block;
  font-size: 10px;
  color: var(--text-muted);
  margin-top: 1px;
}

.block-actions {
  display: flex;
  gap: 2px;
  opacity: 0;
  transition: opacity 0.15s;
}

.block-item:hover .block-actions {
  opacity: 1;
}

.action-btn {
  width: 22px;
  height: 22px;
  border: none;
  border-radius: 4px;
  background: var(--bg-input);
  color: var(--text-muted);
  font-size: 11px;
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
  transition: all 0.15s;
}

.action-btn:hover {
  background: var(--border);
  color: var(--text-primary);
}

.action-btn.danger:hover {
  background: rgba(239, 68, 68, 0.1);
  color: var(--danger);
}

/* Add section */
.add-section {
  padding: 12px;
  border-top: 1px solid var(--border);
  position: relative;
}

.btn-add {
  width: 100%;
  padding: 10px;
  border: 1.5px dashed var(--border);
  border-radius: var(--radius-sm);
  background: transparent;
  color: var(--text-secondary);
  font-size: 12px;
  font-weight: 500;
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
  transition: all 0.2s;
}

.btn-add:hover {
  border-color: var(--accent);
  color: var(--accent);
  background: var(--accent-soft);
}

.btn-add span {
  font-size: 16px;
  font-weight: 300;
}

.add-menu {
  position: absolute;
  bottom: 56px;
  left: 12px;
  right: 12px;
  background: var(--bg-card);
  border: 1px solid var(--border);
  border-radius: var(--radius);
  box-shadow: var(--shadow);
  padding: 6px;
  z-index: 100;
}

.menu-item {
  width: 100%;
  padding: 9px 12px;
  border: none;
  border-radius: var(--radius-sm);
  background: transparent;
  color: var(--text-primary);
  font-size: 12px;
  cursor: pointer;
  display: flex;
  align-items: center;
  gap: 10px;
  text-align: left;
  transition: background 0.15s;
}

.menu-item:hover {
  background: var(--bg-input);
}

.menu-icon {
  font-size: 14px;
}
</style>
