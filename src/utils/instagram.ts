export interface ParsedInstagramUrl {
  kind: 'reel' | 'p' | 'tv';
  shortcode: string;
}

const SHORTCODE_REGEX = /^[a-zA-Z0-9_-]{5,}$/;

/**
 * Parses Instagram Reel, Post, and IGTV URLs (e.g. /reel/..., /reels/..., /p/..., /tv/...).
 */
export function parseInstagramUrl(input: string): ParsedInstagramUrl | null {
  const trimmed = input.trim();
  if (!trimmed) {
    return null;
  }

  const normalized = /^https?:\/\//i.test(trimmed)
    ? trimmed
    : `https://${trimmed}`;

  try {
    const parsed = new URL(normalized);
    const host = parsed.hostname.replace(/^(www|m)\./i, '').toLowerCase();

    if (host !== 'instagram.com' && host !== 'instagr.am') {
      return null;
    }

    const segments = parsed.pathname.split('/').filter(Boolean);
    for (let i = 0; i < segments.length - 1; i++) {
      const seg = segments[i].toLowerCase();
      if (seg === 'reel' || seg === 'reels' || seg === 'p' || seg === 'tv') {
        const candidate = segments[i + 1];
        if (SHORTCODE_REGEX.test(candidate)) {
          return {
            kind: seg === 'reels' ? 'reel' : (seg as 'reel' | 'p' | 'tv'),
            shortcode: candidate,
          };
        }
      }
    }
  } catch {
    // Fall back to regex matching below
  }

  const fallbackMatch = trimmed.match(
    /(?:instagram\.com|instagr\.am)\/(?:[^/]+\/)?(reel|reels|p|tv)\/([a-zA-Z0-9_-]{5,})/i
  );
  if (!fallbackMatch) {
    return null;
  }

  const rawKind = fallbackMatch[1].toLowerCase();
  return {
    kind: rawKind === 'reels' ? 'reel' : (rawKind as 'reel' | 'p' | 'tv'),
    shortcode: fallbackMatch[2],
  };
}

export function getInstagramWatchUrl(parsed: ParsedInstagramUrl): string {
  return `https://www.instagram.com/${parsed.kind}/${parsed.shortcode}/`;
}

export function getInstagramEmbedUrl(parsed: ParsedInstagramUrl): string {
  return `https://www.instagram.com/${parsed.kind}/${parsed.shortcode}/embed/`;
}
