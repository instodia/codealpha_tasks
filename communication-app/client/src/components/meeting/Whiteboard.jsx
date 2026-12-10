import React, { useRef, useState, useEffect, useCallback } from 'react';
import {
  Pen,
  Minus,
  Square,
  Circle,
  Type,
  Eraser,
  Undo2,
  Trash2,
  Download
} from 'lucide-react';

const COLOR_PRESETS = [
  '#ffffff', // White
  '#38bdf8', // Cyan
  '#818cf8', // Indigo
  '#34d399', // Emerald
  '#fbbf24', // Amber
  '#f87171', // Rose
  '#c084fc', // Purple
  '#94a3b8'  // Muted Slate
];

export const Whiteboard = ({ socket, roomId, currentUser }) => {
  const canvasRef = useRef(null);
  const containerRef = useRef(null);

  // Tools: 'pen' | 'line' | 'rect' | 'circle' | 'text' | 'eraser'
  const [activeTool, setActiveTool] = useState('pen');
  const [selectedColor, setSelectedColor] = useState('#38bdf8');
  const [lineWidth, setLineWidth] = useState(3);
  const [isDrawing, setIsDrawing] = useState(false);
  const [startPos, setStartPos] = useState({ x: 0, y: 0 });

  // In-memory strokes
  const [strokes, setStrokes] = useState([]);
  const [peerCursors, setPeerCursors] = useState(new Map());

  // Current drawing path points
  const currentPathRef = useRef([]);

  // Helper to render one stroke onto context using normalized coordinates
  const drawSingleStroke = useCallback((ctx, stroke, width, height) => {
    ctx.save();
    ctx.strokeStyle = stroke.tool === 'eraser' ? '#0b0f19' : stroke.color;
    ctx.fillStyle = stroke.tool === 'eraser' ? '#0b0f19' : stroke.color;
    ctx.lineWidth = stroke.lineWidth;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    if (stroke.tool === 'pen' || stroke.tool === 'eraser') {
      if (!stroke.points || stroke.points.length === 0) return;
      ctx.beginPath();
      ctx.moveTo(stroke.points[0].x * width, stroke.points[0].y * height);
      for (let i = 1; i < stroke.points.length; i++) {
        ctx.lineTo(stroke.points[i].x * width, stroke.points[i].y * height);
      }
      ctx.stroke();
    } else if (stroke.tool === 'line') {
      ctx.beginPath();
      ctx.moveTo(stroke.start.x * width, stroke.start.y * height);
      ctx.lineTo(stroke.end.x * width, stroke.end.y * height);
      ctx.stroke();
    } else if (stroke.tool === 'rect') {
      const rx = stroke.start.x * width;
      const ry = stroke.start.y * height;
      const rw = (stroke.end.x - stroke.start.x) * width;
      const rh = (stroke.end.y - stroke.start.y) * height;
      ctx.beginPath();
      ctx.strokeRect(rx, ry, rw, rh);
    } else if (stroke.tool === 'circle') {
      const cx = stroke.start.x * width;
      const cy = stroke.start.y * height;
      const ex = stroke.end.x * width;
      const ey = stroke.end.y * height;
      const radius = Math.hypot(ex - cx, ey - cy);
      ctx.beginPath();
      ctx.arc(cx, cy, radius, 0, Math.PI * 2);
      ctx.stroke();
    } else if (stroke.tool === 'text') {
      ctx.font = `${stroke.lineWidth * 6 + 12}px Inter, sans-serif`;
      ctx.fillText(stroke.text, stroke.pos.x * width, stroke.pos.y * height);
    }

    ctx.restore();
  }, []);

  // Redraw all strokes from memory
  const redrawCanvas = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    const width = canvas.offsetWidth;
    const height = canvas.offsetHeight;

    ctx.clearRect(0, 0, width, height);

    // Subtle dark grid background
    ctx.strokeStyle = '#1e293b';
    ctx.lineWidth = 1;
    const gridSize = 32;
    for (let x = 0; x < width; x += gridSize) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, height);
      ctx.stroke();
    }
    for (let y = 0; y < height; y += gridSize) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(width, y);
      ctx.stroke();
    }

    // Render strokes
    for (const stroke of strokes) {
      drawSingleStroke(ctx, stroke, width, height);
    }
  }, [strokes, drawSingleStroke]);

  // Resize canvas to fill container while preserving coordinate aspect ratio
  const resizeCanvas = useCallback(() => {
    const canvas = canvasRef.current;
    const container = containerRef.current;
    if (!canvas || !container) return;

    const rect = container.getBoundingClientRect();
    const dpr = window.devicePixelRatio || 1;

    canvas.width = rect.width * dpr;
    canvas.height = rect.height * dpr;
    canvas.style.width = `${rect.width}px`;
    canvas.style.height = `${rect.height}px`;

    const ctx = canvas.getContext('2d');
    ctx.scale(dpr, dpr);
    redrawCanvas();
  }, [redrawCanvas]);

  // Socket listeners for real-time collaboration
  useEffect(() => {
    if (!socket) return;

    // Request current room whiteboard state
    socket.emit('wb-request-state');

    const handleStrokeReceived = (stroke) => {
      setStrokes((prev) => [...prev, stroke]);
    };

    const handleStateSync = ({ strokes: syncdStrokes }) => {
      setStrokes(syncdStrokes || []);
    };

    const handleCleared = () => {
      setStrokes([]);
    };

    const handlePeerCursor = ({ socketId, x, y, userName, color }) => {
      setPeerCursors((prev) => {
        const next = new Map(prev);
        next.set(socketId, { x, y, userName, color, lastSeen: Date.now() });
        return next;
      });
    };

    socket.on('wb-draw', handleStrokeReceived);
    socket.on('wb-state-sync', handleStateSync);
    socket.on('wb-cleared', handleCleared);
    socket.on('wb-cursor', handlePeerCursor);

    // Clean up peer cursors after 4 seconds of inactivity
    const cursorInterval = setInterval(() => {
      const now = Date.now();
      setPeerCursors((prev) => {
        let changed = false;
        const next = new Map(prev);
        for (const [id, c] of next.entries()) {
          if (now - c.lastSeen > 4000) {
            next.delete(id);
            changed = true;
          }
        }
        return changed ? next : prev;
      });
    }, 2000);

    return () => {
      socket.off('wb-draw', handleStrokeReceived);
      socket.off('wb-state-sync', handleStateSync);
      socket.off('wb-cleared', handleCleared);
      socket.off('wb-cursor', handlePeerCursor);
      clearInterval(cursorInterval);
    };
  }, [socket]);

  // Redraw when strokes change or window resizes
  useEffect(() => {
    resizeCanvas();
  }, [resizeCanvas]);

  useEffect(() => {
    window.addEventListener('resize', resizeCanvas);
    return () => window.removeEventListener('resize', resizeCanvas);
  }, [resizeCanvas]);

  // Coordinate normalizer (0.0 to 1.0)
  const getNormalizedCoords = (e) => {
    const canvas = canvasRef.current;
    if (!canvas) return { x: 0, y: 0 };
    const rect = canvas.getBoundingClientRect();
    const touch = (e.touches && e.touches[0]) || (e.changedTouches && e.changedTouches[0]);
    const clientX = touch ? touch.clientX : (e.clientX ?? 0);
    const clientY = touch ? touch.clientY : (e.clientY ?? 0);
    return {
      x: Math.max(0, Math.min(1, (clientX - rect.left) / rect.width)),
      y: Math.max(0, Math.min(1, (clientY - rect.top) / rect.height))
    };
  };

  // Drawing event handlers
  const handlePointerDown = (e) => {
    const coords = getNormalizedCoords(e);
    setIsDrawing(true);
    setStartPos(coords);

    if (activeTool === 'text') {
      const text = prompt('Enter text for whiteboard:');
      if (text && text.trim()) {
        const textStroke = {
          tool: 'text',
          text: text.trim(),
          pos: coords,
          color: selectedColor,
          lineWidth
        };
        setStrokes((prev) => [...prev, textStroke]);
        if (socket) socket.emit('wb-draw', textStroke);
      }
      setIsDrawing(false);
      return;
    }

    if (activeTool === 'pen' || activeTool === 'eraser') {
      currentPathRef.current = [coords];
    }
  };

  const handlePointerMove = (e) => {
    const coords = getNormalizedCoords(e);

    // Broadcast cursor position to peers (throttled)
    if (socket && Math.random() < 0.3) {
      socket.emit('wb-cursor', {
        x: coords.x,
        y: coords.y,
        userName: currentUser?.name || 'Collaborator',
        color: selectedColor
      });
    }

    if (!isDrawing) return;

    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d');
    const width = canvas.offsetWidth;
    const height = canvas.offsetHeight;

    if (activeTool === 'pen' || activeTool === 'eraser') {
      currentPathRef.current.push(coords);

      // Draw active stroke incrementally
      ctx.save();
      ctx.strokeStyle = activeTool === 'eraser' ? '#0b0f19' : selectedColor;
      ctx.lineWidth = lineWidth;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      const pts = currentPathRef.current;
      if (pts.length > 1) {
        ctx.beginPath();
        ctx.moveTo(pts[pts.length - 2].x * width, pts[pts.length - 2].y * height);
        ctx.lineTo(pts[pts.length - 1].x * width, pts[pts.length - 1].y * height);
        ctx.stroke();
      }
      ctx.restore();
    } else {
      // Shape preview: redraw background + preview shape
      redrawCanvas();
      drawSingleStroke(ctx, {
        tool: activeTool,
        start: startPos,
        end: coords,
        color: selectedColor,
        lineWidth
      }, width, height);
    }
  };

  const handlePointerUp = (e) => {
    if (!isDrawing) return;
    setIsDrawing(false);

    const coords = getNormalizedCoords(e);
    let newStroke = null;

    if (activeTool === 'pen' || activeTool === 'eraser') {
      if (currentPathRef.current.length > 0) {
        newStroke = {
          tool: activeTool,
          points: currentPathRef.current,
          color: selectedColor,
          lineWidth
        };
      }
      currentPathRef.current = [];
    } else if (['line', 'rect', 'circle'].includes(activeTool)) {
      newStroke = {
        tool: activeTool,
        start: startPos,
        end: coords,
        color: selectedColor,
        lineWidth
      };
    }

    if (newStroke) {
      setStrokes((prev) => [...prev, newStroke]);
      if (socket) socket.emit('wb-draw', newStroke);
    }
  };

  const handleUndo = () => {
    if (socket) {
      socket.emit('wb-undo');
    } else {
      setStrokes((prev) => prev.slice(0, -1));
    }
  };

  const handleClear = () => {
    if (window.confirm('Clear all drawings from the shared whiteboard?')) {
      if (socket) {
        socket.emit('wb-clear');
      } else {
        setStrokes([]);
      }
    }
  };

  const handleExportPNG = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    // Create export canvas with solid dark background
    const exportCanvas = document.createElement('canvas');
    exportCanvas.width = canvas.width;
    exportCanvas.height = canvas.height;
    const expCtx = exportCanvas.getContext('2d');
    expCtx.fillStyle = '#0b0f19';
    expCtx.fillRect(0, 0, exportCanvas.width, exportCanvas.height);
    expCtx.drawImage(canvas, 0, 0);

    const link = document.createElement('a');
    link.download = `SyncSphere_Whiteboard_${roomId}_${Date.now()}.png`;
    link.href = exportCanvas.toDataURL('image/png');
    link.click();
  };

  return (
    <div
      ref={containerRef}
      style={{
        width: '100%',
        height: '100%',
        position: 'relative',
        backgroundColor: '#0b0f19',
        overflow: 'hidden',
        userSelect: 'none',
        display: 'flex',
        flexDirection: 'column'
      }}
    >
      {/* Top Floating Whiteboard Control Bar */}
      <div style={{
        position: 'absolute',
        top: '16px',
        left: '50%',
        transform: 'translateX(-50%)',
        zIndex: 20,
        display: 'flex',
        alignItems: 'center',
        gap: '8px',
        padding: '6px 12px',
        backgroundColor: 'rgba(17, 24, 39, 0.9)',
        backdropFilter: 'blur(8px)',
        border: '1px solid var(--border-default)',
        borderRadius: 'var(--radius-lg)',
        boxShadow: 'var(--shadow-lg)',
        maxWidth: '95vw',
        overflowX: 'auto'
      }}>
        {/* Tool Buttons */}
        <button
          onClick={() => setActiveTool('pen')}
          className={`btn btn-ghost ${activeTool === 'pen' ? 'btn-primary' : ''}`}
          style={{ padding: '8px', borderRadius: 'var(--radius-sm)' }}
          title="Pen"
        >
          <Pen size={16} />
        </button>

        <button
          onClick={() => setActiveTool('line')}
          className={`btn btn-ghost ${activeTool === 'line' ? 'btn-primary' : ''}`}
          style={{ padding: '8px', borderRadius: 'var(--radius-sm)' }}
          title="Straight Line"
        >
          <Minus size={16} />
        </button>

        <button
          onClick={() => setActiveTool('rect')}
          className={`btn btn-ghost ${activeTool === 'rect' ? 'btn-primary' : ''}`}
          style={{ padding: '8px', borderRadius: 'var(--radius-sm)' }}
          title="Rectangle"
        >
          <Square size={16} />
        </button>

        <button
          onClick={() => setActiveTool('circle')}
          className={`btn btn-ghost ${activeTool === 'circle' ? 'btn-primary' : ''}`}
          style={{ padding: '8px', borderRadius: 'var(--radius-sm)' }}
          title="Circle"
        >
          <Circle size={16} />
        </button>

        <button
          onClick={() => setActiveTool('text')}
          className={`btn btn-ghost ${activeTool === 'text' ? 'btn-primary' : ''}`}
          style={{ padding: '8px', borderRadius: 'var(--radius-sm)' }}
          title="Text Note"
        >
          <Type size={16} />
        </button>

        <button
          onClick={() => setActiveTool('eraser')}
          className={`btn btn-ghost ${activeTool === 'eraser' ? 'btn-primary' : ''}`}
          style={{ padding: '8px', borderRadius: 'var(--radius-sm)' }}
          title="Eraser"
        >
          <Eraser size={16} />
        </button>

        <div style={{ width: '1px', height: '24px', backgroundColor: 'var(--border-default)', margin: '0 4px' }} />

        {/* Color Palette */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '5px' }}>
          {COLOR_PRESETS.map((c) => (
            <button
              key={c}
              onClick={() => setSelectedColor(c)}
              style={{
                width: '20px',
                height: '20px',
                borderRadius: '50%',
                backgroundColor: c,
                border: selectedColor === c ? '2px solid #ffffff' : '1px solid rgba(0,0,0,0.4)',
                cursor: 'pointer',
                transform: selectedColor === c ? 'scale(1.2)' : 'scale(1)',
                transition: 'transform 100ms'
              }}
              title={c}
            />
          ))}
        </div>

        <div style={{ width: '1px', height: '24px', backgroundColor: 'var(--border-default)', margin: '0 4px' }} />

        {/* Stroke width selector */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '11px', color: 'var(--text-secondary)' }}>
          <span>Size:</span>
          <input
            type="range"
            min={1}
            max={18}
            value={lineWidth}
            onChange={(e) => setLineWidth(Number(e.target.value))}
            style={{ width: '60px', accentColor: 'var(--accent-primary)', cursor: 'pointer' }}
          />
        </div>

        <div style={{ width: '1px', height: '24px', backgroundColor: 'var(--border-default)', margin: '0 4px' }} />

        {/* Undo, Clear, Export */}
        <button onClick={handleUndo} className="btn btn-ghost" style={{ padding: '8px' }} title="Undo">
          <Undo2 size={16} />
        </button>

        <button onClick={handleClear} className="btn btn-ghost" style={{ padding: '8px', color: 'var(--danger)' }} title="Clear All">
          <Trash2 size={16} />
        </button>

        <button onClick={handleExportPNG} className="btn btn-ghost" style={{ padding: '8px', color: '#38bdf8' }} title="Save Image (PNG)">
          <Download size={16} />
        </button>
      </div>

      {/* Peer Cursors Overlay */}
      <div style={{ position: 'absolute', inset: 0, pointerEvents: 'none', zIndex: 10 }}>
        {Array.from(peerCursors.entries()).map(([id, cursor]) => (
          <div
            key={id}
            style={{
              position: 'absolute',
              left: `${cursor.x * 100}%`,
              top: `${cursor.y * 100}%`,
              transform: 'translate(-2px, -2px)',
              display: 'flex',
              alignItems: 'center',
              gap: '4px',
              transition: 'left 80ms linear, top 80ms linear'
            }}
          >
            <div style={{
              width: '10px',
              height: '10px',
              borderRadius: '50%',
              backgroundColor: cursor.color || '#38bdf8',
              boxShadow: '0 0 6px rgba(0,0,0,0.5)'
            }} />
            <span style={{
              fontSize: '10px',
              backgroundColor: 'rgba(15, 23, 42, 0.85)',
              color: '#ffffff',
              padding: '1px 5px',
              borderRadius: '3px',
              whiteSpace: 'nowrap'
            }}>
              {cursor.userName}
            </span>
          </div>
        ))}
      </div>

      {/* Canvas */}
      <canvas
        ref={canvasRef}
        onMouseDown={handlePointerDown}
        onMouseMove={handlePointerMove}
        onMouseUp={handlePointerUp}
        onTouchStart={handlePointerDown}
        onTouchMove={handlePointerMove}
        onTouchEnd={handlePointerUp}
        style={{
          width: '100%',
          height: '100%',
          touchAction: 'none',
          cursor: activeTool === 'eraser' ? 'crosshair' : activeTool === 'text' ? 'text' : 'crosshair'
        }}
      />
    </div>
  );
};
