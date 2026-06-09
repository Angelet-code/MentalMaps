# MentalMap Generation Rules

When the user asks for a mental map, create or update a JSON file in
`maps/*.mindmap.json` using the format documented in `docs/codex-map-format.md`.

Required behavior:

- Use `version: 1`.
- Use one central root node with `id: "root"`.
- Give every node a meaningful `title`; never use generic labels like
  `Nodo 1`, `Node 2`, or `Tema 3`.
- Use stable, readable lowercase ids such as `ventas`, `ventas-crm`,
  `produccion-corte`.
- Every non-root node must be connected through an edge.
- The `edges` array must not be empty unless the map has only one node.
- Omit `position` for generated maps so the app can auto-layout the hierarchy.
- Use branch colors consistently: one color per main area and its children.
- Keep visible node titles short; put explanation, assumptions, sources, risks,
  or next actions in `notes`.
- Save generated maps as `maps/{id}.mindmap.json`.

Mental-map quality rules:

- Build the map as a radial hierarchy: central idea, main branches, then
  secondary branches that expand their parent.
- Avoid false mental maps: do not create disconnected bubbles, paragraph boxes,
  or a linear outline disguised as a map.
- Prefer one keyword or short phrase per visible node. If a concept needs a
  sentence, put it in `notes`.
- Use 4 to 8 main branches when the source material allows it, so the map is
  scannable and balanced.
- Plan branch grouping before generating nodes; merge duplicate ideas and keep
  each child clearly related to its parent.
- Use colors and optional notes to support memory and meaning, not decoration.
- Before generating a map from source material, distill the key ideas first;
  do not transfer raw paragraphs directly into nodes.
- Treat the root as a memorable central image or concept: short, concrete, and
  evocative. Main branches should be the ordered basic ideas of the topic.
- Prefer clear parent-child associations. Use edge labels only when they add a
  useful relationship that is not obvious from the node titles.
- Favor concrete, memorable words over abstract labels when accuracy allows.

Good mental-map shape:

```json
{
  "version": 1,
  "id": "empresa-ai-first",
  "title": "Empresa AI First",
  "updatedAt": "2026-06-09T00:00:00.000Z",
  "nodes": [
    { "id": "root", "title": "Empresa AI First", "color": "purple", "width": 380 },
    { "id": "ventas", "title": "Ventas", "color": "green" },
    { "id": "ventas-crm", "title": "CRM y oportunidades", "color": "green" }
  ],
  "edges": [
    { "id": "root-ventas", "source": "root", "target": "ventas" },
    { "id": "ventas-crm", "source": "ventas", "target": "ventas-crm" }
  ]
}
```
