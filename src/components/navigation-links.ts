import { CalendarDays, ChartNoAxesCombined, Droplets, House, Leaf, Settings2, Sparkles, Utensils } from "lucide-react";

export const primaryNavigationLinks = [
  { href: "/", label: "Сегодня", icon: House },
  { href: "/planner", label: "Планировщик", icon: CalendarDays },
  { href: "/nutrition", label: "Питание", icon: Utensils },
  { href: "/water", label: "Вода", icon: Droplets },
  { href: "/habits", label: "Привычки", icon: Leaf },
  { href: "/progress", label: "Мой прогресс", icon: ChartNoAxesCombined },
] as const;

export const workspaceNavigationLinks = [
  ...primaryNavigationLinks,
  { href: "/assistant", label: "Day AI", icon: Sparkles },
  { href: "/settings", label: "Настройки", icon: Settings2 },
] as const;
