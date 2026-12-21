const WHITESPACE_RE = /\s+/g;
const SMART_QUOTES_RE = /[\u2018\u2019\u201C\u201D]/g;
const PUNCTUATION_RE = /[^\w\s]/g;

export interface QuoteVerificationResult {
  verified: boolean;
  exactMatch: boolean;
  startIndex: number;
  endIndex: number;
}

/**
 * QuoteVerifier verifies that every Confirmed or Unclear requirement quote
 * actually exists in the original client request.
 */
export class QuoteVerifier {
  /**
   * Normalizes whitespace, smart quotes, case, and punctuation in O(N) time.
   */
  static normalize(text: string): string {
    return text
      .replace(SMART_QUOTES_RE, (ch) => (ch === '\u2018' || ch === '\u2019' ? "'" : '"'))
      .toLowerCase()
      .replace(PUNCTUATION_RE, ' ')
      .replace(WHITESPACE_RE, ' ')
      .trim();
  }

  /**
   * Collapses whitespace and normalizes smart quotes while preserving character case.
   */
  static normalizeWhitespace(text: string): string {
    return text
      .replace(SMART_QUOTES_RE, (ch) => (ch === '\u2018' || ch === '\u2019' ? "'" : '"'))
      .replace(WHITESPACE_RE, ' ')
      .trim();
  }

  /**
   * Verifies a quote against the original client request.
   * Accepts an optional pre-normalized source string to avoid repeated O(N) normalization.
   */
  static verify(
    originalRequest: string,
    quote: string,
    preNormalizedOriginal?: string
  ): QuoteVerificationResult {
    if (!originalRequest || !quote) {
      return { verified: false, exactMatch: false, startIndex: -1, endIndex: -1 };
    }

    const trimmedQuote = quote.trim();
    if (!trimmedQuote || trimmedQuote === 'Not mentioned in the original request.') {
      return { verified: false, exactMatch: false, startIndex: -1, endIndex: -1 };
    }

    // 1. Exact substring check
    const exactIdx = originalRequest.indexOf(trimmedQuote);
    if (exactIdx !== -1) {
      return {
        verified: true,
        exactMatch: true,
        startIndex: exactIdx,
        endIndex: exactIdx + trimmedQuote.length,
      };
    }

    // 2. Case-insensitive direct substring check
    const lowerOriginal = originalRequest.toLowerCase();
    const lowerQuote = trimmedQuote.toLowerCase();
    const ciIdx = lowerOriginal.indexOf(lowerQuote);
    if (ciIdx !== -1) {
      return {
        verified: true,
        exactMatch: false,
        startIndex: ciIdx,
        endIndex: ciIdx + trimmedQuote.length,
      };
    }

    // 3. Normalized punctuation + whitespace check
    const normOriginal = preNormalizedOriginal ?? QuoteVerifier.normalize(originalRequest);
    const normQuote = QuoteVerifier.normalize(trimmedQuote);
    if (!normQuote) {
      return { verified: false, exactMatch: false, startIndex: -1, endIndex: -1 };
    }

    const normIdx = normOriginal.indexOf(normQuote);
    if (normIdx !== -1) {
      // Locate approximate span in original text using first/last token
      const tokens = normQuote.split(' ');
      const firstToken = tokens[0];
      const approxStart = firstToken ? lowerOriginal.indexOf(firstToken) : -1;
      return {
        verified: true,
        exactMatch: false,
        startIndex: approxStart,
        endIndex: approxStart !== -1 ? Math.min(originalRequest.length, approxStart + trimmedQuote.length) : -1,
      };
    }

    return { verified: false, exactMatch: false, startIndex: -1, endIndex: -1 };
  }
}
