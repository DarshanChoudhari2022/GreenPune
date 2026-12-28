"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { ArrowUp, ArrowUpRight, MessageCircle, Phone } from "lucide-react";
import { mobileHref, mobileLabel, whatsappHref } from "@/lib/contact";
import { content, type Language } from "@/lib/site-content";

export function PublicFooter() {
  const pathname = usePathname();
  if (!["/about", "/faq", "/privacy", "/register", "/thank-you"].includes(pathname)) return null;
  return <FooterSection />;
}

export function FooterSection({ lang = "en" }: { lang?: Language }) {
  const marathi = lang === "mr";
  const { footer } = content[lang];

  return (
    <footer id="contact" className="site-footer" lang={lang}>
      <div className="site-footer-inner">
        <div className="site-footer-main">
          <Link href="/" className="site-footer-brand" aria-label="GreenPune">
            <span className="site-footer-mark" aria-hidden="true">☘︎</span>
            <span aria-hidden="true">GREEN<br />PUNE</span>
          </Link>
          <nav aria-label={marathi ? "पृष्ठे" : "Footer navigation"}>
            <ul>
              <li><Link href="/about">{marathi ? "आमच्याबद्दल" : "About"}</Link></li>
              <li><Link href="/events">{marathi ? "मोहिमा" : "Events"}</Link></li>
              <li><Link href="/gallery">{marathi ? "गॅलरी" : "Gallery"}</Link></li>
              <li><Link href="/proof-of-funds">{marathi ? "निधीचा हिशोब" : "Proof of Funds"}</Link></li>
              <li><Link href="/faq">{marathi ? "प्रश्नोत्तरे" : "FAQ"}</Link></li>
            </ul>
          </nav>
          <Link href="/register" className="site-footer-volunteer">
            {marathi ? "स्वयंसेवक नोंदणी" : "Volunteer"} <ArrowUpRight aria-hidden="true" />
          </Link>
        </div>
        <div className="site-footer-contact">
          <ul aria-label={marathi ? "संपर्क" : "Contact"}>
            <li><a href={mobileHref} aria-label={`${marathi ? "फोन" : "Call"} ${mobileLabel}`}><Phone aria-hidden="true" /><bdi>{mobileLabel}</bdi></a></li>
            <li><a href={whatsappHref()}><MessageCircle aria-hidden="true" />{marathi ? "WhatsApp वर संदेश पाठवा" : "Message on WhatsApp"}</a></li>
          </ul>
          <a href="#" className="site-footer-top"><ArrowUp aria-hidden="true" />{marathi ? "पुन्हा वर जा" : "Back to top"}</a>
        </div>
        <div className="site-footer-meta">
          <span>&copy; {new Date().getUTCFullYear()} GreenPune</span>
          <Link href="/privacy">{marathi ? "गोपनीयता धोरण" : "Privacy policy"}</Link>
          <span>{footer.poweredBy || "Powered by"} <a href="https://www.bracketdex.com/">BracketDex</a></span>
        </div>
      </div>
    </footer>
  );
}
