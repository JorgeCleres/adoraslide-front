<template>
  <teleport to="body">
    <div class="modal-overlay" @click.self="close">
      <div class="modal">
        <!-- Header -->
        <div class="modal-header">
          <div>
            <h2>Editar divisão de slides</h2>
            <p>{{ cards.length }} slides • arraste linhas, junte ou divida</p>
          </div>
          <button class="close-btn" @click="close">✕</button>
        </div>

        <!-- Body -->
        <div class="modal-body">
          <div
            v-for="(card, ci) in cards"
            :key="ci"
            class="slide-card"
          >
            <!-- Card header -->
            <div class="card-header">
              <span class="card-num">Slide {{ ci + 1 }}</span>
              <div class="card-actions">
                <button
                  v-if="ci > 0"
                  class="card-btn"
                  @click="mergeUp(ci)"
                  title="Juntar com slide anterior"
                >⤴ Juntar</button>
                <button class="card-btn" @click="duplicateCard(ci)" title="Duplicar slide">⧉</button>
                <button class="card-btn danger" @click="deleteCard(ci)" title="Remover slide">🗑</button>
              </div>
            </div>

            <!-- Lines -->
            <div class="card-lines">
              <div v-for="(line, li) in card" :key="li" class="line-row">
                <input
                  class="line-input"
                  :value="line"
                  @input="updateLine(ci, li, $event.target.value)"
                  placeholder="(linha vazia)"
                />
                <div class="line-actions">
                  <button class="line-btn" @click="moveLineUp(ci, li)" :disabled="ci === 0 && li === 0" title="Mover para cima">↑</button>
                  <button class="line-btn" @click="moveLineDown(ci, li)" :disabled="ci === cards.length - 1 && li === card.length - 1" title="Mover para baixo">↓</button>
                  <button
                    v-if="li < card.length - 1 || card.length > 1"
                    class="line-btn"
                    @click="splitBelow(ci, li)"
                    title="Dividir abaixo desta linha"
                  >✂</button>
                  <button class="line-btn danger" @click="deleteLine(ci, li)" title="Remover linha">✕</button>
                </div>
              </div>

              <button class="add-line-btn" @click="addLine(ci)">+ linha</button>
            </div>
          </div>

          <button class="add-card-btn" @click="addCard">+ Adicionar slide</button>
        </div>

        <!-- Footer -->
        <div class="modal-footer">
          <button class="btn-ghost" @click="resetToAuto">↺ Voltar ao automático</button>
          <div class="footer-right">
            <button class="btn-ghost" @click="close">Cancelar</button>
            <button class="btn-primary" @click="apply">Aplicar</button>
          </div>
        </div>
      </div>
    </div>
  </teleport>
</template>

<script setup>
import { ref } from 'vue';

const props = defineProps({
  // Array de strings (cada string = um slide, com linhas separadas por \n)
  initialChunks: { type: Array, default: () => [] }
});

const emit = defineEmits(['apply', 'reset', 'close']);

// Estado interno: array de arrays de linhas
const cards = ref(
  props.initialChunks.length
    ? props.initialChunks.map(chunk => chunk.split('\n'))
    : [['']]
);

function updateLine(ci, li, value) {
  cards.value[ci][li] = value;
}

function addLine(ci) {
  cards.value[ci].push('');
}

function deleteLine(ci, li) {
  cards.value[ci].splice(li, 1);
  // Se o slide ficou vazio, remove
  if (cards.value[ci].length === 0) {
    cards.value.splice(ci, 1);
  }
}

function moveLineUp(ci, li) {
  if (li > 0) {
    // Troca dentro do mesmo card
    const arr = cards.value[ci];
    [arr[li - 1], arr[li]] = [arr[li], arr[li - 1]];
  } else if (ci > 0) {
    // Move para o fim do card anterior
    const [line] = cards.value[ci].splice(li, 1);
    cards.value[ci - 1].push(line);
    if (cards.value[ci].length === 0) cards.value.splice(ci, 1);
  }
}

function moveLineDown(ci, li) {
  const arr = cards.value[ci];
  if (li < arr.length - 1) {
    [arr[li], arr[li + 1]] = [arr[li + 1], arr[li]];
  } else if (ci < cards.value.length - 1) {
    // Move para o início do próximo card
    const [line] = arr.splice(li, 1);
    cards.value[ci + 1].unshift(line);
    if (arr.length === 0) cards.value.splice(ci, 1);
  }
}

function splitBelow(ci, li) {
  // Divide o card: linhas até li ficam, o resto vira novo card
  const arr = cards.value[ci];
  const rest = arr.splice(li + 1);
  if (rest.length) {
    cards.value.splice(ci + 1, 0, rest);
  }
}

function mergeUp(ci) {
  if (ci === 0) return;
  cards.value[ci - 1] = cards.value[ci - 1].concat(cards.value[ci]);
  cards.value.splice(ci, 1);
}

function duplicateCard(ci) {
  cards.value.splice(ci + 1, 0, [...cards.value[ci]]);
}

function deleteCard(ci) {
  cards.value.splice(ci, 1);
  if (cards.value.length === 0) cards.value.push(['']);
}

function addCard() {
  cards.value.push(['']);
}

function buildChunks() {
  return cards.value
    .map(lines => lines.map(l => l).join('\n').trim())
    .filter(chunk => chunk.length > 0);
}

function apply() {
  emit('apply', buildChunks());
}

function resetToAuto() {
  emit('reset');
}

function close() {
  emit('close');
}
</script>

<style scoped>
.modal-overlay {
  position: fixed;
  inset: 0;
  background: rgba(0, 0, 0, 0.6);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 1000;
  padding: 24px;
  backdrop-filter: blur(2px);
}

.modal {
  background: var(--bg-secondary);
  border: 1px solid var(--border);
  border-radius: 14px;
  width: 100%;
  max-width: 560px;
  max-height: 85vh;
  display: flex;
  flex-direction: column;
  box-shadow: 0 24px 80px rgba(0, 0, 0, 0.4);
}

.modal-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 18px 20px;
  border-bottom: 1px solid var(--border);
}

.modal-header h2 {
  font-size: 15px;
  font-weight: 700;
  color: var(--text-primary);
}

.modal-header p {
  font-size: 12px;
  color: var(--text-muted);
  margin-top: 2px;
}

.close-btn {
  width: 30px;
  height: 30px;
  border: none;
  border-radius: 6px;
  background: var(--bg-input);
  color: var(--text-secondary);
  cursor: pointer;
  font-size: 13px;
}

.close-btn:hover {
  background: var(--border);
}

.modal-body {
  flex: 1;
  overflow-y: auto;
  padding: 16px 20px;
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.slide-card {
  border: 1px solid var(--border);
  border-radius: 10px;
  background: var(--bg-card);
  overflow: hidden;
}

.card-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 8px 12px;
  background: var(--bg-input);
  border-bottom: 1px solid var(--border);
}

.card-num {
  font-size: 11px;
  font-weight: 700;
  color: var(--accent);
  text-transform: uppercase;
  letter-spacing: 0.05em;
}

.card-actions {
  display: flex;
  gap: 4px;
}

.card-btn {
  padding: 4px 8px;
  border: 1px solid var(--border);
  border-radius: 5px;
  background: var(--bg-secondary);
  color: var(--text-secondary);
  font-size: 11px;
  cursor: pointer;
  transition: all 0.15s;
}

.card-btn:hover {
  border-color: var(--accent);
  color: var(--accent);
}

.card-btn.danger:hover {
  border-color: var(--danger);
  color: var(--danger);
}

.card-lines {
  padding: 10px 12px;
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.line-row {
  display: flex;
  align-items: center;
  gap: 8px;
}

.line-input {
  flex: 1;
  padding: 7px 10px;
  border: 1px solid var(--border);
  border-radius: 6px;
  background: var(--bg-input);
  color: var(--text-primary);
  font-size: 13px;
}

.line-input:focus {
  outline: none;
  border-color: var(--accent);
}

.line-actions {
  display: flex;
  gap: 2px;
}

.line-btn {
  width: 26px;
  height: 26px;
  border: 1px solid var(--border);
  border-radius: 5px;
  background: var(--bg-secondary);
  color: var(--text-muted);
  font-size: 11px;
  cursor: pointer;
  transition: all 0.15s;
}

.line-btn:hover:not(:disabled) {
  border-color: var(--accent);
  color: var(--accent);
}

.line-btn.danger:hover {
  border-color: var(--danger);
  color: var(--danger);
}

.line-btn:disabled {
  opacity: 0.25;
  cursor: not-allowed;
}

.add-line-btn {
  align-self: flex-start;
  padding: 4px 10px;
  border: 1px dashed var(--border);
  border-radius: 5px;
  background: transparent;
  color: var(--text-muted);
  font-size: 11px;
  cursor: pointer;
  margin-top: 2px;
}

.add-line-btn:hover {
  border-color: var(--accent);
  color: var(--accent);
}

.add-card-btn {
  padding: 10px;
  border: 1.5px dashed var(--border);
  border-radius: 8px;
  background: transparent;
  color: var(--text-secondary);
  font-size: 12px;
  font-weight: 500;
  cursor: pointer;
  transition: all 0.2s;
}

.add-card-btn:hover {
  border-color: var(--accent);
  color: var(--accent);
  background: var(--accent-soft);
}

.modal-footer {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 14px 20px;
  border-top: 1px solid var(--border);
}

.footer-right {
  display: flex;
  gap: 8px;
}

.btn-ghost {
  padding: 8px 14px;
  border: 1px solid var(--border);
  border-radius: 6px;
  background: transparent;
  color: var(--text-secondary);
  font-size: 12px;
  cursor: pointer;
  transition: all 0.2s;
}

.btn-ghost:hover {
  border-color: var(--border-hover);
  color: var(--text-primary);
}

.btn-primary {
  padding: 8px 18px;
  border: none;
  border-radius: 6px;
  background: var(--accent);
  color: white;
  font-size: 12px;
  font-weight: 600;
  cursor: pointer;
  transition: all 0.2s;
}

.btn-primary:hover {
  background: var(--accent-hover);
}
</style>
