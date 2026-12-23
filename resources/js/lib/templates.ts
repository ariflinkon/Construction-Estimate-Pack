import {
    type EstimateData,
    type Item,
    type Kind,
    type Line,
    type Price,
    type PriceInfo,
    type Prices,
    type SectionKey,
    type Settings,
    type Stage,
    newId,
    PRICES,
} from '@/lib/estimate';

type Words = (key: string) => string;
export type Finish = 'economy' | 'standard' | 'premium';

export interface House {
    length: number;
    width: number;
    floors: number;
    aggregate: 'khoa' | 'stone';
    finish: Finish;
}
export type Market = Record<string, { rate: number; source: string | null; url: string | null; on: string; estimated: boolean }>;

export const SETTINGS: Settings = {
    waste: { cement: 3, rod: 5, brick: 5, sand_coarse: 10, sand_fine: 10, sand_fill: 10, khoa: 5, stone: 5, tile: 7, paint: 5 },
    overhead: 5,
    profit: 10,
    contingency: 3,
    vat: 0,
};

/** The customer's own price where there is one, else the published one. */
export function startPrices(market: Market, own: Prices | null): Prices {
    return Object.fromEntries(
        PRICES.map((info: PriceInfo): [string, Price] => [
            info.key,
            own?.[info.key] ?? { rate: market[info.key]?.rate ?? info.rate, on: market[info.key]?.on ?? info.on, from: 'market' },
        ]),
    );
}

const line = (label: string, n: number, l = 0, w = 0, h = 0, minus = false): Line => ({
    id: newId(),
    label,
    n,
    l: tidy(l),
    w: tidy(w),
    h: tidy(h),
    ...(minus ? { minus } : {}),
});
const tidy = (value: number): number => Math.round(value * 1000) / 1000;
const item = (section: SectionKey, kind: Kind, title: string, lines: Line[], more: Partial<Item> = {}): Item => ({
    id: newId(),
    section,
    kind,
    title,
    lines,
    ...more,
});

const stages = (t: Words): Stage[] =>
    (
        [
            ['advance', 15],
            ['foundation', 20],
            ['structure', 30],
            ['masonry', 15],
            ['finish', 15],
            ['handover', 5],
        ] as const
    ).map(([key, percent]) => ({ id: newId(), title: t(`stage.${key}`), percent, date: '' }));

export function blank(t: Words, rates: Prices): EstimateData {
    return { area: 0, items: [], rates, settings: structuredClone(SETTINGS), stages: stages(t), spent: {}, note: '', valid: 15 };
}

/** What the price list does not have, by quality of finish. All are first guesses that people replace. */
const FINISH: Record<Finish, { tile: number; paint: number; door: number; window: number; bath: number; electric: number }> = {
    economy: { tile: 0.7, paint: 0.8, door: 9000, window: 350, bath: 35000, electric: 110 },
    standard: { tile: 1, paint: 1, door: 14000, window: 500, bath: 65000, electric: 160 },
    premium: { tile: 1.8, paint: 1.6, door: 25000, window: 800, bath: 130000, electric: 260 },
};

/**
 * A whole RCC house from five answers: columns about every 14 feet, sizes by the number of floors and steel as a share of the concrete.
 * It is a first estimate. The structural drawing replaces the sizes and the steel.
 */
export function house(t: Words, rates: Prices, { length, width, floors, aggregate, finish }: House): EstimateData {
    const data = blank(t, rates);
    const quality = FINISH[finish];
    const plate = length * width;
    const around = 2 * (length + width);
    const [along, across] = [Math.ceil(length / 14) + 1, Math.ceil(width / 14) + 1];
    const columns = along * across;
    const beams = across * length + along * width;
    const side = 4 + 0.6 * floors;
    const footing = 1 + 0.12 * floors;
    const [columnW, columnL] = [10 / 12, (floors <= 2 ? 12 : floors <= 4 ? 15 : 18) / 12];
    const inner = plate / 9;
    const height = 10;
    const clear = height - 1.5;
    const mix = { mix: '1:1.5:3', aggregate };
    const rooms = Math.max(2, Math.round(plate / 160));
    const baths = Math.max(1, Math.round(plate / 550));
    const steel = (title: string, section: SectionKey, cft: number, percent: number) =>
        item(section, 'rod_share', title, [line('', 1, cft, percent)]);
    const w = (key: string) => t(`work.${key}`);

    const slab = plate * (5 / 12) * floors;
    const beam = beams * (10 / 12) * 1 * floors;
    const columnCft = columns * columnW * columnL * (height * floors + 5);
    const footingCft = columns * side * side * footing;
    const grade = beams * (10 / 12) * 1;
    const stairs = floors > 1 ? floors - 1 : 0;

    data.area = plate * floors;
    data.items = [
        item('foundation', 'earth', w('earth'), [line(w('footing'), columns, side + 1, side + 1, 5)]),
        item('foundation', 'fill', w('fill'), [line(w('plinth'), 1, length, width, 1.5)]),
        item('foundation', 'concrete', w('lean'), [line(w('footing'), columns, side + 0.5, side + 0.5, 0.25)], {
            mix: '1:3:6',
            aggregate: 'khoa',
        }),
        item(
            'foundation',
            'concrete',
            w('footing_cast'),
            [line(w('footing'), columns, side, side, footing), line(w('grade_beam'), 1, beams, 10 / 12, 1)],
            mix,
        ),
        steel(w('footing_rod'), 'foundation', footingCft + grade, 1),
        item('structure', 'concrete', w('column_cast'), [line(w('column'), columns, columnL, columnW, height * floors + 5)], mix),
        item(
            'structure',
            'concrete',
            w('slab_cast'),
            [
                line(w('slab'), floors, length, width, 5 / 12),
                line(w('beam'), floors, beams, 10 / 12, 1),
                ...(stairs ? [line(w('stair'), stairs, 26, 4, 0.65)] : []),
            ],
            mix,
        ),
        steel(w('column_rod'), 'structure', columnCft, 3),
        steel(w('slab_rod'), 'structure', slab + beam + stairs * 26 * 4 * 0.65, 1.6),
        item('structure', 'shutter', w('shutter'), [
            line(w('slab'), floors, length, 0, width),
            line(w('beam'), floors * 2, beams, 0, 1),
            line(w('column'), columns, 2 * (columnL + columnW), 0, height * floors),
        ]),
        item('masonry', 'brick10', w('brick10'), [line(w('plinth_wall'), 1, around, 0, 2)], { sand: 5 }),
        item(
            'masonry',
            'brick5',
            w('brick5'),
            [
                line(w('outer_wall'), floors, around, 0, clear),
                line(w('inner_wall'), floors, inner, 0, clear),
                line(w('parapet'), 1, around, 0, 3),
                line(w('doors'), floors * rooms, 3.25, 0, 7, true),
                line(w('windows'), floors * rooms, 5, 0, 4.5, true),
            ],
            { sand: 5 },
        ),
        item(
            'finish',
            'plaster',
            w('plaster'),
            [
                line(w('outer_wall'), floors * 2, around, 0, clear),
                line(w('inner_wall'), floors * 2, inner, 0, clear),
                line(w('ceiling'), floors, length, 0, width),
                line(w('doors'), floors * rooms * 2, 3.25, 0, 7, true),
                line(w('windows'), floors * rooms * 2, 5, 0, 4.5, true),
            ],
            { sand: 5, thick: 0.6 },
        ),
        item('finish', 'tile', w('tile'), [line(w('floor'), floors, length * 0.88, width), line(w('bath_wall'), floors * baths, 26, 7)]),
        item('finish', 'paint', w('paint'), [
            line(w('outer_wall'), floors * 2, around, 0, clear),
            line(w('inner_wall'), floors * 2, inner, 0, clear),
            line(w('ceiling'), floors, length, 0, width),
            line(w('doors'), floors * rooms * 2, 3.25, 0, 7, true),
            line(w('windows'), floors * rooms * 2, 5, 0, 4.5, true),
        ]),
        item('openings', 'lump', w('door'), [line('', floors * rooms)], { own: quality.door, unit: t('unit.pcs') }),
        item('openings', 'lump', w('window'), [line('', floors * rooms * 22.5)], { own: quality.window, unit: 'sft' }),
        item('services', 'lump', w('electric'), [line('', plate * floors)], { own: quality.electric, unit: 'sft' }),
        item('services', 'lump', w('sanitary'), [line('', floors * baths)], { own: quality.bath, unit: t('unit.set') }),
    ];
    if (finish !== 'standard') {
        data.rates = {
            ...rates,
            tile: { ...rates.tile, rate: Math.round(rates.tile.rate * quality.tile), from: 'own' },
            paint: { ...rates.paint, rate: Math.round(rates.paint.rate * quality.paint), from: 'own' },
        };
    }

    return data;
}

/** Casting one roof. */
export function roof(t: Words, rates: Prices, { length, width, aggregate }: Pick<House, 'length' | 'width' | 'aggregate'>): EstimateData {
    const data = blank(t, rates);
    const w = (key: string) => t(`work.${key}`);
    const cft = length * width * (5 / 12);
    data.area = length * width;
    data.items = [
        item('structure', 'concrete', w('slab_cast'), [line(w('slab'), 1, length, width, 5 / 12)], { mix: '1:1.5:3', aggregate }),
        item('structure', 'rod_share', w('slab_rod'), [line('', 1, cft, 1.2)]),
        item('structure', 'shutter', w('shutter'), [line(w('slab'), 1, length, 0, width)]),
    ];
    data.stages = [
        { id: newId(), title: t('stage.advance'), percent: 50, date: '' },
        { id: newId(), title: t('stage.handover'), percent: 50, date: '' },
    ];

    return data;
}

/** A 5-inch boundary wall, 6 feet high, with a pillar every 10 feet. */
export function boundary(t: Words, rates: Prices, { length, width }: Pick<House, 'length' | 'width'>): EstimateData {
    const data = blank(t, rates);
    const w = (key: string) => t(`work.${key}`);
    const around = 2 * (length + width);
    const pillars = Math.ceil(around / 10);
    const cft = pillars * (10 / 12) * (10 / 12) * 8 + around * (10 / 12) * 0.75;
    data.items = [
        item('foundation', 'earth', w('earth'), [line(w('boundary'), 1, around, 2, 2)]),
        item(
            'structure',
            'concrete',
            w('column_cast'),
            [line(w('column'), pillars, 10 / 12, 10 / 12, 8), line(w('grade_beam'), 1, around, 10 / 12, 0.75)],
            { mix: '1:2:4', aggregate: 'khoa' },
        ),
        item('structure', 'rod_share', w('column_rod'), [line('', 1, cft, 1.5)]),
        item('structure', 'shutter', w('shutter'), [line(w('column'), pillars, 40 / 12, 0, 8), line(w('grade_beam'), 2, around, 0, 0.75)]),
        item('masonry', 'brick5', w('brick5'), [line(w('boundary'), 1, around, 0, 6)], { sand: 5 }),
        item('finish', 'plaster', w('plaster'), [line(w('boundary'), 2, around, 0, 6)], { sand: 5, thick: 0.5 }),
        item('finish', 'paint', w('paint'), [line(w('boundary'), 2, around, 0, 6)]),
        item('openings', 'lump', w('gate'), [line('', 1)], { own: 45000, unit: t('unit.pcs') }),
    ];

    return data;
}

/** Painting, tiles and repair for a flat or house that stands. */
export function renovation(t: Words, rates: Prices, { length, width }: Pick<House, 'length' | 'width'>): EstimateData {
    const data = blank(t, rates);
    const w = (key: string) => t(`work.${key}`);
    const plate = length * width;
    const walls = 2 * (length + width) + (2 * plate) / 9;
    data.area = plate;
    data.items = [
        item('finish', 'plaster', w('plaster_repair'), [line(w('inner_wall'), 1, walls * 0.15, 0, 9)], { sand: 4, thick: 0.6 }),
        item('finish', 'tile', w('tile'), [line(w('floor'), 1, length * 0.88, width)]),
        item('finish', 'paint', w('paint'), [line(w('inner_wall'), 1, walls, 0, 9), line(w('ceiling'), 1, length, 0, width)]),
        item('services', 'lump', w('electric_repair'), [line('', plate)], { own: 60, unit: 'sft' }),
    ];
    data.stages = [
        { id: newId(), title: t('stage.advance'), percent: 40, date: '' },
        { id: newId(), title: t('stage.finish'), percent: 40, date: '' },
        { id: newId(), title: t('stage.handover'), percent: 20, date: '' },
    ];

    return data;
}
