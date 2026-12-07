/**
 * SITE CONFIGURATION — single source of truth.
 *
 * Change the company name, contact details and headline numbers here.
 * Nothing below should require touching component/JSX code.
 */

const LIVE_URL = "https://freelance-kappa-orpin.vercel.app";

/**
 * The public address of the site, used in emails, link previews, the sitemap and
 * canonical URLs. A localhost value (left over from local development) is ignored
 * outside development, so a wrong env var can never leak into what clients see.
 */
function siteUrl(): string {
  const raw = (process.env.NEXT_PUBLIC_SITE_URL ?? "").trim().replace(/\/+$/, "");
  const isLocal = /^https?:\/\/(localhost|127\.0\.0\.1|0\.0\.0\.0)(:\d+)?$/i.test(raw);
  if (!raw || !/^https?:\/\//i.test(raw)) return LIVE_URL;
  if (isLocal && process.env.NODE_ENV === "production") return LIVE_URL;
  return raw;
}

export const SITE = {
  name: "Brief & Build",
  handle: "brief_and_build", // shown in the `whoami` easter egg
  role: "Design, development, testing, AI and data",
  tagline: "You bring the problem. We build the fix.",
  description:
    "Brief & Build is an independent studio for design, development and testing, with AI and data engineering in-house: websites and web apps, data and automation, academic projects, resumes and LinkedIn profiles.",
  // Set NEXT_PUBLIC_SITE_URL once you have a domain
  url: siteUrl(),
};

/**
 * Public contact channels. Swap in a company email address and number here
 * when you have them; every button on the site reads from this object.
 */
export const LINKS = {
  email: "rudrasharma93511@gmail.com",
  whatsapp: "https://wa.me/919461537947",
};

/**
 * Admin dashboard password is read from an environment variable
 * (ADMIN_DASHBOARD_PASSWORD) — never hardcode it here. See .env.example.
 */
