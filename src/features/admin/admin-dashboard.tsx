"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { ArrowLeft, Cloud, Gauge, ImageIcon, RefreshCw, ShieldCheck, Sparkles, Users, UserRoundPlus, Utensils } from "lucide-react";
import { useDay } from "@/components/day-provider";
import { useI18n } from "@/components/i18n-provider";
import { AnimatedNumber } from "@/components/ui/animated-number";
import { Button } from "@/components/ui/button";
import { adminOverviewSchema, type AdminOverview } from "@/lib/admin";
import { boundedFetch } from "@/lib/network-deadline";
import styles from "./admin.module.css";

export function AdminAccessProblem({ unavailable = false }: { unavailable?: boolean }) {
  const { t } = useI18n();
  return <section className={styles.access}>
    <ShieldCheck size={26} strokeWidth={1.3} aria-hidden="true" />
    <h1>{t("Панель владельца")}</h1>
    <p role={unavailable ? "alert" : undefined}>{t(unavailable ? "Обзор временно недоступен. Повторите попытку позже." : "Доступ только владельцу Day.")}</p>
    <div><Link href="/settings" className="button button-outline">{t("Вернуться в настройки")}</Link>{unavailable && <Button onClick={() => window.location.reload()}>{t("Повторить")}</Button>}</div>
  </section>;
}

export function AdminDashboard({ ownerId }: { ownerId: string }) {
  const { user, ready, authReady, resetVersion } = useDay();
  const { t } = useI18n();
  if (!ready || !authReady) return <p role="status" className={styles.loading}>{t("Собираем технический обзор…")}</p>;
  if (user?.id !== ownerId) return <AdminAccessProblem />;
  return <AdminSession key={`${user.id}:${resetVersion}`} />;
}

function AdminSession() {
  const { t, formatNumber, formatDate } = useI18n();
  const [data, setData] = useState<AdminOverview | null>(null);
  const [busy, setBusy] = useState(true);
  const [error, setError] = useState<"unavailable" | "forbidden" | null>(null);
  const [revision, setRevision] = useState(0);
  useEffect(() => {
    const request = new AbortController();
    let active = true;
    void (async () => {
      try {
        const response = await boundedFetch("/api/admin/overview", { cache: "no-store", signal: request.signal });
        if (!active) return;
        if (response.status === 401 || response.status === 403) {
          setData(null); setError("forbidden"); return;
        }
        if (!response.ok) throw new Error("unavailable");
        const parsed = adminOverviewSchema.safeParse(await response.json());
        if (!parsed.success) throw new Error("unavailable");
        if (active && !request.signal.aborted) { setData(parsed.data); setError(null); }
      } catch {
        if (active && !request.signal.aborted) setError("unavailable");
      } finally {
        if (active) setBusy(false);
      }
    })();
    return () => { active = false; request.abort(); };
  }, [revision]);
  if (error === "forbidden") return <AdminAccessProblem />;
  const metrics = data ? [
    { label: "Всего аккаунтов", value: data.snapshot.accounts, icon: Users },
    { label: "Новых за 7 дней", value: data.snapshot.newAccounts7d, icon: UserRoundPlus },
    { label: "Фотографий в облаке", value: data.snapshot.photos, icon: ImageIcon },
    { label: "Запросов в текущих окнах", value: data.snapshot.aiRequestsWindow, icon: Gauge },
  ] : [];
  return <section className={styles.page} aria-labelledby="admin-heading">
    <header className={styles.header}>
      <div><p className={styles.eyebrow}><ShieldCheck size={13} aria-hidden="true" />{t("Только для владельца")}</p><h1 id="admin-heading">{t("Панель владельца")}</h1><p>{t("Обзор Day и подключённых сервисов.")}</p></div>
      <Button variant="outline" disabled={busy} onClick={() => { setBusy(true); setError(null); setRevision(value => value + 1); }}><RefreshCw size={14} className={busy ? styles.refreshing : undefined} aria-hidden="true" />{t(busy ? "Обновляем…" : "Обновить обзор")}</Button>
    </header>
    {error && <p role="alert" className={styles.error}>{t(data ? "Не удалось обновить обзор. Ниже сохранён предыдущий срез." : "Обзор временно недоступен. Повторите попытку позже.")}</p>}
    {!data && busy && <div role="status" className={styles.loading}>{t("Собираем технический обзор…")}</div>}
    {data && <>
      <div className={styles.metrics} aria-busy={busy}>{metrics.map(({ label, value, icon: Icon }) => <article key={label} className={styles.metric} aria-label={t(label)}>
        <div><span>{t(label)}</span><Icon size={16} strokeWidth={1.4} aria-hidden="true" /></div><strong><AnimatedNumber value={value} format={formatNumber} /></strong>
      </article>)}</div>
      <p className={styles.metricHint}>{t("Попытки в активных окнах лимита, до 10 минут. Это не число ответов AI и не стоимость.")}</p>
      <section className={styles.services} aria-labelledby="admin-services-title">
        <div className={styles.sectionHeading}><h2 id="admin-services-title">{t("Подключённые сервисы")}</h2><span>{t("Текущая конфигурация")}</span></div>
        <div className={styles.service}><Cloud size={19} strokeWidth={1.4} aria-hidden="true" /><div><h3>{t("Облако и база")}</h3><p>{t("Проверка прав и загрузка счётчиков выполнены.")}</p></div><span className={styles.status}>{t("База отвечает")}</span></div>
        <div className={styles.service}><Sparkles size={19} strokeWidth={1.4} aria-hidden="true" /><div><h3>Day AI</h3><p>{t(data.configuration.chat === "configured" ? "Ключ модели задан на сервере." : "Без подключённой модели доступны подписанные готовые советы.")}</p></div><span className={styles.status}>{t(data.configuration.chat === "configured" ? "Модель настроена" : "Готовые советы")}</span></div>
        <div className={styles.service}><Utensils size={19} strokeWidth={1.4} aria-hidden="true" /><div><h3>{t("Распознавание еды")}</h3><p>{data.configuration.foodProvider === "unsupported" ? t("Проверьте выбранного провайдера на сервере.") : data.configuration.foodProvider === "gemini" ? "Google Gemini" : "OpenAI"}</p></div><span className={styles.status}>{t(data.configuration.food === "configured" ? "Настроено" : "Не настроено")}</span></div>
        <p className={styles.serviceHint}>{t("Настройка ключа не подтверждает доступность провайдера. Проверочный AI-запрос не выполнялся.")}</p>
      </section>
      <footer className={styles.footer}><p>{t("Срез от {date}", { date: formatDate(data.snapshot.generatedAt, { day: "numeric", month: "long", hour: "2-digit", minute: "2-digit" }) })}</p><p>{t("Показаны только общие счётчики. Личные записи и изображения пользователей здесь не отображаются.")}</p></footer>
    </>}
    <Link href="/settings" className={styles.back}><ArrowLeft size={14} aria-hidden="true" />{t("Вернуться в настройки")}</Link>
  </section>;
}
