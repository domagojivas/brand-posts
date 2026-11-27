import { NextRequest, NextResponse } from "next/server";

export const maxDuration = 60;

const UA = { "User-Agent": "Mozilla/5.0 (BrandPostStudio)" };

function abs(src: string, base: string) {
  try {
    return new URL(src, base).toString();
  } catch {
    return null;
  }
}

async function toDataUrl(url: string) {
  try {
    const r = await fetch(url, { headers: UA, signal: AbortSignal.timeout(12000) });
    if (!r.ok) return null;
    const type = (r.headers.get("content-type") || "").split(";")[0];
    if (!type.startsWith("image/")) return null;
    const buf = Buffer.from(await r.arrayBuffer());
    if (buf.length > 3_000_000 || buf.length < 500) return null;
    return `data:${type};base64,${buf.toString("base64")}`;
  } catch {
    return null;
  }
}

export async function POST(req: NextRequest) {
  try {
    const { url } = await req.json();
    if (!url || !/^https?:\/\//i.test(url)) {
      return NextResponse.json({ error: "Enter a full URL starting with https://" }, { status: 400 });
    }
    const res = await fetch(url, { headers: UA, signal: AbortSignal.timeout(15000) });
    const html = await res.text();

    const found: { url: string; label: string }[] = [];
    const add = (src: string | undefined, label: string) => {
      if (!src) return;
      const u = abs(src, url);
      if (u && !found.some((f) => f.url === u)) found.push({ url: u, label });
    };

    for (const m of html.matchAll(/<meta[^>]+(?:property|name)=["'](?:og:image|twitter:image)["'][^>]*>/gi)) {
      add(m[0].match(/content=["']([^"']+)["']/i)?.[1], "page image");
    }
    for (const m of html.matchAll(/<link[^>]+rel=["'][^"']*icon[^"']*["'][^>]*>/gi)) {
      add(m[0].match(/href=["']([^"']+)["']/i)?.[1], "icon");
    }
    for (const m of html.matchAll(/<img[^>]*>/gi)) {
      const tag = m[0];
      const src = tag.match(/(?:data-src|src)=["']([^"']+)["']/i)?.[1];
      if (!src || src.startsWith("data:")) continue;
      add(src, /logo/i.test(tag) ? "logo" : "image");
    }

    // logos first, then page images, icons, other images
    const order = ["logo", "page image", "icon", "image"];
    found.sort((a, b) => order.indexOf(a.label) - order.indexOf(b.label));

    const candidates: { url: string; label: string; dataUrl: string }[] = [];
    for (const f of found.slice(0, 16)) {
      const dataUrl = await toDataUrl(f.url);
      if (dataUrl) candidates.push({ ...f, dataUrl });
      if (candidates.length >= 10) break;
    }
    return NextResponse.json({ candidates });
  } catch (e: any) {
    return NextResponse.json({ error: e?.message ?? "Unknown error" }, { status: 500 });
  }
}