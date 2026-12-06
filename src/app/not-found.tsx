import Link from "next/link";
import Brand from "@/components/site/Brand";
import LogoMark from "@/components/site/LogoMark";

export const metadata = {
  title: "Page not found",
  robots: { index: false },
};

/** Shown for any URL that doesn't exist. */
export default function NotFound() {
  return (
    <main className="wrap flex min-h-svh flex-col justify-center py-24">
      <Link href="/" className="group inline-flex min-h-11 w-fit items-center gap-3 font-display text-xl font-bold tracking-tight">
        <LogoMark size={34} />
        <Brand />
      </Link>
      <p className="eyebrow mt-16">Error 404</p>
      <h1 className="mt-5 max-w-[14ch] font-display text-[clamp(2.8rem,8vw,6rem)] font-bold leading-[0.95] tracking-[-0.035em]">
        This page doesn&apos;t exist.
      </h1>
      <p className="mt-6 max-w-[34rem] text-lg leading-relaxed text-text-secondary">
        The link may be old or mistyped. Everything we do is on the homepage, and the project form is at the bottom of it.
      </p>
      <div className="mt-9 flex flex-wrap gap-3">
        <Link
          href="/"
          className="inline-flex h-[52px] items-center rounded-full bg-accent px-6 text-base font-semibold text-white transition-colors hover:bg-accent-strong"
        >
          Back to the homepage
        </Link>
        <Link
          href="/#start"
          className="inline-flex h-[52px] items-center rounded-full border border-border-strong px-6 text-base font-semibold transition-colors hover:border-text-primary"
        >
          Start a project
        </Link>
      </div>
    </main>
  );
}
