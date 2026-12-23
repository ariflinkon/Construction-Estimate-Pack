import { englishDigits } from '@/lib/money';

/** Reads 12.5, 12'6", 12'6, 6" and 3.2m as feet, in either set of digits. Null when it is not a length. */
export function parseLength(input: string): number | null {
    const text = englishDigits(input)
        .trim()
        .toLowerCase()
        .replace(/[’′]/g, "'")
        .replace(/[”″]|''/g, '"')
        .replace(/\s*(ফুট|ফিট|feet|foot|ft)\.?\s*/g, "'")
        .replace(/\s*(ইঞ্চি|inches|inch|in)\.?\s*/g, '"')
        .replace(/,/g, '');
    if (text === '') {
        return null;
    }
    if (/^\d*\.?\d+$|^\d+\.$/.test(text)) {
        return Number(text);
    }
    const metre = /^(\d*\.?\d+)\s*(m|মি|মিটার|meter|metre)\.?$/.exec(text);
    if (metre) {
        return Number(metre[1]) / 0.3048;
    }
    const feet = /^(?:(\d*\.?\d+)\s*')?\s*(?:(\d*\.?\d+)\s*"?)?$/.exec(text);
    if (feet && (feet[1] || text.endsWith('"'))) {
        return Number(feet[1] ?? 0) + Number(feet[2] ?? 0) / 12;
    }

    return null;
}

/** Plain numbers for boxes: 12.50 becomes 12.5. */
export const plain = (value: number, places = 3): string =>
    Number.isFinite(value) && value !== 0 ? String(Number(value.toFixed(places))) : '';
