import Reveal from "@/components/site/Reveal";

/**
 * What every project gets. Each line is a commitment the site already makes
 * in the process and the disciplines, gathered in one place.
 */
const STANDARDS = [
  ["A written scope", "Scope, approach and timeline agreed in writing before any work starts."],
  ["Design before code", "For anything with screens, you approve a clickable design before it's built."],
  ["Tested on real devices", "Phones, tablets and the main browsers, with every fix re-tested."],
  ["Code you own", "Readable code and a short handover guide, yours at the end."],
  ["One point of contact", "One person who knows where your project stands on any given day."],
];

export default function Proof() {
  return (
    <section id="standards" className="border-t border-border bg-bg-elevated">
      <div className="wrap grid gap-10 py-16 sm:py-20 lg:grid-cols-12 lg:gap-8">
        <Reveal className="lg:col-span-4">
          <p className="eyebrow">What every project gets</p>
          <h2 className="mt-5 font-display text-[clamp(2rem,3.6vw,2.8rem)] font-bold leading-[1.04] tracking-[-0.03em]">
            The same standard, whatever the size of the job.
          </h2>
        </Reveal>
        <ol className="grid gap-x-8 sm:grid-cols-2 lg:col-span-8">
          {STANDARDS.map(([title, line], i) => (
            <Reveal as="li" key={title} delay={(i % 2) * 0.06} className="border-t border-border py-5">
              <p className="flex items-baseline gap-3">
                <span className="font-display text-sm font-bold tabular-nums text-accent">{String(i + 1).padStart(2, "0")}</span>
                <span className="font-display text-[1.3rem] font-bold leading-tight tracking-[-0.015em]">{title}</span>
              </p>
              <p className="mt-2 pl-8 text-[15px] leading-relaxed text-text-secondary">{line}</p>
            </Reveal>
          ))}
        </ol>
      </div>
    </section>
  );
}
