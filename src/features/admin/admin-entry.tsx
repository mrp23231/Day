"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { ArrowUpRight, ShieldCheck } from "lucide-react";
import { useDay } from "@/components/day-provider";
import { useI18n } from "@/components/i18n-provider";
import { boundedFetch } from "@/lib/network-deadline";
import styles from "./admin.module.css";

export function AdminEntry() {
  const { user, ready, authReady, resetVersion } = useDay();
  return user && ready && authReady ? <MembershipEntry key={`${user.id}:${resetVersion}`} /> : null;
}
function MembershipEntry() {
  const { t } = useI18n();
  const [allowed, setAllowed] = useState(false);
  useEffect(() => {
    const request = new AbortController();
    let active = true;
    void (async () => {
      try {
        const response = await boundedFetch("/api/admin/access", { cache: "no-store", signal: request.signal });
        const result: unknown = response.ok ? await response.json() : null;
        if (active && !request.signal.aborted && result && typeof result === "object" && "allowed" in result) setAllowed(result.allowed === true);
      } catch { /* Optional entry remains hidden if membership cannot be checked. */ }
    })();
    return () => { active = false; request.abort(); };
  }, []);
  return allowed ? <Link href="/admin" className={`${styles.entry} settings-row`}><span><ShieldCheck size={16} aria-hidden="true" />{t("Панель владельца")}</span><ArrowUpRight size={13} aria-hidden="true" /></Link> : null;
}
