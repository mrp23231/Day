"use client";
import { motion, useReducedMotion } from "motion/react";
import { ArrowRight, BookOpen, Check, ChevronLeft, ChevronRight, Heart, Leaf, Moon, Sun, Activity, Plus, Sparkles } from "lucide-react";
import { useI18n } from "./i18n-provider";
import { useDay } from "./day-provider";
import { dateFromKey, dayKey, shiftDay, taskDone, taskOnDate, weekDays, type Habit } from "@/lib/domain";
import { Button } from "./ui/button";
import type { CSSProperties, ReactNode } from "react";
import { useEffect, useRef, useState } from "react";
import ScheduleCalendar from "./ui/schedule-calendar";
import CalendarDayCard from "./ui/cue-cell-to-card-calendar-expansion";
import { DayIcon, DayIconButton } from "@/features/calendar/day-icon";
export function PageHeading({title,subtitle,eyebrow,children}:{title:string;subtitle:string;eyebrow?:string;children?:ReactNode}){return <div className="page-heading"><div>{eyebrow&&<p className="eyebrow">{eyebrow}</p>}<h1>{title}</h1><p className="heading-subtitle">{subtitle}</p></div><div className="heading-actions">{children}</div></div>;}
export function Enter({children,delay=0,className=""}:{children:ReactNode;delay?:number;className?:string}){return <div className={`content-enter ${className}`} style={{"--content-enter-delay":`${Math.max(0,Math.min(delay,.06))}s`} as CSSProperties}>{children}</div>;}
export function Ring({value,size=120,stroke=8,color="var(--primary)",children,label}:{value:number;size?:number;stroke?:number;color?:string;children:ReactNode;label:string}){const reduce=useReducedMotion();const r=(size-stroke)/2;const c=2*Math.PI*r;return <div className="ring-wrap" style={{width:size,height:size}} role="img" aria-label={label}><svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} aria-hidden="true"><circle cx={size/2} cy={size/2} r={r} fill="none" stroke="currentColor" opacity=".07" strokeWidth={stroke}/><motion.circle cx={size/2} cy={size/2} r={r} fill="none" stroke={color} strokeWidth={stroke} strokeLinecap="round" strokeDasharray={c} initial={false} animate={{strokeDashoffset:c*(1-Math.max(0,Math.min(100,value))/100)}} transition={reduce?{duration:0}:{type:"spring",stiffness:40,damping:16}} transform={`rotate(-90 ${size/2} ${size/2})`}/></svg><div className="ring-content">{children}</div></div>;}
export function WeekStrip(){
  const {t,formatDate}=useI18n();const {data,date,setDate}=useDay();const [expanded,setExpanded]=useState(false);
  const days=weekDays(date).map(d=>{const tasks=data.tasks.filter(task=>taskOnDate(task,d));const completed=tasks.filter(task=>taskDone(task,d)).length;return {isoDate:d,date:dateFromKey(d).getDate(),weekday:formatDate(d,{weekday:"short"}),label:formatDate(d,{weekday:"long",day:"numeric",month:"long"}),summary:t("{completed} из {total} выполнено",{completed,total:tasks.length}),total:tasks.length,completed,icon:<DayIcon date={d}/>,today:d===dayKey()};});
  return <><ScheduleCalendar days={days} selectedDate={date} onSelectDate={setDate} monthLabel={formatDate(date,{month:"long",year:"numeric"})} label={t("Неделя в календаре")} previousLabel={t("Предыдущая неделя")} nextLabel={t("Следующая неделя")} onPrevious={()=>setDate(shiftDay(date,-7))} onNext={()=>setDate(shiftDay(date,7))} onExpand={()=>setExpanded(true)} expandLabel={t("Обзор дня")} action={<DayIconButton date={date}/>}/>{expanded&&<CalendarDayCard date={date} onClose={()=>setExpanded(false)}/>}</>;
}
export function DatePicker() {
  const { t } = useI18n();
  const { date, setDate } = useDay();
  const input = useRef<HTMLInputElement>(null);
  const [today, setToday] = useState(dayKey);
  useEffect(() => {
    const refresh = () => setToday(dayKey());
    const interval = window.setInterval(refresh, 60_000);
    window.addEventListener("focus", refresh);
    document.addEventListener("visibilitychange", refresh);
    return () => {
      window.clearInterval(interval);
      window.removeEventListener("focus", refresh);
      document.removeEventListener("visibilitychange", refresh);
    };
  }, []);
  return <div className="date-picker">
    <div className="date-picker-navigation">
      <button type="button" className="icon-button" onClick={() => setDate(shiftDay(date, -1))} aria-label={t("Предыдущий день")}><ChevronLeft size={17} /></button>
      <input ref={input} type="date" value={date} onChange={event => { if (event.target.value) setDate(event.target.value); }} aria-label={t("Выбрать дату")} />
      <button type="button" className="icon-button" onClick={() => setDate(shiftDay(date, 1))} aria-label={t("Следующий день")}><ChevronRight size={17} /></button>
    </div>
    {date !== today && <button type="button" className="date-picker-today" aria-label={t("Вернуться к сегодня")} onClick={() => {
      setDate(dayKey());
      input.current?.focus();
    }}>{t("Сегодня")}</button>}
  </div>;
}
export { TaskRow } from "@/features/tasks/task-row";
export const habitIcons={leaf:Leaf,book:BookOpen,activity:Activity,moon:Moon,heart:Heart,sun:Sun};
export function HabitIcon({habit}:{habit:Habit}){const Icon=habitIcons[habit.icon];return <span className="habit-icon"><Icon size={17} strokeWidth={1.6}/></span>;}
export function Empty({title,description,action,onAction,compact=false,icon="leaf"}:{title:string;description:string;action?:string;onAction?:()=>void;compact?:boolean;icon?:"leaf"|"task"|"sparkles"}){const Icon=icon==="task"?Check:icon==="sparkles"?Sparkles:Leaf;return <div className={`empty-state ${compact?"compact":""}`}><Icon size={25} strokeWidth={1.3}/><h3>{title}</h3><p>{description}</p>{action&&<Button variant="secondary" size="sm" onClick={onAction}><Plus size={13}/>{action}</Button>}</div>;}
export function AddRow({children,onClick}:{children:ReactNode;onClick:()=>void}){return <button className="add-row" onClick={onClick}><Plus size={14}/>{children}</button>;}
export function PanelLink({children}:{children:ReactNode}){return <span className="panel-link">{children}<ArrowRight size={12}/></span>;}
export function PageFooter(){const {t}=useI18n();return <footer className="page-footer"><span className="footer-brand">Day</span><span>{t("Личное пространство")}</span></footer>;}
