import { useEffect, useRef, useState } from 'react';
import {
  ArrowRight,
  Check,
  Clock,
  Coins,
  Copy,
  Crown,
  Pencil,
  Play,
  Send,
  Trophy,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { getShopItemOrDefault } from '../game/catalog';
import { formatTimer } from '../game/rules';
import type {
  BrushTool,
  CanvasAction,
  FillAction,
  PlayerProfile,
  RoomSnapshot,
  StrokeAction,
  StrokePoint,
} from '../game/types';
import { getCategoryLabel } from '../game/words';
import type { SocketCanvasListener } from '../hooks/useGameSocket';
import {
  sfxCloseGuess,
  sfxCorrectGuess,
  sfxRoundStart,
  sfxTick,
  sfxVictory,
} from '../utils/sound';
import { CanvasToolbar } from './CanvasToolbar';
import { DrawingCanvas, type DrawingCanvasHandle } from './DrawingCanvas';
import { PlayerAvatar } from './PlayerAvatar';

interface GameRoomViewProps {
  room: RoomSnapshot;
  profile: PlayerProfile;
  muted: boolean;
  onToggleMute: () => void;
  onLeave: () => void;
  onStartGame: () => void;
  onPlayAgain: () => void;
  onChooseWord: (word: string) => void;
  onSendChat: (text: string) => void;
  onRegisterCanvasListener: (listener: SocketCanvasListener | null) => void;
  onStrokeStart: (stroke: StrokeAction) => void;
  onStrokeAppend: (id: string, points: StrokePoint[]) => void;
  onStrokeEnd: (id: string) => void;
  onFill: (action: FillAction) => void;
  onUndo: () => void;
  onClear: () => void;
  onToast: (text: string, tone: 'info' | 'success' | 'error' | 'coin') => void;
}

export function GameRoomView({
  room,
  profile,
  muted,
  onToggleMute,
  onLeave,
  onStartGame,
  onPlayAgain,
  onChooseWord,
  onSendChat,
  onRegisterCanvasListener,
  onStrokeStart,
  onStrokeAppend,
  onStrokeEnd,
  onFill,
  onUndo,
  onClear,
  onToast,
}: GameRoomViewProps) {
  const canvasRef = useRef<DrawingCanvasHandle | null>(null);
  const chatEndRef = useRef<HTMLDivElement | null>(null);
  const lastPhaseRef = useRef(room.phase);
  const lastChatCountRef = useRef(room.chat.length);

  const [tool, setTool] = useState<BrushTool>('pen');
  const [color, setColor] = useState('#1C2434');
  const [size, setSize] = useState(9);
  const [brushStyle, setBrushStyle] = useState(profile.equipped.brush);
  const [mirror, setMirror] = useState(false);
  const [chatInput, setChatInput] = useState('');
  const [copied, setCopied] = useState(false);
  const [mobilePanel, setMobilePanel] = useState<'chat' | 'players'>('chat');

  const me = room.players.find((p) => p.id === room.yourId);
  const isHost = Boolean(me?.isHost);
  const isDrawer = Boolean(me?.isDrawer);
  const canDraw = room.phase === 'drawing' && isDrawer;
  const drawerPlayer = room.players.find((p) => p.id === room.drawerId);

  useEffect(() => {
    setBrushStyle(profile.equipped.brush);
  }, [profile.equipped.brush]);

  // Register live canvas listener so remote strokes stream straight to Canvas2D
  useEffect(() => {
    const listener: SocketCanvasListener = {
      onStrokeStart: (stroke: StrokeAction) => {
        canvasRef.current?.applyRemoteStrokeStart(stroke);
      },
      onStrokeAppend: (id: string, points: StrokePoint[]) => {
        canvasRef.current?.applyRemoteStrokeAppend(id, points);
      },
      onStrokeEnd: (id: string) => {
        canvasRef.current?.applyRemoteStrokeEnd(id);
      },
      onFill: (action: FillAction) => {
        canvasRef.current?.applyRemoteFill(action);
      },
      onClear: () => {
        canvasRef.current?.applyRemoteClear();
      },
      onSync: (strokes: CanvasAction[]) => {
        canvasRef.current?.applyRemoteSync(strokes);
      },
    };
    onRegisterCanvasListener(listener);
    // Sync initial strokes upon mount
    if (room.strokes.length > 0) {
      canvasRef.current?.applyRemoteSync(room.strokes);
    }
    return () => onRegisterCanvasListener(null);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [onRegisterCanvasListener]);

  // Auto-scroll chat & play gentle sound cues on phase/chat transitions
  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    if (room.chat.length > lastChatCountRef.current) {
      const latest = room.chat[room.chat.length - 1];
      if (latest.kind === 'correct') {
        sfxCorrectGuess(latest.rank ?? 1);
      } else if (latest.kind === 'close') {
        sfxCloseGuess();
      }
    }
    lastChatCountRef.current = room.chat.length;
  }, [room.chat]);

  useEffect(() => {
    if (lastPhaseRef.current !== room.phase) {
      if (room.phase === 'drawing') {
        sfxRoundStart();
      } else if (room.phase === 'game_over') {
        sfxVictory();
      }
      lastPhaseRef.current = room.phase;
    }
  }, [room.phase]);

  useEffect(() => {
    if (
      room.phase === 'drawing' &&
      room.timeRemaining > 0 &&
      room.timeRemaining <= 5
    ) {
      sfxTick();
    }
  }, [room.phase, room.timeRemaining]);

  const handleCopyCode = async () => {
    try {
      await navigator.clipboard.writeText(room.code);
      setCopied(true);
      onToast(`تم نسخ رمز الغرفة: ${room.code}`, 'success');
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      onToast(`رمز الغرفة: ${room.code}`, 'info');
    }
  };

  const handleChatSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = chatInput.trim();
    if (!trimmed) return;
    onSendChat(trimmed);
    setChatInput('');
  };

  const handleLocalUndo = () => {
    canvasRef.current?.undoLocal();
    onUndo();
  };

  const handleLocalClear = () => {
    canvasRef.current?.clearLocal();
    onClear();
  };

  const timerUrgent = room.phase === 'drawing' && room.timeRemaining <= 10;

  return (
    <div className="min-h-screen studio-grain flex flex-col">
      {/* Compact Game Shell HUD */}
      <header className="sticky top-0 z-20 bg-[#F7F3EB]/95 border-b border-[#DDD4C2] px-3 sm:px-6 py-2.5">
        <div className="max-w-[1440px] mx-auto flex items-center justify-between gap-2 sm:gap-4">
          {/* Leave + Room Code */}
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={onLeave}
              className="inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-lg bg-white border border-[#D9D0BE] text-xs sm:text-sm font-medium text-[#1C2434] hover:bg-[#EFEAE0] whitespace-nowrap cursor-pointer"
            >
              <ArrowRight className="w-4 h-4" />
              <span className="hidden sm:inline">خروج</span>
            </button>

            <button
              type="button"
              onClick={handleCopyCode}
              title="نسخ رمز الغرفة"
              className="inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-lg bg-white border border-[#D9D0BE] text-xs font-mono-num font-semibold text-[#1C2434] hover:border-[#B9AF9B] whitespace-nowrap cursor-pointer"
            >
              <span>{room.code}</span>
              {copied ? (
                <Check className="w-3.5 h-3.5 text-[#0E8275]" />
              ) : (
                <Copy className="w-3.5 h-3.5 text-[#6B7280]" />
              )}
            </button>
          </div>

          {/* Center Round + Word Hint */}
          <div className="flex flex-col items-center justify-center min-w-0 flex-1 text-center">
            {room.phase === 'waiting' && (
              <div className="text-sm font-display font-bold text-[#1C2434] truncate max-w-full">
                {room.settings.roomName} · {getCategoryLabel(room.settings.category)}
              </div>
            )}

            {room.phase === 'choosing' && (
              <div className="text-sm font-display font-bold text-[#1C2434] truncate max-w-full">
                {isDrawer
                  ? 'اختر كلمة للرسم الآن'
                  : `يختار ${drawerPlayer?.nickname ?? 'الرسام'} كلمة…`}
              </div>
            )}

            {room.phase === 'drawing' && (
              <div className="flex flex-col items-center">
                <div className="text-[11px] text-[#5A6272] flex items-center gap-1.5">
                  <span>
                    الجولة {room.round}/{room.settings.totalRounds}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span>
                    {isDrawer
                      ? 'الكلمة المطلوب رسمها'
                      : me?.hasGuessed
                        ? 'أحسنت! خمّنتها'
                        : `${room.wordLength} حروف`}
                  </span>
                </div>
                <div
                  className={`font-display text-lg sm:text-2xl font-bold tracking-wider leading-tight ${
                    isDrawer || me?.hasGuessed
                      ? 'text-[#0E8275]'
                      : 'text-[#1C2434]'
                  }`}
                  dir={isDrawer || me?.hasGuessed ? 'rtl' : 'rtl'}
                >
                  {room.secretWord ? room.secretWord : room.wordHint || '_ _ _'}
                </div>
              </div>
            )}

            {room.phase === 'round_end' && (
              <div className="text-sm font-display font-bold text-[#1C2434]">
                الكلمة كانت:{' '}
                <span className="text-[#0E8275]">
                  {room.lastRoundSummary?.word}
                </span>
              </div>
            )}

            {room.phase === 'game_over' && (
              <div className="text-sm font-display font-bold text-[#1C2434]">
                انتهت المباراة! النتائج النهائية
              </div>
            )}
          </div>

          {/* Timer + Mute */}
          <div className="flex items-center gap-2 shrink-0">
            <div
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border font-mono-num text-sm font-bold ${
                timerUrgent
                  ? 'bg-[#FDF2F0] border-[#D9482E] text-[#B8321A] animate-risha-shake'
                  : 'bg-white border-[#D9D0BE] text-[#1C2434]'
              }`}
              aria-label={`الوقت المتبقي ${room.timeRemaining} ثانية`}
            >
              <Clock className="w-4 h-4" />
              <span>{formatTimer(room.timeRemaining)}</span>
            </div>

            <button
              type="button"
              onClick={onToggleMute}
              aria-label={muted ? 'تشغيل الصوت' : 'كتم الصوت'}
              className="w-9 h-9 rounded-lg bg-white border border-[#D9D0BE] flex items-center justify-center text-[#1C2434] hover:bg-[#EFEAE0] cursor-pointer"
            >
              {muted ? (
                <VolumeX className="w-4 h-4" />
              ) : (
                <Volume2 className="w-4 h-4" />
              )}
            </button>
          </div>
        </div>
      </header>

      {/* Main 3-Column Arena */}
      <main className="flex-1 w-full max-w-[1440px] mx-auto p-3 sm:p-5 grid grid-cols-1 lg:grid-cols-[260px_minmax(0,1fr)_330px] gap-4 items-start">
        {/* Players Leaderboard (Desktop Right in RTL) */}
        <aside className="hidden lg:flex flex-col gap-2.5 studio-card rounded-2xl p-3">
          <div className="flex items-center justify-between px-1 pb-1 border-b border-[#EEE7D8]">
            <h2 className="font-display text-base font-bold text-[#1C2434]">
              اللاعبون ({room.players.length}/{room.settings.maxPlayers})
            </h2>
          </div>

          <div className="flex flex-col gap-2 max-h-[540px] overflow-y-auto studio-scroll">
            {room.players.map((p, idx) => {
              const titleItem = getShopItemOrDefault(p.equipped.title, 'title');
              const bannerItem = getShopItemOrDefault(p.equipped.banner, 'banner');
              return (
                <div
                  key={p.id}
                  className={`relative overflow-hidden rounded-xl border p-2.5 flex items-center justify-between gap-2 ${
                    p.hasGuessed
                      ? 'border-[#0E8275]'
                      : p.isDrawer
                        ? 'border-[#D9482E]'
                        : 'border-[#E5DEC9]'
                  }`}
                >
                  {/* Subtle banner wash */}
                  {bannerItem.bannerImage ? (
                    <img
                      src={bannerItem.bannerImage}
                      alt=""
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-0 w-full h-full object-cover scale-[1.28] opacity-18"
                    />
                  ) : (
                    <div
                      className="pointer-events-none absolute inset-0 opacity-40"
                      style={{ background: bannerItem.previewBg ?? '#FAF7F2' }}
                      aria-hidden="true"
                    />
                  )}
                  <div className="relative flex items-center gap-2.5 min-w-0">
                    <span className="text-xs font-mono-num font-bold text-[#5A6272] w-4 text-center shrink-0">
                      {idx + 1}
                    </span>
                    <PlayerAvatar
                      avatarId={p.equipped.avatar}
                      frameId={p.equipped.frame}
                      size="sm"
                    />
                    <div className="min-w-0">
                      <div className="text-sm font-semibold text-[#1C2434] truncate flex items-center gap-1">
                        <span className="truncate">{p.nickname}</span>
                        {p.id === room.yourId && (
                          <span className="text-[11px] font-normal text-[#6B7280]">
                            (أنت)
                          </span>
                        )}
                      </div>
                      <div className="text-[11px] text-[#5A6272] truncate flex items-center gap-1">
                        {p.isDrawer ? (
                          <span className="inline-flex items-center gap-1 text-[#B8321A] font-medium">
                            <Pencil className="w-3 h-3" />
                            يرسم الآن
                          </span>
                        ) : p.hasGuessed ? (
                          <span className="text-[#0E8275] font-medium">
                            خمّن #{p.guessRank}
                          </span>
                        ) : (
                          <span>{titleItem.name}</span>
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="relative text-left shrink-0">
                    <div className="font-mono-num text-sm font-bold text-[#1C2434]">
                      {p.score}
                    </div>
                    {p.roundScore > 0 && room.phase === 'round_end' && (
                      <div className="font-mono-num text-[11px] text-[#0E8275] font-semibold">
                        +{p.roundScore}
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </aside>

        {/* Center Canvas Stage */}
        <section className="flex flex-col gap-3 min-w-0">
          <div className="relative">
            <DrawingCanvas
              ref={canvasRef}
              canDraw={canDraw}
              tool={tool}
              color={color}
              size={size}
              brushStyle={brushStyle}
              mirror={mirror}
              onLocalStrokeStart={onStrokeStart}
              onLocalStrokeAppend={onStrokeAppend}
              onLocalStrokeEnd={onStrokeEnd}
              onLocalFill={onFill}
            />

            {/* Phase Overlays */}
            {room.phase === 'waiting' && (
              <div className="absolute inset-0 bg-[#FAF7F2]/94 rounded-xl border border-[#D9D0BE] flex flex-col items-center justify-center p-6 text-center gap-4 animate-risha-pop">
                <div className="text-xs font-medium text-[#5A6272]">
                  {room.settings.isPrivate ? 'غرفة خاصة' : 'غرفة عامة'} ·{' '}
                  {room.settings.totalRounds} جولات · {room.settings.drawTimeSec}{' '}
                  ثانية
                </div>
                <div>
                  <div className="text-sm text-[#4B5364] mb-1">
                    شارك رمز الغرفة مع أصدقائك
                  </div>
                  <button
                    type="button"
                    onClick={handleCopyCode}
                    className="inline-flex items-center gap-3 px-6 py-2.5 rounded-xl bg-white border border-[#CFC6B2] hover:border-[#D9482E] transition-colors cursor-pointer"
                  >
                    <span className="font-mono-num text-3xl sm:text-4xl font-bold tracking-[0.22em] text-[#1C2434]">
                      {room.code}
                    </span>
                    <Copy className="w-5 h-5 text-[#5A6272]" />
                  </button>
                </div>

                {isHost ? (
                  <button
                    type="button"
                    data-start="true"
                    onClick={onStartGame}
                    className="inline-flex items-center gap-2 px-8 py-3.5 rounded-xl bg-[#D9482E] hover:bg-[#BE3B24] text-white font-display font-bold text-lg shadow-sm transition-colors cursor-pointer"
                  >
                    <Play className="w-5 h-5 fill-current" />
                    <span>ابدأ اللعب الآن</span>
                  </button>
                ) : (
                  <p className="text-sm font-medium text-[#5A6272]">
                    بانتظار المضيف لبدء الجولة…
                  </p>
                )}

                {room.players.length === 1 && (
                  <p className="text-xs text-[#6B7280] max-w-sm">
                    يمكنك البدء مباشرة للتجربة، أو فتح نافذة ثانية والانضمام بنفس
                    الرمز للعب معاً فوراً!
                  </p>
                )}
              </div>
            )}

            {room.phase === 'choosing' && (
              <div className="absolute inset-0 bg-[#1C2434]/90 rounded-xl flex flex-col items-center justify-center p-6 text-center gap-5 animate-risha-pop">
                {isDrawer && room.wordChoices ? (
                  <>
                    <div className="text-xs font-medium text-[#CBD4E1]">
                      الجولة {room.round} من {room.settings.totalRounds} · {getCategoryLabel(room.settings.category)}
                    </div>
                    <h3 className="font-display text-2xl sm:text-3xl font-bold text-[#FAF6EE]">
                      اختر الكلمة التي سترسمها
                    </h3>
                    <div className="flex flex-wrap items-center justify-center gap-3">
                      {room.wordChoices.map((word) => (
                        <button
                          key={word}
                          type="button"
                          onClick={() => onChooseWord(word)}
                          className="px-7 py-3.5 rounded-xl bg-white hover:bg-[#D9482E] hover:text-white text-[#1C2434] font-display text-xl font-bold shadow-md transition-colors cursor-pointer"
                        >
                          {word}
                        </button>
                      ))}
                    </div>
                  </>
                ) : (
                  <div className="flex flex-col items-center gap-2 text-[#FAF6EE]">
                    <Pencil className="w-8 h-8 text-[#F2B84B]" />
                    <h3 className="font-display text-2xl font-bold">
                      {drawerPlayer?.nickname ?? 'الرسام'} يختار الكلمة…
                    </h3>
                    <p className="text-sm text-[#DCE1EA]">
                      استعد للتخمين في الدردشة فور بدء الرسم!
                    </p>
                  </div>
                )}
              </div>
            )}

            {room.phase === 'round_end' && room.lastRoundSummary && (
              <div className="absolute inset-0 bg-[#FAF7F2]/94 rounded-xl border border-[#D9D0BE] flex flex-col items-center justify-center p-6 text-center gap-4 animate-risha-pop">
                <div className="text-xs font-medium text-[#5A6272]">
                  {room.lastRoundSummary.reason === 'all_guessed'
                    ? 'خمّن الجميع الكلمة!'
                    : 'انتهت الجولة'}
                </div>
                <div className="font-display text-3xl font-bold text-[#1C2434]">
                  الكلمة:{' '}
                  <span className="text-[#0E8275]">
                    {room.lastRoundSummary.word}
                  </span>
                </div>

                {room.lastRoundSummary.guessers.length === 0 ? (
                  <p className="text-sm text-[#5A6272]">
                    لم يخمّن أحد الكلمة في هذه الجولة.
                  </p>
                ) : (
                  <div className="w-full max-w-sm flex flex-col gap-1.5 text-sm">
                    {room.lastRoundSummary.guessers.slice(0, 5).map((g) => (
                      <div
                        key={g.playerId}
                        className="flex items-center justify-between px-4 py-2 rounded-lg bg-white border border-[#E2DAC8]"
                      >
                        <span className="font-semibold text-[#1C2434]">
                          المركز {g.rank}: {g.nickname}
                        </span>
                        <span className="font-mono-num text-[#0E8275] font-bold">
                          +{g.points} · +{g.coins} كوين
                        </span>
                      </div>
                    ))}
                  </div>
                )}

                {room.lastRoundSummary.drawerPoints > 0 && (
                  <div className="text-xs text-[#5A6272]">
                    مكافأة الرسام ({room.lastRoundSummary.drawerName}): +
                    {room.lastRoundSummary.drawerPoints} نقطة
                  </div>
                )}
              </div>
            )}

            {room.phase === 'game_over' && (
              <div className="absolute inset-0 bg-[#FAF7F2]/96 rounded-xl border border-[#D9D0BE] flex flex-col items-center justify-center p-6 text-center gap-5 animate-risha-pop overflow-y-auto">
                <div className="flex items-center gap-2 text-[#C98A18]">
                  <Trophy className="w-7 h-7" />
                  <h2 className="font-display text-3xl font-bold text-[#1C2434]">
                    النتائج النهائية
                  </h2>
                </div>

                <div className="w-full max-w-md flex flex-col gap-2">
                  {room.players.slice(0, 5).map((p, idx) => (
                    <div
                      key={p.id}
                      className={`flex items-center justify-between px-4 py-3 rounded-xl border ${
                        idx === 0
                          ? 'bg-[#FFF8E6] border-[#E0B956]'
                          : 'bg-white border-[#E2DAC8]'
                      }`}
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <span className="w-6 font-mono-num font-bold text-base text-[#1C2434]">
                          {idx === 0 ? (
                            <Crown className="w-5 h-5 text-[#C98A18]" />
                          ) : (
                            idx + 1
                          )}
                        </span>
                        <PlayerAvatar
                          avatarId={p.equipped.avatar}
                          frameId={p.equipped.frame}
                          size="sm"
                        />
                        <span className="font-semibold text-[#1C2434] truncate">
                          {p.nickname}
                        </span>
                      </div>
                      <div className="flex items-center gap-3 shrink-0">
                        <span className="font-mono-num font-bold text-[#1C2434]">
                          {p.score}
                        </span>
                        {room.winnerCoins && room.winnerCoins[p.id] > 0 && (
                          <span className="inline-flex items-center gap-1 text-xs font-mono-num font-semibold text-[#9A680E]">
                            <Coins className="w-3.5 h-3.5" />+
                            {room.winnerCoins[p.id]}
                          </span>
                        )}
                      </div>
                    </div>
                  ))}
                </div>

                <div className="flex flex-wrap items-center justify-center gap-3">
                  {isHost && (
                    <button
                      type="button"
                      data-start="true"
                      onClick={onPlayAgain}
                      className="px-6 py-3 rounded-xl bg-[#D9482E] hover:bg-[#BE3B24] text-white font-display font-bold text-base cursor-pointer"
                    >
                      العب جولة أخرى
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={onLeave}
                    className="px-5 py-3 rounded-xl bg-white border border-[#CFC6B2] hover:bg-[#EFEAE0] text-[#1C2434] font-semibold text-sm cursor-pointer"
                  >
                    العودة للرئيسية
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* Drawing Toolbar (visible to drawer only while drawing) */}
          {canDraw && (
            <CanvasToolbar
              tool={tool}
              onToolChange={setTool}
              color={color}
              onColorChange={setColor}
              size={size}
              onSizeChange={setSize}
              brushStyle={brushStyle}
              onBrushStyleChange={setBrushStyle}
              ownedItems={profile.ownedItems}
              mirror={mirror}
              onToggleMirror={() => setMirror((m) => !m)}
              onUndo={handleLocalUndo}
              onClear={handleLocalClear}
            />
          )}

          {/* Mobile Tab Switch for Chat / Players */}
          <div className="flex lg:hidden items-center gap-1 p-1 rounded-xl bg-[#EAE2D3]">
            <button
              type="button"
              onClick={() => setMobilePanel('chat')}
              className={`flex-1 py-2 rounded-lg text-sm font-semibold cursor-pointer ${
                mobilePanel === 'chat'
                  ? 'bg-white text-[#1C2434] shadow-xs'
                  : 'text-[#5A6272]'
              }`}
            >
              دردشة التخمين
            </button>
            <button
              type="button"
              onClick={() => setMobilePanel('players')}
              className={`flex-1 py-2 rounded-lg text-sm font-semibold cursor-pointer ${
                mobilePanel === 'players'
                  ? 'bg-white text-[#1C2434] shadow-xs'
                  : 'text-[#5A6272]'
              }`}
            >
              اللاعبون ({room.players.length})
            </button>
          </div>
        </section>

        {/* Guessing & Chat Panel (Left in RTL) */}
        <aside
          className={`studio-card rounded-2xl flex flex-col h-[460px] lg:h-[620px] overflow-hidden ${
            mobilePanel === 'players' ? 'hidden lg:flex' : 'flex'
          }`}
        >
          <div className="px-4 py-3 border-b border-[#EEE7D8] bg-white flex items-center justify-between">
            <h2 className="font-display text-base font-bold text-[#1C2434]">
              دردشة التخمين
            </h2>
            <span className="text-[11px] text-[#6B7280]">
              {room.phase === 'drawing' && !isDrawer && !me?.hasGuessed
                ? 'اكتب الكلمة هنا'
                : 'مباشر'}
            </span>
          </div>

          <div
            className="flex-1 overflow-y-auto p-3 flex flex-col gap-2 studio-scroll bg-[#FAF7F2]/60"
            data-testid="chat-feed"
          >
            {room.chat.map((msg) => {
              if (msg.kind === 'correct') {
                return (
                  <div
                    key={msg.id}
                    className="rounded-xl px-3 py-2 bg-[#E6F4F2] border border-[#9FD1C9] text-xs font-semibold text-[#0A554C]"
                  >
                    {msg.text}
                  </div>
                );
              }
              if (msg.kind === 'close') {
                return (
                  <div
                    key={msg.id}
                    className="rounded-xl px-3 py-2 bg-[#FEF3DA] border border-[#EBC978] text-xs font-semibold text-[#7A4F09]"
                  >
                    {msg.text}
                  </div>
                );
              }
              if (
                msg.kind === 'system' ||
                msg.kind === 'join' ||
                msg.kind === 'leave'
              ) {
                return (
                  <div
                    key={msg.id}
                    className="text-xs text-[#5A6272] px-2 py-1 text-center"
                  >
                    {msg.text}
                  </div>
                );
              }

              const bubble = getShopItemOrDefault(msg.bubbleStyle, 'bubble');
              return (
                <div
                  key={msg.id}
                  className="rounded-xl px-3 py-2 border text-sm leading-snug break-words"
                  style={{
                    backgroundColor: bubble.bubbleBg,
                    color: bubble.bubbleText,
                    borderColor: bubble.bubbleBorder,
                  }}
                >
                  <span className="font-bold ml-1.5 text-xs opacity-85">
                    {msg.senderName}
                    {msg.kind === 'guessed_chat' ? ' (خمّن)' : ''}:
                  </span>
                  <span>{msg.text}</span>
                </div>
              );
            })}
            <div ref={chatEndRef} />
          </div>

          <form
            onSubmit={handleChatSubmit}
            className="p-2.5 border-t border-[#EEE7D8] bg-white flex items-center gap-2"
          >
            <input
              type="text"
              maxLength={120}
              value={chatInput}
              onChange={(e) => setChatInput(e.target.value)}
              placeholder={
                room.phase === 'drawing' && !isDrawer && !me?.hasGuessed
                  ? 'اكتب تخمينك هنا…'
                  : room.phase === 'drawing' && (isDrawer || me?.hasGuessed)
                    ? 'دردش مع من خمّنوا…'
                    : 'اكتب رسالة…'
              }
              aria-label="حقل الدردشة والتخمين"
              className="flex-1 min-w-0 px-3 py-2.5 rounded-xl bg-[#FAF7F2] border border-[#D9D0BE] text-sm text-[#1C2434] focus:border-[#D9482E] focus:outline-none"
            />
            <button
              type="submit"
              aria-label="إرسال"
              className="w-10 h-10 rounded-xl bg-[#1C2434] hover:bg-[#D9482E] text-white flex items-center justify-center shrink-0 transition-colors cursor-pointer"
            >
              <Send className="w-4 h-4 rotate-180" />
            </button>
          </form>
        </aside>

        {/* Mobile Players List */}
        {mobilePanel === 'players' && (
          <div className="lg:hidden studio-card rounded-2xl p-3 flex flex-col gap-2">
            {room.players.map((p, idx) => (
              <div
                key={p.id}
                className="flex items-center justify-between gap-2 p-2.5 rounded-xl bg-[#FAF7F2] border border-[#E5DEC9]"
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <span className="font-mono-num text-xs font-bold text-[#5A6272] w-4">
                    {idx + 1}
                  </span>
                  <PlayerAvatar
                    avatarId={p.equipped.avatar}
                    frameId={p.equipped.frame}
                    size="sm"
                  />
                  <span className="text-sm font-semibold text-[#1C2434] truncate">
                    {p.nickname}
                  </span>
                </div>
                <span className="font-mono-num text-sm font-bold text-[#1C2434]">
                  {p.score}
                </span>
              </div>
            ))}
          </div>
        )}
      </main>
    </div>
  );
}
