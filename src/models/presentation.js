/**
 * Modelo de dados da apresentação.
 *
 * Uma apresentação é composta por blocos (blocks).
 * Cada bloco pode ser: cover, song, notice, verse, blank.
 * Cada bloco gera um ou mais slides no output final.
 */

let _idCounter = 1;
function uid() {
  return `block-${Date.now()}-${_idCounter++}`;
}

// Canvas de referência (preview e cálculo de posições)
export const CANVAS_W = 960;
export const CANVAS_H = 540;

// === Posições padrão de texto por tipo de slide ===
// Cada elemento de texto tem { x, y, w, h } em px no canvas 960x540.
export function createDefaultLayouts() {
  return {
    cover: {
      title: { x: 48, y: 160, w: 864, h: 130 },
      subtitle: { x: 48, y: 300, w: 864, h: 70 }
    },
    songCover: {
      title: { x: 48, y: 160, w: 864, h: 130 },
      subtitle: { x: 48, y: 300, w: 864, h: 70 }
    },
    lyrics: {
      text: { x: 48, y: 110, w: 864, h: 320 }
    },
    verse: {
      text: { x: 80, y: 110, w: 800, h: 270 },
      reference: { x: 48, y: 390, w: 864, h: 60 }
    },
    notice: {
      title: { x: 48, y: 90, w: 864, h: 100 },
      content: { x: 80, y: 220, w: 800, h: 240 }
    },
    blank: {
      content: { x: 48, y: 160, w: 864, h: 220 }
    }
  };
}

/**
 * Retorna a posição de um elemento de texto, com fallback para o padrão.
 */
export function getLayout(theme, slideType, element) {
  const defaults = createDefaultLayouts();
  const fallback = defaults[slideType]?.[element] || { x: 48, y: 200, w: 864, h: 140 };
  const custom = theme?.layouts?.[slideType]?.[element];
  return custom ? { ...fallback, ...custom } : fallback;
}

// === Estilo de uma fase (cada tipo é autossuficiente) ===
export function createTypeStyle() {
  return {
    background: {
      color: '#1a1a2e',
      image: null,
      imageFit: 'cover',
      overlay: null,
      gradient: null
    },
    logos: [],
    font: {
      family: 'Arial',
      size: 36,
      color: '#ffffff',
      bold: false,
      align: 'center',
      lineSpacing: 42
    },
    titleFont: { size: 44, color: '#ffffff', bold: true },
    subtitleFont: { size: 24, color: '#10b981', bold: true }
  };
}

// === Tema = estilos por fase + posições de texto ===
export function createDefaultTheme() {
  return {
    styles: {
      cover: createTypeStyle(),
      song: createTypeStyle(),
      notice: createTypeStyle(),
      verse: createTypeStyle(),
      blank: createTypeStyle()
    },
    layouts: createDefaultLayouts()
  };
}

/**
 * Mapeia um tipo de slide para a chave de estilo.
 * songCover e lyrics compartilham o estilo de "song".
 */
export function bgTypeForSlide(slideType) {
  if (slideType === 'songCover' || slideType === 'lyrics') return 'song';
  return slideType; // cover, notice, verse, blank
}

/**
 * Mapeia um tipo de BLOCO para a chave de estilo.
 */
export function bgTypeForBlock(blockType) {
  return blockType; // cover, song, notice, verse, blank
}

// === Block factories ===

export function createCoverBlock(overrides = {}) {
  return {
    id: uid(),
    type: 'cover',
    title: overrides.title || 'Culto de Domingo',
    subtitle: overrides.subtitle || '',
    date: overrides.date || '',
    church: overrides.church || '',
    image: overrides.image || null,
    themeOverrides: overrides.themeOverrides || null
  };
}

export function createSongBlock(overrides = {}) {
  return {
    id: uid(),
    type: 'song',
    title: overrides.title || 'Nova Música',
    author: overrides.author || '',
    lyrics: overrides.lyrics || '',
    linesPerSlide: overrides.linesPerSlide || 2,
    splitMode: overrides.splitMode || 'auto', // 'auto' | 'stanza' | 'manual'
    showSubcover: overrides.showSubcover !== undefined ? overrides.showSubcover : true,
    customSlides: overrides.customSlides || null, // array de trechos editados manualmente (sobrepõe o split automático)
    themeOverrides: overrides.themeOverrides || null,
    sections: [] // parsed sections (verse, chorus, etc.)
  };
}

export function createNoticeBlock(overrides = {}) {
  return {
    id: uid(),
    type: 'notice',
    title: overrides.title || 'Aviso',
    content: overrides.content || '',
    themeOverrides: overrides.themeOverrides || null
  };
}

export function createVerseBlock(overrides = {}) {
  return {
    id: uid(),
    type: 'verse',
    reference: overrides.reference || 'João 3:16',
    text: overrides.text || '',
    themeOverrides: overrides.themeOverrides || null
  };
}

export function createBlankBlock(overrides = {}) {
  return {
    id: uid(),
    type: 'blank',
    content: overrides.content || '',
    themeOverrides: overrides.themeOverrides || null
  };
}

// === Presentation factory ===

export function createPresentation(overrides = {}) {
  return {
    title: overrides.title || 'Nova Apresentação',
    theme: overrides.theme || createDefaultTheme(),
    blocks: overrides.blocks || [createCoverBlock()]
  };
}

// === Lyrics splitter ===

export function splitLyrics(text, linesPerSlide = 2, mode = 'auto') {
  if (!text || !text.trim()) return [];

  const normalized = text.replace(/\r\n/g, '\n').replace(/\r/g, '\n');

  if (mode === 'manual') {
    // Split by ---slide--- or ---
    return normalized.split(/\n?---(?:slide)?---?\n?/)
      .filter(s => s.trim())
      .map(s => s.trim());
  }

  // 'stanza' or 'auto' — divide por estrofes
  const stanzas = normalized.split(/\n\s*\n/).filter(s => s.trim());
  const chunks = [];

  for (const stanza of stanzas) {
    // Remove labels like [Verso 1], [Refrão], etc.
    const lines = stanza.split('\n')
      .filter(l => l.trim() && !l.trim().match(/^\[.*\]$/));

    if (mode === 'stanza' || lines.length <= linesPerSlide) {
      if (lines.length > 0) {
        chunks.push(lines.join('\n'));
      }
    } else {
      // Auto: break into sub-chunks
      for (let i = 0; i < lines.length; i += linesPerSlide) {
        const chunk = lines.slice(i, i + linesPerSlide).join('\n');
        if (chunk.trim()) chunks.push(chunk);
      }
    }
  }

  return chunks;
}

// === Generate flat slides from presentation ===

export function generateSlides(presentation) {
  const { theme, blocks } = presentation;
  const slides = [];

  for (const block of blocks) {
    const bgType = bgTypeForBlock(block.type);
    const style = theme.styles?.[bgType] || createTypeStyle();
    // Cada slide carrega o estilo completo da sua fase + as posições de texto
    const blockTheme = { ...style, layouts: theme.layouts };

    switch (block.type) {
      case 'cover':
        slides.push({
          type: 'cover',
          blockId: block.id,
          bgType,
          title: block.title,
          subtitle: block.subtitle || block.date || '',
          theme: blockTheme
        });
        break;

      case 'song': {
        // Subcapa
        if (block.showSubcover) {
          slides.push({
            type: 'songCover',
            blockId: block.id,
          bgType,
            title: block.title,
            author: block.author,
            theme: blockTheme
          });
        }
        // Trechos: usa divisão customizada se existir, senão divide automaticamente
        const chunks = (block.customSlides && block.customSlides.length)
          ? block.customSlides
          : splitLyrics(block.lyrics, block.linesPerSlide, block.splitMode);
        chunks.forEach((chunk, i) => {
          slides.push({
            type: 'lyrics',
            blockId: block.id,
          bgType,
            text: chunk,
            index: i,
            total: chunks.length,
            theme: blockTheme
          });
        });
        break;
      }

      case 'notice':
        slides.push({
          type: 'notice',
          blockId: block.id,
          bgType,
          title: block.title,
          content: block.content,
          theme: blockTheme
        });
        break;

      case 'verse':
        slides.push({
          type: 'verse',
          blockId: block.id,
          bgType,
          reference: block.reference,
          text: block.text,
          theme: blockTheme
        });
        break;

      case 'blank':
        slides.push({
          type: 'blank',
          blockId: block.id,
          bgType,
          content: block.content,
          theme: blockTheme
        });
        break;
    }
  }

  return slides;
}
