import { describe, expect, it } from 'vite-plus/test';
import { banglaDigits, compact, group, parseMoney } from '@/lib/money';

describe('money', () => {
    it.each([
        ['২ কোটি ৫০ লক্ষ', '25000000'],
        ['2.5 কোটি', '25000000'],
        ['২৫০ লাখ', '25000000'],
        ['Tk. 2,50,00,000/-', '25000000'],
        ['1.5 crore', '15000000'],
        ['abc', null],
        ['', null],
        ['5 apples', null],
    ])('reads %s', (text, expected) => expect(parseMoney(text)).toBe(expected));

    it('groups the South Asian way', () => {
        expect(group('133333333.4')).toBe('13,33,33,333');
        expect(banglaDigits(group('13333333'))).toBe('১,৩৩,৩৩,৩৩৩');
        expect(group('999')).toBe('999');
    });

    it('shortens', () => {
        expect(compact('13333333', 'bn')).toBe('1.33 কোটি');
        expect(compact('250000', 'en')).toBe('2.5 lakh');
        expect(compact('100000000', 'bn')).toBe('10 কোটি');
        expect(compact('30500000', 'bn')).toBe('3.05 কোটি');
    });
});
