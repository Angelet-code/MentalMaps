import {
  useCallback,
  useEffect,
  useMemo,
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
  Info,
  Plus,
  Save,
  Search,
  Sparkles,
  Trash2,
  Workflow,
  X,
} from 'lucide-react'
import { nanoid } from 'nanoid'
import { createMap, getMap, listMaps, saveMap } from './api'
import { MindEdge } from './components/MindEdge'
import { MindNode } from './components/MindNode'
import {
  colorForIndex,
  edgeHandlesForNodeGeometry,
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

type CtrlPanState = {
  startClientX: number
  startClientY: number
  startViewport: {
    x: number
    y: number
    zoom: number
  }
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

function createCompanyAiMap(): MindMapFile {
  const id = `empresa-ai-${nanoid(8)}`
  return {
    version: 1,
    id,
    title: 'Mapa de empresa AI First',
    updatedAt: new Date().toISOString(),
    nodes: [
      {
        id: 'root',
        title: 'Empresa AI First',
        notes:
          'Mapa vivo para entender la empresa como sistema: conocimiento, procesos, asistentes, automatizaciones, metricas y decisiones.',
        color: 'purple',
        width: 380,
      },
      {
        id: 'conocimiento',
        title: 'Base de conocimiento',
        notes:
          'Documentos, procedimientos, conversaciones, CRM, ERP, tickets, presupuestos, manuales y criterio experto.',
        color: 'green',
      },
      { id: 'conocimiento-documentos', title: 'Documentos internos', color: 'green' },
      { id: 'conocimiento-crm', title: 'CRM, clientes y oportunidades', color: 'green' },
      { id: 'conocimiento-operaciones', title: 'Procesos y SOPs', color: 'green' },
      { id: 'conocimiento-producto', title: 'Producto, servicios y precios', color: 'green' },
      {
        id: 'rag',
        title: 'RAG empresarial',
        notes:
          'Capa para preguntar a la empresa con contexto, trazabilidad y fuentes antes de tomar decisiones.',
        color: 'blue',
      },
      { id: 'rag-ingesta', title: 'Ingesta y limpieza', color: 'blue' },
      { id: 'rag-vectores', title: 'Busqueda semantica', color: 'blue' },
      { id: 'rag-citas', title: 'Respuestas con fuentes', color: 'blue' },
      { id: 'rag-permisos', title: 'Permisos por rol', color: 'blue' },
      {
        id: 'asistentes',
        title: 'Asistentes internos',
        notes:
          'Chatbots y copilotos por departamento para hacer accesible el conocimiento disperso.',
        color: 'teal',
      },
      { id: 'asistentes-ventas', title: 'Copiloto comercial', color: 'teal' },
      { id: 'asistentes-soporte', title: 'Soporte y FAQs', color: 'teal' },
      { id: 'asistentes-direccion', title: 'Direccion y reporting', color: 'teal' },
      { id: 'asistentes-operaciones', title: 'Operaciones y calidad', color: 'teal' },
      {
        id: 'automatizaciones',
        title: 'Automatizaciones',
        notes:
          'Flujos repetibles donde la IA prepara, clasifica, resume o propone y una persona valida cuando hay riesgo.',
        color: 'amber',
      },
      { id: 'automatizaciones-email', title: 'Email y respuestas', color: 'amber' },
      { id: 'automatizaciones-extraccion', title: 'Extraccion de datos', color: 'amber' },
      { id: 'automatizaciones-presupuestos', title: 'Presupuestos asistidos', color: 'amber' },
      { id: 'automatizaciones-reuniones', title: 'Resumen de reuniones', color: 'amber' },
      {
        id: 'procesos',
        title: 'Procesos clave',
        notes:
          'Donde se crea valor y conviene medir antes/despues: captacion, venta, entrega, soporte y administracion.',
        color: 'red',
      },
      { id: 'procesos-lead', title: 'Lead -> oportunidad', color: 'red' },
      { id: 'procesos-pedido', title: 'Pedido -> produccion', color: 'red' },
      { id: 'procesos-incidencia', title: 'Incidencia -> aprendizaje', color: 'red' },
      { id: 'procesos-finanzas', title: 'Facturacion y margen', color: 'red' },
      {
        id: 'gobierno',
        title: 'Gobierno y seguridad',
        notes:
          'Reglas para usar IA sin perder control: datos sensibles, permisos, evaluaciones, versionado y revision humana.',
        color: 'slate',
      },
      { id: 'gobierno-datos', title: 'Datos sensibles', color: 'slate' },
      { id: 'gobierno-evals', title: 'Evaluaciones y calidad', color: 'slate' },
      { id: 'gobierno-human', title: 'Human-in-the-loop', color: 'slate' },
      { id: 'gobierno-costes', title: 'Costes y modelos', color: 'slate' },
      {
        id: 'roadmap',
        title: 'Roadmap',
        notes:
          'Orden de implantacion: quick wins, pilotos por area, integraciones y medicion por impacto real.',
        color: 'purple',
      },
      { id: 'roadmap-quickwins', title: 'Quick wins 2 semanas', color: 'purple' },
      { id: 'roadmap-pilotos', title: 'Pilotos por area', color: 'purple' },
      { id: 'roadmap-integraciones', title: 'Integraciones ERP/CRM', color: 'purple' },
      { id: 'roadmap-metricas', title: 'KPIs de impacto', color: 'purple' },
    ],
    edges: [
      { id: 'root-conocimiento', source: 'root', target: 'conocimiento' },
      { id: 'conocimiento-documentos', source: 'conocimiento', target: 'conocimiento-documentos' },
      { id: 'conocimiento-crm', source: 'conocimiento', target: 'conocimiento-crm' },
      { id: 'conocimiento-operaciones', source: 'conocimiento', target: 'conocimiento-operaciones' },
      { id: 'conocimiento-producto', source: 'conocimiento', target: 'conocimiento-producto' },
      { id: 'root-rag', source: 'root', target: 'rag' },
      { id: 'rag-ingesta', source: 'rag', target: 'rag-ingesta' },
      { id: 'rag-vectores', source: 'rag', target: 'rag-vectores' },
      { id: 'rag-citas', source: 'rag', target: 'rag-citas' },
      { id: 'rag-permisos', source: 'rag', target: 'rag-permisos' },
      { id: 'root-asistentes', source: 'root', target: 'asistentes' },
      { id: 'asistentes-ventas', source: 'asistentes', target: 'asistentes-ventas' },
      { id: 'asistentes-soporte', source: 'asistentes', target: 'asistentes-soporte' },
      { id: 'asistentes-direccion', source: 'asistentes', target: 'asistentes-direccion' },
      { id: 'asistentes-operaciones', source: 'asistentes', target: 'asistentes-operaciones' },
      { id: 'root-automatizaciones', source: 'root', target: 'automatizaciones' },
      { id: 'automatizaciones-email', source: 'automatizaciones', target: 'automatizaciones-email' },
      { id: 'automatizaciones-extraccion', source: 'automatizaciones', target: 'automatizaciones-extraccion' },
      { id: 'automatizaciones-presupuestos', source: 'automatizaciones', target: 'automatizaciones-presupuestos' },
      { id: 'automatizaciones-reuniones', source: 'automatizaciones', target: 'automatizaciones-reuniones' },
      { id: 'root-procesos', source: 'root', target: 'procesos' },
      { id: 'procesos-lead', source: 'procesos', target: 'procesos-lead' },
      { id: 'procesos-pedido', source: 'procesos', target: 'procesos-pedido' },
      { id: 'procesos-incidencia', source: 'procesos', target: 'procesos-incidencia' },
      { id: 'procesos-finanzas', source: 'procesos', target: 'procesos-finanzas' },
      { id: 'root-gobierno', source: 'root', target: 'gobierno' },
      { id: 'gobierno-datos', source: 'gobierno', target: 'gobierno-datos' },
      { id: 'gobierno-evals', source: 'gobierno', target: 'gobierno-evals' },
      { id: 'gobierno-human', source: 'gobierno', target: 'gobierno-human' },
      { id: 'gobierno-costes', source: 'gobierno', target: 'gobierno-costes' },
      { id: 'root-roadmap', source: 'root', target: 'roadmap' },
      { id: 'roadmap-quickwins', source: 'roadmap', target: 'roadmap-quickwins' },
      { id: 'roadmap-pilotos', source: 'roadmap', target: 'roadmap-pilotos' },
      { id: 'roadmap-integraciones', source: 'roadmap', target: 'roadmap-integraciones' },
      { id: 'roadmap-metricas', source: 'roadmap', target: 'roadmap-metricas' },
    ],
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

function flowNodeGeometry(node?: FlowMindNode) {
  if (!node) return undefined

  return {
    position: node.position,
    width: node.data.width,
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
  const [activeNodeId, setActiveNodeId] = useState<string | null>(null)
  const [searchQuery, setSearchQuery] = useState('')
  const [dirty, setDirty] = useState(false)
  const [status, setStatus] = useState('Listo')
  const [loading, setLoading] = useState(true)
  const [isCtrlPanning, setIsCtrlPanning] = useState(false)
  const fileInputRef = useRef<HTMLInputElement>(null)
  const ctrlPanRef = useRef<CtrlPanState | null>(null)
  const ctrlPanCleanupRef = useRef<(() => void) | null>(null)
  const { fitView, getViewport, screenToFlowPosition, setViewport } =
    useReactFlow<FlowMindNode, FlowMindEdge>()

  const selectedNode = menu?.nodeId
    ? nodes.find((node) => node.id === menu.nodeId)
    : undefined
  const activeNode = activeNodeId ? nodes.find((node) => node.id === activeNodeId) : undefined
  const normalizedSearch = searchQuery.trim().toLocaleLowerCase()
  const visibleNodes = useMemo(
    () =>
      nodes.map((node) => {
        const haystack = `${node.data.title} ${node.data.notes ?? ''}`.toLocaleLowerCase()
        const isDimmed = normalizedSearch.length > 0 && !haystack.includes(normalizedSearch)
        return {
          ...node,
          style: {
            ...node.style,
            opacity: isDimmed ? 0.18 : 1,
          },
        }
      }),
    [nodes, normalizedSearch],
  )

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

  const updateNodeNotes = useCallback((id: string, notes: string) => {
    setNodes((currentNodes) =>
      currentNodes.map((node) =>
        node.id === id
          ? { ...node, data: { ...node.data, notes: notes.trim() || undefined } }
          : node,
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
      setEdges(toFlowEdges(readyMap.edges, readyMap.nodes))
      setDirty(false)
      setMapsOpen(false)
      setMenu(null)
      setActiveNodeId(null)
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

  useEffect(() => {
    return () => {
      ctrlPanCleanupRef.current?.()
    }
  }, [])

  const onCanvasMouseDownCapture = useCallback(
    (event: ReactMouseEvent<Element>) => {
      if (!event.ctrlKey || event.button !== 0) return

      const target = event.target
      if (!(target instanceof Element)) return
      if (
        target.closest(
          '.react-flow__node, .react-flow__edge, .react-flow__handle, .react-flow__controls, .react-flow__minimap',
        )
      ) {
        return
      }

      event.preventDefault()
      event.stopPropagation()

      ctrlPanCleanupRef.current?.()
      ctrlPanRef.current = {
        startClientX: event.clientX,
        startClientY: event.clientY,
        startViewport: getViewport(),
      }
      setIsCtrlPanning(true)

      const handleMouseMove = (moveEvent: MouseEvent) => {
        const drag = ctrlPanRef.current
        if (!drag) return

        moveEvent.preventDefault()
        setViewport({
          x: drag.startViewport.x + moveEvent.clientX - drag.startClientX,
          y: drag.startViewport.y + moveEvent.clientY - drag.startClientY,
          zoom: drag.startViewport.zoom,
        })
      }

      const stopCtrlPan = () => {
        ctrlPanRef.current = null
        setIsCtrlPanning(false)
        window.removeEventListener('mousemove', handleMouseMove)
        window.removeEventListener('mouseup', stopCtrlPan)
        window.removeEventListener('blur', stopCtrlPan)
        ctrlPanCleanupRef.current = null
      }

      window.addEventListener('mousemove', handleMouseMove, { passive: false })
      window.addEventListener('mouseup', stopCtrlPan)
      window.addEventListener('blur', stopCtrlPan)
      ctrlPanCleanupRef.current = stopCtrlPan
    },
    [getViewport, setViewport],
  )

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
      setActiveNodeId(id)
      if (parentId) {
        setEdges((currentEdges) => [
          ...currentEdges,
          createFlowEdge({
            source: parentId,
            target: id,
            ...edgeHandlesForNodeGeometry(flowNodeGeometry(parent), flowNodeGeometry(nextNode)),
          }),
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

      const root = nodes.find((node) => node.id === 'root')
      const parentWidth = parent.data.width ?? 340
      const childWidth = parent.data.width ?? 340
      const parentCenterX = parent.position.x + parentWidth / 2
      const rootCenterX = root
        ? root.position.x + (root.data.width ?? 340) / 2
        : parentCenterX
      const siblingCount = edges.filter((edge) => edge.source === nodeId).length
      const direction =
        parent.id === 'root'
          ? siblingCount % 2 === 0
            ? 1
            : -1
          : parentCenterX < rootCenterX
            ? -1
            : 1

      addNodeAt(
        {
          x:
            direction > 0
              ? parent.position.x + parentWidth + 160
              : parent.position.x - childWidth - 160,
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
      setActiveNodeId(id)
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
    setActiveNodeId((current) => (current === nodeId ? null : current))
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
    setEdges(toFlowEdges(organized.edges, organized.nodes))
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

  const createCompanyTemplate = useCallback(async () => {
    const created = await createMap(createCompanyAiMap())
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
          <button type="button" onClick={createCompanyTemplate}>
            <Sparkles size={18} />
            <span>Plantilla IA</span>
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

      <div className="search-box" onClick={(event) => event.stopPropagation()}>
        <Search size={17} />
        <input
          value={searchQuery}
          onChange={(event) => setSearchQuery(event.target.value)}
          placeholder="Buscar en el mapa"
          aria-label="Buscar en el mapa"
        />
        {searchQuery ? (
          <button type="button" onClick={() => setSearchQuery('')} aria-label="Limpiar busqueda">
            <X size={15} />
          </button>
        ) : null}
      </div>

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
          className={isCtrlPanning ? 'is-ctrl-panning' : undefined}
          nodes={visibleNodes}
          edges={edges}
          nodeTypes={nodeTypes}
          edgeTypes={edgeTypes}
          onMouseDownCapture={onCanvasMouseDownCapture}
          onNodesChange={onNodesChange}
          onEdgesChange={onEdgesChange}
          onConnect={onConnect}
          onDoubleClick={onPaneDoubleClick}
          onNodeContextMenu={onNodeContextMenu}
          onPaneContextMenu={onPaneContextMenu}
          onNodeClick={(_, node) => setActiveNodeId(node.id)}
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

      {activeNode ? (
        <aside className="detail-panel" onClick={(event) => event.stopPropagation()}>
          <div className="detail-panel__header">
            <div>
              <span>Contexto del nodo</span>
              <strong>{activeNode.data.title}</strong>
            </div>
            <button type="button" onClick={() => setActiveNodeId(null)} aria-label="Cerrar panel">
              <X size={17} />
            </button>
          </div>

          <label className="field">
            <span>Titulo</span>
            <input
              value={activeNode.data.title}
              onChange={(event) => updateNodeTitle(activeNode.id, event.target.value)}
            />
          </label>

          <label className="field">
            <span>Notas</span>
            <textarea
              value={activeNode.data.notes ?? ''}
              onChange={(event) => updateNodeNotes(activeNode.id, event.target.value)}
              placeholder="Contexto, fuentes, decisiones, riesgos o siguiente accion..."
            />
          </label>

          <div className="detail-actions">
            <button type="button" onClick={() => createChild(activeNode.id)}>
              <Plus size={16} />
              <span>Rama</span>
            </button>
            <button type="button" onClick={organizeMap}>
              <Workflow size={16} />
              <span>Ordenar</span>
            </button>
          </div>

          <div className="panel-hint">
            <Info size={15} />
            <span>El mapa se guarda como JSON local y puede enriquecerse desde Codex.</span>
          </div>
        </aside>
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
