"use client";

import { useState, useEffect, useRef } from "react";
import { useTranslations } from "next-intl";
import { useRouter } from "next/navigation";
import { gsap } from "gsap";
import Link from "next/link";
import { loginUser } from "@/lib/firebase/auth";
import { useAuth } from "@/components/AuthProvider";
import PageTransition from "@/components/PageTransition";

interface PageProps {
  params: Promise<{ locale: string }>;
}

export default function LoginPage({ params }: PageProps) {
  const t = useTranslations("login");
  const { user, loading } = useAuth();
  const router = useRouter();
  const [locale, setLocale] = useState("en");

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const formRef = useRef<HTMLDivElement>(null);
  const logoRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    params.then(({ locale: l }) => setLocale(l));
  }, [params]);

  useEffect(() => {
    if (!loading && user) router.replace(`/${locale}/dashboard`);
  }, [user, loading, router, locale]);

  useEffect(() => {
    if (!formRef.current || !logoRef.current) return;
    const tl = gsap.timeline();
    tl.fromTo(logoRef.current, { scale: 0.8, opacity: 0 }, { scale: 1, opacity: 1, duration: 0.6, ease: "back.out(1.5)" })
      .fromTo(
        formRef.current.querySelectorAll(".form-field"),
        { x: -20, opacity: 0 },
        { x: 0, opacity: 1, duration: 0.4, stagger: 0.1, ease: "power2.out" },
        "-=0.2"
      );
  }, []);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setSubmitting(true);
    try {
      await loginUser(email, password);
      router.push(`/${locale}/dashboard`);
    } catch {
      setError(t("error"));
      gsap.fromTo(formRef.current, { x: -8 }, { x: 0, duration: 0.4, ease: "elastic.out(1, 0.3)" });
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
      {/* Background glow */}
      <div style={{
        position: "fixed",
        top: "20%",
        left: "50%",
        transform: "translateX(-50%)",
        width: "600px",
        height: "400px",
        background: "radial-gradient(ellipse, var(--accent-glow) 0%, transparent 70%)",
        pointerEvents: "none",
        zIndex: 0,
      }} />

      <PageTransition style={{ width: "100%", maxWidth: "420px", position: "relative", zIndex: 1 } as React.CSSProperties}>
        {/* Logo */}
        <div ref={logoRef} style={{ textAlign: "center", marginBottom: "2.5rem" }}>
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

        {/* Card */}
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
            {t("noAccount")}{" "}
            <Link
              href={`/${locale}/register`}
              style={{ color: "var(--accent)", textDecoration: "none", fontWeight: 600 }}
            >
              {t("register")}
            </Link>
          </p>
        </div>
      </PageTransition>
    </div>
  );
}

export const dynamic = "force-dynamic";
