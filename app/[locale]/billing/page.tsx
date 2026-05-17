"use client";

import { useState, useEffect, useRef } from "react";
import { useTranslations } from "next-intl";
import { useRouter } from "next/navigation";
import { gsap } from "gsap";
import { useAuth } from "@/components/AuthProvider";
import Navbar from "@/components/Navbar";
import PageTransition from "@/components/PageTransition";
import { subscribeToUserJobs, TTSJob } from "@/lib/firebase/jobs";

interface PageProps {
  params: Promise<{ locale: string }>;
}

const COST_PER_MINUTE = 0.05; // $0.05 per minute — override via env

export default function BillingPage({ params }: PageProps) {
  const t = useTranslations("billing");
  const { user, loading } = useAuth();
  const router = useRouter();
  const [locale, setLocale] = useState("en");

  const [jobs, setJobs] = useState<TTSJob[]>([]);
  const [paying, setPaying] = useState(false);
  const [payResult, setPayResult] = useState<{ success: boolean; message: string } | null>(null);

  const statsRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    params.then(({ locale: l }) => setLocale(l));
  }, [params]);

  useEffect(() => {
    if (!loading && !user) router.replace(`/${locale}/login`);
  }, [user, loading, router, locale]);

  useEffect(() => {
    if (!user) return;
    const unsub = subscribeToUserJobs(user.uid, setJobs);
    return unsub;
  }, [user]);

  // Animate stats cards on data load
  useEffect(() => {
    if (!statsRef.current || jobs.length === 0) return;
    gsap.fromTo(
      statsRef.current.querySelectorAll(".stat-card"),
      { scale: 0.92, opacity: 0 },
      { scale: 1, opacity: 1, duration: 0.5, stagger: 0.1, ease: "back.out(1.4)" }
    );
  }, [jobs.length]);

  const successJobs = jobs.filter((j) => j.status === "success");
  const totalMinutes = successJobs.reduce((sum, j) => sum + (j.durationMinutes ?? 0), 0);
  const totalCost = totalMinutes * COST_PER_MINUTE;
  const paidMinutes = 0; // In real impl, fetch from payment history in Firestore
  const outstandingMinutes = Math.max(0, totalMinutes - paidMinutes);
  const outstandingCost = outstandingMinutes * COST_PER_MINUTE;

  async function handlePay() {
    if (!user || outstandingCost < 0.5) return;
    setPaying(true);
    setPayResult(null);
    try {
      const res = await fetch("/api/charge", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          userId: user.uid,
          totalMinutes: outstandingMinutes,
          // paymentMethodId: "pm_...", // from Stripe Elements
        }),
      });
      const data = await res.json();
      if (res.ok && data.success) {
        setPayResult({ success: true, message: t("paySuccess") });
        // In real impl: update Firestore payment history, reset outstanding balance
      } else {
        setPayResult({ success: false, message: t("payError") });
      }
    } catch {
      setPayResult({ success: false, message: t("payError") });
    } finally {
      setPaying(false);
    }
  }

  return (
    <div style={{ minHeight: "100vh", background: "var(--bg)" }}>
      <Navbar locale={locale} />

      <div style={{ paddingTop: "80px" }}>
        <PageTransition>
          <div style={{ maxWidth: "960px", margin: "0 auto", padding: "2rem 1.5rem" }}>

            {/* Header */}
            <div style={{ marginBottom: "2.5rem" }}>
              <div className="accent-line" style={{ marginBottom: "1rem" }} />
              <h1 style={{
                fontFamily: "'Syne', sans-serif",
                fontWeight: 800,
                fontSize: "clamp(1.6rem, 3vw, 2.2rem)",
                letterSpacing: "-0.03em",
                color: "var(--text-primary)",
                marginBottom: "0.4rem",
              }}>
                {t("title")}
              </h1>
              <p style={{ color: "var(--text-muted)", fontSize: "0.85rem" }}>{t("subtitle")}</p>
            </div>

            {/* Stats */}
            <div
              ref={statsRef}
              style={{
                display: "grid",
                gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))",
                gap: "1rem",
                marginBottom: "2rem",
              }}
            >
              <StatCard label={t("totalMinutes")} value={totalMinutes.toFixed(2)} unit="min" />
              <StatCard label={t("totalCost")} value={`$${totalCost.toFixed(4)}`} />
              <StatCard label={t("ratePerMinute")} value={`$${COST_PER_MINUTE.toFixed(2)}`} unit="/min" highlight />
              <StatCard
                label={t("outstandingBalance")}
                value={outstandingCost > 0 ? `$${outstandingCost.toFixed(4)}` : "$0.00"}
                warning={outstandingCost > 0}
              />
            </div>

            {/* Payment Card */}
            <div className="glass" style={{ padding: "2rem", marginBottom: "2rem" }}>
              <h2 style={{
                fontFamily: "'Space Mono', monospace",
                fontSize: "0.78rem",
                letterSpacing: "0.1em",
                textTransform: "uppercase",
                color: "var(--text-muted)",
                marginBottom: "1.5rem",
              }}>
                Payment
              </h2>

              {/* Stripe note */}
              <div style={{
                background: "rgba(251,191,36,0.08)",
                border: "1px solid rgba(251,191,36,0.25)",
                borderRadius: "8px",
                padding: "1rem",
                marginBottom: "1.5rem",
                fontSize: "0.82rem",
                color: "var(--amber)",
                fontFamily: "'Space Mono', monospace",
                lineHeight: 1.6,
              }}>
                ⚠ STRIPE INTEGRATION: Add Stripe Elements here for card collection.
                Mount a CardElement, create a PaymentMethod, then pass the ID to /api/charge.
                See: stripe.com/docs/payments/accept-a-payment
              </div>

              {/* Cost breakdown */}
              <div style={{ marginBottom: "1.5rem" }}>
                <div style={{
                  display: "flex",
                  justifyContent: "space-between",
                  padding: "0.75rem 0",
                  borderBottom: "1px solid var(--border)",
                  fontSize: "0.88rem",
                }}>
                  <span style={{ color: "var(--text-secondary)" }}>Total audio generated</span>
                  <span className="mono">{totalMinutes.toFixed(2)} min</span>
                </div>
                <div style={{
                  display: "flex",
                  justifyContent: "space-between",
                  padding: "0.75rem 0",
                  borderBottom: "1px solid var(--border)",
                  fontSize: "0.88rem",
                }}>
                  <span style={{ color: "var(--text-secondary)" }}>Rate</span>
                  <span className="mono">${COST_PER_MINUTE.toFixed(2)} / min</span>
                </div>
                <div style={{
                  display: "flex",
                  justifyContent: "space-between",
                  padding: "0.75rem 0",
                  fontSize: "1rem",
                  fontWeight: 700,
                }}>
                  <span>Amount due</span>
                  <span style={{ color: outstandingCost > 0 ? "var(--accent)" : "var(--text-muted)" }}>
                    ${outstandingCost.toFixed(4)}
                  </span>
                </div>
              </div>

              {payResult && (
                <div style={{
                  background: payResult.success ? "rgba(74,222,128,0.1)" : "rgba(248,113,113,0.1)",
                  border: `1px solid ${payResult.success ? "rgba(74,222,128,0.3)" : "rgba(248,113,113,0.3)"}`,
                  borderRadius: "8px",
                  padding: "0.75rem 1rem",
                  marginBottom: "1rem",
                  fontSize: "0.82rem",
                  color: payResult.success ? "var(--success)" : "var(--danger)",
                  fontFamily: "'Space Mono', monospace",
                }}>
                  {payResult.message}
                </div>
              )}

              <button
                className="btn-primary"
                onClick={handlePay}
                disabled={paying || outstandingCost < 0.5}
                style={{ minWidth: "160px" }}
              >
                {paying ? t("paying") : outstandingCost < 0.5 ? t("balanceZero") : t("payNow")}
              </button>
            </div>

            {/* Usage history table */}
            <div>
              <h2 style={{
                fontFamily: "'Space Mono', monospace",
                fontSize: "0.78rem",
                letterSpacing: "0.1em",
                textTransform: "uppercase",
                color: "var(--text-muted)",
                marginBottom: "1rem",
              }}>
                {t("history")} — TTS Jobs
              </h2>
              <div className="glass" style={{ overflow: "hidden" }}>
                {successJobs.length === 0 ? (
                  <div style={{
                    padding: "3rem",
                    textAlign: "center",
                    color: "var(--text-muted)",
                    fontFamily: "'Space Mono', monospace",
                    fontSize: "0.8rem",
                  }}>
                    {t("noHistory")}
                  </div>
                ) : (
                  <div style={{ overflowX: "auto" }}>
                    <table>
                      <thead>
                        <tr>
                          <th>Job ID</th>
                          <th>Text (preview)</th>
                          <th>Duration</th>
                          <th>Cost</th>
                          <th>Date</th>
                        </tr>
                      </thead>
                      <tbody>
                        {successJobs.map((job) => (
                          <tr key={job.id}>
                            <td><span className="mono" style={{ color: "var(--accent)", fontSize: "0.72rem" }}>#{job.id.slice(0, 8)}</span></td>
                            <td style={{ maxWidth: "240px" }}>
                              <span style={{ fontSize: "0.82rem", color: "var(--text-secondary)" }}>
                                {job.text.slice(0, 60)}{job.text.length > 60 ? "…" : ""}
                              </span>
                            </td>
                            <td><span className="mono">{job.durationMinutes?.toFixed(2) ?? "—"} min</span></td>
                            <td><span className="mono" style={{ color: "var(--accent)" }}>${((job.durationMinutes ?? 0) * COST_PER_MINUTE).toFixed(4)}</span></td>
                            <td><span className="mono" style={{ fontSize: "0.72rem", color: "var(--text-muted)" }}>
                              {job.createdAt instanceof Date ? job.createdAt.toLocaleDateString() : "—"}
                            </span></td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </div>
          </div>
        </PageTransition>
      </div>
    </div>
  );
}

function StatCard({
  label,
  value,
  unit,
  highlight,
  warning,
}: {
  label: string;
  value: string;
  unit?: string;
  highlight?: boolean;
  warning?: boolean;
}) {
  return (
    <div
      className="glass stat-card"
      style={{
        padding: "1.25rem",
        borderColor: highlight
          ? "var(--border-accent)"
          : warning
          ? "rgba(248,113,113,0.25)"
          : "var(--border)",
      }}
    >
      <div style={{
        fontFamily: "'Space Mono', monospace",
        fontSize: "0.65rem",
        letterSpacing: "0.1em",
        textTransform: "uppercase",
        color: "var(--text-muted)",
        marginBottom: "0.6rem",
      }}>
        {label}
      </div>
      <div style={{
        fontFamily: "'Syne', sans-serif",
        fontWeight: 800,
        fontSize: "1.5rem",
        color: highlight ? "var(--accent)" : warning ? "var(--danger)" : "var(--text-primary)",
        lineHeight: 1,
      }}>
        {value}
        {unit && (
          <span style={{ fontSize: "0.8rem", color: "var(--text-muted)", marginLeft: "0.2rem", fontWeight: 400 }}>
            {unit}
          </span>
        )}
      </div>
    </div>
  );
}

export const dynamic = "force-dynamic";
