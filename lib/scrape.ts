export interface ScrapeResult {
  ok: boolean;
  text: string;
  reason?: string;
}

function stripHtml(html: string): string {
  return html
    .replace(/<script[\s\S]*?<\/script>/gi, " ")
    .replace(/<style[\s\S]*?<\/style>/gi, " ")
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/\s+/g, " ")
    .trim();
}

async function tryDirectFetch(url: string): Promise<ScrapeResult> {
  try {
    const res = await fetch(url, {
      headers: {
        "User-Agent":
          "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0 Safari/537.36"
      },
      redirect: "follow"
    });
    if (!res.ok) {
      return { ok: false, text: "", reason: `Direct fetch failed with status ${res.status}` };
    }
    const html = await res.text();
    const text = stripHtml(html);
    if (text.length < 200) {
      return { ok: false, text: "", reason: "Direct fetch returned too little content." };
    }
    return { ok: true, text };
  } catch (err) {
    return { ok: false, text: "", reason: (err as Error).message };
  }
}

async function tryJinaReader(url: string): Promise<ScrapeResult> {
  try {
    const readerUrl = `https://r.jina.ai/${url}`;
    const headers: Record<string, string> = {};
    if (process.env.JINA_API_KEY) {
      headers.Authorization = `Bearer ${process.env.JINA_API_KEY}`;
    }
    const res = await fetch(readerUrl, { headers });
    if (!res.ok) {
      return { ok: false, text: "", reason: `Jina Reader failed with status ${res.status}` };
    }
    const text = (await res.text()).trim();
    if (text.length < 200) {
      return { ok: false, text: "", reason: "Jina Reader returned too little content." };
    }
    return { ok: true, text };
  } catch (err) {
    return { ok: false, text: "", reason: (err as Error).message };
  }
}

/**
 * Attempts to fetch a job description from a URL: direct fetch first,
 * then falls back to the Jina AI Reader proxy for JS-rendered or
 * bot-blocked pages. Never throws — always resolves so the UI can ask
 * the user to paste the JD manually if both attempts fail.
 */
export async function scrapeJobDescription(url: string): Promise<ScrapeResult> {
  const direct = await tryDirectFetch(url);
  if (direct.ok) return direct;

  const viaJina = await tryJinaReader(url);
  if (viaJina.ok) return viaJina;

  return {
    ok: false,
    text: "",
    reason:
      "This page couldn't be read automatically. Please paste the job description text directly."
  };
}
