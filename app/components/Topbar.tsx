"use client";

import { type Language } from "@/lib/site-content";
import { usePathname } from "next/navigation";
import { Globe } from "lucide-react";

interface TopbarProps {
  lang?: Language;
  setLang?: (lang: Language) => void;
  variant?: "home" | "register";
}

export function Topbar({ lang, setLang, variant = "home" }: TopbarProps) {
  const pathname = usePathname();
  return (
    <nav className="topbar public-topbar">
      <div className="topbar-left">
        <a href="/" className="brand-text">
          <span className="drop">☘️</span>
          <div className="brand-stack">
            <span className="brand-bold">GREEN</span>
            <span className="brand-light">PUNE</span>
          </div>
        </a>
      </div>

      {variant === "home" ? (
        <div className="topbar-center">
          <span className="save-the-text">SAVE THE:</span>
          <a href="/about#rivers" className="nav-pill nav-pill-outline">RIVERS</a>
          <a href="/about#forest" className="nav-pill nav-pill-solid">FOREST</a>
        </div>
      ) : (
        <div className="topbar-center" />
      )}

      <div className="topbar-right">
        <a href={variant === "home" ? "/events" : "/faq"} className="nav-about">
          {variant === "home" ? (lang === "mr" ? "मोहिमा" : "Events") : "FAQ"}
        </a>
        <a href={variant === "home" ? "/gallery" : "/"} className="nav-about">
          {variant === "home" ? (lang === "mr" ? "गॅलरी" : "Gallery") : "Home"}
        </a>
        <a href="/proof-of-funds" className="nav-about" aria-current={pathname === "/proof-of-funds" ? "page" : undefined}>
          {lang === "mr" ? "निधीचा हिशोब" : "Proof of Funds"}
        </a>
        {setLang && lang && (
          <button
            type="button"
            onClick={() => setLang(lang === "en" ? "mr" : "en")}
            className="nav-about"
            aria-label={lang === "en" ? "मराठी" : "English"}
          >
            <Globe size={15} aria-hidden="true" />{lang === "en" ? "मराठी" : "EN"}
          </button>
        )}
      </div>
    </nav>
  );
}
