import starting from '../../data/rates.json';

/**
 * Turns measurements into quantities, materials and money. Lengths are in feet, volumes in cubic feet, steel in kilograms.
 * It runs in the browser only, so figures change while people type and a weak connection does not matter.
 */

export type Kind =
    | 'earth'
    | 'fill'
    | 'concrete'
    | 'rod'
    | 'rod_share'
    | 'shutter'
    | 'brick10'
    | 'brick5'
    | 'plaster'
    | 'tile'
    | 'paint'
    | 'lump';
export type Dim = 'l' | 'w' | 'h';

export interface Line {
    id: string;
    label: string;
    n: number;
    l: number;
    w: number;
    h: number;
    /** Taken off, such as doors and windows. */
    minus?: boolean;
}

export interface Item {
    id: string;
    section: SectionKey;
    kind: Kind;
    title: string;
    lines: Line[];
    /** Concrete mix such as 1:2:4. */
    mix?: string;
    aggregate?: 'khoa' | 'stone';
    /** Parts of sand to one of cement, in mortar. */
    sand?: number;
    /** Plaster thickness in inches. */
    thick?: number;
    /** What one unit costs the builder, when it does not come from the price list. Always set for "lump". */
    own?: number | null;
    unit?: string;
}

export interface Price {
    rate: number;
    on: string;
    from: 'own' | 'market';
}
export type Prices = Record<string, Price>;

export interface Stage {
    id: string;
    title: string;
    percent: number;
    date: string;
}

export interface Settings {
    waste: Record<string, number>;
    overhead: number;
    profit: number;
    contingency: number;
    vat: number;
}

export interface EstimateData {
    /** Total floor area in sft, for the cost per sft. */
    area: number;
    items: Item[];
    rates: Prices;
    settings: Settings;
    stages: Stage[];
    /** What was really spent, by section. */
    spent: Partial<Record<SectionKey, number>>;
    note: string;
    valid: number;
}

export const SECTIONS = ['foundation', 'structure', 'masonry', 'finish', 'openings', 'services', 'other'] as const;
export type SectionKey = (typeof SECTIONS)[number];

export interface PriceInfo {
    key: string;
    group: string;
    unit_bn: string;
    unit_en: string;
    name_bn: string;
    name_en: string;
    rate: number;
    on: string;
    source?: string;
    url?: string;
    estimated?: boolean;
}
export const PRICES = starting as PriceInfo[];
export const MATERIALS = PRICES.filter((price) => price.group === 'material').map((price) => price.key);

/** Which boxes a kind of work needs. "rod" reads w as the bar in mm, "rod_share" reads l as cft of concrete and w as percent. */
export const DIMS: Record<Kind, Dim[]> = {
    earth: ['l', 'w', 'h'],
    fill: ['l', 'w', 'h'],
    concrete: ['l', 'w', 'h'],
    rod: ['w', 'l'],
    rod_share: ['l', 'w'],
    shutter: ['l', 'h'],
    brick10: ['l', 'h'],
    brick5: ['l', 'h'],
    plaster: ['l', 'h'],
    tile: ['l', 'w'],
    paint: ['l', 'h'],
    lump: [],
};
export const UNITS: Record<Kind, string> = {
    earth: 'cft',
    fill: 'cft',
    concrete: 'cft',
    rod: 'kg',
    rod_share: 'kg',
    shutter: 'sft',
    brick10: 'cft',
    brick5: 'sft',
    plaster: 'sft',
    tile: 'sft',
    paint: 'sft',
    lump: '',
};

export const MIXES = ['1:1.5:3', '1:2:4', '1:3:6'];
/** Loose materials needed for one part of finished concrete or mortar. */
const LOOSE_CONCRETE = 1.5;
const LOOSE_MORTAR = 1.33;
const BAG_CFT = 1.25;
/** 7,850 kg per cubic metre. */
export const STEEL_KG_CFT = 222.3;
/** Bricks of 9½ × 4½ × 2¾ inches, laid as 10 × 5 × 3 with mortar. */
const BRICK_CFT = (9.5 * 4.5 * 2.75) / 1728;
const LAID_CFT = 150 / 1728;

const num = (value: unknown): number => (typeof value === 'number' && Number.isFinite(value) ? value : 0);
export const round = (value: number, places = 2): number =>
    Math.round((value + Number.EPSILON * Math.sign(value)) * 10 ** places) / 10 ** places;

export function lineQuantity(kind: Kind, line: Line): number {
    const [n, l, w, h] = [num(line.n), num(line.l), num(line.w), num(line.h)];
    const one =
        kind === 'lump'
            ? 1
            : kind === 'rod'
              ? (l * w * w) / 532
              : kind === 'rod_share'
                ? (l * w * STEEL_KG_CFT) / 100
                : kind === 'brick10'
                  ? (l * h * 10) / 12
                  : DIMS[kind].reduce((product, dim) => product * { l, w, h }[dim], 1);

    return (line.minus ? -1 : 1) * n * one;
}

export const quantity = (item: Item): number =>
    round(
        Math.max(
            0,
            item.lines.reduce((sum, line) => sum + lineQuantity(item.kind, line), 0),
        ),
    );

/** Cement in bags and sand in cft for this much finished mortar. */
function mortar(cft: number, sand: number): Record<string, number> {
    const loose = cft * LOOSE_MORTAR;

    return { cement: loose / (1 + sand) / BAG_CFT, sand_fine: (loose * sand) / (1 + sand) };
}

/** Materials in one unit of the work, before waste. */
export function materialsOfOne(item: Item): Record<string, number> {
    const sand = item.sand ?? (item.kind === 'plaster' ? 4 : 5);
    switch (item.kind) {
        case 'fill':
            return { sand_fill: 1.25 };
        case 'concrete': {
            const [cement, fine, coarse] = (item.mix ?? '1:2:4').split(':').map(Number);
            const part = LOOSE_CONCRETE / (cement + fine + coarse);

            return { cement: (part * cement) / BAG_CFT, sand_coarse: part * fine, [item.aggregate ?? 'khoa']: part * coarse };
        }
        case 'rod':
        case 'rod_share':
            return { rod: 1 };
        case 'brick10':
            return { brick: 1 / LAID_CFT, ...mortar(1 - BRICK_CFT / LAID_CFT, sand) };
        case 'brick5':
            return { brick: 5 / 12 / LAID_CFT, ...mortar((5 / 12) * (1 - BRICK_CFT / LAID_CFT), sand) };
        case 'plaster':
            return mortar((item.thick ?? 0.5) / 12, sand);
        case 'tile':
            return { tile: 1, ...mortar(1 / 12, 4) };
        case 'paint':
            return { paint: 1 };
        default:
            return {};
    }
}

const LABOUR: Partial<Record<Kind, string>> = {
    earth: 'l_earth',
    fill: 'l_fill',
    concrete: 'l_concrete',
    rod: 'l_rod',
    rod_share: 'l_rod',
    shutter: 'l_shutter',
    brick10: 'l_brick10',
    brick5: 'l_brick5',
    plaster: 'l_plaster',
    tile: 'l_tile',
    paint: 'l_paint',
};

export interface Part {
    key: string;
    amount: number;
    rate: number;
    cost: number;
}
export interface Row {
    item: Item;
    quantity: number;
    /** Where the cost of one unit comes from. */
    parts: Part[];
    cost: number;
    /** What the client pays for one unit. */
    rate: number;
    amount: number;
}
export interface Result {
    rows: Row[];
    materials: Part[];
    labour: number;
    direct: number;
    /** With overhead and profit: the sum of the rows. */
    subtotal: number;
    contingency: number;
    vat: number;
    total: number;
    sections: { key: SectionKey; direct: number; amount: number }[];
}

export function estimate(data: EstimateData): Result {
    const { settings } = data;
    const price = (key: string): number => num(data.rates[key]?.rate);
    const markup = 1 + (num(settings.overhead) + num(settings.profit)) / 100;
    const materials: Record<string, number> = {};
    let labour = 0;
    const rows = data.items.map((item): Row => {
        const amount = quantity(item);
        const parts: Part[] = [];
        if (item.kind !== 'lump') {
            for (const [key, need] of Object.entries(materialsOfOne(item))) {
                const used = need * (1 + num(settings.waste[key]) / 100);
                parts.push({ key, amount: used, rate: price(key), cost: used * price(key) });
                materials[key] = (materials[key] ?? 0) + used * amount;
            }
            const hand = LABOUR[item.kind] as string;
            parts.push({ key: hand, amount: 1, rate: price(hand), cost: price(hand) });
            labour += amount * price(hand);
        }
        const worked = parts.reduce((sum, part) => sum + part.cost, 0);
        const cost = item.kind === 'lump' || typeof item.own === 'number' ? num(item.own) : worked;
        const rate = round(cost * markup);

        return { item, quantity: amount, parts, cost, rate, amount: round(amount * rate) };
    });
    const sum = (list: Row[], value: (row: Row) => number): number => list.reduce((total, row) => total + value(row), 0);
    const direct = sum(rows, (row) => row.cost * row.quantity);
    const subtotal = round(sum(rows, (row) => row.amount));
    const contingency = round((subtotal * num(settings.contingency)) / 100);
    const vat = round(((subtotal + contingency) * num(settings.vat)) / 100);

    return {
        rows,
        materials: MATERIALS.filter((key) => (materials[key] ?? 0) > 0).map((key) => ({
            key,
            amount: materials[key],
            rate: price(key),
            cost: materials[key] * price(key),
        })),
        labour,
        direct,
        subtotal,
        contingency,
        vat,
        total: round(subtotal + contingency + vat),
        sections: SECTIONS.map((key) => {
            const own = rows.filter((row) => row.item.section === key);

            return { key, direct: sum(own, (row) => row.cost * row.quantity), amount: round(sum(own, (row) => row.amount)) };
        }).filter((section) => section.direct > 0 || num(data.spent[section.key]) > 0),
    };
}

/** The same estimate with some prices moved by a percentage. */
export const withChange = (data: EstimateData, change: Record<string, number>): EstimateData => ({
    ...data,
    rates: Object.fromEntries(
        Object.entries(data.rates).map(([key, price]) => [key, { ...price, rate: price.rate * (1 + (change[key] ?? 0) / 100) }]),
    ),
});

/** Measurement lines that miss a number, so the quantity is too small. */
export const unfinished = (item: Item): Line[] =>
    item.lines.filter((line) => !num(line.n) || DIMS[item.kind].some((dim) => !num(line[dim])));

/** Days since a price was checked. */
export const age = (on: string, now = Date.now()): number =>
    Math.max(0, Math.floor((now - new Date(`${on}T00:00:00+06:00`).getTime()) / 86_400_000));
export const OLD_DAYS = 30;

/** Splits a total by the percentages so that the parts add up to it exactly. */
export function instalments(stages: Stage[], total: number): number[] {
    const parts = stages.map((stage) => Math.round((total * num(stage.percent)) / 100));
    const whole = round(stages.reduce((sum, stage) => sum + num(stage.percent), 0)) === 100;
    if (whole && parts.length > 0) {
        parts[parts.length - 1] += Math.round(total) - parts.reduce((sum, part) => sum + part, 0);
    }

    return parts;
}

let counter = 0;
export const newId = (): string => `${Date.now().toString(36)}${(counter++).toString(36)}${Math.random().toString(36).slice(2, 6)}`;

/** What geckox.net sends to a client. It must never hold costs, overhead or profit. */
export interface Quote {
    title: string;
    client: string;
    place: string;
    date: string;
    valid: number;
    area: number;
    company: { name: string; address?: string | null; phone?: string | null; email?: string | null; logo?: string | null };
    sections: {
        key: SectionKey;
        rows: { title: string; unit: string; quantity: number; rate: number; amount: number }[];
        amount: number;
    }[];
    subtotal: number;
    contingency: number;
    vat: number;
    vatRate: number;
    total: number;
    stages: { title: string; percent: number; date: string; amount: number }[];
    note: string;
    terms: string;
    mark: boolean;
}

export function makeQuote(
    project: { name: string; client: string | null; place: string | null },
    data: EstimateData,
    company: Quote['company'] & { terms?: string | null },
    ownBrand: boolean,
    date = new Date().toISOString(),
): Quote {
    const result = estimate(data);
    const amounts = instalments(data.stages, result.total);

    return {
        title: project.name,
        client: project.client ?? '',
        place: project.place ?? '',
        date,
        valid: data.valid,
        area: data.area,
        company: {
            name: company.name,
            address: company.address,
            phone: company.phone,
            email: company.email,
            logo: ownBrand ? company.logo : null,
        },
        sections: SECTIONS.map((key) => {
            const rows = result.rows.filter((row) => row.item.section === key && row.quantity > 0);

            return {
                key,
                rows: rows.map(({ item, quantity: amount, rate, amount: money }) => ({
                    title: item.title,
                    unit: item.kind === 'lump' ? (item.unit ?? '') : UNITS[item.kind],
                    quantity: amount,
                    rate,
                    amount: money,
                })),
                amount: round(rows.reduce((sum, row) => sum + row.amount, 0)),
            };
        }).filter((section) => section.rows.length > 0),
        subtotal: result.subtotal,
        contingency: result.contingency,
        vat: result.vat,
        vatRate: num(data.settings.vat),
        total: result.total,
        stages: data.stages.map((stage, index) => ({
            title: stage.title,
            percent: num(stage.percent),
            date: stage.date,
            amount: amounts[index],
        })),
        note: data.note,
        terms: company.terms ?? '',
        mark: !ownBrand,
    };
}
