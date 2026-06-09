import type { Edge } from '@xyflow/react'
import dagre from '@dagrejs/dagre'
import type {
  FlowMindEdge,
  FlowMindNode,
  MindMapEdge,
  MindMapFile,
  MindNodeColor,
} from './types'

const DEFAULT_WIDTH = 340
const NODE_HEIGHT = 54

const branchColors: MindNodeColor[] = [
  'purple',
  'green',
  'blue',
  'red',
  'teal',
  'amber',
]

export function colorForIndex(index: number): MindNodeColor {
  return branchColors[index % branchColors.length]
}

export function hasMissingPositions(map: MindMapFile): boolean {
  return map.nodes.some((node) => !node.position)
}

export function layoutMindMap(map: MindMapFile): MindMapFile {
  const graph = new dagre.graphlib.Graph()
  graph.setDefaultEdgeLabel(() => ({}))
  graph.setGraph({
    rankdir: 'LR',
    nodesep: 46,
    ranksep: 118,
    marginx: 80,
    marginy: 80,
  })

  map.nodes.forEach((node) => {
    graph.setNode(node.id, {
      width: node.width ?? DEFAULT_WIDTH,
      height: NODE_HEIGHT,
    })
  })

  map.edges.forEach((edge) => graph.setEdge(edge.source, edge.target))
  dagre.layout(graph)

  const parentByChild = new Map<string, string>()
  map.edges.forEach((edge) => parentByChild.set(edge.target, edge.source))

  const nodeDepth = (nodeId: string): number => {
    let depth = 0
    let current = parentByChild.get(nodeId)
    while (current) {
      depth += 1
      current = parentByChild.get(current)
    }
    return depth
  }

  return {
    ...map,
    nodes: map.nodes.map((node) => {
      const position = graph.node(node.id)
      const width = node.width ?? DEFAULT_WIDTH
      return {
        ...node,
        width,
        color: node.color ?? colorForIndex(nodeDepth(node.id)),
        position: position
          ? {
              x: Math.round(position.x - width / 2),
              y: Math.round(position.y - NODE_HEIGHT / 2),
            }
          : node.position,
      }
    }),
  }
}

export function toFlowNodes(
  map: MindMapFile,
  onTitleChange: (id: string, title: string) => void,
): FlowMindNode[] {
  return map.nodes.map((node, index) => ({
    id: node.id,
    type: 'mindNode',
    position: node.position ?? {
      x: index * 80,
      y: index * 80,
    },
    data: {
      title: node.title,
      notes: node.notes,
      color: node.color ?? colorForIndex(index),
      width: node.width ?? DEFAULT_WIDTH,
      collapsed: node.collapsed,
      onTitleChange,
    },
  }))
}

export function toFlowEdges(edges: MindMapEdge[]): FlowMindEdge[] {
  return edges.map((edge) => ({
    id: edge.id,
    source: edge.source,
    target: edge.target,
    label: edge.label,
    sourceHandle: 'source-right',
    targetHandle: 'target-left',
    type: 'mind',
    data: {
      label: edge.label,
    },
    style: {
      stroke: 'rgba(124, 124, 128, 0.38)',
      strokeWidth: 2.2,
    },
  }))
}

export function fromFlowState(
  baseMap: MindMapFile,
  nodes: FlowMindNode[],
  edges: Edge[],
  viewport = baseMap.viewport,
): MindMapFile {
  return {
    ...baseMap,
    updatedAt: new Date().toISOString(),
    viewport,
    nodes: nodes.map((node) => ({
      id: node.id,
      title: String(node.data.title || 'Nuevo nodo'),
      notes: node.data.notes,
      color: node.data.color,
      width: node.data.width,
      collapsed: node.data.collapsed,
      position: {
        x: Math.round(node.position.x),
        y: Math.round(node.position.y),
      },
    })),
    edges: edges.map((edge) => {
      const label =
        typeof edge.label === 'string'
          ? edge.label
          : typeof edge.data?.label === 'string'
            ? edge.data.label
            : undefined

      return {
        id: edge.id,
        source: edge.source,
        target: edge.target,
        label,
      }
    }),
  }
}
