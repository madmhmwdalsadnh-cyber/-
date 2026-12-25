import { useEffect, useRef, useState } from 'react';
import {
  ArrowRight,
  Download,
  Images,
  Save,
  Trash2,
} from 'lucide-react';
import type { BrushTool, PlayerProfile } from '../game/types';
import {
  deleteDrawingFromGallery,
  loadLocalGallery,
  saveDrawingToGallery,
  type SavedDrawing,
} from '../utils/storage';
import { CanvasToolbar } from './CanvasToolbar';
import { DrawingCanvas, type DrawingCanvasHandle } from './DrawingCanvas';

interface FreeDrawStudioProps {
  profile: PlayerProfile;
  onBack: () => void;
  onToast: (text: string, tone: 'info' | 'success' | 'error' | 'coin') => void;
}

export function FreeDrawStudio({
  profile,
  onBack,
  onToast,
}: FreeDrawStudioProps) {
  const canvasRef = useRef<DrawingCanvasHandle | null>(null);
  const [tool, setTool] = useState<BrushTool>('pen');
  const [color, setColor] = useState('#1C2434');
  const [size, setSize] = useState(9);
  const [brushStyle, setBrushStyle] = useState(profile.equipped.brush);
  const [mirror, setMirror] = useState(false);
  const [title, setTitle] = useState('');
  const [gallery, setGallery] = useState<SavedDrawing[]>(() => loadLocalGallery());
  const [showGallery, setShowGallery] = useState(false);

  useEffect(() => {
    setBrushStyle(profile.equipped.brush);
  }, [profile.equipped.brush]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') {
        e.preventDefault();
        canvasRef.current?.undoLocal();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const handleSave = () => {
    const url = canvasRef.current?.exportPng();
    if (!url) return;
    const next = saveDrawingToGallery(title || 'لوحة حرة', url);
    setGallery(next);
    setTitle('');
    onToast('تم حفظ الرسمة في معرضك.', 'success');
  };

  const handleDownload = () => {
    const url = canvasRef.current?.exportPng();
    if (!url) return;
    const a = document.createElement('a');
    a.href = url;
    a.download = `${(title.trim() || 'risha-drawing').replace(/\s+/g, '-')}.png`;
    a.click();
  };

  const handleDelete = (id: string) => {
    setGallery(deleteDrawingFromGallery(id));
  };

  return (
    <div className="min-h-screen studio-grain flex flex-col">
      {/* Compact Game Toolbar */}
      <div className="sticky top-0 z-20 bg-[#F7F3EB]/95 border-b border-[#DDD4C2] px-4 sm:px-6 py-3">
        <div className="max-w-5xl mx-auto flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={onBack}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-white border border-[#D9D0BE] text-sm font-medium text-[#1C2434] hover:bg-[#F1EBE0] cursor-pointer whitespace-nowrap"
            >
              <ArrowRight className="w-4 h-4" />
              <span>الرئيسية</span>
            </button>
            <h1 className="font-display text-xl font-bold text-[#1C2434]">
              نمط الرسم الحر
            </h1>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setShowGallery((prev) => !prev)}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-sm font-medium border transition-colors whitespace-nowrap cursor-pointer ${
                showGallery
                  ? 'bg-[#1C2434] text-white border-[#1C2434]'
                  : 'bg-white text-[#1C2434] border-[#D9D0BE] hover:bg-[#F1EBE0]'
              }`}
            >
              <Images className="w-4 h-4" />
              <span>معرضي ({gallery.length})</span>
            </button>
            <button
              type="button"
              onClick={handleDownload}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-white border border-[#D9D0BE] text-sm font-medium text-[#1C2434] hover:bg-[#F1EBE0] whitespace-nowrap cursor-pointer"
            >
              <Download className="w-4 h-4" />
              <span className="hidden sm:inline">تنزيل PNG</span>
            </button>
          </div>
        </div>
      </div>

      <main className="flex-1 w-full max-w-5xl mx-auto px-4 sm:px-6 py-5 flex flex-col gap-4">
        <DrawingCanvas
          ref={canvasRef}
          canDraw
          tool={tool}
          color={color}
          size={size}
          brushStyle={brushStyle}
          mirror={mirror}
        />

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
          onUndo={() => canvasRef.current?.undoLocal()}
          onClear={() => canvasRef.current?.clearLocal()}
        />

        {/* Save row */}
        <div className="studio-card rounded-xl p-3 flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
          <input
            type="text"
            maxLength={40}
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="عنوان رسمتك (مثال: شمس الصباح)"
            className="flex-1 px-3.5 py-2.5 rounded-lg bg-[#FAF7F2] border border-[#D9D0BE] text-sm text-[#1C2434]"
          />
          <button
            type="button"
            onClick={handleSave}
            className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-lg bg-[#0E8275] hover:bg-[#0B6D62] text-white text-sm font-semibold whitespace-nowrap cursor-pointer"
          >
            <Save className="w-4 h-4" />
            <span>حفظ في المعرض</span>
          </button>
        </div>

        {/* Saved Gallery Drawer */}
        {showGallery && (
          <section className="studio-card rounded-2xl p-4 flex flex-col gap-3">
            <h2 className="font-display text-lg font-bold text-[#1C2434]">
              رسوماتك المحفوظة
            </h2>
            {gallery.length === 0 ? (
              <p className="text-sm text-[#5A6272] py-6 text-center">
                لم تحفظ أي رسمة بعد. ارسم لوحة واضغط "حفظ في المعرض".
              </p>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
                {gallery.map((item) => (
                  <div
                    key={item.id}
                    className="rounded-xl overflow-hidden border border-[#DFD7C6] bg-white flex flex-col"
                  >
                    <img
                      src={item.dataUrl}
                      alt={item.title}
                      className="w-full aspect-[16/10] object-cover bg-white"
                    />
                    <div className="px-3 py-2 flex items-center justify-between gap-2 border-t border-[#EEE7D8]">
                      <span className="text-xs font-semibold text-[#1C2434] truncate">
                        {item.title}
                      </span>
                      <button
                        type="button"
                        onClick={() => handleDelete(item.id)}
                        aria-label={`حذف ${item.title}`}
                        className="p-1.5 rounded-md text-[#B8321A] hover:bg-[#FDF2F0] cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>
        )}
      </main>
    </div>
  );
}
