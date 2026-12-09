import { NextResponse } from "next/server";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { rateLimit, getClientKey } from "@/lib/rate-limit";

/**
 * Public view counter for this site and the Portfolio (GitHub Pages).
 *
 *   GET  /api/views?site=freelance   → { views }   read the count
 *   POST /api/views?site=freelance   → { views }   count one view, return the new total
 *
 * Stored in Supabase (`site_views`, see supabase/site_views.sql). It keeps only a
 * running total per site: no IDs, cookies, IPs or anything personal. It works
 * independently of DISABLE_SUPABASE, which only switches off event analytics.
 * Any failure returns { views: null } and the badge simply stays hidden.
 */

const SITES = new Set(["freelance", "portfolio"]);
const ALLOWED_ORIGINS = new Set(["https://rudrasharma3.github.io"]);

let client: SupabaseClient | null | undefined;
function db(): SupabaseClient | null {
  if (client !== undefined) return client;
  const url = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  client = url && key ? createClient(url, key, { auth: { persistSession: false } }) : null;
  return client;
}

function headers(req: Request): HeadersInit {
  const h: Record<string, string> = { "Cache-Control": "no-store", Vary: "Origin" };
  const origin = req.headers.get("origin");
  if (origin && ALLOWED_ORIGINS.has(origin)) {
    h["Access-Control-Allow-Origin"] = origin;
    h["Access-Control-Allow-Methods"] = "GET, POST, OPTIONS";
  }
  return h;
}

function siteOf(req: Request): string | null {
  const site = new URL(req.url).searchParams.get("site") ?? "";
  return SITES.has(site) ? site : null;
}

async function readCount(supabase: SupabaseClient, site: string): Promise<number | null> {
  const { data, error } = await supabase.from("site_views").select("views").eq("site", site).maybeSingle();
  if (error) throw new Error(error.message);
  return data ? Number(data.views) : 0;
}

function reply(req: Request, views: number | null, status = 200) {
  return NextResponse.json({ views }, { status, headers: headers(req) });
}

export function OPTIONS(req: Request) {
  return new NextResponse(null, { status: 204, headers: headers(req) });
}

export async function GET(req: Request) {
  const site = siteOf(req);
  if (!site) return reply(req, null, 400);
  const supabase = db();
  if (!supabase) return reply(req, null);
  try {
    return reply(req, await readCount(supabase, site));
  } catch (err) {
    console.error("[views] read failed:", err instanceof Error ? err.message : err);
    return reply(req, null);
  }
}

export async function POST(req: Request) {
  const site = siteOf(req);
  if (!site) return reply(req, null, 400);
  const supabase = db();
  if (!supabase) return reply(req, null);
  try {
    // A reload storm from one address only reads the count instead of inflating it.
    if (!rateLimit(`views:${site}:${getClientKey(req)}`, 5, 60_000)) {
      return reply(req, await readCount(supabase, site));
    }
    const { data, error } = await supabase.rpc("increment_site_view", { p_site: site });
    if (error) throw new Error(error.message);
    return reply(req, Number(data));
  } catch (err) {
    console.error("[views] increment failed:", err instanceof Error ? err.message : err);
    return reply(req, null);
  }
}
