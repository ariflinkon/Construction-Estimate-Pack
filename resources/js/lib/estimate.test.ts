import { describe, expect, it } from 'vite-plus/test';
import { estimate, type EstimateData, instalments, type Item, makeQuote, materialsOfOne, quantity, withChange } from '@/lib/estimate';
import { parseLength } from '@/lib/length';
import { blank, boundary, house, renovation, roof, startPrices } from '@/lib/templates';

const words = (key: string) => key;
const rates = startPrices({}, null);
const line = (values: Partial<Item['lines'][number]>) => ({ id: 'x', label: '', n: 1, l: 0, w: 0, h: 0, ...values });
const item = (values: Partial<Item>): Item => ({ id: 'i', section: 'structure', kind: 'concrete', title: 'Work', lines: [], ...values });
const make = (items: Item[], more: Partial<EstimateData> = {}): EstimateData => ({ ...blank(words, rates), items, ...more });
const noWaste = { waste: {}, overhead: 0, profit: 0, contingency: 0, vat: 0 };

describe('quantities', () => {
    it('gives the known materials for 100 cft of 1:2:4 concrete', () => {
        const one = materialsOfOne(item({ mix: '1:2:4', aggregate: 'khoa' }));
        expect(one.cement * 100).toBeCloseTo(17.14, 2);
        expect(one.sand_coarse * 100).toBeCloseTo(42.86, 2);
        expect(one.khoa * 100).toBeCloseTo(85.71, 2);
    });

    it('gives the known number of bricks', () => {
        expect(materialsOfOne(item({ kind: 'brick10' })).brick * 100).toBeCloseTo(1152, 0);
        expect(materialsOfOne(item({ kind: 'brick5' })).brick * 100).toBeCloseTo(480, 0);
    });

    it('weighs rods by D²/532', () => {
        expect(quantity(item({ kind: 'rod', lines: [line({ n: 10, l: 40, w: 12 })] }))).toBeCloseTo(108.27, 2);
        expect(quantity(item({ kind: 'rod_share', lines: [line({ l: 100, w: 1 })] }))).toBeCloseTo(222.3, 1);
    });

    it('takes openings off and never goes below zero', () => {
        const wall = line({ l: 20, h: 10 });
        expect(quantity(item({ kind: 'brick5', lines: [wall, line({ l: 3, h: 7, minus: true })] }))).toBe(179);
        expect(quantity(item({ kind: 'brick5', lines: [line({ l: 30, h: 10, minus: true }), wall] }))).toBe(0);
        expect(quantity(item({ kind: 'brick10', lines: [line({ l: 12, h: 10 })] }))).toBe(100);
    });
});

describe('money', () => {
    const lump = item({ kind: 'lump', own: 1000, lines: [line({ n: 3 })] });

    it('adds overhead, profit, contingency and VAT in that order', () => {
        const result = estimate(make([lump], { settings: { waste: {}, overhead: 5, profit: 15, contingency: 10, vat: 5 } }));
        expect([result.direct, result.subtotal, result.contingency, result.vat, result.total]).toEqual([3000, 3600, 360, 198, 4158]);
    });

    it('builds the unit cost from materials, waste and labour', () => {
        const work = item({ kind: 'rod', lines: [line({ l: 532, w: 1 })] });
        const result = estimate(make([work], { settings: { ...noWaste, waste: { rod: 5 } } }));
        expect(result.total).toBeCloseTo(89.5 * 1.05 + 12, 1);
        expect(result.materials[0].amount).toBeCloseTo(1.05, 5);
    });

    it("uses a rate of one's own instead", () => {
        expect(estimate(make([item({ kind: 'plaster', own: 40, lines: [line({ l: 10, h: 10 })] })], { settings: noWaste })).total).toBe(
            4000,
        );
    });

    it('moves the total when a price moves', () => {
        const work = item({ kind: 'rod', lines: [line({ l: 532, w: 10 })] });
        const data = make([work], { settings: noWaste });
        expect(estimate(withChange(data, { rod: 10 })).total - estimate(data).total).toBeCloseTo(895, 0);
        expect(data.rates.rod.rate).toBe(89.5);
    });

    it('splits instalments without losing a taka', () => {
        const stages = [33.33, 33.33, 33.34].map((percent) => ({ id: '', title: '', percent, date: '' }));
        expect(instalments(stages, 100001).reduce((a, b) => a + b)).toBe(100001);
        expect(instalments(stages.slice(0, 1), 1000)).toEqual([333]);
    });

    it('keeps costs and profit out of the quotation', () => {
        const quote = makeQuote({ name: 'House', client: null, place: null }, make([lump]), { name: 'Builder', logo: 'data:x' }, false);
        expect(quote.sections[0].rows[0]).toEqual({ title: 'Work', unit: '', quantity: 3, rate: 1150, amount: 3450 });
        expect(JSON.stringify(quote)).not.toMatch(/overhead|profit|direct|"own"|parts|waste/);
        expect(quote.company.logo).toBeNull();
        expect(quote.mark).toBe(true);
    });
});

describe('templates', () => {
    it('makes a house within what building costs in Dhaka', () => {
        for (const [floors, length, width] of [
            [1, 40, 30],
            [2, 45, 30],
            [6, 60, 40],
        ]) {
            const data = house(words, rates, { length, width, floors, aggregate: 'stone', finish: 'standard' });
            const result = estimate(data);
            expect(result.total / data.area).toBeGreaterThan(1800);
            expect(result.total / data.area).toBeLessThan(3800);
        }
    });

    it('gives stages of 100 percent and no unfinished line', () => {
        const size = { length: 40, width: 30, floors: 2, aggregate: 'khoa' as const, finish: 'economy' as const };
        for (const data of [
            house(words, rates, size),
            roof(words, rates, size),
            boundary(words, rates, size),
            renovation(words, rates, size),
        ]) {
            expect(data.stages.reduce((sum, stage) => sum + stage.percent, 0)).toBe(100);
            expect(estimate(data).rows.every((row) => row.quantity > 0 && row.amount > 0)).toBe(true);
        }
    });
});

describe('lengths', () => {
    it.each([
        ['12.5', 12.5],
        ['১২.৫', 12.5],
        ['12\'6"', 12.5],
        ["12'6", 12.5],
        ['৬"', 0.5],
        ['10 ফুট 6 ইঞ্চি', 10.5],
        ['3.048m', 10],
        ['abc', null],
        ['', null],
        ['5-6', null],
    ])('reads %s', (text, feet) => {
        const read = parseLength(text);
        if (feet === null) {
            expect(read).toBeNull();
        } else {
            expect(read).toBeCloseTo(feet, 5);
        }
    });
});
