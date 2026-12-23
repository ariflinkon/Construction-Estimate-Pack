import { strFromU8, unzipSync } from 'fflate';
import { describe, expect, it } from 'vite-plus/test';
import { estimate } from '@/lib/estimate';
import { sheets } from '@/lib/excel';
import { house, startPrices } from '@/lib/templates';
import { column, workbook } from '@/lib/xlsx';

const words = {
    label: (_: string, value?: string | null) => value ?? '',
    priceName: (key: string) => key,
    priceUnit: () => 'bag',
    t: (key: string) => key,
};
const data = house((key) => key, startPrices({}, null), { length: 40, width: 30, floors: 2, aggregate: 'stone', finish: 'standard' });
const info = { name: '=HYPERLINK("x") & <b>', client: null, place: null, data };

describe('the Excel file', () => {
    it('has what Site Log looks for on the first sheet', () => {
        const [boq] = sheets(info, estimate(data), words, true);
        expect(boq.rows[3].map((cell) => (cell as { value: string }).value)).toEqual([
            'Item No',
            'Description',
            'Unit',
            'Quantity',
            'Rate',
            'Group',
            'Amount',
        ]);
        expect(typeof boq.rows[4][3]).toBe('number');
        expect(typeof boq.rows[4][4]).toBe('number');
    });

    it('leaves costs out of the file for a client', () => {
        expect(sheets(info, estimate(data), words, false).map((sheet) => sheet.name)).toEqual(['BOQ', 'Payment']);
    });

    it('writes text as text, never as a formula', () => {
        const files = unzipSync(workbook(sheets(info, estimate(data), words, true)));
        const first = strFromU8(files['xl/worksheets/sheet1.xml']);
        expect(first).toContain('t="inlineStr"><is><t xml:space="preserve">=HYPERLINK(&quot;x&quot;) &amp; &lt;b&gt;</t>');
        expect(first).toContain('<f>ROUND(D5*E5,2)</f>');
        expect(Object.keys(files)).toHaveLength(9);
        expect([column(0), column(25), column(26)]).toEqual(['A', 'Z', 'AA']);
    });
});
