import {
  BookOpen,
  Bus,
  Gamepad2,
  Home,
  MoreHorizontal,
  Utensils,
} from 'lucide-react';
import type { CategoryId } from '../../types/budget';

interface CategoryIconProps {
  category: CategoryId;
  className?: string;
}

export function CategoryIcon({ category, className = 'w-4 h-4' }: CategoryIconProps) {
  switch (category) {
    case 'food':
      return <Utensils className={className} aria-hidden="true" />;
    case 'transport':
      return <Bus className={className} aria-hidden="true" />;
    case 'dorm_home':
      return <Home className={className} aria-hidden="true" />;
    case 'study':
      return <BookOpen className={className} aria-hidden="true" />;
    case 'leisure':
      return <Gamepad2 className={className} aria-hidden="true" />;
    case 'other':
    default:
      return <MoreHorizontal className={className} aria-hidden="true" />;
  }
}
