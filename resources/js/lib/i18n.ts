import { usePage } from '@inertiajs/react';
import bn from '@/lang/bn';
import en from '@/lang/en';
import { PRICES } from '@/lib/estimate';
import { banglaDigits, compact, englishDigits, group } from '@/lib/money';
import type { Shared } from '@/types';

export type Key = keyof typeof bn;

/** Text, numbers and dates in the reader's language and digits. */
export function useText() {
    const { locale, digits } = usePage<Shared>().props;
    const messages: Record<Key, string> = locale === 'en' ? en : bn;
    const num = (value: string | number): string => (digits === 'bn' ? banglaDigits(String(value)) : englishDigits(String(value)));
    const t = (key: Key, params: Record<string, string | number> = {}): string =>
        num(messages[key].replace(/\{(\w+)\}/g, (whole, name: string) => String(params[name] ?? whole)));
    const whole = (value: number): bigint => BigInt(Math.round(Number.isFinite(value) ? value : 0));
    /** 1234.5 becomes 1,234.5, with at most this many decimals. */
    const amount = (value: number, places = 2): string => {
        const [before, after] = Math.abs(value).toFixed(places).split('.');
        const part = (after ?? '').replace(/0+$/, '');

        return num(`${value < 0 && Number(before + part) !== 0 ? '-' : ''}${group(BigInt(before))}${part ? `.${part}` : ''}`);
    };
    const price = (key: string) => PRICES.find((info) => info.key === key);

    return {
        t,
        num,
        locale,
        amount,
        /** For keys built from data. Falls back to the raw word, so nothing is ever blank. */
        label: (family: string, value: string | null | undefined): string =>
            (value ? (messages[`${family}.${value}` as Key] ?? value) : '') as string,
        /** Whole taka. */
        money: (value: number): string => `৳${num(group(whole(value)))}`,
        /** A price for one unit, with its paisa. */
        rate: (value: number): string => `৳${amount(value)}`,
        short: (value: number): string => `৳${num(compact(whole(value), locale))}`,
        priceName: (key: string): string => (locale === 'en' ? price(key)?.name_en : price(key)?.name_bn) ?? key,
        priceUnit: (key: string): string => (locale === 'en' ? price(key)?.unit_en : price(key)?.unit_bn) ?? '',
        date: (iso: string): string =>
            num(
                new Intl.DateTimeFormat(locale === 'en' ? 'en-GB' : 'bn-BD-u-ca-gregory', {
                    timeZone: 'Asia/Dhaka',
                    day: 'numeric',
                    month: 'short',
                    year: 'numeric',
                }).format(new Date(iso)),
            ),
        days: (iso: string): number => Math.max(0, Math.ceil((new Date(iso).getTime() - Date.now()) / 86_400_000)),
    };
}

export type Text = ReturnType<typeof useText>;
