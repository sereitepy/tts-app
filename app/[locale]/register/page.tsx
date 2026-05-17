"use client";

import { useState, useEffect, useRef } from "react";
import { useTranslations } from "next-intl";
import { useRouter } from "next/navigation";
import { gsap } from "gsap";
import Link from "next/link";
import { registerUser } from "@/lib/firebase/auth";
import { useAuth } from "@/components/AuthProvider";
import PageTransition from "@/components/PageTransition";

interface PageProps {
  params: Promise<{ locale: string }>;
}

export default function RegisterPage({ params }: PageProps) {
  const t = useTranslations("register");
  const { user, loading } = useAuth();
  const router = useRouter();
  const [locale, setLocale] = useState("en");

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const formRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    params.then(({ locale: l }) => setLocale(l));
  }, [params]);

  useEffect(() => {
    if (!loading && user) router.replace(`/${locale}/dashboard`);
  }, [user, loading, router, locale]);

  useEffect(() => {
    if (!formRef.current) return;
    gsap.fromTo(
      formRef.current.querySelectorAll(".form-field"),
      { x: -20, opacity: 0 },
      { x: 0, opacity: 1, duration: 0.4, stagger: 0.1, ease: "power2.out", delay: 0.3 }
    );
  }, []);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    if (password !== confirm) {
      setError(t("mismatch"));
      return;
    }
    setSubmitting(true);
    try {
      await registerUser(email, password);
      router.push(`/${locale}/dashboard`);
    } catch {
      setError(t("error"));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div style={{
      minHeight: "100vh",
      display: "flex",
      alignItems: "center",
      justifyContent: "center",
      padding: "2rem",
      background: "var(--bg)",
    }}>
      <div style={{
        position: "fixed",
        bottom: "10%",
        right: "10%",
        width: "500px",
        height: "500px",
        background: "radial-gradient(ellipse, var(--accent-glow) 0%, transparent 70%)",
        pointerEvents: "none",
        zIndex: 0,
      }} />

      <PageTransition style={{ width: "100%", maxWidth: "420px", position: "relative", zIndex: 1 } as React.CSSProperties}>
        <div style={{ textAlign: "center", marginBottom: "2.5rem" }}>
          <div style={{
            fontFamily: "'Syne', sans-serif",
            fontWeight: 800,
            fontSize: "2rem",
            letterSpacing: "-0.04em",
            color: "var(--accent)",
            marginBottom: "0.25rem",
          }}>
            VOICE<span style={{ color: "var(--text-primary)" }}>CRAFT</span>
          </div>
          <div style={{ color: "var(--text-muted)", fontSize: "0.8rem", fontFamily: "'Space Mono', monospace", letterSpacing: "0.1em" }}>
            TEXT TO SPEECH PLATFORM
          </div>
        </div>

        <div className="glass" style={{ padding: "2rem" }} ref={formRef}>
          <div style={{ marginBottom: "1.75rem" }}>
            <h1 style={{ fontSize: "1.4rem", fontWeight: 700, color: "var(--text-primary)", marginBottom: "0.4rem" }}>
              {t("title")}
            </h1>
            <p style={{ color: "var(--text-muted)", fontSize: "0.85rem" }}>{t("subtitle")}</p>
            <div className="accent-line" style={{ marginTop: "1rem" }} />
          </div>

          <form onSubmit={handleSubmit} style={{ display: "flex", flexDirection: "column", gap: "1.25rem" }}>
            <div className="form-field">
              <label className="label">{t("email")}</label>
              <input
                className="input"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                placeholder="you@example.com"
              />
            </div>
            <div className="form-field">
              <label className="label">{t("password")}</label>
              <input
                className="input"
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                placeholder="••••••••"
                minLength={6}
              />
            </div>
            <div className="form-field">
              <label className="label">{t("confirm")}</label>
              <input
                className="input"
                type="password"
                value={confirm}
                onChange={(e) => setConfirm(e.target.value)}
                required
                placeholder="••••••••"
              />
            </div>

            {error && (
              <div style={{
                background: "rgba(248,113,113,0.1)",
                border: "1px solid rgba(248,113,113,0.3)",
                borderRadius: "8px",
                padding: "0.65rem 0.9rem",
                fontSize: "0.82rem",
                color: "var(--danger)",
                fontFamily: "'Space Mono', monospace",
              }}>
                {error}
              </div>
            )}

            <button
              type="submit"
              className="btn-primary form-field"
              disabled={submitting}
              style={{ width: "100%", marginTop: "0.25rem" }}
            >
              {submitting ? "..." : t("submit")}
            </button>
          </form>

          <p style={{ textAlign: "center", marginTop: "1.5rem", fontSize: "0.82rem", color: "var(--text-muted)" }}>
            {t("hasAccount")}{" "}
            <Link
              href={`/${locale}/login`}
              style={{ color: "var(--accent)", textDecoration: "none", fontWeight: 600 }}
            >
              {t("login")}
            </Link>
          </p>
        </div>
      </PageTransition>
    </div>
  );
}

export const dynamic = "force-dynamic";
