import { BaseEdge, type EdgeProps } from '@xyflow/react'
import type { FlowMindEdge } from '../types'

function createMindBranchPath(sourceX: number, sourceY: number, targetX: number, targetY: number) {
  const distanceX = targetX - sourceX
  const distanceY = targetY - sourceY
  const direction = distanceX >= 0 ? 1 : -1
  const horizontalDistance = Math.abs(distanceX)
  const verticalDistance = Math.abs(distanceY)
  const handle = Math.max(96, Math.min(300, horizontalDistance * 0.58))
  const lift = Math.min(42, verticalDistance * 0.16)
  const sourceControlX = sourceX + direction * handle
  const targetControlX = targetX - direction * Math.max(72, handle * 0.72)
  const sourceControlY = sourceY + (distanceY === 0 ? 0 : Math.sign(distanceY) * lift)
  const targetControlY = targetY - (distanceY === 0 ? 0 : Math.sign(distanceY) * lift * 0.25)

  return `M ${sourceX},${sourceY} C ${sourceControlX},${sourceControlY} ${targetControlX},${targetControlY} ${targetX},${targetY}`
}

export function MindEdge({
  sourceX,
  sourceY,
  targetX,
  targetY,
  markerEnd,
  markerStart,
  selected,
  style,
}: EdgeProps<FlowMindEdge>) {
  const path = createMindBranchPath(sourceX, sourceY, targetX, targetY)
  const edgeStyle = {
    ...style,
    stroke: selected ? 'rgba(185, 185, 190, 0.76)' : style?.stroke,
    strokeWidth: selected ? 2.8 : style?.strokeWidth,
  }

  return (
    <BaseEdge
      path={path}
      className={`mind-edge${selected ? ' mind-edge--selected' : ''}`}
      interactionWidth={20}
      markerEnd={markerEnd}
      markerStart={markerStart}
      style={edgeStyle}
    />
  )
}
