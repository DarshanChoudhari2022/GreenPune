"use client";

import Link from "next/link";
import Image from "next/image";
import { usePathname } from "next/navigation";
import { ArrowRight, MessageCircle, Phone, Thermometer, Waves, Wind } from "lucide-react";
import { whatsappHref } from "@/lib/contact";
import { content, type Language } from "@/lib/site-content";
import punePanorama from "@/public/images/pune-footer-panorama.webp";

const treeBenefits = [
  { Icon: Thermometer, en: "Cooler streets", mr: "थंड रस्ते" },
  { Icon: Wind, en: "Cleaner air", mr: "स्वच्छ हवा" },
  { Icon: Waves, en: "Healthier rivers", mr: "निरोगी नद्या" }
];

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
      <section className="site-footer-benefits" aria-labelledby="footer-benefits-heading">
        <div className="site-footer-inner">
          <h2 id="footer-benefits-heading">{marathi ? "पुण्याला झाडांची गरज का आहे?" : "Why Pune needs trees"}</h2>
          <ul>
            {treeBenefits.map(({ Icon, en, mr }) => (
              <li key={en}><Icon aria-hidden="true" />{marathi ? mr : en}</li>
            ))}
          </ul>
          <div className="site-footer-benefits-links">
            <Link href="/about#rivers">{marathi ? "नद्या" : "Rivers"} <ArrowRight aria-hidden="true" /></Link>
            <Link href="/about#forest">{marathi ? "वन" : "Forest"} <ArrowRight aria-hidden="true" /></Link>
          </div>
        </div>
      </section>
      <div className="site-footer-inner">
        <div className="site-footer-main">
          <div>
            <Link href="/" className="site-footer-brand" aria-label="GreenPune">
              <span className="site-footer-mark" aria-hidden="true">☘︎</span>
              <span aria-hidden="true">GREEN<br /><span className="site-footer-brand-pune">PUNE</span></span>
            </Link>
            <p className="site-footer-tagline">{marathi ? <>देशी झाडे लावूया.<br />पुण्याची काळजी घेऊया.</> : <>Planting native trees.<br />Caring for Pune.</>}</p>
          </div>
          <nav aria-labelledby="footer-explore">
            <h2 id="footer-explore">{marathi ? "पृष्ठे" : "Explore"}</h2>
            <ul>
              <li><Link href="/about">{marathi ? "आमच्याबद्दल" : "About us"}</Link></li>
              <li><Link href="/events">{marathi ? "मोहिमा" : "Events"}</Link></li>
              <li><Link href="/gallery">{marathi ? "गॅलरी" : "Gallery"}</Link></li>
            </ul>
          </nav>
          <nav aria-labelledby="footer-involvement">
            <h2 id="footer-involvement">{marathi ? "सहभाग" : "Get involved"}</h2>
            <ul>
              <li><Link href="/register">{marathi ? "स्वयंसेवक नोंदणी" : "Volunteer"}</Link></li>
              <li><Link href="/faq">{marathi ? "प्रश्नोत्तरे" : "FAQ"}</Link></li>
              <li><Link href="/proof-of-funds">{marathi ? "निधीचा हिशोब" : "Proof of Funds"}</Link></li>
            </ul>
          </nav>
          <div className="site-footer-contact">
            <h2>{marathi ? "संपर्क" : "Contact"}</h2>
            <ul>
              <li><a href="tel:+919623130157" aria-label={marathi ? "फोन: +91 96231 30157" : "Call +91 96231 30157"}><Phone aria-hidden="true" /><bdi>+91 96231 30157</bdi></a></li>
              <li><a href={whatsappHref()}><MessageCircle aria-hidden="true" />{marathi ? "WhatsApp वर संदेश पाठवा" : "Message on WhatsApp"}</a></li>
            </ul>
          </div>
        </div>
      </div>
      <Image
        src={punePanorama}
        alt={marathi ? "सिंहगड, पुण्याचे शहरदृश्य, शनिवार वाडा आणि वडाचे झाड यांचे रेखाचित्र" : "Line illustration of Sinhagad Fort, the Pune skyline, Shaniwar Wada and a banyan tree"}
        className="site-footer-panorama"
        sizes="(min-width: 1440px) 1440px, 100vw"
      />
      <div className="site-footer-inner">
        <div className="site-footer-meta">
          <span>&copy; {new Date().getUTCFullYear()} GreenPune</span>
          <Link href="/privacy">{marathi ? "गोपनीयता धोरण" : "Privacy policy"}</Link>
          <span>{footer.poweredBy || "Powered by"} <a href="https://www.bracketdex.com/">BracketDex</a></span>
        </div>
      </div>
    </footer>
  );
}
