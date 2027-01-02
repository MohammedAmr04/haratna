"use client";

import { useCallback, useEffect, useState } from "react";
import { useLocale, useTranslations } from "next-intl";

type Days = 7 | 30 | 90;
type AdminOtpPurpose = "activation" | "reset";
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
    eidUnlockAt: string | null;
  };
  series: { streets: DailyMetric[]; decorations: DailyMetric[] };
};

type ApiFailure = { error?: { code?: string } };
const periods: Days[] = [7, 30, 90];

export function AdminDashboard() {
  const locale = useLocale();
  const t = useTranslations("copy");
  const [sessionChecking, setSessionChecking] = useState(true);
  const [authenticated, setAuthenticated] = useState(false);
  const [mode, setMode] = useState<"login" | AdminOtpPurpose>("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [code, setCode] = useState("");
  const [otpRequested, setOtpRequested] = useState(false);
  const [pending, setPending] = useState(false);
  const [days, setDays] = useState<Days>(30);
  const [metrics, setMetrics] = useState<AdminMetrics | null>(null);
  const [unlockDate, setUnlockDate] = useState("");
  const [eidDate, setEidDate] = useState("");
  const [unlockSaving, setUnlockSaving] = useState(false);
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
      setUnlockDate(payload.data.totals.unlockAt ? cairoDateInput(payload.data.totals.unlockAt) : "");
      setEidDate(payload.data.totals.eidUnlockAt ? cairoDateInput(payload.data.totals.eidUnlockAt) : "");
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
        if (!current) return;
        if (payload.data?.authenticated) {
          setAuthenticated(true);
          void loadMetrics(30);
          return;
        }
        return fetch("/api/admin/credential/status", { cache: "no-store" })
          .then(async (response) => {
            if (!response.ok) throw new Error("Admin credential status unavailable");
            return await response.json() as { data?: { activated?: boolean } };
          })
          .then((status) => {
            if (current) setMode(status.data?.activated ? "login" : "activation");
          });
      })
      .catch(() => { if (current) setMessage(t("admin-load-failed")); })
      .finally(() => { if (current) setSessionChecking(false); });
    return () => { current = false; };
  }, [loadMetrics, t]);

  const login = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!email || !password || pending) return;
    setPending(true);
    setMessage("");
    try {
      const response = await fetch("/api/admin/session", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });
      setPassword("");
      if (!response.ok) {
        const payload = await response.json().catch(() => null) as ApiFailure | null;
        const key = payload?.error?.code === "RATE_LIMITED"
          ? "admin-rate-limited"
          : payload?.error?.code === "ADMIN_UNAVAILABLE"
            ? "admin-email-unavailable"
            : "admin-invalid-credential";
        setMessage(t(key));
        return;
      }
      setAuthenticated(true);
      await loadMetrics(days);
    } catch {
      setPassword("");
      setMessage(t("admin-load-failed"));
    } finally {
      setPending(false);
    }
  };

  const requestOtp = async () => {
    if (pending) return;
    setPending(true);
    setMessage("");
    try {
      const response = await fetch("/api/admin/credential/otp", {
        method: "POST",
        headers: { "Content-Type": "application/json", "Accept-Language": locale },
        body: JSON.stringify({ purpose: mode }),
      });
      if (response.status === 429) {
        setMessage(t("admin-rate-limited"));
        return;
      }
      if (!response.ok) throw new Error("OTP request unavailable");
      setOtpRequested(true);
      setCode("");
      setPassword("");
      setMessage(t("admin-otp-sent"));
    } catch {
      setMessage(t("admin-email-unavailable"));
    } finally {
      setPending(false);
    }
  };

  const completeOtp = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (pending) return;
    setPending(true);
    setMessage("");
    try {
      const response = await fetch("/api/admin/credential/complete", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ purpose: mode, code, password }),
      });
      if (!response.ok) {
        const payload = await response.json().catch(() => null) as ApiFailure | null;
        const key = payload?.error?.code === "RATE_LIMITED"
          ? "admin-rate-limited"
          : payload?.error?.code === "VALIDATION"
            ? "admin-password-rules"
            : payload?.error?.code === "UNAVAILABLE"
              ? "admin-load-failed"
            : "admin-otp-invalid";
        setMessage(t(key));
        return;
      }
      setMode("login");
      setOtpRequested(false);
      setCode("");
      setPassword("");
      setMessage(t(mode === "activation" ? "admin-activation-complete" : "admin-password-changed"));
    } catch {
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

  const saveUnlockDate = async () => {
    if (!unlockDate || unlockSaving || metrics?.totals.unlockState === "open") return;
    if (!window.confirm(t("admin-unlock-confirm", { date: new Intl.DateTimeFormat(locale, { dateStyle: "long", timeZone: "UTC" }).format(new Date(`${unlockDate}T12:00:00Z`)) }))) return;
    setUnlockSaving(true);
    setMessage("");
    try {
      const response = await fetch("/api/admin/unlock", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ date: unlockDate }) });
      if (!response.ok) {
        const payload = await response.json().catch(() => null) as ApiFailure | null;
        setMessage(t(response.status === 409 ? payload?.error?.code === "EID_SCHEDULE_REQUIRED" ? "admin-eid-first" : "admin-unlock-already-open" : "admin-unlock-save-failed"));
        return;
      }
      setMessage(t("admin-unlock-saved"));
      await loadMetrics(days);
    } catch {
      setMessage(t("admin-unlock-save-failed"));
    } finally {
      setUnlockSaving(false);
    }
  };

  const saveEidDate = async () => {
    if (!eidDate || unlockSaving || metrics?.totals.eidUnlockAt && new Date(metrics.totals.eidUnlockAt) <= new Date()) return;
    setUnlockSaving(true);
    setMessage("");
    try {
      const response = await fetch("/api/admin/eid-unlock", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ date: eidDate }) });
      if (!response.ok) {
        const payload = await response.json().catch(() => null) as ApiFailure | null;
        setMessage(t(response.status === 409 ? payload?.error?.code === "DATE_ORDER" ? "admin-eid-after-ramadan" : "admin-eid-already-open" : "admin-eid-save-failed"));
        return;
      }
      setMessage(t("admin-eid-saved"));
      await loadMetrics(days);
    } catch { setMessage(t("admin-eid-save-failed")); }
    finally { setUnlockSaving(false); }
  };

  const number = new Intl.NumberFormat(locale);
  const percent = new Intl.NumberFormat(locale, { maximumFractionDigits: 1 });

  if (sessionChecking) {
    return <section className="admin-surface admin-loading" role="status">{t("admin-checking-session")}</section>;
  }

  if (!authenticated && mode === "login") {
    return <section className="admin-login-card">
      <p className="eyebrow">{t("admin-panel-kicker")}</p>
      <h1>{t("admin-login-title")}</h1>
      <p className="admin-intro">{t("admin-login-description")}</p>
      <form className="admin-login-form" onSubmit={(event) => void login(event)}>
        <label htmlFor="admin-email">{t("admin-email-label")}</label>
        <input id="admin-email" type="email" autoComplete="username" value={email} onChange={(event) => setEmail(event.target.value)} required maxLength={320} dir="ltr" />
        <label htmlFor="admin-password">{t("admin-password-label")}</label>
        <input id="admin-password" type="password" autoComplete="current-password" value={password} onChange={(event) => setPassword(event.target.value)} required maxLength={256} />
        <button className="primary-button" type="submit" disabled={pending}>{pending ? t("sending-cf7655") : t("admin-login-action")}</button>
      </form>
      <div className="admin-auth-links">
        <button type="button" className="secondary-link" onClick={() => { setMode("reset"); setOtpRequested(false); setMessage(""); }}>{t("admin-forgot-password")}</button>
      </div>
      <p className="admin-feedback" role="status" aria-live="polite">{message}</p>
    </section>;
  }

  if (!authenticated) {
    const activation = mode === "activation";
    return <section className="admin-login-card">
      <p className="eyebrow">{t("admin-panel-kicker")}</p>
      <h1>{t(activation ? "admin-activation-title" : "admin-reset-title")}</h1>
      <p className="admin-intro">{t(activation ? "admin-activation-description" : "admin-reset-description")}</p>
      {otpRequested ? <form className="admin-login-form" onSubmit={(event) => void completeOtp(event)}>
        <label htmlFor="admin-otp">{t("admin-otp-label")}</label>
        <input id="admin-otp" type="text" inputMode="numeric" autoComplete="one-time-code" pattern="[0-9]{6}" maxLength={6} value={code} onChange={(event) => setCode(event.target.value.replace(/\D/g, "").slice(0, 6))} required dir="ltr" />
        <label htmlFor="admin-new-password">{t("admin-new-password-label")}</label>
        <input id="admin-new-password" type="password" autoComplete="new-password" minLength={8} maxLength={256} value={password} onChange={(event) => setPassword(event.target.value)} required />
        <p className="admin-intro">{t("admin-password-rules")}</p>
        <button className="primary-button" type="submit" disabled={pending}>{pending ? t("sending-cf7655") : t("admin-save-password")}</button>
        <button type="button" className="secondary-link" onClick={() => void requestOtp()} disabled={pending}>{t("admin-resend-otp")}</button>
      </form> : <button className="primary-button admin-request-otp" type="button" onClick={() => void requestOtp()} disabled={pending}>{pending ? t("sending-cf7655") : t(activation ? "admin-send-activation-otp" : "admin-send-reset-otp")}</button>}
      <button type="button" className="secondary-link admin-back-login" onClick={() => { setMode("login"); setOtpRequested(false); setPassword(""); setCode(""); setMessage(""); }}>{t("admin-back-to-login")}</button>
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
    </div>
    <div className="admin-schedule-grid" aria-label={t("admin-summary-title")}>
      <article className="admin-metric-card admin-unlock-card"><span>{t("admin-ramadan-unlock")}</span><strong className="admin-unlock-value">{metricsLoading ? "—" : unlockLabel}</strong>
        <div className="admin-schedule-controls">
          <label htmlFor="admin-unlock-date">{t("admin-unlock-date-label")}</label>
          <input id="admin-unlock-date" type="date" value={unlockDate} onChange={(event) => setUnlockDate(event.target.value)} disabled={metricsLoading || unlockSaving || metrics?.totals.unlockState === "open"} />
          <button className="primary-button" type="button" onClick={() => void saveUnlockDate()} disabled={!unlockDate || metricsLoading || unlockSaving || metrics?.totals.unlockState === "open"}>{unlockSaving ? t("sending-cf7655") : t("admin-unlock-save")}</button>
        </div>
        <small>{t("admin-unlock-timezone-help")}</small>
      </article>
      <article className="admin-metric-card admin-unlock-card"><span>{t("admin-eid-unlock")}</span><strong className="admin-unlock-value">{metricsLoading ? "—" : metrics?.totals.eidUnlockAt ? t("admin-eid-date", { date: new Intl.DateTimeFormat(locale, { dateStyle: "medium", timeZone: "Africa/Cairo" }).format(new Date(metrics.totals.eidUnlockAt)) }) : t("admin-eid-not-configured")}</strong>
        <div className="admin-schedule-controls">
          <label htmlFor="admin-eid-date">{t("admin-eid-date-label")}</label>
          <input id="admin-eid-date" type="date" value={eidDate} onChange={(event) => setEidDate(event.target.value)} disabled={metricsLoading || unlockSaving || Boolean(metrics?.totals.eidUnlockAt && new Date(metrics.totals.eidUnlockAt) <= new Date())} />
          <button className="primary-button" type="button" onClick={() => void saveEidDate()} disabled={!eidDate || metricsLoading || unlockSaving || Boolean(metrics?.totals.eidUnlockAt && new Date(metrics.totals.eidUnlockAt) <= new Date())}>{unlockSaving ? t("sending-cf7655") : t("admin-eid-save")}</button>
        </div>
        <small>{t("admin-eid-help")}</small>
      </article>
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

function cairoDateInput(value: string): string {
  const parts = new Intl.DateTimeFormat("en-CA", { timeZone: "Africa/Cairo", year: "numeric", month: "2-digit", day: "2-digit" }).formatToParts(new Date(value));
  const get = (type: string) => parts.find((part) => part.type === type)?.value ?? "";
  return `${get("year")}-${get("month")}-${get("day")}`;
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
