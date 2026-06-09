import type { Edge, Node, Viewport } from '@xyflow/react'

export type MindNodeColor =
  | 'purple'
  | 'green'
  | 'blue'
  | 'red'
  | 'teal'
  | 'amber'
  | 'slate'

export type MindMapNode = {
  id: string
  title: string
  notes?: string
  color?: MindNodeColor
  position?: {
    x: number
    y: number
  }
  width?: number
  collapsed?: boolean
}

export type MindMapEdge = {
  id: string
  source: string
  target: string
  label?: string
}

export type MindMapFile = {
  version: 1
  id: string
  title: string
  updatedAt: string
  viewport?: Viewport
  nodes: MindMapNode[]
  edges: MindMapEdge[]
}

export type MapSummary = {
  id: string
  title: string
  updatedAt: string
  nodeCount: number
  edgeCount: number
}

export type MindNodeData = {
  title: string
  notes?: string
  color: MindNodeColor
  width: number
  collapsed?: boolean
  onTitleChange: (id: string, title: string) => void
}

export type FlowMindNode = Node<MindNodeData, 'mindNode'>
export type FlowMindEdge = Edge<{ label?: string }>
