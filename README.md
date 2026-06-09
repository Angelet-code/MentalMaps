# MentalMap

Local mind-map editor for manual work and Codex-generated maps.

## Run

```powershell
npm install
npm run dev
```

The app runs at:

```text
http://127.0.0.1:5173
```

The local map API runs at:

```text
http://127.0.0.1:4317
```

## Maps

Map files live in:

```text
maps/*.mindmap.json
```

Codex can create new maps by writing JSON files there. See:

```text
docs/codex-map-format.md
```

For external generators, copy the prompt from:

```text
docs/mental-map-generation-prompt.md
```

The app includes an AI-first company template inspired by Nate Gentile's internal
company map workflow. Use `Plantilla IA` from the toolbar or open:

```text
maps/empresa-ai-first-nate.mindmap.json
```

Click any node to edit its title and notes in the context panel. Use search to
highlight matching nodes without losing the full map structure.

## Main Commands

```powershell
npm run typecheck
npm run build
```

## Current Examples

- `maps/empresa-ai-first-nate.mindmap.json`: AI-first company/RAG template.
- `maps/pulycort-ai-first.mindmap.json`: first working business map.
- `maps/stress-test-120.mindmap.json`: 121-node render stress test.
