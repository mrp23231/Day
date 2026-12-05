"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useI18n } from "./i18n-provider";
import { CalendarDays, Check, Grid2X2, House, Plus, UserRound } from "lucide-react";
import { workspaceNavigationLinks } from "./navigation-links";
import { Dialog } from "./ui/dialog";
import styles from "./mobile-nav.module.css";

type Props = { pathname:string; onAdd:()=>void; onToday:()=>void; disabled:boolean };

export function MobileNav(props: Props) {
  // An independently changed route must never retain a previous open sheet.
  return <MobileNavSession key={props.pathname} {...props}/>;
}

function MobileNavSession({ pathname, onAdd, onToday, disabled }: Props) {
  const {t}=useI18n();
  const [expanded, setExpanded] = useState(false);
  const sectionActive = !["/", "/planner", "/settings", "/admin"].includes(pathname);
  useEffect(() => {
    if (!expanded) return;
    const desktop = window.matchMedia("(min-width: 761px)");
    const closeOnDesktop = () => {
      if (!desktop.matches) return;
      setExpanded(false);
      window.requestAnimationFrame(() => document.getElementById("main-content")?.focus({ preventScroll: true }));
    };
    desktop.addEventListener("change", closeOnDesktop);
    return () => desktop.removeEventListener("change", closeOnDesktop);
  }, [expanded]);

  return <><nav className="bottom-nav day-mobile-nav" aria-label={t("Мобильная навигация")}>
    <Link href="/" className={pathname === "/" ? "active" : ""} aria-current={pathname === "/" ? "page" : undefined} onClick={onToday}><House size={20}/><span>{t("Сегодня")}</span></Link>
    <Link href="/planner" className={pathname === "/planner" ? "active" : ""} aria-current={pathname === "/planner" ? "page" : undefined}><CalendarDays size={20}/><span>{t("Календарь")}</span></Link>
    <button className="mobile-add" aria-label={t("Добавить задачу")} onClick={onAdd} disabled={disabled}><span className="mobile-add-icon"><Plus size={24}/></span><span>{t("Добавить")}</span></button>
    <button type="button" className={`${styles.sectionsButton} ${sectionActive || expanded ? styles.active : ""}`} aria-label={t("Открыть разделы")} aria-haspopup="dialog" aria-expanded={expanded} onClick={() => setExpanded(true)}><Grid2X2 size={20} aria-hidden="true"/><span>{t("Разделы")}</span></button>
    <Link href="/settings" className={pathname === "/settings" ? "active" : ""} aria-current={pathname === "/settings" ? "page" : undefined}><UserRound size={20}/><span>{t("Профиль")}</span></Link>
  </nav>{expanded && <Dialog open onClose={() => setExpanded(false)} title={t("Все разделы")} description={t("Выберите раздел Day.")} className={styles.dialog}>
    <nav className={styles.sections} aria-label={t("Разделы")}>
      {workspaceNavigationLinks.map(({ href, label, icon: Icon }) => <Link key={href} href={href} className={styles.section} aria-current={pathname === href ? "page" : undefined} onClick={() => { if (href === "/") onToday(); setExpanded(false); }}>
        <Icon size={20} strokeWidth={1.6} aria-hidden="true"/><span>{t(label)}</span>{pathname === href && <Check size={14} aria-hidden="true"/>}
      </Link>)}
    </nav>
  </Dialog>}</>;
}
