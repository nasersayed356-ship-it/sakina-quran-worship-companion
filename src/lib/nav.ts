import {
  BookOpen,
  LibraryBig,
  Mic,
  Moon,
  Sparkles,
  Clock,
  Compass,
  CalendarCheck,
  Headphones,
  Radio,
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
    | "/radio-heritage"
    | "/library"
    | "/calendar"
    | "/favorites"
    | "/settings";
  label: string;
  icon: LucideIcon;
  status: FeatureStatus;
  primary?: boolean;
  /** Shown in the simplified senior-mode menu and home quick access. */
  essential?: boolean;
};

export const NAV_ITEMS: NavItem[] = [
  { to: "/", essential: true, label: "الرئيسية", icon: Home, status: "ready", primary: true },
  { to: "/quran", essential: true, label: "القرآن الكريم", icon: BookOpen, status: "ready", primary: true },
  { to: "/memorization", label: "التسميع والحفظ", icon: Mic, status: "ready" },
  { to: "/qiyam", label: "قيام الليل", icon: Moon, status: "ready" },
  { to: "/adhkar", label: "الأذكار", icon: Sparkles, status: "partial" },
  { to: "/prayer-times", essential: true, label: "مواقيت الصلاة", icon: Clock, status: "ready", primary: true },
  { to: "/qibla", essential: true, label: "اتجاه القبلة", icon: Compass, status: "ready" },
  { to: "/khatma", label: "خطة ختم القرآن", icon: CalendarCheck, status: "ready" },
  { to: "/audio", essential: true, label: "القرّاء والتلاوات", icon: Headphones, status: "partial" },
  { to: "/radio-heritage", label: "تراث إذاعة القرآن الكريم", icon: Radio, status: "partial" },
  { to: "/library", label: "المكتبة الإسلامية", icon: LibraryBig, status: "partial" },
  { to: "/calendar", label: "التقويم", icon: CalendarDays, status: "partial" },
  { to: "/favorites", label: "المفضلة", icon: Heart, status: "partial" },
  { to: "/settings", essential: true, label: "الإعدادات", icon: Settings, status: "ready", primary: true },
];

export const STATUS_LABEL: Record<FeatureStatus, string> = {
  ready: "مكتمل",
  partial: "جزئي",
  planned: "قيد التطوير",
};

/**
 * Matches a navigation item only on its exact route or a true nested route.
 * The root item is intentionally exact-only.
 */
export function isNavItemActive(pathname: string, to: NavItem["to"]): boolean {
  if (to === "/") return pathname === "/";
  return pathname === to || pathname.startsWith(`${to}/`);
}
