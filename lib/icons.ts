import {
  Activity, BarChart3, Code, Compass, EyeOff, FileText, Flag, GitMerge, GraduationCap,
  Instagram, LifeBuoy, Linkedin, Map, MessageSquare, Ruler, Search, Sparkles, TrendingUp,
  Users, Wrench, type LucideIcon,
} from 'lucide-react';

// Icons that content data can reference by name. Add an entry here to make a
// new Lucide icon available to data files.
export const icons = {
  Activity, BarChart3, Code, Compass, EyeOff, FileText, Flag, GitMerge, GraduationCap,
  Instagram, LifeBuoy, Linkedin, Map, MessageSquare, Ruler, Search, Sparkles, TrendingUp,
  Users, Wrench,
} satisfies Record<string, LucideIcon>;

export type IconName = keyof typeof icons;
