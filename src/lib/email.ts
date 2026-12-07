import { Resend } from "resend";
import nodemailer from "nodemailer";
import type { LeadSubmission } from "@/types/analytics";
import { SITE, LINKS } from "@/data/config";

/**
 * Direct Email delivery for project inquiries.
 * Supports:
 * 1. Resend (via RESEND_API_KEY)
 * 2. Nodemailer / Gmail SMTP (via EMAIL_USER & EMAIL_PASS / GMAIL_APP_PASSWORD)
 * 3. Safe fallback in development or when unconfigured (logs lead to server output)
 */

function escapeHtml(input: string): string {
  return input
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function getOwnerEmail(): string {
  // Falls back to the public contact address rather than a hard-coded inbox.
  return process.env.OWNER_EMAIL || process.env.EMAIL_USER || process.env.SMTP_USER || LINKS.email;
}

function getFromEmail(): string {
  const user = process.env.EMAIL_USER || process.env.SMTP_USER || process.env.GMAIL_USER;
  if (user) {
    return `"${SITE.name}" <${user}>`;
  }
  return (
    process.env.RESEND_FROM_EMAIL ||
    "onboarding@resend.dev"
  );
}

// -----------------------------------------------------------------------------
// Provider Clients
// -----------------------------------------------------------------------------
let resendClient: Resend | null | undefined;

function getResendClient(): Resend | null {
  if (resendClient !== undefined) return resendClient;
  const apiKey = process.env.RESEND_API_KEY;
  if (!apiKey) {
    resendClient = null;
    return null;
  }
  resendClient = new Resend(apiKey);
  return resendClient;
}

function getNodemailerTransport() {
  const user = process.env.EMAIL_USER || process.env.SMTP_USER || process.env.GMAIL_USER;
  const rawPass = process.env.EMAIL_PASS || process.env.SMTP_PASS || process.env.GMAIL_APP_PASSWORD;

  if (!user || !rawPass) return null;
  const pass = rawPass.replace(/\s+/g, "");

  if (process.env.SMTP_HOST) {
    const port = Number(process.env.SMTP_PORT) || 465;
    return nodemailer.createTransport({
      host: process.env.SMTP_HOST,
      port,
      secure: port === 465,
      auth: { user, pass },
    });
  }

  // Default to Gmail service
  return nodemailer.createTransport({
    service: "gmail",
    auth: { user, pass },
  });
}

export function isEmailConfigured(): boolean {
  // Mirrors the providers above exactly. Any mix of the user/password variable
  // names that builds an SMTP transport counts, so the owner email and the
  // client confirmation can never disagree about whether email is set up.
  return Boolean(process.env.RESEND_API_KEY || getNodemailerTransport());
}

// -----------------------------------------------------------------------------
// Send Notification to Owner
// -----------------------------------------------------------------------------
export async function sendOwnerNotificationEmail(lead: LeadSubmission): Promise<{ sent: boolean; error?: string }> {
  const ownerEmail = getOwnerEmail();
  const fromEmail = getFromEmail();

  const htmlContent = `
    <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; max-width: 580px; padding: 24px; color: #111; line-height: 1.5;">
      <h2 style="margin: 0 0 6px 0; font-size: 20px; font-weight: 700;">New Project Inquiry</h2>
      <p style="color: #666; margin: 0 0 20px 0; font-size: 13px;">Received via freelance site intake form</p>

      <table style="width: 100%; border-collapse: collapse; font-size: 14px; margin-bottom: 20px;">
        <tbody>
          <tr style="border-bottom: 1px solid #eee;"><td style="padding: 8px 0; color: #666; width: 110px;">Need:</td><td style="font-weight: 600;">${escapeHtml(lead.need)}</td></tr>
          <tr style="border-bottom: 1px solid #eee;"><td style="padding: 8px 0; color: #666;">Timeline:</td><td>${escapeHtml(lead.timeline || "—")}</td></tr>
          <tr style="border-bottom: 1px solid #eee;"><td style="padding: 8px 0; color: #666;">Name:</td><td style="font-weight: 600;">${escapeHtml(lead.name)}</td></tr>
          <tr style="border-bottom: 1px solid #eee;"><td style="padding: 8px 0; color: #666;">Email:</td><td><a href="mailto:${escapeHtml(lead.email)}" style="color: #0969da;">${escapeHtml(lead.email)}</a></td></tr>
          <tr style="border-bottom: 1px solid #eee;"><td style="padding: 8px 0; color: #666;">Contact:</td><td>${escapeHtml(lead.contact || "—")}</td></tr>
          <tr style="border-bottom: 1px solid #eee;"><td style="padding: 8px 0; color: #666;">Country:</td><td>${escapeHtml(lead.country || "Unknown")}</td></tr>
          <tr><td style="padding: 8px 0; color: #666;">Source:</td><td>${escapeHtml(lead.utm?.utm_source ?? "Direct")}${lead.utm?.utm_campaign ? ` / ${escapeHtml(lead.utm.utm_campaign)}` : ""}</td></tr>
        </tbody>
      </table>

      <p style="margin: 0 0 8px 0; font-weight: 600; font-size: 14px; color: #444;">Project Details:</p>
      <div style="white-space: pre-wrap; background: #f6f8fa; border-left: 4px solid #2da44e; padding: 12px 16px; border-radius: 4px; font-size: 14px;">${escapeHtml(lead.details)}</div>
    </div>
  `;

  // 1. Try Nodemailer / Gmail SMTP if configured
  const transport = getNodemailerTransport();
  if (transport) {
    try {
      await transport.sendMail({
        from: fromEmail,
        to: ownerEmail,
        replyTo: lead.email,
        subject: `New project inquiry — ${lead.need} (${lead.name})`,
        html: htmlContent,
      });
      return { sent: true };
    } catch (err) {
      console.error("[email:smtp] owner notification exception:", err);
      return { sent: false, error: err instanceof Error ? err.message : String(err) };
    }
  }

  // 2. Try Resend if configured
  const resend = getResendClient();
  if (resend) {
    try {
      const { error } = await resend.emails.send({
        from: fromEmail,
        to: ownerEmail,
        replyTo: lead.email,
        subject: `New project inquiry — ${lead.need} (${lead.name})`,
        html: htmlContent,
      });
      if (error) {
        console.error("[email:resend] owner notification error:", error);
        return { sent: false, error: error.message };
      }
      return { sent: true };
    } catch (err) {
      console.error("[email:resend] exception:", err);
      return { sent: false, error: err instanceof Error ? err.message : String(err) };
    }
  }

  // 3. Fallback: Log to server stdout if no provider configured
  console.log("==================== NEW INQUIRY RECEIVED ====================");
  console.log(`To: ${ownerEmail}`);
  console.log(`From: ${lead.name} <${lead.email}>`);
  console.log(`Need: ${lead.need} | Timeline: ${lead.timeline || "N/A"}`);
  console.log(`Details: ${lead.details}`);
  console.log(`Contact: ${lead.contact || "N/A"} | Country: ${lead.country || "N/A"}`);
  console.log("==============================================================");

  return { sent: true };
}

// -----------------------------------------------------------------------------
// Send Confirmation to Client
// -----------------------------------------------------------------------------
export function buildClientConfirmation(lead: LeadSubmission) {
  const first = lead.name.trim().split(/\s+/)[0] || lead.name;
  const subject = `We've got your brief, ${first}`;
  const site = SITE.url.replace(/\/$/, "");

  const text = [
    `Hi ${first},`,
    "",
    `Thanks for writing to ${SITE.name}. Your brief reached us and one of us will read it properly and reply, usually within a day or two.`,
    "",
    "What you sent:",
    `Need: ${lead.need}`,
    lead.timeline ? `Timeline: ${lead.timeline}` : "",
    "",
    lead.details,
    "",
    "If you want to add anything, such as links, files or a deadline, just reply to this email.",
    "",
    `The ${SITE.name} team`,
    site,
  ]
    .filter((line, i, all) => !(line === "" && all[i - 1] === ""))
    .join("\n");

  const row = (label: string, value: string) =>
    `<tr><td style="padding:6px 0;color:#6b6b73;width:90px;vertical-align:top;">${label}</td><td style="padding:6px 0;color:#16161a;font-weight:600;">${escapeHtml(value)}</td></tr>`;

  const html = `
  <div style="background:#f6f6f2;padding:28px 12px;">
    <div style="max-width:520px;margin:0 auto;background:#ffffff;border:1px solid #e1e1da;border-radius:14px;overflow:hidden;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;color:#16161a;line-height:1.55;">
      <div style="height:4px;background:#c93d1b;"></div>
      <div style="padding:28px 28px 8px;">
        <p style="margin:0 0 18px;font-size:16px;font-weight:700;letter-spacing:-0.01em;">Brief <span style="color:#c93d1b;">&amp;</span> Build</p>
        <p style="margin:0 0 12px;font-size:15px;">Hi ${escapeHtml(first)},</p>
        <p style="margin:0 0 12px;font-size:15px;">Thanks for writing to us. Your brief reached us and one of us will read it properly and reply, usually within a day or two.</p>
      </div>
      <div style="margin:0 28px;padding:16px 18px;background:#f6f6f2;border-radius:10px;">
        <p style="margin:0 0 6px;font-size:12px;font-weight:600;letter-spacing:0.1em;text-transform:uppercase;color:#6b6b73;">What you sent</p>
        <table style="width:100%;border-collapse:collapse;font-size:14px;">
          ${row("Need", lead.need)}
          ${lead.timeline ? row("Timeline", lead.timeline) : ""}
        </table>
        <div style="margin-top:8px;font-size:14px;color:#55555d;white-space:pre-wrap;">${escapeHtml(lead.details)}</div>
      </div>
      <div style="padding:18px 28px 28px;">
        <p style="margin:0 0 18px;font-size:15px;">If you want to add anything, such as links, files or a deadline, just reply to this email.</p>
        <p style="margin:0;font-size:15px;">The ${escapeHtml(SITE.name)} team<br><a href="${site}" style="color:#c93d1b;text-decoration:none;">${escapeHtml(site.replace(/^https?:\/\//, ""))}</a></p>
      </div>
    </div>
  </div>`;

  return { subject, text, html };
}

export async function sendClientConfirmationEmail(lead: LeadSubmission): Promise<boolean> {
  const fromEmail = getFromEmail();
  const { subject, text, html } = buildClientConfirmation(lead);
  // Replies from the client land in the team inbox.
  const replyTo = getOwnerEmail();

  const transport = getNodemailerTransport();
  if (transport) {
    try {
      await transport.sendMail({ from: fromEmail, to: lead.email, replyTo, subject, text, html });
      return true;
    } catch (err) {
      console.error("[email:smtp] client confirmation failed:", err);
      return false;
    }
  }

  const resend = getResendClient();
  if (resend) {
    try {
      const { error } = await resend.emails.send({ from: fromEmail, to: lead.email, replyTo, subject, text, html });
      if (error) {
        // Resend's shared test sender (onboarding@resend.dev) can only email the
        // account owner, so confirmations to clients fail until a domain is verified.
        console.error("[email:resend] client confirmation failed:", error);
        return false;
      }
      return true;
    } catch (err) {
      console.warn("[email:resend] client confirmation failed:", err);
      return false;
    }
  }

  return false;
}

// -----------------------------------------------------------------------------
// Main Dispatcher
// -----------------------------------------------------------------------------
export async function notifyNewLead(lead: LeadSubmission): Promise<{ configured: boolean; sent: boolean; confirmed: boolean; reason?: string }> {
  const configured = isEmailConfigured();

  // Both sends are awaited. On serverless hosts (Vercel) anything still running
  // after the response is returned gets frozen, which is why the confirmation
  // used to never arrive. The confirmation is only sent once the owner copy is
  // safely delivered, and its failure never fails the inquiry.
  const ownerResult = await sendOwnerNotificationEmail(lead);
  let confirmed = false;
  if (ownerResult.sent && configured) {
    confirmed = await sendClientConfirmationEmail(lead).catch((err) => {
      console.warn("[email] client confirmation non-fatal error:", err);
      return false;
    });
  }

  return {
    configured,
    sent: ownerResult.sent,
    confirmed,
    reason: ownerResult.error,
  };
}
