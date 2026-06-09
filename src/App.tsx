import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type MouseEvent as ReactMouseEvent,
} from 'react'
import {
  addEdge,
  applyEdgeChanges,
  applyNodeChanges,
  Background,
  Controls,
  MiniMap,
  ReactFlow,
  ReactFlowProvider,
  SelectionMode,
  useReactFlow,
  type Connection,
  type Edge,
  type EdgeChange,
  type NodeChange,
  type NodeMouseHandler,
} from '@xyflow/react'
import {
  Download,
  FileJson,
  FolderOpen,
  GitBranch,
  Plus,
  Save,
  Trash2,
  Workflow,
} from 'lucide-react'
import { nanoid } from 'nanoid'
import { createMap, getMap, listMaps, saveMap } from './api'
import { MindEdge } from './components/MindEdge'
import { MindNode } from './components/MindNode'
import {
  colorForIndex,
  fromFlowState,
  hasMissingPositions,
  layoutMindMap,
  toFlowEdges,
  toFlowNodes,
} from './layout'
import type {
  FlowMindEdge,
  FlowMindNode,
  MapSummary,
  MindMapFile,
  MindNodeColor,
} from './types'
import './App.css'

const nodeTypes = {
  mindNode: MindNode,
}

const edgeTypes = {
  mind: MindEdge,
}

const palette: MindNodeColor[] = ['purple', 'green', 'blue', 'red', 'teal', 'amber', 'slate']

type MenuState = {
  x: number
  y: number
  nodeId?: string
  flowPosition?: { x: number; y: number }
}

function createDefaultMap(): MindMapFile {
  const id = `map-${nanoid(8)}`
  return {
    version: 1,
    id,
    title: 'Nuevo mapa mental',
    updatedAt: new Date().toISOString(),
    nodes: [
      {
        id: 'root',
        title: 'Idea central',
        color: 'purple',
        width: 360,
        position: { x: 0, y: 0 },
      },
    ],
    edges: [],
    viewport: { x: 260, y: 220, zoom: 1 },
  }
}

function createFlowEdge(
  connection: Connection | { source: string; target: string; sourceHandle?: string | null; targetHandle?: string | null },
): FlowMindEdge {
  return {
    id: `edge-${nanoid(8)}`,
    source: connection.source ?? '',
    target: connection.target ?? '',
    sourceHandle: connection.sourceHandle ?? 'source-right',
    targetHandle: connection.targetHandle ?? 'target-left',
    type: 'mind',
    style: {
      stroke: 'rgba(124, 124, 128, 0.38)',
      strokeWidth: 2.2,
    },
  }
}

function isPersistentChange(changes: Array<NodeChange | EdgeChange>) {
  return changes.some((change) => change.type !== 'select' && change.type !== 'dimensions')
}

function normalizeImportedMap(value: unknown): MindMapFile {
  const candidate = value as Partial<MindMapFile>
  if (!candidate || !Array.isArray(candidate.nodes) || !Array.isArray(candidate.edges)) {
    throw new Error('El JSON no tiene nodes y edges validos.')
  }

  const id = candidate.id || `map-${nanoid(8)}`
  return {
    version: 1,
    id,
    title: candidate.title || 'Mapa importado',
    updatedAt: new Date().toISOString(),
    viewport: candidate.viewport,
    nodes: candidate.nodes.map((node, index) => ({
      id: node.id || `node-${nanoid(8)}`,
      title: node.title || `Nodo ${index + 1}`,
      notes: node.notes,
      color: node.color ?? colorForIndex(index),
      position: node.position,
      width: node.width,
      collapsed: node.collapsed,
    })),
    edges: candidate.edges.map((edge) => ({
      id: edge.id || `edge-${nanoid(8)}`,
      source: edge.source,
      target: edge.target,
      label: edge.label,
    })),
  }
}

function MindMapEditor() {
  const [maps, setMaps] = useState<MapSummary[]>([])
  const [currentMap, setCurrentMap] = useState<MindMapFile | null>(null)
  const [nodes, setNodes] = useState<FlowMindNode[]>([])
  const [edges, setEdges] = useState<FlowMindEdge[]>([])
  const [mapTitle, setMapTitle] = useState('MentalMap')
  const [mapsOpen, setMapsOpen] = useState(false)
  const [menu, setMenu] = useState<MenuState | null>(null)
  const [dirty, setDirty] = useState(false)
  const [status, setStatus] = useState('Listo')
  const [loading, setLoading] = useState(true)
  const fileInputRef = useRef<HTMLInputElement>(null)
  const { fitView, getViewport, screenToFlowPosition, setViewport } =
    useReactFlow<FlowMindNode, FlowMindEdge>()

  const selectedNode = menu?.nodeId
    ? nodes.find((node) => node.id === menu.nodeId)
    : undefined

  const refreshMaps = useCallback(async () => {
    const nextMaps = await listMaps()
    setMaps(nextMaps)
    return nextMaps
  }, [])

  const updateNodeTitle = useCallback((id: string, title: string) => {
    setNodes((currentNodes) =>
      currentNodes.map((node) =>
        node.id === id ? { ...node, data: { ...node.data, title } } : node,
      ),
    )
    setDirty(true)
  }, [])

  const loadMap = useCallback(
    async (id: string) => {
      setLoading(true)
      setStatus('Cargando mapa')
      const sourceMap = await getMap(id)
      const readyMap = hasMissingPositions(sourceMap) ? layoutMindMap(sourceMap) : sourceMap

      setCurrentMap(readyMap)
      setMapTitle(readyMap.title)
      setNodes(toFlowNodes(readyMap, updateNodeTitle))
      setEdges(toFlowEdges(readyMap.edges))
      setDirty(false)
      setMapsOpen(false)
      setMenu(null)
      setStatus('Listo')
      setLoading(false)

      window.setTimeout(() => {
        if (readyMap.viewport) {
          setViewport(readyMap.viewport, { duration: 180 })
        } else {
          fitView({ padding: 0.25, duration: 220 })
        }
      }, 80)
    },
    [fitView, setViewport, updateNodeTitle],
  )

  useEffect(() => {
    let mounted = true

    async function boot() {
      try {
        const availableMaps = await refreshMaps()
        if (!mounted) return

        if (availableMaps.length > 0) {
          await loadMap(availableMaps[0].id)
          return
        }

        const created = await createMap(createDefaultMap())
        await refreshMaps()
        if (mounted) {
          await loadMap(created.id)
        }
      } catch (error) {
        setLoading(false)
        setStatus(error instanceof Error ? error.message : 'No se pudo cargar')
      }
    }

    boot()
    return () => {
      mounted = false
    }
  }, [loadMap, refreshMaps])

  const addNodeAt = useCallback(
    (position: { x: number; y: number }, parentId?: string) => {
      const parent = parentId ? nodes.find((node) => node.id === parentId) : undefined
      const id = `node-${nanoid(8)}`
      const color = parent?.data.color ?? colorForIndex(nodes.length)
      const nextNode: FlowMindNode = {
        id,
        type: 'mindNode',
        position,
        data: {
          title: parent ? 'Nueva rama' : 'Nuevo nodo',
          color,
          width: parent ? parent.data.width : 340,
          onTitleChange: updateNodeTitle,
        },
      }

      setNodes((currentNodes) => [...currentNodes, nextNode])
      if (parentId) {
        setEdges((currentEdges) => [
          ...currentEdges,
          createFlowEdge({ source: parentId, target: id }),
        ])
      }
      setDirty(true)
      setMenu(null)
    },
    [nodes, updateNodeTitle],
  )

  const createChild = useCallback(
    (nodeId: string) => {
      const parent = nodes.find((node) => node.id === nodeId)
      if (!parent) return

      const siblingCount = edges.filter((edge) => edge.source === nodeId).length
      addNodeAt(
        {
          x: parent.position.x + (parent.data.width ?? 340) + 160,
          y: parent.position.y + siblingCount * 78,
        },
        nodeId,
      )
    },
    [addNodeAt, edges, nodes],
  )

  const duplicateNode = useCallback(
    (nodeId: string) => {
      const source = nodes.find((node) => node.id === nodeId)
      if (!source) return

      const id = `node-${nanoid(8)}`
      const nextNode: FlowMindNode = {
        ...source,
        id,
        selected: false,
        position: {
          x: source.position.x + 36,
          y: source.position.y + 72,
        },
        data: {
          ...source.data,
          title: `${source.data.title} copia`,
          onTitleChange: updateNodeTitle,
        },
      }

      setNodes((currentNodes) => [...currentNodes, nextNode])
      setDirty(true)
      setMenu(null)
    },
    [nodes, updateNodeTitle],
  )

  const removeNode = useCallback((nodeId: string) => {
    setNodes((currentNodes) => currentNodes.filter((node) => node.id !== nodeId))
    setEdges((currentEdges) =>
      currentEdges.filter((edge) => edge.source !== nodeId && edge.target !== nodeId),
    )
    setDirty(true)
    setMenu(null)
  }, [])

  const updateNodeColor = useCallback((nodeId: string, color: MindNodeColor) => {
    setNodes((currentNodes) =>
      currentNodes.map((node) =>
        node.id === nodeId ? { ...node, data: { ...node.data, color } } : node,
      ),
    )
    setDirty(true)
    setMenu(null)
  }, [])

  const organizeMap = useCallback(() => {
    if (!currentMap) return

    const sourceMap = fromFlowState(
      { ...currentMap, title: mapTitle },
      nodes,
      edges,
      getViewport(),
    )
    const organized = layoutMindMap(sourceMap)
    setCurrentMap(organized)
    setNodes(toFlowNodes(organized, updateNodeTitle))
    setEdges(toFlowEdges(organized.edges))
    setDirty(true)
    setStatus('Mapa organizado')
    window.setTimeout(() => fitView({ padding: 0.22, duration: 260 }), 80)
  }, [currentMap, edges, fitView, getViewport, mapTitle, nodes, updateNodeTitle])

  const persistMap = useCallback(async () => {
    if (!currentMap) return

    setStatus('Guardando')
    const nextMap = fromFlowState(
      { ...currentMap, title: mapTitle || 'Mapa sin titulo' },
      nodes,
      edges,
      getViewport(),
    )
    const saved = await saveMap(nextMap.id, nextMap)
    setCurrentMap(saved)
    setMapTitle(saved.title)
    setDirty(false)
    setStatus('Guardado')
    await refreshMaps()
  }, [currentMap, edges, getViewport, mapTitle, nodes, refreshMaps])

  const createBlank = useCallback(async () => {
    const created = await createMap(createDefaultMap())
    await refreshMaps()
    await loadMap(created.id)
  }, [loadMap, refreshMaps])

  const handleImport = useCallback(
    async (file: File) => {
      setStatus('Importando JSON')
      const text = await file.text()
      const parsed = JSON.parse(text)
      const normalized = normalizeImportedMap(parsed)
      const readyMap = hasMissingPositions(normalized) ? layoutMindMap(normalized) : normalized
      const created = await createMap(readyMap)
      await refreshMaps()
      await loadMap(created.id)
    },
    [loadMap, refreshMaps],
  )

  const onNodesChange = useCallback(
    (changes: NodeChange<FlowMindNode>[]) => {
      setNodes((currentNodes) => applyNodeChanges(changes, currentNodes) as FlowMindNode[])
      if (isPersistentChange(changes)) setDirty(true)
    },
    [],
  )

  const onEdgesChange = useCallback(
    (changes: EdgeChange<Edge>[]) => {
      setEdges((currentEdges) => applyEdgeChanges(changes, currentEdges) as FlowMindEdge[])
      if (isPersistentChange(changes)) setDirty(true)
    },
    [],
  )

  const onConnect = useCallback((connection: Connection) => {
    if (!connection.source || !connection.target) return

    setEdges((currentEdges) =>
      addEdge(createFlowEdge(connection), currentEdges) as FlowMindEdge[],
    )
    setDirty(true)
  }, [])

  const onPaneDoubleClick = useCallback(
    (event: MouseEvent | ReactMouseEvent<Element>) => {
      const position = screenToFlowPosition({ x: event.clientX, y: event.clientY })
      addNodeAt(position)
    },
    [addNodeAt, screenToFlowPosition],
  )

  const onNodeContextMenu: NodeMouseHandler<FlowMindNode> = useCallback(
    (event, node) => {
      event.preventDefault()
      setMenu({ x: event.clientX, y: event.clientY, nodeId: node.id })
    },
    [],
  )

  const onPaneContextMenu = useCallback(
    (event: MouseEvent | ReactMouseEvent<Element>) => {
      event.preventDefault()
      setMenu({
        x: event.clientX,
        y: event.clientY,
        flowPosition: screenToFlowPosition({ x: event.clientX, y: event.clientY }),
      })
    },
    [screenToFlowPosition],
  )

  const minimapColor = useCallback((node: FlowMindNode) => {
    const colors: Record<MindNodeColor, string> = {
      purple: '#6b3fa0',
      green: '#256f52',
      blue: '#386b9c',
      red: '#87424a',
      teal: '#2a7c77',
      amber: '#806238',
      slate: '#454951',
    }
    return colors[node.data.color]
  }, [])

  return (
    <main className="app-shell" onClick={() => setMenu(null)}>
      <header className="topbar">
        <div className="brand">
          <GitBranch size={20} />
          <input
            value={mapTitle}
            onChange={(event) => {
              setMapTitle(event.target.value)
              setDirty(true)
            }}
            aria-label="Titulo del mapa"
          />
        </div>

        <div className="toolbar" onClick={(event) => event.stopPropagation()}>
          <button type="button" onClick={persistMap} disabled={!currentMap}>
            <Save size={18} />
            <span>Guardar</span>
          </button>
          <button type="button" onClick={organizeMap} disabled={!currentMap}>
            <Workflow size={18} />
            <span>Organizar</span>
          </button>
          <button type="button" onClick={() => setMapsOpen((open) => !open)}>
            <FolderOpen size={18} />
            <span>Mapas</span>
          </button>
          <button type="button" onClick={() => fileInputRef.current?.click()}>
            <FileJson size={18} />
            <span>Importar JSON</span>
          </button>
          <button type="button" className="icon-button" onClick={createBlank} aria-label="Nuevo mapa">
            <Plus size={18} />
          </button>
          <span className={`save-state ${dirty ? 'is-dirty' : ''}`}>
            {dirty ? 'Sin guardar' : status}
          </span>
        </div>
      </header>

      <input
        ref={fileInputRef}
        className="hidden-input"
        type="file"
        accept="application/json,.json,.mindmap.json"
        onChange={(event) => {
          const file = event.target.files?.[0]
          if (file) {
            handleImport(file).catch((error) =>
              setStatus(error instanceof Error ? error.message : 'Importacion fallida'),
            )
          }
          event.currentTarget.value = ''
        }}
      />

      {mapsOpen ? (
        <aside className="map-panel" onClick={(event) => event.stopPropagation()}>
          <div className="map-panel__header">
            <strong>Mapas</strong>
            <button type="button" onClick={createBlank}>
              <Plus size={16} />
              <span>Nuevo</span>
            </button>
          </div>
          <div className="map-list">
            {maps.map((map) => (
              <button
                key={map.id}
                type="button"
                className={map.id === currentMap?.id ? 'is-active' : ''}
                onClick={() => loadMap(map.id)}
              >
                <span>{map.title}</span>
                <small>
                  {map.nodeCount} nodos · {new Date(map.updatedAt).toLocaleDateString()}
                </small>
              </button>
            ))}
          </div>
        </aside>
      ) : null}

      <section className="canvas-wrap">
        {loading ? <div className="loading">Cargando MentalMap</div> : null}
        <ReactFlow
          nodes={nodes}
          edges={edges}
          nodeTypes={nodeTypes}
          edgeTypes={edgeTypes}
          onNodesChange={onNodesChange}
          onEdgesChange={onEdgesChange}
          onConnect={onConnect}
          onDoubleClick={onPaneDoubleClick}
          onNodeContextMenu={onNodeContextMenu}
          onPaneContextMenu={onPaneContextMenu}
          onPaneClick={() => setMenu(null)}
          fitView
          minZoom={0.08}
          maxZoom={2.2}
          zoomOnScroll
          panOnDrag={[1]}
          panOnScroll={false}
          selectionOnDrag
          selectionMode={SelectionMode.Partial}
          deleteKeyCode={['Delete', 'Backspace']}
          connectionRadius={28}
          snapToGrid
          snapGrid={[12, 12]}
          defaultEdgeOptions={{
            type: 'mind',
            style: { stroke: 'rgba(124, 124, 128, 0.38)', strokeWidth: 2.2 },
          }}
          proOptions={{ hideAttribution: true }}
        >
          <Background color="#252525" gap={36} size={1} />
          <Controls position="bottom-right" showInteractive={false} />
          <MiniMap
            position="bottom-right"
            nodeColor={minimapColor}
            nodeStrokeWidth={0}
            pannable
            zoomable
            bgColor="#111314"
            maskColor="rgba(0, 0, 0, 0.46)"
          />
        </ReactFlow>
      </section>

      {menu ? (
        <div
          className="context-menu"
          style={{ left: menu.x, top: menu.y }}
          onClick={(event) => event.stopPropagation()}
        >
          {selectedNode ? (
            <>
              <button type="button" onClick={() => createChild(selectedNode.id)}>
                <Plus size={15} />
                <span>Crear hijo</span>
              </button>
              <button type="button" onClick={() => duplicateNode(selectedNode.id)}>
                <Download size={15} />
                <span>Duplicar</span>
              </button>
              <div className="color-row">
                {palette.map((color) => (
                  <button
                    key={color}
                    type="button"
                    className={`swatch swatch--${color}`}
                    aria-label={`Color ${color}`}
                    onClick={() => updateNodeColor(selectedNode.id, color)}
                  />
                ))}
              </div>
              <button type="button" className="danger" onClick={() => removeNode(selectedNode.id)}>
                <Trash2 size={15} />
                <span>Borrar</span>
              </button>
            </>
          ) : (
            <button type="button" onClick={() => menu.flowPosition && addNodeAt(menu.flowPosition)}>
              <Plus size={15} />
              <span>Nuevo nodo aqui</span>
            </button>
          )}
        </div>
      ) : null}
    </main>
  )
}

export default function App() {
  return (
    <ReactFlowProvider>
      <MindMapEditor />
    </ReactFlowProvider>
  )
}
