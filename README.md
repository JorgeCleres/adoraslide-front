# AdoraSlide - Frontend

Interface web para criar apresentações com letras de música.

## Stack

- Vue 3
- Vite
- Konva.js / vue-konva (canvas interativo)
- Axios

## Setup

```bash
npm install
```

## Rodar (desenvolvimento)

```bash
npx vite
```

Acesse `http://localhost:5173`. O proxy do Vite redireciona `/api` e `/uploads` para o backend local (porta 4000).

## Build (produção)

```bash
npm run build
```

Os arquivos ficam em `dist/`.

## Variáveis de ambiente

| Variável | Descrição |
|----------|-----------|
| `VITE_API_URL` | URL do backend em produção (ex: `https://adoraslide-api.up.railway.app`) |

Em desenvolvimento, deixe vazio (o proxy do Vite cuida).

## Deploy (Render - Static Site)

1. New Static Site → conecte o repo
2. Build command: `npm ci && npm run build`
3. Publish directory: `dist`
4. Variável: `VITE_API_URL=https://url-do-backend`
5. Rewrite rule: `/* → /index.html` (SPA)

## Deploy (Render - Docker)

Também pode usar o Dockerfile incluído (nginx):
```bash
docker build --build-arg VITE_API_URL=https://url-do-backend -t adoraslide-front .
docker run -p 80:80 adoraslide-front
```

## Funcionalidades

- Múltiplas músicas, capas, avisos e versículos
- Editor visual de divisão de letras
- Fundo, logos e tipografia por fase
- Upload de imagens com overlay e degradê
- Logos e textos arrastáveis no preview
- 7 templates rápidos
- Exportação PPTX
- Auto-save local (localStorage)
- Tema claro/escuro
- Responsivo (mobile/desktop)

## Estrutura

```
src/
├── App.vue                    # Layout principal
├── api.js                     # Axios configurado
├── main.js                    # Entry point
├── models/
│   ├── presentation.js        # Modelo de dados
│   └── presets.js             # Templates rápidos
├── utils/
│   └── backgroundComposer.js # Composição de fundo para export
├── components/
│   ├── StructurePanel.vue     # Lista de blocos
│   ├── SlidePreview.vue       # Preview Konva
│   ├── PropertiesPanel.vue    # Editor do bloco
│   ├── PhaseAppearance.vue    # Aparência por fase
│   ├── BackgroundEditor.vue   # Editor de fundo
│   ├── LogosEditor.vue        # Editor de logos
│   └── LyricsEditor.vue       # Editor visual de divisão
└── styles/
    └── main.css               # CSS vars (light/dark)
```
