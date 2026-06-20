<template>
  <Teleport to="body">
    <!-- Modal overlay -->
    <Transition name="modal">
      <div v-if="open" class="support-overlay" @click.self="close">
        <div class="support-modal">
          <header class="support-header">
            <h2>Suporte / Feedback</h2>
            <button class="close-btn" @click="close" aria-label="Fechar">&times;</button>
          </header>

          <form v-if="!sent" class="support-form" @submit.prevent="send">
            <label>
              <span>Seu nome</span>
              <input v-model="form.name" type="text" required placeholder="Ex: João" />
            </label>

            <label>
              <span>Seu email</span>
              <input v-model="form.email" type="email" required placeholder="seu@email.com" />
            </label>

            <label>
              <span>Tipo</span>
              <select v-model="form.type">
                <option value="bug">Reportar erro</option>
                <option value="suggestion">Sugestão</option>
                <option value="question">Dúvida</option>
                <option value="other">Outro</option>
              </select>
            </label>

            <label>
              <span>Mensagem</span>
              <textarea v-model="form.message" required rows="5" placeholder="Descreva o problema ou sugestão..."></textarea>
            </label>

            <button class="submit-btn" type="submit" :disabled="sending">
              {{ sending ? 'Enviando...' : 'Enviar mensagem' }}
            </button>

            <p v-if="error" class="error-msg">{{ error }}</p>
          </form>

          <div v-else class="success-state">
            <span class="success-icon">✓</span>
            <p>Mensagem enviada com sucesso!</p>
            <p class="success-sub">Responderemos em breve pelo email informado.</p>
          </div>
        </div>
      </div>
    </Transition>
  </Teleport>
</template>

<script setup>
import { ref, reactive, watch } from 'vue';
import emailjs from '@emailjs/browser';

const props = defineProps({
  modelValue: { type: Boolean, default: false }
});

const emit = defineEmits(['update:modelValue']);

const open = ref(props.modelValue);

watch(() => props.modelValue, (val) => { open.value = val; });
watch(open, (val) => { emit('update:modelValue', val); });

// EmailJS config
const SERVICE_ID = import.meta.env.VITE_EMAILJS_SERVICE_ID || 'YOUR_SERVICE_ID';
const TEMPLATE_ID = import.meta.env.VITE_EMAILJS_TEMPLATE_ID || 'YOUR_TEMPLATE_ID';
const PUBLIC_KEY = import.meta.env.VITE_EMAILJS_PUBLIC_KEY || 'YOUR_PUBLIC_KEY';

const sending = ref(false);
const sent = ref(false);
const error = ref('');

const form = reactive({
  name: '',
  email: '',
  type: 'bug',
  message: ''
});

const typeLabels = {
  bug: 'Reportar erro',
  suggestion: 'Sugestão',
  question: 'Dúvida',
  other: 'Outro'
};

function close() {
  open.value = false;
  // Reset state after closing
  setTimeout(() => {
    sent.value = false;
    error.value = '';
  }, 300);
}

async function send() {
  sending.value = true;
  error.value = '';

  try {
    await emailjs.send(SERVICE_ID, TEMPLATE_ID, {
      from_name: form.name,
      from_email: form.email,
      message_type: typeLabels[form.type],
      message: form.message
    }, PUBLIC_KEY);

    sent.value = true;
    // Auto-close after 2 seconds
    setTimeout(() => {
      close();
      form.name = '';
      form.email = '';
      form.type = 'bug';
      form.message = '';
    }, 2000);
  } catch (err) {
    console.error('EmailJS error:', err);
    error.value = 'Erro ao enviar. Tente novamente ou entre em contato por email: jrgcleres@hotmail.com';
  } finally {
    sending.value = false;
  }
}
</script>

<style scoped>
.support-overlay {
  position: fixed;
  inset: 0;
  background: rgba(0, 0, 0, 0.5);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 9999;
  padding: 16px;
}

.support-modal {
  background: var(--bg-secondary, #fff);
  border-radius: 12px;
  width: 100%;
  max-width: 440px;
  max-height: 90vh;
  overflow-y: auto;
  box-shadow: 0 20px 60px rgba(0, 0, 0, 0.2);
}

.support-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 18px 20px;
  border-bottom: 1px solid var(--border, #e5e7eb);
}

.support-header h2 {
  font-size: 16px;
  font-weight: 600;
  color: var(--text-primary, #1f2937);
  margin: 0;
}

.close-btn {
  width: 30px;
  height: 30px;
  border: none;
  background: var(--bg-input, #f3f4f6);
  border-radius: 6px;
  font-size: 18px;
  color: var(--text-secondary, #6b7280);
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
  transition: background 0.2s;
}

.close-btn:hover {
  background: var(--border, #e5e7eb);
}

.support-form {
  padding: 20px;
  display: flex;
  flex-direction: column;
  gap: 14px;
}

.support-form label {
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.support-form label span {
  font-size: 12px;
  font-weight: 500;
  color: var(--text-secondary, #6b7280);
}

.support-form input,
.support-form select,
.support-form textarea {
  padding: 9px 12px;
  border: 1px solid var(--border, #e5e7eb);
  border-radius: 6px;
  background: var(--bg-input, #f9fafb);
  color: var(--text-primary, #1f2937);
  font-size: 13px;
  font-family: inherit;
  transition: border-color 0.2s;
}

.support-form input:focus,
.support-form select:focus,
.support-form textarea:focus {
  outline: none;
  border-color: var(--accent, #10b981);
}

.support-form textarea {
  resize: vertical;
  min-height: 80px;
}

.submit-btn {
  padding: 10px 20px;
  border: none;
  border-radius: 6px;
  background: linear-gradient(135deg, var(--accent, #10b981), #0ea5e9);
  color: white;
  font-size: 13px;
  font-weight: 600;
  cursor: pointer;
  transition: opacity 0.2s, transform 0.2s;
}

.submit-btn:hover:not(:disabled) {
  opacity: 0.9;
  transform: translateY(-1px);
}

.submit-btn:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

.error-msg {
  color: #ef4444;
  font-size: 12px;
  margin: 0;
}

.success-state {
  padding: 40px 20px;
  text-align: center;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 8px;
}

.success-icon {
  width: 48px;
  height: 48px;
  border-radius: 50%;
  background: linear-gradient(135deg, var(--accent, #10b981), #0ea5e9);
  color: white;
  font-size: 22px;
  font-weight: bold;
  display: flex;
  align-items: center;
  justify-content: center;
  margin-bottom: 8px;
}

.success-state p {
  margin: 0;
  font-size: 14px;
  font-weight: 600;
  color: var(--text-primary, #1f2937);
}

.success-sub {
  font-size: 12px !important;
  font-weight: 400 !important;
  color: var(--text-secondary, #6b7280) !important;
}

/* Transition */
.modal-enter-active,
.modal-leave-active {
  transition: opacity 0.25s ease;
}

.modal-enter-from,
.modal-leave-to {
  opacity: 0;
}

.modal-enter-active .support-modal,
.modal-leave-active .support-modal {
  transition: transform 0.25s ease;
}

.modal-enter-from .support-modal {
  transform: translateY(20px);
}

.modal-leave-to .support-modal {
  transform: translateY(20px);
}

@media (max-width: 768px) {
  .support-modal {
    max-width: 100%;
    border-radius: 12px 12px 0 0;
    max-height: 85vh;
  }

  .support-overlay {
    align-items: flex-end;
    padding: 0;
  }
}
</style>
