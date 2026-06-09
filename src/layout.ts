import type { Edge } from '@xyflow/react'
import type {
  FlowMindEdge,
  FlowMindNode,
  MindMapEdge,
  MindMapFile,
  MindMapNode,
  MindNodeColor,
} from './types'

const DEFAULT_WIDTH = 340
const NODE_HEIGHT = 54
const HORIZONTAL_GAP = 128
const SIBLING_GAP = 28
const MAIN_BRANCH_GAP = 72

type BranchSide = 'left' | 'right'

type NodeGeometry = {
  position?: { x: number; y: number }
  width?: number
}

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
  if (map.nodes.length === 0) return map

  const nodesById = new Map(map.nodes.map((node) => [node.id, node]))
  const rootId = nodesById.has('root') ? 'root' : map.nodes[0].id
  const childrenByParent = new Map<string, string[]>()

  map.edges.forEach((edge) => {
    if (!nodesById.has(edge.source) || !nodesById.has(edge.target)) return

    const children = childrenByParent.get(edge.source) ?? []
    children.push(edge.target)
    childrenByParent.set(edge.source, children)
  })

  const spanByNode = new Map<string, number>()
  const computeSpan = (nodeId: string, path = new Set<string>()): number => {
    const cachedSpan = spanByNode.get(nodeId)
    if (cachedSpan !== undefined) return cachedSpan
    if (path.has(nodeId)) return NODE_HEIGHT

    const nextPath = new Set(path)
    nextPath.add(nodeId)
    const children = (childrenByParent.get(nodeId) ?? []).filter(
      (childId) => !nextPath.has(childId),
    )
    const childSpans = children.map((childId) => computeSpan(childId, nextPath))
    const childrenSpan =
      childSpans.reduce((total, span) => total + span, 0) +
      Math.max(0, childSpans.length - 1) * SIBLING_GAP
    const span = Math.max(NODE_HEIGHT, childrenSpan)

    spanByNode.set(nodeId, span)
    return span
  }

  const rootChildren = childrenByParent.get(rootId) ?? []
  const rightBranches: string[] = []
  const leftBranches: string[] = []
  const branchColorByNode = new Map<string, MindNodeColor>()
  let rightSpan = 0
  let leftSpan = 0

  const addBranch = (side: BranchSide, childId: string, span: number) => {
    const branches = side === 'right' ? rightBranches : leftBranches
    branches.push(childId)

    if (side === 'right') {
      rightSpan += (rightBranches.length > 1 ? MAIN_BRANCH_GAP : 0) + span
    } else {
      leftSpan += (leftBranches.length > 1 ? MAIN_BRANCH_GAP : 0) + span
    }
  }

  rootChildren.forEach((childId, index) => {
    const childSpan = computeSpan(childId)
    const side: BranchSide = index === 0 || rightSpan <= leftSpan ? 'right' : 'left'
    addBranch(side, childId, childSpan)
  })

  const positioned = new Map<string, { x: number; y: number }>()
  const depthByNode = new Map<string, number>()
  const visited = new Set<string>()
  const root = nodesById.get(rootId)
  const rootWidth = root?.width ?? DEFAULT_WIDTH

  positioned.set(rootId, {
    x: -rootWidth / 2,
    y: -NODE_HEIGHT / 2,
  })
  depthByNode.set(rootId, 0)
  visited.add(rootId)

  const positionSubtree = (
    nodeId: string,
    side: BranchSide,
    centerY: number,
    parentId: string,
    depth: number,
    branchColor: MindNodeColor,
    path = new Set<string>(),
  ) => {
    if (path.has(nodeId)) return

    const node = nodesById.get(nodeId)
    const parent = nodesById.get(parentId)
    const parentPosition = positioned.get(parentId)
    if (!node || !parent || !parentPosition) return

    const width = node.width ?? DEFAULT_WIDTH
    const parentWidth = parent.width ?? DEFAULT_WIDTH
    const x =
      side === 'right'
        ? parentPosition.x + parentWidth + HORIZONTAL_GAP
        : parentPosition.x - width - HORIZONTAL_GAP

    positioned.set(nodeId, {
      x,
      y: centerY - NODE_HEIGHT / 2,
    })
    depthByNode.set(nodeId, depth)
    branchColorByNode.set(nodeId, branchColor)
    visited.add(nodeId)

    const nextPath = new Set(path)
    nextPath.add(nodeId)
    const children = (childrenByParent.get(nodeId) ?? []).filter(
      (childId) => !nextPath.has(childId),
    )
    const totalChildrenSpan =
      children.reduce((total, childId) => total + computeSpan(childId), 0) +
      Math.max(0, children.length - 1) * SIBLING_GAP
    let cursorY = centerY - totalChildrenSpan / 2

    children.forEach((childId) => {
      const childSpan = computeSpan(childId)
      positionSubtree(
        childId,
        side,
        cursorY + childSpan / 2,
        nodeId,
        depth + 1,
        branchColor,
        nextPath,
      )
      cursorY += childSpan + SIBLING_GAP
    })
  }

  const positionBranches = (branches: string[], side: BranchSide) => {
    const totalSpan =
      branches.reduce((total, childId) => total + computeSpan(childId), 0) +
      Math.max(0, branches.length - 1) * MAIN_BRANCH_GAP
    let cursorY = -totalSpan / 2

    branches.forEach((childId) => {
      const branchIndex = rootChildren.indexOf(childId)
      const branch = nodesById.get(childId)
      const branchSpan = computeSpan(childId)
      const branchColor = branch?.color ?? colorForIndex(branchIndex + 1)

      positionSubtree(
        childId,
        side,
        cursorY + branchSpan / 2,
        rootId,
        1,
        branchColor,
        new Set([rootId]),
      )
      cursorY += branchSpan + MAIN_BRANCH_GAP
    })
  }

  positionBranches(rightBranches, 'right')
  positionBranches(leftBranches, 'left')

  const looseNodes = map.nodes.filter((node) => !visited.has(node.id))
  let looseY = Math.max(rightSpan, leftSpan) / 2 + MAIN_BRANCH_GAP
  looseNodes.forEach((node, index) => {
    positioned.set(node.id, {
      x: rootWidth / 2 + HORIZONTAL_GAP,
      y: looseY,
    })
    depthByNode.set(node.id, 1)
    branchColorByNode.set(node.id, node.color ?? colorForIndex(index + rootChildren.length + 1))
    looseY += NODE_HEIGHT + SIBLING_GAP
  })

  return {
    ...map,
    nodes: map.nodes.map((node) => {
      const position = positioned.get(node.id)
      const width = node.width ?? DEFAULT_WIDTH
      return {
        ...node,
        width,
        color:
          node.id === rootId
            ? (node.color ?? 'purple')
            : (node.color ?? branchColorByNode.get(node.id) ?? colorForIndex(depthByNode.get(node.id) ?? 0)),
        position: position
          ? {
              x: Math.round(position.x),
              y: Math.round(position.y),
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

export function edgeHandlesForNodeGeometry(
  source?: NodeGeometry,
  target?: NodeGeometry,
): { sourceHandle: string; targetHandle: string } {
  if (!source?.position || !target?.position) {
    return { sourceHandle: 'source-right', targetHandle: 'target-left' }
  }

  const sourceCenterX = source.position.x + (source.width ?? DEFAULT_WIDTH) / 2
  const targetCenterX = target.position.x + (target.width ?? DEFAULT_WIDTH) / 2

  return targetCenterX < sourceCenterX
    ? { sourceHandle: 'source-left', targetHandle: 'target-right' }
    : { sourceHandle: 'source-right', targetHandle: 'target-left' }
}

export function toFlowEdges(
  edges: MindMapEdge[],
  nodes: MindMapNode[] = [],
): FlowMindEdge[] {
  const nodesById = new Map(nodes.map((node) => [node.id, node]))

  return edges.map((edge) => ({
    id: edge.id,
    source: edge.source,
    target: edge.target,
    label: edge.label,
    ...edgeHandlesForNodeGeometry(nodesById.get(edge.source), nodesById.get(edge.target)),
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
