import React from 'react';
import {
  Award,
  BarChart3,
  Boxes,
  CloudSun,
  Gift,
  Home,
  Layers,
  MapPin,
  PieChart,
  Settings,
  ShoppingBasket,
  Target,
  Users,
} from 'lucide-react';
import type {MenuId} from '../data/area7Data';

interface MenuIconProps {
  id: MenuId;
  className?: string;
}

export const MenuIcon: React.FC<MenuIconProps> = ({id, className = 'h-5 w-5'}) => {
  switch (id) {
    case 'ringkasan':
      return <Home className={className} />;
    case 'sales':
      return <BarChart3 className={className} />;
    case 'dunia':
      return <Layers className={className} />;
    case 'seg':
      return <PieChart className={className} />;
    case 'strat':
      return <Target className={className} />;
    case 'inc':
      return <Award className={className} />;
    case 'sid':
      return <Users className={className} />;
    case 'xmas':
      return <Gift className={className} />;
    case 'upt':
      return <ShoppingBasket className={className} />;
    case 'inv':
      return <Boxes className={className} />;
    case 'market':
      return <CloudSun className={className} />;
    case 'city':
      return <MapPin className={className} />;
    case 'setting':
      return <Settings className={className} />;
    default:
      return <Home className={className} />;
  }
};
