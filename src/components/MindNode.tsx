import { memo, useEffect, useRef, useState } from 'react'
import { Handle, Position, type NodeProps } from '@xyflow/react'
import { MessageCircle } from 'lucide-react'
import type { FlowMindNode } from '../types'

function MindNodeComponent({ id, data, selected }: NodeProps<FlowMindNode>) {
  const [editing, setEditing] = useState(false)
  const [value, setValue] = useState(data.title)
  const inputRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    if (editing) {
      inputRef.current?.focus()
      inputRef.current?.select()
    }
  }, [editing])

  const commit = () => {
    const nextTitle = value.trim() || 'Nuevo nodo'
    data.onTitleChange(id, nextTitle)
    setEditing(false)
  }

  return (
    <div
      className={`mind-node mind-node--${data.color} ${selected ? 'is-selected' : ''}`}
      style={{ width: data.width }}
      onDoubleClick={(event) => {
        event.stopPropagation()
        setValue(data.title)
        setEditing(true)
      }}
    >
      <Handle id="target-left" type="target" position={Position.Left} className="mind-handle" />
      <Handle id="source-left" type="source" position={Position.Left} className="mind-handle" />
      <Handle id="source-right" type="source" position={Position.Right} className="mind-handle" />
      <Handle id="target-right" type="target" position={Position.Right} className="mind-handle" />
      <Handle
        id="target-top"
        type="target"
        position={Position.Top}
        className="mind-handle mind-handle--top"
      />
      <Handle
        id="source-bottom"
        type="source"
        position={Position.Bottom}
        className="mind-handle mind-handle--bottom"
      />

      {editing ? (
        <input
          ref={inputRef}
          className="mind-node__input nodrag nopan nowheel"
          value={value}
          onChange={(event) => setValue(event.target.value)}
          onBlur={commit}
          onKeyDown={(event) => {
            if (event.key === 'Enter') commit()
            if (event.key === 'Escape') {
              setValue(data.title)
              setEditing(false)
            }
          }}
        />
      ) : (
        <div className="mind-node__content">
          <span>{data.title}</span>
          {data.notes ? <MessageCircle size={16} strokeWidth={2.4} /> : null}
        </div>
      )}
    </div>
  )
}

export const MindNode = memo(MindNodeComponent)
