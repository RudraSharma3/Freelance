import { SITE, LINKS } from "@/data/config";
import Brand from "@/components/site/Brand";
import LogoMark from "@/components/site/LogoMark";
import ViewCount from "@/components/site/ViewCount";

const LINK = "inline-flex min-h-10 items-center text-text-secondary transition-colors hover:text-text-primary";

export default function Footer() {
  return (
    <footer className="ombre-footer">
      <div className="wrap py-8">
        <div className="flex flex-col gap-5 md:flex-row md:items-center md:justify-between">
          <div>
            <a href="#top" className="group inline-flex min-h-11 items-center gap-3 font-display text-lg font-bold tracking-tight">
              <LogoMark size={30} />
              <Brand />
            </a>
            <p className="mt-1 text-[15px] text-text-secondary">{SITE.tagline}</p>
          </div>

          <nav aria-label="Footer" className="flex flex-wrap items-center gap-x-6 text-[15px]">
            <a href="#services" className={LINK}>Services</a>
            <a href="#studio" className={LINK}>Studio</a>
            <a href="#process" className={LINK}>Process</a>
            <a href="#start" className={LINK}>Start a project</a>
            <a href={`mailto:${LINKS.email}`} className={LINK}>Email</a>
            <a href={LINKS.whatsapp} target="_blank" rel="noreferrer" className={LINK}>WhatsApp</a>
          </nav>
        </div>

        <div className="mt-6 flex flex-col gap-1 border-t border-border pt-5 text-sm text-text-tertiary sm:flex-row sm:items-center sm:justify-between">
          <p>
            © {new Date().getFullYear()} {SITE.name}
          </p>
          <div className="flex flex-wrap items-center gap-x-5 gap-y-1">
            <ViewCount />
            <p>{SITE.role}</p>
          </div>
        </div>
      </div>
    </footer>
  );
}
