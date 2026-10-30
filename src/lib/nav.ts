import {
  BookOpen,
  Mic,
  Moon,
  Sparkles,
  Clock,
  Compass,
  CalendarCheck,
  Headphones,
  CalendarDays,
  Heart,
  Settings,
  Home,
  type LucideIcon,
} from "lucide-react";

export type FeatureStatus = "ready" | "partial" | "planned";

export type NavItem = {
  to:
    | "/"
    | "/quran"
    | "/memorization"
    | "/qiyam"
    | "/adhkar"
    | "/prayer-times"
    | "/qibla"
    | "/khatma"
    | "/audio"
    | "/calendar"
    | "/favorites"
    | "/settings";
  label: string;
  icon: LucideIcon;
  status: FeatureStatus;
  primary?: boolean;
};

export const NAV_ITEMS: NavItem[] = [
  { to: "/", label: "الرئيسية", icon: Home, status: "ready", primary: true },
  { to: "/quran", label: "القرآن الكريم", icon: BookOpen, status: "ready", primary: true },
  { to: "/memorization", label: "التسميع والحفظ", icon: Mic, status: "ready" },
  { to: "/qiyam", label: "قيام الليل", icon: Moon, status: "ready" },
  { to: "/adhkar", label: "الأذكار", icon: Sparkles, status: "partial" },
  { to: "/prayer-times", label: "مواقيت الصلاة", icon: Clock, status: "ready", primary: true },
  { to: "/qibla", label: "اتجاه القبلة", icon: Compass, status: "ready" },
  { to: "/khatma", label: "خطة ختم القرآن", icon: CalendarCheck, status: "ready" },
  { to: "/audio", label: "القرّاء والتلاوات", icon: Headphones, status: "partial" },
  { to: "/calendar", label: "التقويم", icon: CalendarDays, status: "partial" },
  { to: "/favorites", label: "المفضلة", icon: Heart, status: "partial" },
  { to: "/settings", label: "الإعدادات", icon: Settings, status: "ready", primary: true },
];

export const STATUS_LABEL: Record<FeatureStatus, string> = {
  ready: "مكتمل",
  partial: "جزئي",
  planned: "قيد التطوير",
};
