/**
 * Universal Arabic & Eastern numeral normalizer and number cleaner.
 * Converts Eastern Arabic numerals (٠١٢٣٤٥٦٧٨٩), Persian numerals (۰۱۲۳۴۵۶۷۸۹),
 * and Arabic comma/decimal marks into clean standard English digits (0123456789).
 */

export function normalizeToEnglishDigits(str: string | number | null | undefined): string {
  if (str === null || str === undefined) return "";
  return String(str)
    .replace(/[٠۰]/g, "0")
    .replace(/[١۱]/g, "1")
    .replace(/[٢۲]/g, "2")
    .replace(/[٣۳]/g, "3")
    .replace(/[٤۴]/g, "4")
    .replace(/[٥۵]/g, "5")
    .replace(/[٦۶]/g, "6")
    .replace(/[٧۷]/g, "7")
    .replace(/[٨۸]/g, "8")
    .replace(/[٩۹]/g, "9")
    .replace(/٫/g, ".");
}

export function cleanNumberString(
  val: string | number | null | undefined,
  allowDecimal = false,
  allowNegative = false
): string {
  const normalized = normalizeToEnglishDigits(val);
  if (!normalized) return "";

  let result = "";
  let hasDecimal = false;
  let hasSign = false;

  for (let i = 0; i < normalized.length; i++) {
    const char = normalized[i];
    if (char >= "0" && char <= "9") {
      result += char;
    } else if (allowDecimal && (char === "." || char === ",") && !hasDecimal) {
      result += ".";
      hasDecimal = true;
    } else if (allowNegative && char === "-" && i === 0 && !hasSign) {
      result += "-";
      hasSign = true;
    }
  }

  return result;
}

export function parseCleanNumber(
  val: string | number | null | undefined,
  fallback = 0,
  allowDecimal = false
): number {
  const cleaned = cleanNumberString(val, allowDecimal, true);
  if (!cleaned || cleaned === "-" || cleaned === ".") return fallback;
  const num = allowDecimal ? parseFloat(cleaned) : parseInt(cleaned, 10);
  return isNaN(num) ? fallback : num;
}

