import React from 'react';
import {
  Award,
  BriefcaseBusiness,
  Compass,
  Factory,
  FileText,
  HeartHandshake,
  Landmark,
  Laptop,
  Megaphone,
  MessageSquare,
  ShieldCheck,
  Target,
  TrendingUp,
  UserCheck,
  Users,
} from 'lucide-react';

const iconMap = {
  Award,
  BriefcaseBusiness,
  Compass,
  Factory,
  FileText,
  HeartHandshake,
  Landmark,
  Laptop,
  Megaphone,
  MessageSquare,
  ShieldCheck,
  Target,
  TrendingUp,
  UserCheck,
  Users,
};

export default function Icon({ name, size = 20, className }) {
  const Component = iconMap[name] || BriefcaseBusiness;
  return <Component size={size} className={className} />;
}
