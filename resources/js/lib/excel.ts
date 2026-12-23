import { type EstimateData, instalments, type Item, type Kind, lineQuantity, type Result, STEEL_KG_CFT, UNITS } from '@/lib/estimate';
import type { Text } from '@/lib/i18n';
import { type Cell, type Sheet, workbook } from '@/lib/xlsx';

type Words = Pick<Text, 'label' | 'priceName' | 'priceUnit' | 't'>;
interface Info {
    name: string;
    client: string | null;
    place: string | null;
    data: EstimateData;
}

/** The sum of one measurement line, with C to F as number, length, width and height. */
const FORMULA: Record<Kind, string> = {
    earth: 'C#*D#*E#*F#',
    fill: 'C#*D#*E#*F#',
    concrete: 'C#*D#*E#*F#',
    rod: 'C#*D#*E#^2/532',
    rod_share: `C#*D#*E#/100*${STEEL_KG_CFT}`,
    shutter: 'C#*D#*F#',
    brick10: 'C#*D#*F#*10/12',
    brick5: 'C#*D#*F#',
    plaster: 'C#*D#*F#',
    tile: 'C#*D#*E#',
    paint: 'C#*D#*F#',
    lump: 'C#',
};
const head = (...names: string[]): Cell[] => names.map((value) => ({ value, look: 'head' }));

/**
 * The first sheet has the column names that Site Log looks for, and plain numbers under Quantity and Rate, so it reads the file as it is.
 * `full` adds the measurements and what things cost. Without it the file can go to a client.
 */
export function sheets(info: Info, result: Result, words: Words, full: boolean): Sheet[] {
    const { data } = info;
    const { label, t, priceName, priceUnit } = words;
    const rows = result.rows.filter((row) => row.quantity > 0);
    const unit = (item: Item) => label('unit', item.kind === 'lump' ? item.unit : UNITS[item.kind]);
    const first = 5;
    const last = first + rows.length - 1;
    const total = (name: string, formula: string, value: number): Cell[] => [
        null,
        { value: name, look: 'strong' },
        null,
        null,
        null,
        null,
        { value, formula, look: 'strong' },
    ];
    const boq: Sheet = {
        name: 'BOQ',
        widths: [9, 58, 11, 13, 13, 20, 17],
        rows: [
            [{ value: info.name, look: 'title' }],
            [[info.client, info.place].filter(Boolean).join(', ')],
            [],
            head('Item No', 'Description', 'Unit', 'Quantity', 'Rate', 'Group', 'Amount'),
            ...rows.map((row, index): Cell[] => {
                const line = first + index;

                return [
                    { value: index + 1, look: 'plain' },
                    row.item.title || t('work.untitled'),
                    unit(row.item),
                    row.quantity,
                    row.rate,
                    label('section', row.item.section),
                    { value: row.amount, formula: `ROUND(D${line}*E${line},2)` },
                ];
            }),
            [],
            total(t('total.subtotal'), rows.length ? `SUM(G${first}:G${last})` : '0', result.subtotal),
            total(t('settings.contingency_short'), `ROUND(G${last + 2}*${data.settings.contingency}/100,2)`, result.contingency),
            total(t('settings.vat'), `ROUND((G${last + 2}+G${last + 3})*${data.settings.vat}/100,2)`, result.vat),
            total(t('total.total'), `SUM(G${last + 2}:G${last + 4})`, result.total),
        ],
    };
    const amounts = instalments(data.stages, result.total);
    const payment: Sheet = {
        name: 'Payment',
        widths: [42, 12, 14, 18],
        rows: [
            head(t('table.stage'), '%', t('payments.date'), t('table.amount')),
            ...data.stages.map((stage, index): Cell[] => [
                stage.title,
                stage.percent,
                stage.date,
                { value: amounts[index], look: 'whole' },
            ]),
        ],
    };
    if (!full) {
        return [boq, payment];
    }
    const measurement: Sheet = {
        name: 'Measurement',
        widths: [46, 26, 9, 11, 11, 11, 14, 10],
        rows: [
            head(t('table.work'), t('lines.label'), t('dim.n'), t('dim.l'), t('dim.w'), t('dim.h'), t('table.quantity'), t('table.unit')),
        ],
    };
    rows.forEach(({ item, quantity }) => {
        const start = measurement.rows.length + 1;
        item.lines.forEach((line, index) => {
            const at = String(measurement.rows.length + 1);
            const formula = FORMULA[item.kind].replaceAll('#', at);
            measurement.rows.push([
                index === 0 ? item.title : null,
                line.label,
                line.n,
                item.kind === 'lump' ? null : line.l,
                ['shutter', 'brick10', 'brick5', 'plaster', 'paint', 'lump'].includes(item.kind) ? null : line.w,
                ['rod', 'rod_share', 'tile', 'lump'].includes(item.kind) ? null : line.h,
                { value: lineQuantity(item.kind, line), formula: line.minus ? `-(${formula})` : formula },
                unit(item),
            ]);
        });
        const end = measurement.rows.length;
        measurement.rows.push([
            null,
            { value: t('table.total'), look: 'strong' },
            null,
            null,
            null,
            null,
            { value: quantity, formula: `MAX(0,ROUND(SUM(G${start}:G${end}),2))`, look: 'strong' },
            unit(item),
        ]);
    });
    const materials: Sheet = {
        name: 'Materials',
        widths: [36, 14, 12, 13, 17],
        rows: [
            head(t('table.material'), t('table.quantity'), t('table.unit'), t('table.rate'), t('table.amount')),
            ...result.materials.map((part, index): Cell[] => [
                priceName(part.key),
                Math.round(part.amount * 100) / 100,
                priceUnit(part.key),
                part.rate,
                { value: (Math.round(part.amount * 100) / 100) * part.rate, formula: `B${index + 2}*D${index + 2}` },
            ]),
        ],
    };

    return [boq, measurement, materials, payment];
}

export function downloadExcel(info: Info, result: Result, words: Words, full: boolean): void {
    const file = workbook(sheets(info, result, words, full));
    const link = document.createElement('a');
    link.href = URL.createObjectURL(
        new Blob([file as Uint8Array<ArrayBuffer>], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' }),
    );
    link.download = `${info.name.replace(/[\\/:*?"<>|]+/g, ' ').trim() || 'estimate'} BOQ.xlsx`;
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 10_000);
}
