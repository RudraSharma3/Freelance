import { SITE, LINKS } from "@/data/config";
import Brand from "@/components/site/Brand";
import LogoMark from "@/components/site/LogoMark";

const NAV = [
  { href: "#services", label: "Services" },
  { href: "#studio", label: "Studio" },
  { href: "#process", label: "Process" },
  { href: "#start", label: "Start a project" },
];

export default function Footer() {
  return (
    <footer className="ombre-footer border-t border-border">
      <div className="wrap grid gap-8 py-10 sm:grid-cols-2 lg:grid-cols-[minmax(0,1.3fr)_auto_auto_minmax(0,1fr)] lg:gap-x-14">
        <div>
          <a href="#top" className="group inline-flex min-h-11 items-center gap-3 font-display text-xl font-bold tracking-tight">
            <LogoMark size={34} />
            <Brand />
          </a>
          <p className="mt-2 max-w-sm text-[15px] leading-relaxed text-text-secondary">{SITE.tagline}</p>
        </div>

        <div className="grid grid-cols-2 gap-x-12 text-[15px] lg:contents">
          <div className="grid content-start">
            <p className="mb-1 text-[12px] font-semibold uppercase tracking-[0.12em] text-text-tertiary">Studio</p>
            {NAV.map((l) => (
              <a key={l.href} href={l.href} className="flex min-h-10 items-center text-text-secondary transition-colors hover:text-text-primary">
                {l.label}
              </a>
            ))}
          </div>
          <div className="grid content-start">
            <p className="mb-1 text-[12px] font-semibold uppercase tracking-[0.12em] text-text-tertiary">Contact</p>
            <a href={`mailto:${LINKS.email}`} className="flex min-h-10 items-center text-text-secondary transition-colors hover:text-text-primary">
              Email
            </a>
            <a href={LINKS.whatsapp} target="_blank" rel="noreferrer" className="flex min-h-10 items-center text-text-secondary transition-colors hover:text-text-primary">
              WhatsApp
            </a>
          </div>
        </div>

        <div className="rounded-xl border border-border bg-bg-elevated/70 p-5 sm:col-span-2 lg:col-span-1">
          <p className="font-display text-lg font-bold leading-snug tracking-tight">Have something in mind?</p>
          <p className="mt-1 text-[15px] leading-relaxed text-text-secondary">Tell us the problem. We usually reply within a day or two.</p>
          <a href="#start" className="mt-3 inline-flex min-h-10 items-center gap-1.5 text-[15px] font-semibold text-accent hover:text-accent-strong">
            Start a project<span aria-hidden>&nbsp;→</span>
          </a>
        </div>
      </div>

      <div className="wrap flex flex-col gap-2 border-t border-border py-5 text-sm text-text-tertiary sm:flex-row sm:items-center sm:justify-between">
        <p>
          © {new Date().getFullYear()} {SITE.name}
        </p>
        <p>{SITE.role}</p>
      </div>
    </footer>
  );
}
