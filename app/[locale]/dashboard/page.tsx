"use client";

import { useState, useEffect, useRef } from "react";
import { useTranslations } from "next-intl";
import { useRouter } from "next/navigation";
import { gsap } from "gsap";
import { useAuth } from "@/components/AuthProvider";
import Navbar from "@/components/Navbar";
import PageTransition from "@/components/PageTransition";
import { createJob, updateJob, subscribeToUserJobs, TTSJob } from "@/lib/firebase/jobs";
import { VOICES } from "@/app/api/tts/route";

interface PageProps {
  params: Promise<{ locale: string }>;
}

export default function DashboardPage({ params }: PageProps) {
  const t = useTranslations("dashboard");
  const { user, loading } = useAuth();
  const router = useRouter();
  const [locale, setLocale] = useState("en");

  const [text, setText] = useState("");
  const [voice, setVoice] = useState(VOICES[0].id);
  const [submitting, setSubmitting] = useState(false);
  const [jobs, setJobs] = useState<TTSJob[]>([]);

  const tableRef = useRef<HTMLDivElement>(null);
  const formRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    params.then(({ locale: l }) => setLocale(l));
  }, [params]);

  useEffect(() => {
    if (!loading && !user) router.replace(`/${locale}/login`);
  }, [user, loading, router, locale]);

  // Real-time jobs subscription
  useEffect(() => {
    if (!user) return;
    const unsub = subscribeToUserJobs(user.uid, (newJobs) => {
      setJobs(newJobs);
      // Animate new rows
      if (tableRef.current) {
        const rows = tableRef.current.querySelectorAll("tr.job-row");
        gsap.fromTo(
          rows[0],
          { opacity: 0, x: -12 },
          { opacity: 1, x: 0, duration: 0.4, ease: "power2.out" }
        );
      }
    });
    return unsub;
  }, [user]);

  // Animate form fields on mount
  useEffect(() => {
    if (!formRef.current) return;
    gsap.fromTo(
      formRef.current.querySelectorAll(".anim-field"),
      { y: 16, opacity: 0 },
      { y: 0, opacity: 1, duration: 0.5, stagger: 0.12, ease: "power2.out", delay: 0.2 }
    );
  }, []);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!user || !text.trim()) return;
    setSubmitting(true);

    const voiceName = VOICES.find((v) => v.id === voice)?.name ?? voice;

    try {
      // Create job in Firestore (status: in_progress)
      const jobId = await createJob(user.uid, text.trim(), voiceName);

      // Call TTS API
      const res = await fetch("/api/tts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text: text.trim(), voice, jobId }),
      });

      const data = await res.json();

      if (res.ok && data.status === "success") {
        // Build audio URL from base64 if returned
        let audioUrl = data.audioUrl ?? null;
        if (!audioUrl && data.audioBase64) {
          const blob = new Blob(
            [Uint8Array.from(atob(data.audioBase64), (c) => c.charCodeAt(0))],
            { type: data.mimeType ?? "audio/mpeg" }
          );
          audioUrl = URL.createObjectURL(blob);
        }

        await updateJob(jobId, {
          status: "success",
          audioUrl,
          durationMinutes: data.durationMinutes ?? null,
          cost: data.durationMinutes
            ? data.durationMinutes * parseFloat(process.env.NEXT_PUBLIC_COST_PER_MINUTE ?? "0.05")
            : null,
        });
      } else {
        await updateJob(jobId, { status: "fail" });
      }

      setText("");
    } catch {
      console.error("Submit error");
    } finally {
      setSubmitting(false);
    }
  }

  function statusBadge(status: TTSJob["status"]) {
    const map = {
      in_progress: { cls: "badge badge-progress", label: t("statusInProgress") },
      success: { cls: "badge badge-success", label: t("statusSuccess") },
      fail: { cls: "badge badge-fail", label: t("statusFail") },
    };
    const { cls, label } = map[status];
    return <span className={cls}>{label}</span>;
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
              }}>
                {t("title")}
              </h1>
            </div>

            {/* Input Form */}
            <div className="glass" style={{ padding: "2rem", marginBottom: "2rem" }} ref={formRef}>
              <form onSubmit={handleSubmit} style={{ display: "flex", flexDirection: "column", gap: "1.25rem" }}>
                <div className="anim-field">
                  <label className="label">{t("textLabel")}</label>
                  <textarea
                    className="input"
                    value={text}
                    onChange={(e) => setText(e.target.value)}
                    placeholder={t("textPlaceholder")}
                    required
                    rows={5}
                    style={{ resize: "vertical", minHeight: "120px" }}
                  />
                </div>

                <div className="anim-field" style={{ display: "flex", gap: "1rem", flexWrap: "wrap", alignItems: "flex-end" }}>
                  <div style={{ flex: 1, minWidth: "220px" }}>
                    <label className="label">{t("voiceLabel")}</label>
                    <select
                      className="input"
                      value={voice}
                      onChange={(e) => setVoice(e.target.value)}
                      style={{ cursor: "pointer" }}
                    >
                      {VOICES.map((v) => (
                        <option key={v.id} value={v.id}>
                          {v.name}
                        </option>
                      ))}
                    </select>
                  </div>

                  <button
                    type="submit"
                    className="btn-primary anim-field"
                    disabled={submitting || !text.trim()}
                    style={{ minWidth: "160px", height: "44px" }}
                  >
                    {submitting ? (
                      <span style={{ display: "flex", alignItems: "center", gap: "0.5rem", justifyContent: "center" }}>
                        <Spinner /> {t("generating")}
                      </span>
                    ) : t("submit")}
                  </button>
                </div>
              </form>
            </div>

            {/* Jobs Table */}
            <div>
              <h2 style={{
                fontFamily: "'Space Mono', monospace",
                fontSize: "0.8rem",
                letterSpacing: "0.12em",
                textTransform: "uppercase",
                color: "var(--text-muted)",
                marginBottom: "1rem",
              }}>
                {t("jobsTitle")} ({jobs.length})
              </h2>

              <div className="glass" style={{ overflow: "hidden" }} ref={tableRef}>
                {jobs.length === 0 ? (
                  <div style={{
                    padding: "3rem",
                    textAlign: "center",
                    color: "var(--text-muted)",
                    fontFamily: "'Space Mono', monospace",
                    fontSize: "0.8rem",
                  }}>
                    {t("noJobs")}
                  </div>
                ) : (
                  <div style={{ overflowX: "auto" }}>
                    <table>
                      <thead>
                        <tr>
                          <th>{t("tableId")}</th>
                          <th>{t("tableText")}</th>
                          <th>{t("tableVoice")}</th>
                          <th>{t("tableStatus")}</th>
                          <th>{t("tableAudio")}</th>
                          <th>{t("tableDate")}</th>
                        </tr>
                      </thead>
                      <tbody>
                        {jobs.map((job) => (
                          <tr key={job.id} className="job-row">
                            <td>
                              <span className="mono" style={{ color: "var(--accent)", fontSize: "0.72rem" }}>
                                #{job.id.slice(0, 8)}
                              </span>
                            </td>
                            <td style={{ maxWidth: "260px" }}>
                              <span style={{
                                display: "-webkit-box",
                                WebkitLineClamp: 2,
                                WebkitBoxOrient: "vertical",
                                overflow: "hidden",
                                lineHeight: 1.4,
                              }}>
                                {job.text}
                              </span>
                            </td>
                            <td>
                              <span className="mono" style={{ fontSize: "0.75rem" }}>{job.voice}</span>
                            </td>
                            <td>{statusBadge(job.status)}</td>
                            <td>
                              {job.audioUrl ? (
                                <audio controls src={job.audioUrl} />
                              ) : (
                                <span style={{ color: "var(--text-muted)", fontFamily: "'Space Mono', monospace", fontSize: "0.8rem" }}>
                                  {t("noAudio")}
                                </span>
                              )}
                            </td>
                            <td>
                              <span className="mono" style={{ fontSize: "0.72rem", color: "var(--text-muted)" }}>
                                {job.createdAt instanceof Date
                                  ? job.createdAt.toLocaleDateString()
                                  : "—"}
                              </span>
                            </td>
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

function Spinner() {
  return (
    <svg
      width="14"
      height="14"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.5"
      style={{ animation: "spin 0.8s linear infinite" }}
    >
      <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
      <path d="M12 2v4M12 18v4M4.93 4.93l2.83 2.83M16.24 16.24l2.83 2.83M2 12h4M18 12h4M4.93 19.07l2.83-2.83M16.24 7.76l2.83-2.83" />
    </svg>
  );
}

export const dynamic = "force-dynamic";
