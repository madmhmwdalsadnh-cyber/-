import { useCallback, useEffect, useRef, useState } from 'react';
import type {
  CanvasAction,
  ChatMessage,
  EquippedStyles,
  FillAction,
  PublicRoomSummary,
  RoomSettings,
  RoomSnapshot,
  StrokeAction,
  StrokePoint,
} from '../game/types';

export interface SocketCanvasListener {
  onStrokeStart: (stroke: StrokeAction) => void;
  onStrokeAppend: (id: string, points: StrokePoint[]) => void;
  onStrokeEnd: (id: string) => void;
  onFill: (action: FillAction) => void;
  onClear: () => void;
  onSync: (strokes: CanvasAction[]) => void;
}

interface UseGameSocketOptions {
  onCoinsEarned: (amount: number, reason: string) => void;
  onMatchReward: (payload: {
    coins: number;
    placement: number;
    score: number;
    won: boolean;
  }) => void;
  onToast: (text: string, tone: 'info' | 'success' | 'error' | 'coin') => void;
}

export function useGameSocket(options: UseGameSocketOptions) {
  const [connected, setConnected] = useState(false);
  const [clientId, setClientId] = useState<string | null>(null);
  const [room, setRoom] = useState<RoomSnapshot | null>(null);
  const [publicRooms, setPublicRooms] = useState<PublicRoomSummary[]>([]);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const wsRef = useRef<WebSocket | null>(null);
  const reconnectTimer = useRef<number | null>(null);
  const canvasListenerRef = useRef<SocketCanvasListener | null>(null);
  const optionsRef = useRef(options);
  optionsRef.current = options;

  const sendRaw = useCallback((payload: unknown): boolean => {
    const ws = wsRef.current;
    if (!ws || ws.readyState !== WebSocket.OPEN) return false;
    ws.send(JSON.stringify(payload));
    return true;
  }, []);

  useEffect(() => {
    let closed = false;

    const connect = () => {
      if (closed) return;
      const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
      const url = `${protocol}//${window.location.host}/ws`;
      const ws = new WebSocket(url);
      wsRef.current = ws;

      ws.onopen = () => {
        setConnected(true);
        setErrorMsg(null);
      };

      ws.onmessage = (event) => {
        let msg: Record<string, unknown>;
        try {
          msg = JSON.parse(String(event.data));
        } catch {
          return;
        }
        const type = typeof msg.type === 'string' ? msg.type : '';

        switch (type) {
          case 'connected':
            setClientId(String(msg.clientId || ''));
            if (Array.isArray(msg.rooms)) {
              setPublicRooms(msg.rooms as PublicRoomSummary[]);
            }
            break;
          case 'room:list':
            if (Array.isArray(msg.rooms)) {
              setPublicRooms(msg.rooms as PublicRoomSummary[]);
            }
            break;
          case 'room:state':
            if (msg.room && typeof msg.room === 'object') {
              const snapshot = msg.room as RoomSnapshot;
              setRoom(snapshot);
              setErrorMsg(null);
              canvasListenerRef.current?.onSync(snapshot.strokes);
            }
            break;
          case 'room:left':
            setRoom(null);
            if (Array.isArray(msg.rooms)) {
              setPublicRooms(msg.rooms as PublicRoomSummary[]);
            }
            break;
          case 'game:tick':
            setRoom((prev) => {
              if (!prev) return prev;
              return {
                ...prev,
                timeRemaining: Number(msg.timeRemaining ?? prev.timeRemaining),
                wordHint:
                  typeof msg.wordHint === 'string' && msg.wordHint
                    ? msg.wordHint
                    : prev.wordHint,
              };
            });
            break;
          case 'chat:new':
            if (msg.message && typeof msg.message === 'object') {
              const incoming = msg.message as ChatMessage;
              setRoom((prev) => {
                if (!prev) return prev;
                // Idempotent check
                if (prev.chat.some((m) => m.id === incoming.id)) return prev;
                return {
                  ...prev,
                  chat: [...prev.chat.slice(-119), incoming],
                };
              });
            }
            break;
          case 'canvas:stroke_start':
            if (msg.stroke) {
              canvasListenerRef.current?.onStrokeStart(
                msg.stroke as StrokeAction,
              );
            }
            break;
          case 'canvas:stroke_append':
            if (typeof msg.id === 'string' && Array.isArray(msg.points)) {
              canvasListenerRef.current?.onStrokeAppend(
                msg.id,
                msg.points as StrokePoint[],
              );
            }
            break;
          case 'canvas:stroke_end':
            if (typeof msg.id === 'string') {
              canvasListenerRef.current?.onStrokeEnd(msg.id);
            }
            break;
          case 'canvas:fill':
            if (msg.action) {
              canvasListenerRef.current?.onFill(msg.action as FillAction);
            }
            break;
          case 'canvas:clear':
            canvasListenerRef.current?.onClear();
            break;
          case 'canvas:sync':
            if (Array.isArray(msg.strokes)) {
              canvasListenerRef.current?.onSync(msg.strokes as CanvasAction[]);
            }
            break;
          case 'coins:earned': {
            const amount = Number(msg.amount) || 0;
            const reason = String(msg.reason || '');
            if (amount > 0) {
              optionsRef.current.onCoinsEarned(amount, reason);
              optionsRef.current.onToast(
                `+${amount} كوين · ${reason}`,
                'coin',
              );
            }
            break;
          }
          case 'match:reward': {
            const payload = {
              coins: Number(msg.coins) || 0,
              placement: Number(msg.placement) || 1,
              score: Number(msg.score) || 0,
              won: Boolean(msg.won),
            };
            optionsRef.current.onMatchReward(payload);
            break;
          }
          case 'error': {
            const message = String(msg.message || 'حدث خطأ غير متوقع.');
            setErrorMsg(message);
            optionsRef.current.onToast(message, 'error');
            break;
          }
          default:
            break;
        }
      };

      ws.onclose = () => {
        setConnected(false);
        if (!closed) {
          reconnectTimer.current = window.setTimeout(connect, 1800);
        }
      };

      ws.onerror = () => {
        ws.close();
      };
    };

    connect();

    return () => {
      closed = true;
      if (reconnectTimer.current) clearTimeout(reconnectTimer.current);
      wsRef.current?.close();
    };
  }, []);

  const registerCanvasListener = useCallback(
    (listener: SocketCanvasListener | null) => {
      canvasListenerRef.current = listener;
    },
    [],
  );

  const refreshRooms = useCallback(() => {
    sendRaw({ type: 'room:list' });
  }, [sendRaw]);

  const createRoom = useCallback(
    (
      nickname: string,
      equipped: EquippedStyles,
      settings: Partial<RoomSettings>,
    ) => {
      setErrorMsg(null);
      sendRaw({ type: 'room:create', nickname, equipped, settings });
    },
    [sendRaw],
  );

  const joinRoom = useCallback(
    (code: string, nickname: string, equipped: EquippedStyles) => {
      setErrorMsg(null);
      sendRaw({ type: 'room:join', code: code.trim().toUpperCase(), nickname, equipped });
    },
    [sendRaw],
  );

  const quickMatch = useCallback(
    (nickname: string, equipped: EquippedStyles) => {
      setErrorMsg(null);
      sendRaw({ type: 'room:quick_match', nickname, equipped });
    },
    [sendRaw],
  );

  const leaveRoom = useCallback(() => {
    sendRaw({ type: 'room:leave' });
    setRoom(null);
  }, [sendRaw]);

  const startGame = useCallback(() => {
    sendRaw({ type: 'game:start' });
  }, [sendRaw]);

  const playAgain = useCallback(() => {
    sendRaw({ type: 'game:play_again' });
  }, [sendRaw]);

  const chooseWord = useCallback(
    (word: string) => {
      sendRaw({ type: 'game:choose_word', word });
    },
    [sendRaw],
  );

  const updateSettings = useCallback(
    (settings: Partial<RoomSettings>) => {
      sendRaw({ type: 'room:update_settings', settings });
    },
    [sendRaw],
  );

  const syncProfile = useCallback(
    (nickname: string, equipped: EquippedStyles) => {
      sendRaw({ type: 'profile:update', nickname, equipped });
    },
    [sendRaw],
  );

  const sendChat = useCallback(
    (text: string) => {
      sendRaw({ type: 'chat:send', text });
    },
    [sendRaw],
  );

  const emitStrokeStart = useCallback(
    (stroke: StrokeAction) => {
      const { type: _omit, ...rest } = stroke;
      sendRaw({ ...rest, type: 'canvas:stroke_start' });
    },
    [sendRaw],
  );

  const emitStrokeAppend = useCallback(
    (id: string, points: StrokePoint[]) => {
      sendRaw({ type: 'canvas:stroke_append', id, points });
    },
    [sendRaw],
  );

  const emitStrokeEnd = useCallback(
    (id: string) => {
      sendRaw({ type: 'canvas:stroke_end', id });
    },
    [sendRaw],
  );

  const emitFill = useCallback(
    (action: FillAction) => {
      const { type: _omit, ...rest } = action;
      sendRaw({ ...rest, type: 'canvas:fill' });
    },
    [sendRaw],
  );

  const emitUndo = useCallback(() => {
    sendRaw({ type: 'canvas:undo' });
  }, [sendRaw]);

  const emitClear = useCallback(() => {
    sendRaw({ type: 'canvas:clear' });
  }, [sendRaw]);

  return {
    connected,
    clientId,
    room,
    publicRooms,
    errorMsg,
    setErrorMsg,
    registerCanvasListener,
    refreshRooms,
    createRoom,
    joinRoom,
    quickMatch,
    leaveRoom,
    startGame,
    playAgain,
    chooseWord,
    updateSettings,
    syncProfile,
    sendChat,
    emitStrokeStart,
    emitStrokeAppend,
    emitStrokeEnd,
    emitFill,
    emitUndo,
    emitClear,
  };
}
