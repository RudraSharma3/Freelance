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
    <footer className="border-t border-border">
      <div className="wrap grid gap-10 py-12 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-start">
        <div>
          <a href="#top" className="group inline-flex min-h-11 items-center gap-3 font-display text-xl font-bold tracking-tight">
            <LogoMark size={34} />
            <Brand />
          </a>
          <p className="mt-3 max-w-sm text-[15px] leading-relaxed text-text-secondary">{SITE.tagline}</p>
        </div>

        <div className="grid grid-cols-2 gap-x-14 gap-y-2 text-[15px]">
          <div className="grid content-start">
            <p className="mb-1 text-[12px] font-semibold uppercase tracking-[0.12em] text-text-tertiary">Studio</p>
            {NAV.map((l) => (
              <a key={l.href} href={l.href} className="py-2.5 text-text-secondary transition-colors hover:text-text-primary">
                {l.label}
              </a>
            ))}
          </div>
          <div className="grid content-start">
            <p className="mb-1 text-[12px] font-semibold uppercase tracking-[0.12em] text-text-tertiary">Contact</p>
            <a href={`mailto:${LINKS.email}`} className="py-2.5 text-text-secondary transition-colors hover:text-text-primary">
              Email
            </a>
            <a href={LINKS.whatsapp} target="_blank" rel="noreferrer" className="py-2.5 text-text-secondary transition-colors hover:text-text-primary">
              WhatsApp
            </a>
          </div>
        </div>
      </div>

      <div className="wrap flex flex-col gap-2 border-t border-border py-6 text-sm text-text-tertiary sm:flex-row sm:items-center sm:justify-between">
        <p>
          © {new Date().getFullYear()} {SITE.name}
        </p>
        <p>{SITE.role}</p>
      </div>
    </footer>
  );
}
