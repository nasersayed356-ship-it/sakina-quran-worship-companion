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
  { to: "/quran", label: "القرآن الكريم", icon: BookOpen, status: "planned", primary: true },
  { to: "/memorization", label: "الحفظ والتسجيل", icon: Mic, status: "planned" },
  { to: "/qiyam", label: "قيام الليل", icon: Moon, status: "planned" },
  { to: "/adhkar", label: "الأذكار", icon: Sparkles, status: "planned" },
  { to: "/prayer-times", label: "مواقيت الصلاة", icon: Clock, status: "planned", primary: true },
  { to: "/qibla", label: "القبلة", icon: Compass, status: "planned" },
  { to: "/khatma", label: "مخطط الختمة", icon: CalendarCheck, status: "planned" },
  { to: "/audio", label: "المكتبة الصوتية", icon: Headphones, status: "planned" },
  { to: "/calendar", label: "التقويم", icon: CalendarDays, status: "partial" },
  { to: "/favorites", label: "المفضلة", icon: Heart, status: "planned" },
  { to: "/settings", label: "الإعدادات", icon: Settings, status: "ready", primary: true },
];

export const STATUS_LABEL: Record<FeatureStatus, string> = {
  ready: "مكتمل",
  partial: "جزئي",
  planned: "قيد التطوير",
};
