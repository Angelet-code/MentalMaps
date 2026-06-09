import express from 'express'
import { mkdir, readFile, readdir, writeFile } from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { nanoid } from 'nanoid'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const projectRoot = path.resolve(__dirname, '..')
const mapsDir = path.join(projectRoot, 'maps')
const port = Number(process.env.MENTALMAP_API_PORT || 4317)

const app = express()
app.use(express.json({ limit: '8mb' }))

function cleanId(id) {
  return String(id || '')
    .trim()
    .replace(/[^a-zA-Z0-9_-]/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 80)
}

function mapPath(id) {
  const safeId = cleanId(id)
  if (!safeId) {
    throw new Error('Invalid map id')
  }
  return path.join(mapsDir, `${safeId}.mindmap.json`)
}

function ensureMap(input, forcedId) {
  if (!input || typeof input !== 'object') {
    throw new Error('Map payload must be an object')
  }
  if (!Array.isArray(input.nodes) || !Array.isArray(input.edges)) {
    throw new Error('Map payload must include nodes and edges arrays')
  }

  const id = cleanId(forcedId || input.id || `map-${nanoid(8)}`)
  return {
    version: 1,
    ...input,
    id,
    title: String(input.title || 'Mapa sin titulo'),
    updatedAt: new Date().toISOString(),
    nodes: input.nodes.map((node, index) => ({
      id: cleanId(node.id || `node-${nanoid(8)}`),
      title: String(node.title || `Nodo ${index + 1}`),
      notes: node.notes ? String(node.notes) : undefined,
      color: node.color,
      position: node.position,
      width: node.width,
      collapsed: Boolean(node.collapsed),
    })),
    edges: input.edges
      .filter((edge) => edge.source && edge.target)
      .map((edge) => ({
        id: cleanId(edge.id || `edge-${nanoid(8)}`),
        source: cleanId(edge.source),
        target: cleanId(edge.target),
        label: edge.label ? String(edge.label) : undefined,
      })),
  }
}

async function readMapFile(fileName) {
  const content = await readFile(path.join(mapsDir, fileName), 'utf8')
  return JSON.parse(content)
}

app.get('/api/maps', async (_request, response) => {
  await mkdir(mapsDir, { recursive: true })
  const files = (await readdir(mapsDir)).filter((file) => file.endsWith('.mindmap.json'))
  const maps = await Promise.all(
    files.map(async (file) => {
      const map = await readMapFile(file)
      return {
        id: map.id,
        title: map.title,
        updatedAt: map.updatedAt,
        nodeCount: map.nodes?.length ?? 0,
        edgeCount: map.edges?.length ?? 0,
      }
    }),
  )

  response.json(
    maps.sort((left, right) => String(right.updatedAt).localeCompare(String(left.updatedAt))),
  )
})

app.get('/api/maps/:id', async (request, response) => {
  try {
    const content = await readFile(mapPath(request.params.id), 'utf8')
    response.type('application/json').send(content)
  } catch (error) {
    response.status(404).send(error instanceof Error ? error.message : 'Map not found')
  }
})

app.post('/api/maps', async (request, response) => {
  try {
    await mkdir(mapsDir, { recursive: true })
    const map = ensureMap(request.body)
    await writeFile(mapPath(map.id), `${JSON.stringify(map, null, 2)}\n`, 'utf8')
    response.status(201).json(map)
  } catch (error) {
    response.status(400).send(error instanceof Error ? error.message : 'Invalid map')
  }
})

app.put('/api/maps/:id', async (request, response) => {
  try {
    await mkdir(mapsDir, { recursive: true })
    const map = ensureMap(request.body, request.params.id)
    await writeFile(mapPath(map.id), `${JSON.stringify(map, null, 2)}\n`, 'utf8')
    response.json(map)
  } catch (error) {
    response.status(400).send(error instanceof Error ? error.message : 'Invalid map')
  }
})

app.listen(port, '127.0.0.1', () => {
  console.log(`MentalMap API listening on http://127.0.0.1:${port}`)
})
