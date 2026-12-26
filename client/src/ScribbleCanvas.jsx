import { useCallback, useEffect, useRef, useState } from 'react'
import socket from './socket'
import './ScribbleCanvas.css'

const COLORS = [
  '#fff4eb',
  '#d18b91',
  '#b85e70',
  '#e6b9ae',
  '#c58d72',
  '#a7b98c',
  '#d9b46b'
]

function ScribbleCanvas({
  roomCode,
  enabled,
  canDraw,
  isHost,
  initialStrokes = []
}) {
  const canvasRef = useRef(null)
  const activeStrokeRef = useRef(null)

  const [strokes, setStrokes] = useState(initialStrokes)
  const [drawingMode, setDrawingMode] = useState(false)
  const [tool, setTool] = useState('pen')
  const [color, setColor] = useState('#fff4eb')
  const [brushSize, setBrushSize] = useState(4)

  useEffect(() => {
    setStrokes(initialStrokes || [])
    activeStrokeRef.current = null
    setDrawingMode(false)
  }, [roomCode, initialStrokes])

  const renderCanvas = useCallback(() => {
    const canvas = canvasRef.current
    if (!canvas) return

    const rect = canvas.getBoundingClientRect()
    if (!rect.width || !rect.height) return

    const dpr = window.devicePixelRatio || 1

    canvas.width = Math.round(rect.width * dpr)
    canvas.height = Math.round(rect.height * dpr)

    const ctx = canvas.getContext('2d')
    if (!ctx) return

    ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    ctx.clearRect(0, 0, rect.width, rect.height)

    strokes.forEach(stroke => {
      if (!stroke.points?.length) return

      ctx.save()
      ctx.lineCap = 'round'
      ctx.lineJoin = 'round'
      ctx.lineWidth = stroke.width || 4
      ctx.strokeStyle = stroke.color || '#fff4eb'
      ctx.globalCompositeOperation =
        stroke.tool === 'eraser' ? 'destination-out' : 'source-over'

      const first = stroke.points[0]

      ctx.beginPath()
      ctx.moveTo(first.x * rect.width, first.y * rect.height)

      if (stroke.points.length === 1) {
        ctx.lineTo(
          first.x * rect.width + 0.1,
          first.y * rect.height + 0.1
        )
      } else {
        stroke.points.slice(1).forEach(point => {
          ctx.lineTo(point.x * rect.width, point.y * rect.height)
        })
      }

      ctx.stroke()
      ctx.restore()
    })
  }, [strokes])

  useEffect(() => {
    renderCanvas()

    const canvas = canvasRef.current
    if (!canvas) return

    const observer = new ResizeObserver(renderCanvas)
    observer.observe(canvas)

    return () => observer.disconnect()
  }, [renderCanvas])

  useEffect(() => {
    const handleStrokeStarted = stroke => {
      setStrokes(previous => {
        if (previous.some(item => item.id === stroke.id)) return previous
        return [...previous, stroke]
      })
    }

    const handlePointAdded = ({ strokeId, point }) => {
      setStrokes(previous =>
        previous.map(stroke =>
          stroke.id === strokeId
            ? { ...stroke, points: [...stroke.points, point] }
            : stroke
        )
      )
    }

    const handleStrokeRemoved = ({ strokeId }) => {
      setStrokes(previous =>
        previous.filter(stroke => stroke.id !== strokeId)
      )
    }

    const handleBoardCleared = () => {
      setStrokes([])
      activeStrokeRef.current = null
    }

    socket.on('scribble-stroke-started', handleStrokeStarted)
    socket.on('scribble-point-added', handlePointAdded)
    socket.on('scribble-stroke-removed', handleStrokeRemoved)
    socket.on('scribble-board-cleared', handleBoardCleared)

    return () => {
      socket.off('scribble-stroke-started', handleStrokeStarted)
      socket.off('scribble-point-added', handlePointAdded)
      socket.off('scribble-stroke-removed', handleStrokeRemoved)
      socket.off('scribble-board-cleared', handleBoardCleared)
    }
  }, [])

  useEffect(() => {
    if (!enabled || !canDraw) {
      activeStrokeRef.current = null
      setDrawingMode(false)
    }
  }, [enabled, canDraw])

  const getPoint = event => {
    const rect = canvasRef.current.getBoundingClientRect()

    return {
      x: Math.max(0, Math.min(1, (event.clientX - rect.left) / rect.width)),
      y: Math.max(0, Math.min(1, (event.clientY - rect.top) / rect.height))
    }
  }

  const startDrawing = event => {
    if (!enabled || !canDraw || !drawingMode) return

    event.preventDefault()
    event.currentTarget.setPointerCapture(event.pointerId)

    const point = getPoint(event)

    const stroke = {
      id: `${socket.id}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
      ownerSocketId: socket.id,
      color,
      width: brushSize,
      tool,
      points: [point]
    }

    activeStrokeRef.current = stroke
    setStrokes(previous => [...previous, stroke])

    socket.emit('scribble-start', {
      roomCode,
      stroke
    })
  }

  const continueDrawing = event => {
    const activeStroke = activeStrokeRef.current

    if (!activeStroke || !enabled || !canDraw || !drawingMode) return

    event.preventDefault()

    const point = getPoint(event)

    setStrokes(previous =>
      previous.map(stroke =>
        stroke.id === activeStroke.id
          ? { ...stroke, points: [...stroke.points, point] }
          : stroke
      )
    )

    socket.emit('scribble-point', {
      roomCode,
      strokeId: activeStroke.id,
      point
    })
  }

  const stopDrawing = () => {
    activeStrokeRef.current = null
  }

  const undoLastStroke = () => {
    if (!enabled || !canDraw) return

    const ownStrokes = strokes.filter(
      stroke => stroke.ownerSocketId === socket.id
    )

    const lastStroke = ownStrokes[ownStrokes.length - 1]
    if (!lastStroke) return

    setStrokes(previous =>
      previous.filter(stroke => stroke.id !== lastStroke.id)
    )

    socket.emit('scribble-undo', {
      roomCode,
      strokeId: lastStroke.id
    })
  }

  const clearBoard = () => {
    if (!isHost || !enabled) return

    setStrokes([])
    activeStrokeRef.current = null

    socket.emit('scribble-clear', { roomCode })
  }

  if (!enabled) {
    return (
      <div className="scribble-status">
        Scribble is currently disabled by the host.
      </div>
    )
  }

  return (
    <>
      <canvas
        ref={canvasRef}
        className={`scribble-canvas ${drawingMode && canDraw ? 'drawing-active' : ''}`}
        style={{
          pointerEvents: drawingMode && canDraw ? 'auto' : 'none'
        }}
        onPointerDown={startDrawing}
        onPointerMove={continueDrawing}
        onPointerUp={stopDrawing}
        onPointerCancel={stopDrawing}
        onLostPointerCapture={stopDrawing}
      />

      <div className="scribble-toolbar">
        {canDraw ? (
          <>
            <button
              className={`scribble-tool ${drawingMode ? 'selected' : ''}`}
              onClick={() => setDrawingMode(previous => !previous)}
            >
              {drawingMode ? '✕ Exit drawing' : '✎ Start drawing'}
            </button>

            <span className="scribble-separator" />

            <button
              className={`scribble-tool ${tool === 'pen' ? 'selected' : ''}`}
              onClick={() => {
                setTool('pen')
                setDrawingMode(true)
              }}
            >
              ✎ Pen
            </button>

            <button
              className={`scribble-tool ${tool === 'eraser' ? 'selected' : ''}`}
              onClick={() => {
                setTool('eraser')
                setDrawingMode(true)
              }}
            >
              ▱ Eraser
            </button>

            <span className="scribble-separator" />

            <div className="scribble-colors">
              {COLORS.map(item => (
                <button
                  key={item}
                  className={`scribble-color ${color === item ? 'chosen' : ''}`}
                  style={{ background: item }}
                  onClick={() => {
                    setColor(item)
                    setTool('pen')
                    setDrawingMode(true)
                  }}
                  title={`Choose ${item}`}
                />
              ))}
            </div>

            <select
              className="scribble-size"
              value={brushSize}
              onChange={event => setBrushSize(Number(event.target.value))}
              title="Brush size"
            >
              <option value={2}>Small</option>
              <option value={4}>Medium</option>
              <option value={7}>Large</option>
              <option value={11}>Extra large</option>
            </select>

            <button
              className="scribble-tool"
              onClick={undoLastStroke}
            >
              ↶ Undo
            </button>

            {isHost && (
              <button
                className="scribble-tool scribble-clear"
                onClick={clearBoard}
              >
                Clear all
              </button>
            )}
          </>
        ) : (
          <span className="scribble-view-only">
            Viewing shared drawings · Your drawing permission is off
          </span>
        )}
      </div>
    </>
  )
}

export default ScribbleCanvas