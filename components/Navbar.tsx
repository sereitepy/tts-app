"use client";

import { useEffect, useRef } from "react";
import { useTranslations } from "next-intl";
import { useTheme } from "next-themes";
import { useRouter, usePathname } from "next/navigation";
import { gsap } from "gsap";
import { signOut } from "@/lib/firebase/auth";
import { useAuth } from "@/components/AuthProvider";
import Link from "next/link";

interface NavbarProps {
  locale: string;
}

export default function Navbar({ locale }: NavbarProps) {
  const t = useTranslations("nav");
  const { theme, setTheme } = useTheme();
  const { user } = useAuth();
  const router = useRouter();
  const pathname = usePathname();
  const navRef = useRef<HTMLElement>(null);

  useEffect(() => {
    if (navRef.current) {
      gsap.fromTo(
        navRef.current,
        { y: -60, opacity: 0 },
        { y: 0, opacity: 1, duration: 0.6, ease: "power3.out" }
      );
    }
  }, []);

  async function handleLogout() {
    await signOut();
    router.push(`/${locale}/login`);
  }

  function switchLocale() {
    const next = locale === "en" ? "km" : "en";
    // Replace current locale prefix in path
    const newPath = pathname.replace(`/${locale}`, `/${next}`);
    router.push(newPath);
  }

  return (
    <nav
      ref={navRef}
      style={{
        position: "fixed",
        top: 0,
        left: 0,
        right: 0,
        zIndex: 100,
        display: "flex",
        alignItems: "center",
        justifyContent: "space-between",
        padding: "0 2rem",
        height: "60px",
        background: "var(--bg-card)",
        borderBottom: "1px solid var(--border)",
        backdropFilter: "blur(20px)",
        WebkitBackdropFilter: "blur(20px)",
      }}
    >
      {/* Logo */}
      <Link
        href={`/${locale}/dashboard`}
        style={{
          fontFamily: "'Syne', sans-serif",
          fontWeight: 800,
          fontSize: "1.1rem",
          color: "var(--accent)",
          textDecoration: "none",
          letterSpacing: "-0.02em",
        }}
      >
        VOICE<span style={{ color: "var(--text-primary)" }}>CRAFT</span>
      </Link>

      {/* Center nav */}
      {user && (
        <div style={{ display: "flex", gap: "0.25rem" }}>
          <NavLink href={`/${locale}/dashboard`} label={t("dashboard")} />
          <NavLink href={`/${locale}/billing`} label={t("billing")} />
        </div>
      )}

      {/* Right controls */}
      <div style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}>
        {/* Locale toggle */}
        <button
          onClick={switchLocale}
          style={{
            background: "var(--bg-secondary)",
            border: "1px solid var(--border)",
            borderRadius: "6px",
            padding: "0.35rem 0.65rem",
            fontSize: "0.72rem",
            fontFamily: "'Space Mono', monospace",
            letterSpacing: "0.05em",
            color: "var(--text-secondary)",
            cursor: "pointer",
            textTransform: "uppercase",
          }}
        >
          {locale === "en" ? "ខ្មែរ" : "EN"}
        </button>

        {/* Theme toggle */}
        <button
          onClick={() => setTheme(theme === "dark" ? "light" : "dark")}
          title={t("toggleTheme")}
          style={{
            background: "var(--bg-secondary)",
            border: "1px solid var(--border)",
            borderRadius: "6px",
            padding: "0.35rem 0.65rem",
            fontSize: "1rem",
            cursor: "pointer",
            lineHeight: 1,
          }}
        >
          {theme === "dark" ? "☀️" : "🌙"}
        </button>

        {/* Logout */}
        {user && (
          <button
            onClick={handleLogout}
            className="btn-ghost"
            style={{ padding: "0.4rem 0.9rem", fontSize: "0.8rem" }}
          >
            {t("logout")}
          </button>
        )}
      </div>
    </nav>
  );
}

function NavLink({ href, label }: { href: string; label: string }) {
  const pathname = usePathname();
  const active = pathname === href;
  return (
    <Link
      href={href}
      style={{
        fontFamily: "'Space Mono', monospace",
        fontSize: "0.75rem",
        letterSpacing: "0.06em",
        textTransform: "uppercase",
        color: active ? "var(--accent)" : "var(--text-secondary)",
        textDecoration: "none",
        padding: "0.4rem 0.8rem",
        borderRadius: "6px",
        background: active ? "var(--accent-glow)" : "transparent",
        transition: "all 0.2s",
      }}
    >
      {label}
    </Link>
  );
}
