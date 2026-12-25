import {
  Brush,
  Compass,
  Crown,
  Feather,
  Palette,
  Zap,
} from 'lucide-react';
import { getShopItemOrDefault } from '../game/catalog';

interface PlayerAvatarProps {
  avatarId?: string;
  frameId?: string;
  size?: 'sm' | 'md' | 'lg' | 'xl';
  className?: string;
}

const SIZE_MAP = {
  sm: { box: 'w-9 h-9', icon: 'w-4 h-4' },
  md: { box: 'w-11 h-11', icon: 'w-5 h-5' },
  lg: { box: 'w-14 h-14', icon: 'w-7 h-7' },
  xl: { box: 'w-20 h-20', icon: 'w-9 h-9' },
};

export function PlayerAvatar({
  avatarId,
  frameId,
  size = 'md',
  className = '',
}: PlayerAvatarProps) {
  const avatar = getShopItemOrDefault(avatarId, 'avatar');
  const frame = getShopItemOrDefault(frameId, 'frame');
  const dims = SIZE_MAP[size];

  const renderGlyph = () => {
    const cls = `${dims.icon} text-[#FAF6EE]`;
    switch (avatar.avatarGlyph) {
      case 'palette':
        return <Palette className={cls} strokeWidth={2} />;
      case 'feather':
        return <Feather className={cls} strokeWidth={2} />;
      case 'crown':
        return <Crown className={cls} strokeWidth={2} />;
      case 'compass':
        return <Compass className={cls} strokeWidth={2} />;
      case 'zap':
        return <Zap className={cls} strokeWidth={2} />;
      case 'brush':
      default:
        return <Brush className={cls} strokeWidth={2} />;
    }
  };

  return (
    <div
      className={`relative shrink-0 rounded-full flex items-center justify-center ${dims.box} ${frame.borderClass ?? ''} ${className}`}
      style={{ backgroundColor: avatar.avatarBg ?? '#1C2434' }}
      aria-hidden="true"
    >
      {renderGlyph()}
    </div>
  );
}
