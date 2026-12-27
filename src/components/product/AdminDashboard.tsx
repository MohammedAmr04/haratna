"use client";

import { useCallback, useEffect, useState } from "react";
import { useLocale, useTranslations } from "next-intl";

type Days = 7 | 30 | 90;
type DailyMetric = { day: string; count: number };
type AdminMetrics = {
  totals: {
    streets: number;
    decorations: number;
    emailAddresses: number;
    verifiedEmailAddresses: number;
    verifiedEmailRate: number;
    unlockState: "unconfigured" | "scheduled" | "open";
    unlockAt: string | null;
  };
  series: { streets: DailyMetric[]; decorations: DailyMetric[] };
};

const periods: Days[] = [7, 30, 90];

export function AdminDashboard() {
  const locale = useLocale();
  const t = useTranslations("copy");
  const [sessionChecking, setSessionChecking] = useState(true);
  const [authenticated, setAuthenticated] = useState(false);
  const [secret, setSecret] = useState("");
  const [pending, setPending] = useState(false);
  const [days, setDays] = useState<Days>(30);
  const [metrics, setMetrics] = useState<AdminMetrics | null>(null);
  const [metricsLoading, setMetricsLoading] = useState(false);
  const [message, setMessage] = useState("");

  const loadMetrics = useCallback(async (period: Days) => {
    setMetricsLoading(true);
    setMessage("");
    try {
      const response = await fetch(`/api/admin/metrics?days=${period}`, { cache: "no-store" });
      if (response.status === 401) {
        setAuthenticated(false);
        setMetrics(null);
        setMessage(t("admin-session-expired"));
        return false;
      }
      if (!response.ok) throw new Error("Metrics unavailable");
      const payload = await response.json() as { data?: AdminMetrics };
      if (!payload.data) throw new Error("Metrics unavailable");
      setMetrics(payload.data);
      setDays(period);
      return true;
    } catch {
      setMessage(t("admin-load-failed"));
      return false;
    } finally {
      setMetricsLoading(false);
    }
  }, [t]);

  useEffect(() => {
    let current = true;
    fetch("/api/admin/session", { cache: "no-store" })
      .then(async (response) => {
        if (!response.ok) throw new Error("Session unavailable");
        return await response.json() as { data?: { authenticated?: boolean } };
      })
      .then((payload) => {
        if (!current || !payload.data?.authenticated) return;
        setAuthenticated(true);
        void loadMetrics(30);
      })
      .catch(() => { if (current) setMessage(t("admin-load-failed")); })
      .finally(() => { if (current) setSessionChecking(false); });
    return () => { current = false; };
  }, [loadMetrics, t]);

  const login = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!secret || pending) return;
    setPending(true);
    setMessage("");
    try {
      const response = await fetch("/api/admin/session", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ secret }),
      });
      setSecret("");
      if (!response.ok) {
        const payload = await response.json().catch(() => null) as { error?: { code?: string } } | null;
        const code = payload?.error?.code;
        const messageKey = code === "ADMIN_UNAVAILABLE"
          ? "admin-not-configured"
          : code === "RATE_LIMITED"
            ? "admin-rate-limited"
            : code === "INVALID_CREDENTIALS"
              ? "admin-invalid-credential"
              : "admin-load-failed";
        setMessage(t(messageKey));
        return;
      }
      setAuthenticated(true);
      await loadMetrics(days);
    } catch {
      setSecret("");
      setMessage(t("admin-load-failed"));
    } finally {
      setPending(false);
    }
  };

  const logout = async () => {
    setPending(true);
    try {
      const response = await fetch("/api/admin/session", { method: "DELETE" });
      if (!response.ok) {
        setMessage(t("admin-logout-failed"));
        return;
      }
      setAuthenticated(false);
      setMetrics(null);
      setMessage("");
    } catch {
      setMessage(t("admin-logout-failed"));
    } finally {
      setPending(false);
    }
  };

  const number = new Intl.NumberFormat(locale);
  const percent = new Intl.NumberFormat(locale, { maximumFractionDigits: 1 });

  if (sessionChecking) {
    return <section className="admin-surface admin-loading" role="status">{t("admin-checking-session")}</section>;
  }

  if (!authenticated) {
    return <section className="admin-login-card">
      <p className="eyebrow">{t("admin-panel-kicker")}</p>
      <h1>{t("admin-login-title")}</h1>
      <p className="admin-intro">{t("admin-login-description")}</p>
      <form className="admin-login-form" onSubmit={(event) => void login(event)}>
        <label htmlFor="admin-secret">{t("admin-secret-label")}</label>
        <input id="admin-secret" type="password" autoComplete="current-password" value={secret} onChange={(event) => setSecret(event.target.value)} required maxLength={256} />
        <button className="primary-button" type="submit" disabled={pending}>{pending ? t("sending-cf7655") : t("admin-login-action")}</button>
      </form>
      <p className="admin-feedback" role="status" aria-live="polite">{message}</p>
    </section>;
  }

  if (!metricsLoading && !metrics) {
    return <section className="admin-login-card admin-data-error" role="alert">
      <p className="eyebrow">{t("admin-panel-kicker")}</p>
      <h1>{t("admin-dashboard-title")}</h1>
      <p className="admin-intro">{message || t("admin-load-failed")}</p>
      <div className="admin-error-actions">
        <button type="button" className="primary-button" onClick={() => void loadMetrics(days)}>{t("try-again-042c86")}</button>
        <button type="button" className="secondary-link admin-logout" onClick={() => void logout()} disabled={pending}>{t("admin-logout")}</button>
      </div>
    </section>;
  }

  const unlockLabel = !metrics || metrics.totals.unlockState === "unconfigured"
    ? t("admin-unlock-not-configured")
    : metrics.totals.unlockState === "open"
      ? metrics.totals.unlockAt
        ? t("admin-unlock-open-date", { date: new Intl.DateTimeFormat(locale, { dateStyle: "medium", timeZone: "Africa/Cairo" }).format(new Date(metrics.totals.unlockAt)) })
        : t("admin-unlock-open")
      : metrics.totals.unlockAt
        ? t("admin-unlock-date", { date: new Intl.DateTimeFormat(locale, { dateStyle: "medium", timeZone: "Africa/Cairo" }).format(new Date(metrics.totals.unlockAt)) })
        : t("admin-unlock-not-configured");

  return <section className="admin-workspace" aria-labelledby="admin-dashboard-title">
    <header className="admin-dashboard-header">
      <div><p className="eyebrow">{t("admin-panel-kicker")}</p><h1 id="admin-dashboard-title">{t("admin-dashboard-title")}</h1><p className="admin-intro">{t("admin-dashboard-description")}</p></div>
      <button type="button" className="secondary-link admin-logout" onClick={() => void logout()} disabled={pending}>{t("admin-logout")}</button>
    </header>
    {message && <p className="admin-feedback" role="status">{message}</p>}
    <div className="admin-summary-grid" aria-label={t("admin-summary-title")}>
      <article className="admin-metric-card"><span>{t("admin-total-streets")}</span><strong>{metricsLoading && !metrics ? "—" : number.format(metrics?.totals.streets ?? 0)}</strong></article>
      <article className="admin-metric-card"><span>{t("admin-total-decorations")}</span><strong>{metricsLoading && !metrics ? "—" : number.format(metrics?.totals.decorations ?? 0)}</strong></article>
      <article className="admin-metric-card"><span>{t("admin-email-verification")}</span><strong>{metricsLoading && !metrics ? "—" : `${percent.format(metrics?.totals.verifiedEmailRate ?? 0)}%`}</strong><small>{number.format(metrics?.totals.verifiedEmailAddresses ?? 0)} / {number.format(metrics?.totals.emailAddresses ?? 0)}</small></article>
      <article className="admin-metric-card"><span>{t("admin-ramadan-unlock")}</span><strong className="admin-unlock-value">{metricsLoading ? "—" : unlockLabel}</strong></article>
    </div>
    <section className="admin-activity-section" aria-labelledby="admin-activity-title">
      <div className="admin-activity-header"><div><p className="eyebrow">{t("admin-activity-kicker")}</p><h2 id="admin-activity-title">{t("admin-activity-title")}</h2></div>
        <div className="admin-period-control" role="group" aria-label={t("admin-period-label")}>{periods.map((period) => <button type="button" key={period} aria-pressed={days === period} onClick={() => void loadMetrics(period)} disabled={metricsLoading}>{t(`admin-period-${period}`)}</button>)}</div>
      </div>
      {metricsLoading && <p className="admin-inline-status" role="status">{t("admin-loading-metrics")}</p>}
      {metrics && <div className="admin-chart-grid">
        <ActivityChart title={t("admin-streets-chart")} data={metrics.series.streets} locale={locale} number={number} emptyLabel={t("admin-empty-activity")} scrollHint={t("admin-chart-scroll-hint")} />
        <ActivityChart title={t("admin-decorations-chart")} data={metrics.series.decorations} locale={locale} number={number} emptyLabel={t("admin-empty-activity")} scrollHint={t("admin-chart-scroll-hint")} />
      </div>}
    </section>
    <p className="admin-privacy-note">{t("admin-privacy-note")}</p>
  </section>;
}

function ActivityChart({ title, data, locale, number, emptyLabel, scrollHint }: { title: string; data: DailyMetric[]; locale: string; number: Intl.NumberFormat; emptyLabel: string; scrollHint: string }) {
  const max = Math.max(1, ...data.map((item) => item.count));
  const dateLabel = (day: string) => new Intl.DateTimeFormat(locale, { month: "short", day: "numeric", timeZone: "Africa/Cairo" }).format(new Date(`${day}T12:00:00Z`));
  const chartDescription = data.map((item) => `${dateLabel(item.day)}: ${number.format(item.count)}`).join("; ");

  return <article className="admin-chart-card">
    <h3>{title}</h3>
    {data.every((item) => item.count === 0) ? <p className="admin-chart-empty">{emptyLabel}</p> : <div className="admin-chart-scroll" role="region" tabIndex={0} aria-label={`${title}. ${scrollHint}`}>
      <div className="admin-chart" role="img" aria-label={`${title}. ${chartDescription}`} style={{ minWidth: `${Math.max(280, data.length * 30)}px` }}>
      {data.map((item, index) => {
        const showLabel = data.length <= 14 || index === 0 || index === data.length - 1 || index % Math.ceil(data.length / 8) === 0;
        const height = item.count === 0 ? 3 : Math.max(7, Math.round((item.count / max) * 100));
        return <div className="admin-chart-column" key={item.day} title={`${dateLabel(item.day)}: ${number.format(item.count)}`}>
          <span className="admin-chart-value" aria-hidden="true">{item.count && showLabel ? number.format(item.count) : ""}</span>
          <span className={`admin-chart-bar ${item.count ? "has-value" : ""}`} style={{ height: `${height}%` }} aria-hidden="true" />
          <time dateTime={item.day} aria-hidden="true">{showLabel ? dateLabel(item.day) : ""}</time>
        </div>;
      })}
      </div>
    </div>}
  </article>;
}
