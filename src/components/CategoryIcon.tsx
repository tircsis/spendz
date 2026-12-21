import {
  Briefcase,
  Car,
  Coffee,
  Gamepad2,
  HeartPulse,
  Home,
  Landmark,
  LineChart,
  Package,
  PiggyBank,
  PlusCircle,
  Repeat,
  ShieldCheck,
  ShoppingBag,
  ShoppingCart,
  TrendingUp,
  UtensilsCrossed,
  Wallet,
  Zap,
  type LucideIcon,
} from 'lucide-react';

const ICON_MAP: Record<string, LucideIcon> = {
  Home,
  ShoppingCart,
  UtensilsCrossed,
  Car,
  HeartPulse,
  Gamepad2,
  Repeat,
  Package,
  Coffee,
  ShoppingBag,
  Zap,
  Wallet,
  Briefcase,
  TrendingUp,
  PlusCircle,
  ShieldCheck,
  Landmark,
  LineChart,
  PiggyBank,
};

interface CategoryIconProps {
  name: string;
  size?: number;
  className?: string;
  strokeWidth?: number;
}

export function CategoryIcon({
  name,
  size = 20,
  className = '',
  strokeWidth = 2,
}: CategoryIconProps) {
  const Icon = ICON_MAP[name] ?? Package;
  return <Icon size={size} className={className} strokeWidth={strokeWidth} />;
}
