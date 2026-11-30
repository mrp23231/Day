"use client";

import { lazy, Suspense, useRef, useState } from "react";
import { ArrowUpRight, BookOpen } from "lucide-react";
import { useDay } from "@/components/day-provider";
import { useI18n } from "@/components/i18n-provider";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import type { TearOffCalendarHandle } from "@/components/ui/tear-off-calendar";
import { setCalendarNote } from "@/lib/calendar-notes";
import { dateFromKey } from "@/lib/domain";
import { intlLocales } from "@/lib/i18n";
import styles from "./paper-calendar.module.css";

const TearOffCalendar = lazy(() => import("@/components/ui/tear-off-calendar").then(module => ({ default: module.TearOffCalendar })));

export function PaperCalendarButton({ compact = false, onOpenPlan }: { compact?: boolean; onOpenPlan?: (date: string) => void }) {
  const { t } = useI18n();
  const { ready, user, resetVersion } = useDay();
  const [open, setOpen] = useState(false);
  return <>
    <button type="button" className={`${styles.trigger} ${compact ? styles.compact : ""}`} disabled={!ready} aria-label={t("Бумажный календарь")} title={t("Бумажный календарь")} onClick={() => setOpen(true)}>
      <BookOpen size={16} aria-hidden="true" /><span>{t("Бумажный календарь")}</span>
    </button>
    {open && ready && <PaperCalendarSession key={`${user?.id || "guest"}:${resetVersion}`} onClose={() => setOpen(false)} onOpenPlan={onOpenPlan} />}
  </>;
}

function PaperCalendarSession({ onClose, onOpenPlan }: { onClose: () => void; onOpenPlan?: (date: string) => void }) {
  const { data, date, setDate, update, user, resetVersion } = useDay();
  const { t, locale, formatDate } = useI18n();
  const [selectedDate, setSelectedDate] = useState(date);
  const [initialMonth] = useState(() => dateFromKey(date));
  const [saveError, setSaveError] = useState(false);
  const [editing, setEditing] = useState(false);
  const calendar = useRef<TearOffCalendarHandle>(null);
  return <Dialog open onClose={onClose} onEscapeKeyDown={event => { if (calendar.current?.cancelEdit()) event.preventDefault(); }} title={t("Бумажный календарь")} description={t("Заметки для важных дней. Перелистните месяц или выберите дату.")} className={styles.dialog}>
    <div className={styles.body}>
      <Suspense fallback={<div role="status" className={styles.loading}>{t("Загружаем календарь…")}</div>}>
        <TearOffCalendar
          ref={calendar}
          defaultMonth={initialMonth}
          selectedDate={selectedDate}
          onSelectDate={setSelectedDate}
          onEditingChange={setEditing}
          notes={data.preferences.calendarNotes}
          onNoteChange={(key, note) => {
            try {
              update(current => setCalendarNote(current, key, note), { persist: true, scope: user ? `day-user-${user.id}` : "day-data-v1", resetVersion });
              setSaveError(false);
              return true;
            } catch {
              setSaveError(true);
              return false;
            }
          }}
          locale={intlLocales[locale]}
          weekStartsOn={1}
          loadNoteFont={false}
          accent="var(--foreground)"
        />
      </Suspense>
      {saveError && <p role="alert" className={styles.error}>{t("Не удалось сохранить заметку. Проверьте свободное место и попробуйте ещё раз.")}</p>}
    </div>
    <footer className={styles.footer}>
      <p>{t("Короткие заметки сохраняются вместе с вашим пространством.")}</p>
      <Button disabled={editing} onClick={() => { setDate(selectedDate); onOpenPlan?.(selectedDate); onClose(); }}>
        {t("Открыть план на {date}", { date: formatDate(selectedDate, { day: "numeric", month: "long" }) })}<ArrowUpRight size={15} aria-hidden="true" />
      </Button>
    </footer>
  </Dialog>;
}
