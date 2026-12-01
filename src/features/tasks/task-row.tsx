"use client";

import { useId, useRef, useState, type TouchEvent } from "react";
import { CalendarClock, CalendarDays, Pencil, X } from "lucide-react";
import { useDay } from "@/components/day-provider";
import { useI18n } from "@/components/i18n-provider";
import { NeonCheckbox } from "@/components/ui/animated-check-box";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { dateSchema, dayKey, shiftDay, taskDone, type Task } from "@/lib/domain";
import "./task-actions.css";

type Props = { task: Task; occurrenceDate?: string; onToggle?: (checked: boolean) => void; onReschedule?: () => void };

export function TaskRow(props: Props) {
  const { user, resetVersion } = useDay();
  // A draft/action tray belongs only to the space that opened it.
  return <TaskActionsRow key={`${user?.id ?? "guest"}:${resetVersion}`} {...props} />;
}

function TaskActionsRow({ task, occurrenceDate, onToggle, onReschedule }: Props) {
  const { t } = useI18n();
  const { date, toggleTask, openModal, rescheduleTask } = useDay();
  const targetDate = occurrenceDate || date;
  const done = taskDone(task, targetDate);
  const recurring = task.repeat !== "none";
  const [actionsOpen, setActionsOpen] = useState(false);
  const [draft, setDraft] = useState<{ from: string; date: string; recurring: boolean } | null>(null);
  const [error, setError] = useState("");
  const actionsId = useId();
  const dateId = useId();
  const actionButton = useRef<HTMLButtonElement>(null);
  const touch = useRef<{ x: number; y: number; started: number; cancelled: boolean } | null>(null);
  const suppressClick = useRef(false);

  function showActions() {
    if (task.repeat !== "none") setDraft({ from: task.date, date: task.date, recurring: true });
    else setActionsOpen(value => !value);
  }
  function move(to: string, from = task.date) {
    if (!rescheduleTask(task.id, from, to)) { setError("Не удалось перенести задачу"); return; }
    setError("");
    setActionsOpen(false);
    setDraft(null);
    if (onReschedule) onReschedule();
    else actionButton.current?.focus({ preventScroll: true });
  }
  function touchStart(event: TouchEvent<HTMLButtonElement>) {
    const point = event.touches[0];
    suppressClick.current = false;
    touch.current = event.touches.length === 1 ? { x: point.clientX, y: point.clientY, started: performance.now(), cancelled: false } : null;
  }
  function touchMove(event: TouchEvent<HTMLButtonElement>) {
    const start = touch.current, point = event.touches[0];
    if (!start || !point || start.cancelled) return;
    const dx = point.clientX - start.x, dy = point.clientY - start.y;
    // Keep native vertical scrolling. Never capture the pointer or cancel a touch event.
    if (event.touches.length !== 1 || Math.abs(dy) > 12 || performance.now() - start.started > 450) { start.cancelled = true; return; }
    if (dx < -40 && Math.abs(dx) > Math.abs(dy) * 2) {
      start.cancelled = true;
      suppressClick.current = true;
      if (task.repeat !== "none") setDraft({ from: task.date, date: task.date, recurring: true });
      else setActionsOpen(true);
    }
  }

  return <div className={`task-row task-action-row ${done ? "done" : ""}`} onKeyDown={event => {
    if (event.key === "Escape" && actionsOpen) { event.stopPropagation(); setActionsOpen(false); actionButton.current?.focus(); }
  }}>
    <div className="task-action-main">
      <NeonCheckbox checked={done} onChange={() => { toggleTask(task.id, targetDate); onToggle?.(!done); }} aria-label={t("Выполнить: {title}", { title: task.title })} />
      <button type="button" className="task-detail" onTouchStart={touchStart} onTouchMove={touchMove} onTouchEnd={() => { touch.current = null; }} onTouchCancel={() => { touch.current = null; suppressClick.current = false; }} onClick={() => {
        if (suppressClick.current) { suppressClick.current = false; return; }
        openModal({ type: "task", item: task });
      }}>
        <strong>{task.title}</strong><small>{task.category}{task.priority !== "normal" && <span className={`task-priority ${task.priority}`}>{t(task.priority === "high" ? "Высокий приоритет" : "Низкий приоритет")}</span>}{task.repeat !== "none" && t(" · Повторяется")}</small>
      </button>
      {task.time && <span className="task-time">{task.time}</span>}
      <button ref={actionButton} type="button" className="icon-button task-reschedule" disabled={done} onClick={showActions} aria-haspopup={recurring ? "dialog" : undefined} aria-expanded={recurring ? undefined : actionsOpen && !done} aria-controls={recurring ? undefined : actionsId} aria-label={t("Перенести: {title}", { title: task.title })}><CalendarClock size={15} aria-hidden="true" /></button>
      <button type="button" className="icon-button" onClick={() => openModal({ type: "task", item: task })} aria-label={t("Изменить: {title}", { title: task.title })}><Pencil size={12} aria-hidden="true" /></button>
    </div>
    {!recurring && <div className="task-action-disclosure" data-open={actionsOpen && !done} aria-hidden={!actionsOpen || done} inert={!actionsOpen || done || undefined}><div className="task-action-clip"><div id={actionsId} role="group" aria-label={t("Перенос задачи")} className="task-action-tray">
      <button type="button" onClick={() => move(shiftDay(dayKey(), 1))}><CalendarClock size={14} aria-hidden="true" />{t("На завтра")}</button>
      <button type="button" onClick={() => { setError(""); setActionsOpen(false); setDraft({ from: task.date, date: task.date, recurring: false }); }}><CalendarDays size={14} aria-hidden="true" />{t("Выбрать дату")}</button>
      <button type="button" className="task-action-dismiss" onClick={() => { setActionsOpen(false); actionButton.current?.focus(); }} aria-label={t("Скрыть действия задачи")}><X size={14} aria-hidden="true" /></button>
    </div></div></div>}
    {draft && <Dialog open onClose={() => setDraft(null)} title={t(draft.recurring ? "Повторяющаяся задача" : "Перенос задачи")} description={t(draft.recurring ? "Эта задача повторяется. Редактор изменяет всю серию; выполненные дни и исключения сохраняются." : "Выберите новую дату и сохраните перенос.")}>
      {draft.recurring ? <div className="task-reschedule-footer"><Button onClick={() => { setDraft(null); openModal({ type: "task", item: task }); }}>{t("Изменить серию")}</Button></div> : <form onSubmit={event => {
        event.preventDefault();
        if (!dateSchema.safeParse(draft.date).success) { setError("Выберите корректную дату."); return; }
        if (draft.date === draft.from) { setError("Выберите другую дату."); return; }
        move(draft.date, draft.from);
      }} noValidate>
        <label className="task-reschedule-label" htmlFor={dateId}>{t("Новая дата задачи")}</label>
        <input id={dateId} className="task-reschedule-date" type="date" value={draft.date} onChange={event => { setDraft({ ...draft, date: event.target.value }); setError(""); }} aria-invalid={!!error} aria-describedby={error ? `${dateId}-error` : undefined} />
        {error && <p id={`${dateId}-error`} role="alert" className="task-reschedule-error">{t(error)}</p>}
        <div className="task-reschedule-footer"><Button type="button" variant="secondary" onClick={() => setDraft(null)}>{t("Отмена")}</Button><Button type="submit">{t("Сохранить")}</Button></div>
      </form>}
    </Dialog>}
  </div>;
}
