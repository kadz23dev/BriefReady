import { VerificationStatus } from '../types/analysis.js';

const WHITESPACE_RE = /\s+/g;
const SMART_QUOTES_RE = /[\u2018\u2019\u201C\u201D]/g;
const PUNCTUATION_RE = /[^\w\s]/g;

export interface QuoteVerificationResult {
  verified: boolean;
  exactMatch: boolean;
  verificationStatus: VerificationStatus;
  startIndex: number;
  endIndex: number;
  startOffset: number;
  endOffset: number;
}

const UNVERIFIED_RESULT: QuoteVerificationResult = {
  verified: false,
  exactMatch: false,
  verificationStatus: 'UNVERIFIED',
  startIndex: -1,
  endIndex: -1,
  startOffset: -1,
  endOffset: -1,
};

const INVALID_RESULT: QuoteVerificationResult = {
  verified: false,
  exactMatch: false,
  verificationStatus: 'INVALID',
  startIndex: -1,
  endIndex: -1,
  startOffset: -1,
  endOffset: -1,
};

/**
 * QuoteVerifier verifies that every Confirmed, Unclear, or Conflict quote
 * actually exists in the original client request in O(n + m) time.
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
      return UNVERIFIED_RESULT;
    }

    const trimmedQuote = quote.trim();
    if (!trimmedQuote || trimmedQuote === 'Not mentioned in the original request.') {
      return UNVERIFIED_RESULT;
    }

    // 1. Exact substring check
    const exactIdx = originalRequest.indexOf(trimmedQuote);
    if (exactIdx !== -1) {
      const end = exactIdx + trimmedQuote.length;
      return {
        verified: true,
        exactMatch: true,
        verificationStatus: 'VERIFIED',
        startIndex: exactIdx,
        endIndex: end,
        startOffset: exactIdx,
        endOffset: end,
      };
    }

    // 2. Case-insensitive direct substring check
    const lowerOriginal = originalRequest.toLowerCase();
    const lowerQuote = trimmedQuote.toLowerCase();
    const ciIdx = lowerOriginal.indexOf(lowerQuote);
    if (ciIdx !== -1) {
      const end = ciIdx + trimmedQuote.length;
      return {
        verified: true,
        exactMatch: false,
        verificationStatus: 'VERIFIED',
        startIndex: ciIdx,
        endIndex: end,
        startOffset: ciIdx,
        endOffset: end,
      };
    }

    // 3. Normalized punctuation + whitespace check
    const normOriginal = preNormalizedOriginal ?? QuoteVerifier.normalize(originalRequest);
    const normQuote = QuoteVerifier.normalize(trimmedQuote);
    if (!normQuote) {
      return INVALID_RESULT;
    }

    const normIdx = normOriginal.indexOf(normQuote);
    if (normIdx !== -1) {
      const tokens = normQuote.split(' ');
      const firstToken = tokens[0];
      const approxStart = firstToken ? lowerOriginal.indexOf(firstToken) : -1;
      const approxEnd =
        approxStart !== -1
          ? Math.min(originalRequest.length, approxStart + trimmedQuote.length)
          : -1;
      return {
        verified: true,
        exactMatch: false,
        verificationStatus: 'VERIFIED',
        startIndex: approxStart,
        endIndex: approxEnd,
        startOffset: approxStart,
        endOffset: approxEnd,
      };
    }

    return INVALID_RESULT;
  }
}
