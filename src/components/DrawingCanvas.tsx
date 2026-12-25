import {
  forwardRef,
  useCallback,
  useEffect,
  useImperativeHandle,
  useRef,
} from 'react';
import { getShopItemOrDefault } from '../game/catalog';
import type {
  BrushTool,
  CanvasAction,
  FillAction,
  StrokeAction,
  StrokePoint,
} from '../game/types';

export const CANVAS_W = 1000;
export const CANVAS_H = 625;

export interface DrawingCanvasHandle {
  applyRemoteStrokeStart: (stroke: StrokeAction) => void;
  applyRemoteStrokeAppend: (id: string, points: StrokePoint[]) => void;
  applyRemoteStrokeEnd: (id: string) => void;
  applyRemoteFill: (action: FillAction) => void;
  applyRemoteClear: () => void;
  applyRemoteSync: (actions: CanvasAction[]) => void;
  undoLocal: () => void;
  clearLocal: () => void;
  exportPng: () => string;
  getActionCount: () => number;
}

interface DrawingCanvasProps {
  canDraw: boolean;
  tool: BrushTool;
  color: string;
  size: number;
  brushStyle: string;
  mirror: boolean;
  onLocalStrokeStart?: (stroke: StrokeAction) => void;
  onLocalStrokeAppend?: (id: string, points: StrokePoint[]) => void;
  onLocalStrokeEnd?: (id: string) => void;
  onLocalFill?: (action: FillAction) => void;
  onHistoryChange?: (count: number) => void;
  className?: string;
}

function hexToRgba(hex: string): [number, number, number, number] {
  const clean = hex.replace('#', '');
  const full =
    clean.length === 3
      ? clean
          .split('')
          .map((c) => c + c)
          .join('')
      : clean.padEnd(6, '0').slice(0, 6);
  const num = parseInt(full, 16);
  return [(num >> 16) & 255, (num >> 8) & 255, num & 255, 255];
}

function seededHash(n: number): number {
  const x = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
}

function runFloodFill(
  ctx: CanvasRenderingContext2D,
  nx: number,
  ny: number,
  hexColor: string,
): void {
  const startX = Math.max(0, Math.min(CANVAS_W - 1, Math.round(nx * CANVAS_W)));
  const startY = Math.max(0, Math.min(CANVAS_H - 1, Math.round(ny * CANVAS_H)));
  const imgData = ctx.getImageData(0, 0, CANVAS_W, CANVAS_H);
  const data = imgData.data;
  const startIdx = (startY * CANVAS_W + startX) * 4;
  const targetR = data[startIdx];
  const targetG = data[startIdx + 1];
  const targetB = data[startIdx + 2];
  const targetA = data[startIdx + 3];

  const [fillR, fillG, fillB, fillA] = hexToRgba(hexColor);
  const tol = 30;
  if (
    Math.abs(targetR - fillR) <= 4 &&
    Math.abs(targetG - fillG) <= 4 &&
    Math.abs(targetB - fillB) <= 4 &&
    Math.abs(targetA - fillA) <= 4
  ) {
    return;
  }

  const visited = new Uint8Array(CANVAS_W * CANVAS_H);
  const stack: number[] = [startX, startY];
  visited[startY * CANVAS_W + startX] = 1;

  const matches = (idx: number) =>
    Math.abs(data[idx] - targetR) <= tol &&
    Math.abs(data[idx + 1] - targetG) <= tol &&
    Math.abs(data[idx + 2] - targetB) <= tol &&
    Math.abs(data[idx + 3] - targetA) <= tol;

  while (stack.length > 0) {
    const y = stack.pop()!;
    const x = stack.pop()!;
    const pIdx = (y * CANVAS_W + x) * 4;
    data[pIdx] = fillR;
    data[pIdx + 1] = fillG;
    data[pIdx + 2] = fillB;
    data[pIdx + 3] = fillA;

    const neighbors = [
      [x + 1, y],
      [x - 1, y],
      [x, y + 1],
      [x, y - 1],
    ];
    for (let i = 0; i < 4; i += 1) {
      const cx = neighbors[i][0];
      const cy = neighbors[i][1];
      if (cx < 0 || cx >= CANVAS_W || cy < 0 || cy >= CANVAS_H) continue;
      const flat = cy * CANVAS_W + cx;
      if (visited[flat]) continue;
      if (matches(flat * 4)) {
        visited[flat] = 1;
        stack.push(cx, cy);
      }
    }
  }
  ctx.putImageData(imgData, 0, 0);
}

function drawSegment(
  ctx: CanvasRenderingContext2D,
  stroke: StrokeAction,
  p0: StrokePoint,
  p1: StrokePoint,
  segIndex: number,
): void {
  const mode =
    stroke.tool === 'eraser'
      ? 'standard'
      : (getShopItemOrDefault(stroke.brushStyle, 'brush').brushMode ??
        'standard');

  const drawSinglePass = (x0: number, y0: number, x1: number, y1: number) => {
    ctx.save();
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    const baseColor = stroke.tool === 'eraser' ? '#FFFFFF' : stroke.color;

    if (stroke.tool === 'spray') {
      ctx.fillStyle = baseColor;
      const radius = Math.max(8, stroke.size * 1.9);
      const count = Math.min(28, Math.max(8, Math.round(stroke.size * 1.4)));
      for (let i = 0; i < count; i += 1) {
        const seedBase = segIndex * 97 + i * 13 + x1 * 0.01;
        const angle = seededHash(seedBase) * Math.PI * 2;
        const dist = Math.sqrt(seededHash(seedBase + 19)) * radius;
        const dx = Math.cos(angle) * dist;
        const dy = Math.sin(angle) * dist;
        ctx.globalAlpha = 0.25 + seededHash(seedBase + 41) * 0.35;
        ctx.beginPath();
        ctx.arc(x1 + dx, y1 + dy, Math.max(1, stroke.size * 0.14), 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
      return;
    }

    if (stroke.tool === 'marker') {
      ctx.globalAlpha = 0.45;
      ctx.strokeStyle = baseColor;
      ctx.lineWidth = Math.max(8, stroke.size * 2.1);
      ctx.beginPath();
      ctx.moveTo(x0, y0);
      ctx.lineTo(x1, y1);
      ctx.stroke();
      ctx.restore();
      return;
    }

    // Special shop brush styles
    if (mode === 'rainbow') {
      const hue = (segIndex * 7) % 360;
      ctx.strokeStyle = `hsl(${hue}, 82%, 50%)`;
      ctx.lineWidth = stroke.size;
      ctx.beginPath();
      ctx.moveTo(x0, y0);
      ctx.lineTo(x1, y1);
      ctx.stroke();
      ctx.restore();
      return;
    }

    if (mode === 'gold') {
      ctx.strokeStyle = segIndex % 2 === 0 ? '#B77A12' : '#E7B94B';
      ctx.lineWidth = stroke.size + 1.5;
      ctx.beginPath();
      ctx.moveTo(x0, y0);
      ctx.lineTo(x1, y1);
      ctx.stroke();
      ctx.strokeStyle = '#FFF1B8';
      ctx.lineWidth = Math.max(1, stroke.size * 0.35);
      ctx.beginPath();
      ctx.moveTo(x0, y0 - 0.8);
      ctx.lineTo(x1, y1 - 0.8);
      ctx.stroke();
      ctx.restore();
      return;
    }

    if (mode === 'chalk') {
      ctx.fillStyle = baseColor;
      const dx = x1 - x0;
      const dy = y1 - y0;
      const steps = Math.max(1, Math.ceil(Math.hypot(dx, dy) / 2));
      for (let s = 0; s <= steps; s += 1) {
        const t = s / steps;
        const bx = x0 + dx * t;
        const by = y0 + dy * t;
        for (let k = 0; k < 5; k += 1) {
          const jx = (seededHash(segIndex * 31 + s * 7 + k) - 0.5) * stroke.size * 1.1;
          const jy = (seededHash(segIndex * 53 + s * 11 + k) - 0.5) * stroke.size * 1.1;
          ctx.globalAlpha = 0.25 + seededHash(s * 17 + k) * 0.4;
          ctx.fillRect(bx + jx, by + jy, Math.max(1.5, stroke.size * 0.24), Math.max(1.5, stroke.size * 0.24));
        }
      }
      ctx.restore();
      return;
    }

    if (mode === 'ink') {
      const dist = Math.hypot(x1 - x0, y1 - y0);
      const tapered = Math.max(
        stroke.size * 0.55,
        Math.min(stroke.size * 1.65, stroke.size * (1.5 - dist / 45)),
      );
      ctx.strokeStyle = baseColor;
      ctx.lineWidth = tapered;
      ctx.beginPath();
      ctx.moveTo(x0, y0);
      ctx.lineTo(x1, y1);
      ctx.stroke();
      ctx.restore();
      return;
    }

    // Standard smooth round brush
    ctx.strokeStyle = baseColor;
    ctx.lineWidth = stroke.size;
    ctx.beginPath();
    ctx.moveTo(x0, y0);
    ctx.lineTo(x1, y1);
    ctx.stroke();
    ctx.restore();
  };

  const x0 = p0.x * CANVAS_W;
  const y0 = p0.y * CANVAS_H;
  const x1 = p1.x * CANVAS_W;
  const y1 = p1.y * CANVAS_H;

  drawSinglePass(x0, y0, x1, y1);
  if (stroke.mirror) {
    drawSinglePass(CANVAS_W - x0, y0, CANVAS_W - x1, y1);
  }
}

function replayAll(
  ctx: CanvasRenderingContext2D,
  actions: CanvasAction[],
): void {
  ctx.save();
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
  ctx.restore();

  for (const action of actions) {
    if (action.type === 'fill') {
      runFloodFill(ctx, action.x, action.y, action.color);
      continue;
    }
    const pts = action.points;
    if (pts.length === 0) continue;
    if (pts.length === 1) {
      drawSegment(ctx, action, pts[0], pts[0], 0);
      continue;
    }
    for (let i = 1; i < pts.length; i += 1) {
      drawSegment(ctx, action, pts[i - 1], pts[i], i);
    }
  }
}

export const DrawingCanvas = forwardRef<DrawingCanvasHandle, DrawingCanvasProps>(
  function DrawingCanvas(
    {
      canDraw,
      tool,
      color,
      size,
      brushStyle,
      mirror,
      onLocalStrokeStart,
      onLocalStrokeAppend,
      onLocalStrokeEnd,
      onLocalFill,
      onHistoryChange,
      className = '',
    },
    ref,
  ) {
    const canvasRef = useRef<HTMLCanvasElement | null>(null);
    const actionsRef = useRef<CanvasAction[]>([]);
    const activeStrokeRef = useRef<StrokeAction | null>(null);
    const remoteActiveRef = useRef<Map<string, StrokeAction>>(new Map());
    const pendingPointsRef = useRef<StrokePoint[]>([]);
    const flushTimerRef = useRef<number | null>(null);

    const getCtx = useCallback((): CanvasRenderingContext2D | null => {
      return canvasRef.current?.getContext('2d', { willReadFrequently: true }) ?? null;
    }, []);

    const fillWhiteSheet = useCallback(() => {
      const ctx = getCtx();
      if (!ctx) return;
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
    }, [getCtx]);

    useEffect(() => {
      fillWhiteSheet();
    }, [fillWhiteSheet]);

    const flushPendingPoints = useCallback(() => {
      const active = activeStrokeRef.current;
      if (!active || pendingPointsRef.current.length === 0) return;
      const chunk = pendingPointsRef.current.splice(0, 120);
      onLocalStrokeAppend?.(active.id, chunk);
    }, [onLocalStrokeAppend]);

    useImperativeHandle(
      ref,
      () => ({
        applyRemoteStrokeStart: (stroke: StrokeAction) => {
          if (actionsRef.current.some((a) => a.id === stroke.id)) return;
          const copy: StrokeAction = {
            ...stroke,
            points: [...stroke.points],
          };
          actionsRef.current.push(copy);
          remoteActiveRef.current.set(copy.id, copy);
          const ctx = getCtx();
          if (ctx && copy.points.length > 0) {
            drawSegment(ctx, copy, copy.points[0], copy.points[0], 0);
          }
          onHistoryChange?.(actionsRef.current.length);
        },
        applyRemoteStrokeAppend: (id: string, points: StrokePoint[]) => {
          const stroke = remoteActiveRef.current.get(id);
          const ctx = getCtx();
          if (!stroke || !ctx || points.length === 0) return;
          for (const pt of points) {
            const prev = stroke.points[stroke.points.length - 1] ?? pt;
            stroke.points.push(pt);
            drawSegment(ctx, stroke, prev, pt, stroke.points.length - 1);
          }
        },
        applyRemoteStrokeEnd: (id: string) => {
          remoteActiveRef.current.delete(id);
        },
        applyRemoteFill: (action: FillAction) => {
          if (actionsRef.current.some((a) => a.id === action.id)) return;
          actionsRef.current.push(action);
          const ctx = getCtx();
          if (ctx) runFloodFill(ctx, action.x, action.y, action.color);
          onHistoryChange?.(actionsRef.current.length);
        },
        applyRemoteClear: () => {
          actionsRef.current = [];
          remoteActiveRef.current.clear();
          fillWhiteSheet();
          onHistoryChange?.(0);
        },
        applyRemoteSync: (actions: CanvasAction[]) => {
          actionsRef.current = actions.map((a) =>
            a.type === 'stroke' ? { ...a, points: [...a.points] } : { ...a },
          );
          remoteActiveRef.current.clear();
          const ctx = getCtx();
          if (ctx) replayAll(ctx, actionsRef.current);
          onHistoryChange?.(actionsRef.current.length);
        },
        undoLocal: () => {
          if (actionsRef.current.length === 0) return;
          actionsRef.current.pop();
          const ctx = getCtx();
          if (ctx) replayAll(ctx, actionsRef.current);
          onHistoryChange?.(actionsRef.current.length);
        },
        clearLocal: () => {
          actionsRef.current = [];
          fillWhiteSheet();
          onHistoryChange?.(0);
        },
        exportPng: () => {
          return canvasRef.current?.toDataURL('image/png') ?? '';
        },
        getActionCount: () => actionsRef.current.length,
      }),
      [fillWhiteSheet, getCtx, onHistoryChange],
    );

    const getNormalizedPoint = (
      e: React.PointerEvent<HTMLCanvasElement>,
    ): StrokePoint => {
      const rect = e.currentTarget.getBoundingClientRect();
      return {
        x: Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width)),
        y: Math.max(0, Math.min(1, (e.clientY - rect.top) / rect.height)),
      };
    };

    const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
      if (!canDraw) return;
      e.preventDefault();
      e.currentTarget.setPointerCapture(e.pointerId);
      const pt = getNormalizedPoint(e);
      const ctx = getCtx();
      if (!ctx) return;

      if (tool === 'fill') {
        const action: FillAction = {
          id: `fl_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
          type: 'fill',
          x: pt.x,
          y: pt.y,
          color,
        };
        actionsRef.current.push(action);
        runFloodFill(ctx, pt.x, pt.y, color);
        onLocalFill?.(action);
        onHistoryChange?.(actionsRef.current.length);
        return;
      }

      const stroke: StrokeAction = {
        id: `st_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
        type: 'stroke',
        tool,
        color,
        size,
        brushStyle,
        mirror,
        points: [pt],
      };
      activeStrokeRef.current = stroke;
      actionsRef.current.push(stroke);
      pendingPointsRef.current = [];
      drawSegment(ctx, stroke, pt, pt, 0);
      onLocalStrokeStart?.(stroke);
      onHistoryChange?.(actionsRef.current.length);

      if (flushTimerRef.current) clearInterval(flushTimerRef.current);
      flushTimerRef.current = window.setInterval(flushPendingPoints, 28);
    };

    const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
      const stroke = activeStrokeRef.current;
      if (!stroke || !canDraw) return;
      e.preventDefault();
      const ctx = getCtx();
      if (!ctx) return;
      const pt = getNormalizedPoint(e);
      const prev = stroke.points[stroke.points.length - 1];
      if (
        prev &&
        Math.hypot((pt.x - prev.x) * CANVAS_W, (pt.y - prev.y) * CANVAS_H) < 1.2
      ) {
        return;
      }
      stroke.points.push(pt);
      drawSegment(ctx, stroke, prev ?? pt, pt, stroke.points.length - 1);
      pendingPointsRef.current.push(pt);
    };

    const finishStroke = () => {
      const stroke = activeStrokeRef.current;
      if (!stroke) return;
      flushPendingPoints();
      if (flushTimerRef.current) {
        clearInterval(flushTimerRef.current);
        flushTimerRef.current = null;
      }
      onLocalStrokeEnd?.(stroke.id);
      activeStrokeRef.current = null;
    };

    useEffect(() => {
      return () => {
        if (flushTimerRef.current) clearInterval(flushTimerRef.current);
      };
    }, []);

    return (
      <div
        className={`relative w-full aspect-[16/10] bg-white rounded-xl overflow-hidden border border-[#D9D0BE] shadow-sm select-none ${className}`}
        data-testid="drawing-canvas-container"
      >
        <canvas
          ref={canvasRef}
          width={CANVAS_W}
          height={CANVAS_H}
          data-testid="drawing-canvas"
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={finishStroke}
          onPointerCancel={finishStroke}
          onPointerLeave={finishStroke}
          style={{ touchAction: 'none' }}
          className={`w-full h-full block ${
            canDraw ? 'cursor-crosshair' : 'cursor-default'
          }`}
        />
      </div>
    );
  },
);
