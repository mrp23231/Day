"use client";

import { Area, AreaChart, Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { useDay } from "@/components/day-provider";
import { useI18n } from "@/components/i18n-provider";
import { dayKey, foodTotals, habitOnDate, shiftDay, waterTotal } from "@/lib/domain";
import { productivityDays } from "@/lib/calendar-productivity";

export type Metric = "water" | "calories" | "tasks" | "habits" | "protein" | "fat" | "carbs";

export function ActivityChart({ metric, days }: { metric: Metric; days: number }) {
  const { t, formatDate, formatNumber } = useI18n();
  const { data, date } = useDay();
  const dates = Array.from({ length: days }, (_, i) => shiftDay(date, i - days + 1));
  const taskDays = metric === "tasks" ? productivityDays(data, dates, dayKey()) : [];
  const entries = metric === "water" ? data.water : metric === "tasks" || metric === "habits" ? [] : data.foods;
  const recordedDates = new Set(entries.map((entry) => entry.date));
  const points = dates.map((day, index) => {
    let value: number | null;
    if (metric === "water") {
      value = recordedDates.has(day) ? waterTotal(data.water, day) : null;
    } else if (metric === "tasks") {
      value = taskDays[index].completed;
    } else if (metric === "habits") {
      value = data.habits.filter((habit) => habitOnDate(habit, day) && habit.completions.includes(day)).length;
    } else {
      // A missing log is unknown intake; a recorded nutrient total can legitimately be zero.
      value = recordedDates.has(day) ? Math.round(foodTotals(data.foods, day)[metric]) : null;
    }
    return { date: formatDate(day, { day: "numeric", month: "numeric" }), value };
  });
  const hasData = metric === "tasks"
    ? taskDays.some((day) => day.total > 0)
    : metric === "habits"
      ? data.habits.some((habit) => habit.completions.some((day) => dates.includes(day)))
      : points.some((point) => point.value !== null);
  const label = metric === "water" ? t("Вода, мл")
    : metric === "tasks" ? t("Выполнено задач")
      : metric === "habits" ? t("Отмечено привычек")
        : metric === "calories" ? t("Калории, ккал")
          : metric === "protein" ? t("Белки, г")
            : metric === "fat" ? t("Жиры, г") : t("Углеводы, г");
  const color = metric === "water" ? "var(--blue)" : metric === "calories" ? "var(--peach)" : "var(--primary)";

  if (!hasData) {
    return <div className="chart-empty"><div>{t("Здесь появится ваш прогресс")}<br /><span className="field-hint">{t("Добавьте первые записи за этот период")}</span></div></div>;
  }

  const common = <>
    <CartesianGrid strokeDasharray="3 5" vertical={false} stroke="var(--border)" />
    <XAxis dataKey="date" tickLine={false} axisLine={false} tick={{ fill: "var(--muted)", fontSize: 10 }} minTickGap={25} dy={10} />
    <YAxis tickLine={false} axisLine={false} tick={{ fill: "var(--muted)", fontSize: 10 }} width={40} allowDecimals={false} />
    <Tooltip
      contentStyle={{ background: "var(--surface)", border: "1px solid var(--border)", borderRadius: 10, fontSize: 11, color: "var(--foreground)" }}
      labelStyle={{ color: "var(--muted)" }}
      formatter={(value) => [typeof value === "number" ? formatNumber(value) : value, label]}
    />
  </>;
  const seriesDescription = points.map((point) => `${point.date}: ${point.value === null ? t("Нет записей") : formatNumber(point.value)}`).join("; ");

  return (
    <div className="chart-container" role="img" aria-label={`${label}. ${seriesDescription}`}>
      <ResponsiveContainer width="100%" height="100%">
        {metric === "water" || metric === "tasks" || metric === "habits" ? (
          <BarChart data={points} margin={{ top: 10, right: 5, bottom: 15, left: 0 }}>
            {common}
            <Bar dataKey="value" fill={color} radius={[5, 5, 0, 0]} maxBarSize={28} isAnimationActive={false} />
          </BarChart>
        ) : (
          <AreaChart data={points} margin={{ top: 10, right: 5, bottom: 15, left: 0 }}>
            {common}
            <Area type="monotone" dataKey="value" stroke={color} fill={color} fillOpacity={0.15} strokeWidth={2.5} connectNulls={false} dot={{ r: 3, fill: "var(--surface)", strokeWidth: 2 }} isAnimationActive={false} />
          </AreaChart>
        )}
      </ResponsiveContainer>
    </div>
  );
}
