/**
 * Templates rápidos (presets de tema).
 * Aplicar um preset substitui font/titleFont/subtitleFont/background,
 * preservando logos e posições (layouts).
 */

export const PRESETS = [
  {
    id: 'dark-minimal',
    name: 'Escuro minimalista',
    swatch: ['#0f1115', '#ffffff'],
    theme: {
      font: { family: 'Arial', size: 40, color: '#ffffff', bold: false, align: 'center', lineSpacing: 46 },
      titleFont: { size: 48, color: '#ffffff', bold: true },
      subtitleFont: { size: 24, color: '#9ca3af', bold: false },
      background: { color: '#0f1115', image: null, imageFit: 'cover', overlay: null, gradient: null }
    }
  },
  {
    id: 'photo-overlay',
    name: 'Fundo fotográfico',
    swatch: ['#1a1a2e', '#10b981'],
    theme: {
      font: { family: 'Arial', size: 38, color: '#ffffff', bold: true, align: 'center', lineSpacing: 44 },
      titleFont: { size: 46, color: '#ffffff', bold: true },
      subtitleFont: { size: 24, color: '#fcd34d', bold: true },
      // Sem imagem (o usuário envia), mas já com overlay escuro pra legibilidade
      background: { color: '#1a1a2e', image: null, imageFit: 'cover', overlay: { color: '#000000', opacity: 0.45 }, gradient: null }
    }
  },
  {
    id: 'high-contrast',
    name: 'Alto contraste',
    swatch: ['#000000', '#ffffff'],
    theme: {
      font: { family: 'Arial', size: 44, color: '#ffffff', bold: true, align: 'center', lineSpacing: 50 },
      titleFont: { size: 52, color: '#ffff00', bold: true },
      subtitleFont: { size: 26, color: '#ffffff', bold: true },
      background: { color: '#000000', image: null, imageFit: 'cover', overlay: null, gradient: null }
    }
  },
  {
    id: 'modern-church',
    name: 'Igreja moderna',
    swatch: ['#0b1f3a', '#38bdf8'],
    theme: {
      font: { family: 'Calibri', size: 38, color: '#f0f9ff', bold: false, align: 'center', lineSpacing: 44 },
      titleFont: { size: 48, color: '#ffffff', bold: true },
      subtitleFont: { size: 24, color: '#38bdf8', bold: true },
      background: {
        color: '#0b1f3a', image: null, imageFit: 'cover', overlay: null,
        gradient: { color: '#000000', opacity: 0.5, direction: 'vertical' }
      }
    }
  },
  {
    id: 'youth',
    name: 'Jovens',
    swatch: ['#1e1b4b', '#a855f7'],
    theme: {
      font: { family: 'Trebuchet MS', size: 40, color: '#ffffff', bold: true, align: 'center', lineSpacing: 46 },
      titleFont: { size: 50, color: '#f0abfc', bold: true },
      subtitleFont: { size: 24, color: '#a855f7', bold: true },
      background: {
        color: '#1e1b4b', image: null, imageFit: 'cover', overlay: null,
        gradient: { color: '#4c1d95', opacity: 0.6, direction: 'diagonal' }
      }
    }
  },
  {
    id: 'traditional',
    name: 'Tradicional',
    swatch: ['#fdf6e3', '#7c2d12'],
    theme: {
      font: { family: 'Georgia', size: 36, color: '#3b2410', bold: false, align: 'center', lineSpacing: 44 },
      titleFont: { size: 44, color: '#7c2d12', bold: true },
      subtitleFont: { size: 22, color: '#92400e', bold: true },
      background: { color: '#fdf6e3', image: null, imageFit: 'cover', overlay: null, gradient: null }
    }
  },
  {
    id: 'transparent',
    name: 'Transmissão (chroma)',
    swatch: ['#00b140', '#ffffff'],
    theme: {
      font: { family: 'Arial', size: 42, color: '#ffffff', bold: true, align: 'center', lineSpacing: 48 },
      titleFont: { size: 50, color: '#ffffff', bold: true },
      subtitleFont: { size: 26, color: '#ffffff', bold: true },
      // Verde chroma key para sobrepor em transmissão
      background: { color: '#00b140', image: null, imageFit: 'cover', overlay: null, gradient: null }
    }
  }
];

/**
 * Aplica um preset ao tema, preservando logos e layouts.
 */
export function applyPreset(theme, preset) {
  if (!preset) return;
  theme.font = { ...theme.font, ...preset.theme.font };
  theme.titleFont = { ...theme.titleFont, ...preset.theme.titleFont };
  theme.subtitleFont = { ...theme.subtitleFont, ...preset.theme.subtitleFont };
  // Preserva a imagem de fundo já enviada pelo usuário
  const currentImage = theme.background?.image || null;
  const currentFit = theme.background?.imageFit || 'cover';
  theme.background = {
    ...preset.theme.background,
    image: currentImage,
    imageFit: currentFit
  };
}
