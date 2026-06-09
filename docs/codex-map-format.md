# MentalMap JSON format for Codex

Codex can create or edit files in `maps/*.mindmap.json`. The app reads these files through the local API and can auto-organize nodes that do not include positions.

## Minimal file

```json
{
  "version": 1,
  "id": "pulycort-ai-first",
  "title": "Pulycort AI First",
  "updatedAt": "2026-06-09T00:00:00.000Z",
  "nodes": [
    {
      "id": "root",
      "title": "Pulycort AI First",
      "color": "purple",
      "width": 380
    },
    {
      "id": "captacion",
      "title": "Captacion comercial con IA",
      "color": "green"
    }
  ],
  "edges": [
    {
      "id": "root-captacion",
      "source": "root",
      "target": "captacion"
    }
  ]
}
```

## Fields

- `version`: always `1`.
- `id`: file-safe id. The saved file is `{id}.mindmap.json`.
- `title`: map title shown in the top bar.
- `updatedAt`: ISO timestamp. The server refreshes it on save.
- `viewport`: optional React Flow viewport, for example `{ "x": 120, "y": 80, "zoom": 0.7 }`.
- `nodes`: required array.
- `edges`: required array.

## Node fields

- `id`: unique inside the map.
- `title`: visible node text.
- `notes`: optional longer note. A note icon appears on the node.
- `color`: optional, one of `purple`, `green`, `blue`, `red`, `teal`, `amber`, `slate`.
- `position`: optional `{ "x": number, "y": number }`. Omit it when Codex wants the app to organize automatically.
- `width`: optional node width in pixels. Good defaults are `300` to `420`.
- `collapsed`: reserved for future branch folding.

## Edge fields

- `id`: unique inside the map.
- `source`: source node id.
- `target`: target node id.
- `label`: optional edge label.

## Codex generation rules

- Prefer stable, readable ids like `root`, `ventas`, `ventas-crm`.
- Keep one central root and branch outward.
- Every non-root node must have an incoming edge.
- Never generate placeholder titles like `Nodo 1`, `Nodo 2`, or `Tema 3`.
- Omit `position` for generated maps unless exact placement matters.
- Use colors by branch, not randomly per node.
- Keep node titles short. Put extra detail in `notes`.

For a copy/paste prompt that works with external generators, see:

```text
docs/mental-map-generation-prompt.md
```
