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

## Main Commands

```powershell
npm run typecheck
npm run build
```

## Current Examples

- `maps/pulycort-ai-first.mindmap.json`: first working business map.
- `maps/stress-test-120.mindmap.json`: 121-node render stress test.
