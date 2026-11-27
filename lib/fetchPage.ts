export async function fetchPageText(url: string, maxChars = 12000): Promise<string> {
  try {
    const res = await fetch(url, {
      headers: { "User-Agent": "Mozilla/5.0 (BrandPostStudio)" },
      signal: AbortSignal.timeout(15000),
    });
    if (!res.ok) return `[Nije moguće dohvatiti ${url}: status ${res.status}]`;
    const html = await res.text();
    const text = html
      .replace(/<script[\s\S]*?<\/script>/gi, " ")
      .replace(/<style[\s\S]*?<\/style>/gi, " ")
      .replace(/<[^>]+>/g, " ")
      .replace(/&nbsp;/g, " ")
      .replace(/\s+/g, " ")
      .trim();
    return text.slice(0, maxChars);
  } catch (e: any) {
    return `[Nije moguće dohvatiti ${url}: ${e?.message ?? "greška"}]`;
  }
}