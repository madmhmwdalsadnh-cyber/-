import {
  Eraser,
  FlipHorizontal2,
  Highlighter,
  PaintBucket,
  Pencil,
  SprayCan,
  Trash2,
  Undo2,
} from 'lucide-react';
import { getShopItemOrDefault, SHOP_CATALOG } from '../game/catalog';
import type { BrushTool } from '../game/types';

export const STUDIO_PALETTE = [
  '#1C2434',
  '#5B6472',
  '#FFFFFF',
  '#D9482E',
  '#EA7A3E',
  '#EAB308',
  '#228B54',
  '#0E8275',
  '#2563EB',
  '#6D28D9',
  '#C0267D',
  '#8B5A2B',
];

const BRUSH_SIZES = [
  { label: 'رفيع', value: 4 },
  { label: 'متوسط', value: 9 },
  { label: 'عريض', value: 18 },
  { label: 'ضخم', value: 28 },
];

interface CanvasToolbarProps {
  tool: BrushTool;
  onToolChange: (tool: BrushTool) => void;
  color: string;
  onColorChange: (color: string) => void;
  size: number;
  onSizeChange: (size: number) => void;
  brushStyle: string;
  onBrushStyleChange: (id: string) => void;
  ownedItems: string[];
  mirror: boolean;
  onToggleMirror: () => void;
  onUndo: () => void;
  onClear: () => void;
  disabled?: boolean;
}

export function CanvasToolbar({
  tool,
  onToolChange,
  color,
  onColorChange,
  size,
  onSizeChange,
  brushStyle,
  onBrushStyleChange,
  ownedItems,
  mirror,
  onToggleMirror,
  onUndo,
  onClear,
  disabled = false,
}: CanvasToolbarProps) {
  const unlockedBrushes = SHOP_CATALOG.filter(
    (item) => item.slot === 'brush' && ownedItems.includes(item.id),
  );
  const activeBrush = getShopItemOrDefault(brushStyle, 'brush');

  const toolButtons: Array<{
    id: BrushTool;
    label: string;
    icon: React.ReactNode;
  }> = [
    { id: 'pen', label: 'قلم', icon: <Pencil className="w-4 h-4" /> },
    { id: 'marker', label: 'تظليل', icon: <Highlighter className="w-4 h-4" /> },
    { id: 'spray', label: 'رشاش', icon: <SprayCan className="w-4 h-4" /> },
    { id: 'fill', label: 'تعبئة', icon: <PaintBucket className="w-4 h-4" /> },
    { id: 'eraser', label: 'ممحاة', icon: <Eraser className="w-4 h-4" /> },
  ];

  return (
    <div
      className={`studio-card rounded-xl p-3 flex flex-col gap-3 ${
        disabled ? 'opacity-60 pointer-events-none' : ''
      }`}
    >
      {/* Row 1: Colors + Custom picker */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1.5">
          {STUDIO_PALETTE.map((swatch) => {
            const active = tool !== 'eraser' && color.toLowerCase() === swatch.toLowerCase();
            return (
              <button
                key={swatch}
                type="button"
                aria-label={`اختر اللون ${swatch}`}
                onClick={() => {
                  onColorChange(swatch);
                  if (tool === 'eraser') onToolChange('pen');
                }}
                className={`w-7 h-7 rounded-full transition-transform cursor-pointer border ${
                  swatch === '#FFFFFF' ? 'border-[#C8BFA9]' : 'border-black/15'
                } ${
                  active ? 'scale-110 ring-2 ring-[#1C2434] ring-offset-2' : 'hover:scale-105'
                }`}
                style={{ backgroundColor: swatch }}
              />
            );
          })}
          <label
            className="w-7 h-7 rounded-full border border-[#C8BFA9] cursor-pointer overflow-hidden flex items-center justify-center bg-[conic-gradient(from_0deg,#D9482E,#EAB308,#0E8275,#2563EB,#C0267D,#D9482E)]"
            title="لون مخصص"
          >
            <span className="sr-only">اختيار لون مخصص</span>
            <input
              type="color"
              value={color}
              onChange={(e) => {
                onColorChange(e.target.value);
                if (tool === 'eraser') onToolChange('pen');
              }}
              className="opacity-0 w-full h-full cursor-pointer"
            />
          </label>
        </div>

        {/* Special brush selector if player owns more than 1 */}
        {unlockedBrushes.length > 1 && (
          <div className="flex items-center gap-2">
            <label htmlFor="brush-style-select" className="text-xs text-[#5A6272] whitespace-nowrap">
              نمط الريشة:
            </label>
            <select
              id="brush-style-select"
              value={activeBrush.id}
              onChange={(e) => onBrushStyleChange(e.target.value)}
              className="text-xs font-medium bg-[#F7F3EB] border border-[#D9D0BE] rounded-lg px-2.5 py-1.5 text-[#1C2434] cursor-pointer"
            >
              {unlockedBrushes.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.name}
                </option>
              ))}
            </select>
          </div>
        )}
      </div>

      {/* Row 2: Tools, Sizes, Mirror, Undo, Clear */}
      <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-[#EAE2D3]">
        <div className="flex items-center gap-1 bg-[#F4EFE5] p-1 rounded-lg">
          {toolButtons.map((btn) => {
            const active = tool === btn.id;
            return (
              <button
                key={btn.id}
                type="button"
                aria-label={btn.label}
                aria-pressed={active}
                onClick={() => onToolChange(btn.id)}
                className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  active
                    ? 'bg-[#1C2434] text-[#FAF6EE]'
                    : 'text-[#444C5C] hover:bg-white/70'
                }`}
              >
                {btn.icon}
                <span className="hidden sm:inline">{btn.label}</span>
              </button>
            );
          })}
        </div>

        <div className="flex items-center gap-1.5">
          {BRUSH_SIZES.map((preset) => {
            const active = size === preset.value;
            return (
              <button
                key={preset.value}
                type="button"
                aria-label={`حجم الفرشاة ${preset.label}`}
                aria-pressed={active}
                onClick={() => onSizeChange(preset.value)}
                className={`w-8 h-8 rounded-lg flex items-center justify-center transition-colors cursor-pointer border ${
                  active
                    ? 'bg-[#1C2434] border-[#1C2434]'
                    : 'bg-[#FAF7F2] border-[#E0D8C7] hover:border-[#B9AF9B]'
                }`}
              >
                <span
                  className="rounded-full block"
                  style={{
                    width: Math.max(5, Math.min(18, preset.value * 0.65)),
                    height: Math.max(5, Math.min(18, preset.value * 0.65)),
                    backgroundColor: active ? '#FAF6EE' : '#1C2434',
                  }}
                />
              </button>
            );
          })}
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            aria-label="رسم متناظر"
            aria-pressed={mirror}
            onClick={onToggleMirror}
            title="وضع التناظر"
            className={`px-2.5 py-1.5 rounded-lg text-xs font-medium border flex items-center gap-1 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              mirror
                ? 'bg-[#0E8275] text-white border-[#0E8275]'
                : 'bg-[#FAF7F2] text-[#444C5C] border-[#E0D8C7] hover:bg-[#EFEAE0]'
            }`}
          >
            <FlipHorizontal2 className="w-4 h-4" />
            <span className="hidden md:inline">تناظر</span>
          </button>

          <button
            type="button"
            aria-label="تراجع"
            onClick={onUndo}
            title="تراجع عن آخر خطوة"
            className="px-2.5 py-1.5 rounded-lg text-xs font-medium border border-[#E0D8C7] bg-[#FAF7F2] text-[#1C2434] hover:bg-[#EFEAE0] flex items-center gap-1 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Undo2 className="w-4 h-4" />
            <span className="hidden md:inline">تراجع</span>
          </button>

          <button
            type="button"
            aria-label="مسح اللوحة"
            onClick={onClear}
            title="مسح كامل اللوحة"
            className="px-2.5 py-1.5 rounded-lg text-xs font-medium border border-[#E8C4BD] bg-[#FDF2F0] text-[#B8321A] hover:bg-[#F9E1DC] flex items-center gap-1 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Trash2 className="w-4 h-4" />
            <span className="hidden md:inline">مسح</span>
          </button>
        </div>
      </div>
    </div>
  );
}
