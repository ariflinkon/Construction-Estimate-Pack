import { Head, usePage } from '@inertiajs/react';
import { useMemo, useState } from 'react';
import { Breakdown, Materials } from '@/components/breakdown';
import { HOUSE, HouseForm, sensible } from '@/components/house-form';
import { Field, NumberInput } from '@/components/inputs';
import { ButtonAnchor, Facts, Title } from '@/components/ui';
import { dimKey } from '@/components/work';
import { DIMS, estimate, type Item, type Kind, MIXES, UNITS } from '@/lib/estimate';
import { type Key, useText } from '@/lib/i18n';
import { to } from '@/lib/path';
import { blank, house, type House, type Market, startPrices } from '@/lib/templates';
import type { Shared } from '@/types';

const TABS = ['house', 'work', 'units'] as const;
type Tab = (typeof TABS)[number];

/** Free calculators for everyone. Nothing here is saved. */
export default function Quick({ market }: { market: Market }) {
    const { t } = useText();
    const [tab, setTab] = useState<Tab>(() => {
        const asked = window.location.hash.slice(1) as Tab;

        return TABS.includes(asked) ? asked : 'house';
    });

    return (
        <>
            <Head title={t('quick.title')} />
            <Title note={t('quick.note')}>{t('quick.title')}</Title>
            <div role="tablist" aria-label={t('quick.title')} className="mb-6 flex gap-1 overflow-x-auto border-b border-line">
                {TABS.map((key) => (
                    <button
                        key={key}
                        id={`tab-${key}`}
                        type="button"
                        role="tab"
                        aria-selected={tab === key}
                        aria-controls="tab-panel"
                        onClick={() => setTab(key)}
                        className="min-h-11 shrink-0 border-b-3 border-transparent px-3 font-medium text-soft hover:text-ink aria-selected:border-teal aria-selected:text-ink"
                    >
                        {t(`quick.${key}`)}
                    </button>
                ))}
            </div>
            <div role="tabpanel" id="tab-panel" aria-labelledby={`tab-${tab}`}>
                {tab === 'house' ? <HouseCost market={market} /> : tab === 'work' ? <OneWork market={market} /> : <Units />}
            </div>
        </>
    );
}

const words = (key: string): string => key;

function HouseCost({ market }: { market: Market }) {
    const { t, money, rate } = useText();
    const { user } = usePage<Shared>().props;
    const [size, setSize] = useState<House>(HOUSE);
    const { data, result } = useMemo(() => {
        const made = house(words, startPrices(market, null), sensible(size));

        return { data: made, result: estimate(made) };
    }, [size, market]);
    const next = `/projects/new?${new URLSearchParams(Object.entries(sensible(size)).map(([key, value]) => [key, String(value)]))}`;

    return (
        <div className="grid items-start gap-6 lg:grid-cols-2">
            <section className="sheet min-w-0 p-5">
                <h2 className="mb-4 text-xl">{t('quick.house_ask')}</h2>
                <HouseForm value={size} onChange={setSize} />
            </section>
            <section className="grid min-w-0 gap-6">
                <div className="sheet p-5">
                    <p className="text-soft">{t('total.first')}</p>
                    <p className="font-display text-3xl font-bold sm:text-4xl" aria-live="polite">
                        {money(result.total)}
                    </p>
                    <p className="mb-5 text-soft">{t('total.per_sft', { rate: rate(Math.round(result.total / data.area)) })}</p>
                    <Breakdown result={result} />
                    <p className="my-4 text-sm text-soft">{t('create.first_note')}</p>
                    <ButtonAnchor href={to(user ? next : `/login?to=${encodeURIComponent(next)}`)}>{t('quick.keep')}</ButtonAnchor>
                    {!user && <p className="mt-2 text-sm text-soft">{t('quick.trial')}</p>}
                </div>
            </section>
            <section className="min-w-0 lg:col-span-2">
                <h2 className="mb-3 text-xl">{t('tab.materials')}</h2>
                <Materials result={result} />
            </section>
        </div>
    );
}

const WORKS: Kind[] = ['concrete', 'brick5', 'brick10', 'rod', 'plaster', 'tile', 'paint'];
const START: Partial<Record<Kind, [number, number, number]>> = {
    concrete: [20, 15, 0.417],
    brick5: [20, 0, 10],
    brick10: [20, 0, 10],
    rod: [40, 12, 0],
    plaster: [20, 0, 10],
    tile: [12, 10, 0],
    paint: [20, 0, 10],
};

function OneWork({ market }: { market: Market }) {
    const { t, label, amount, money, rate, priceName, priceUnit } = useText();
    const start = (kind: Kind): Item => {
        const [l, w, h] = START[kind] ?? [0, 0, 0];

        return {
            id: 'one',
            section: 'other',
            kind,
            title: '',
            mix: '1:2:4',
            aggregate: 'khoa',
            sand: kind === 'plaster' ? 4 : 5,
            thick: 0.5,
            lines: [{ id: 'line', label: '', n: 1, l, w, h }],
        };
    };
    const [item, setItem] = useState<Item>(() => start('concrete'));
    const data = blank(words, startPrices(market, null));
    data.settings = { ...data.settings, overhead: 0, profit: 0, contingency: 0 };
    data.items = [item];
    const result = estimate(data);
    const [line] = item.lines;
    const set = (change: Partial<Item>) => setItem({ ...item, ...change });

    return (
        <div className="grid items-start gap-6 lg:grid-cols-2">
            <section className="sheet grid grid-cols-2 gap-4 p-5">
                <Field label={t('quick.which')} className="col-span-2">
                    {(props) => (
                        <select
                            {...props}
                            className="field"
                            value={item.kind}
                            onChange={(event) => setItem(start(event.target.value as Kind))}
                        >
                            {WORKS.map((kind) => (
                                <option key={kind} value={kind}>
                                    {t(`kind.${kind}` as Key)}
                                </option>
                            ))}
                        </select>
                    )}
                </Field>
                <Field label={t('dim.n')}>
                    {(props) => <NumberInput {...props} value={line.n} onChange={(n) => set({ lines: [{ ...line, n }] })} />}
                </Field>
                {DIMS[item.kind].map((dim) => (
                    <Field key={dim} label={t(dimKey(item.kind, dim))}>
                        {(props) => (
                            <NumberInput
                                {...props}
                                length={!(item.kind === 'rod' && dim === 'w')}
                                value={line[dim]}
                                onChange={(value) => set({ lines: [{ ...line, [dim]: value }] })}
                            />
                        )}
                    </Field>
                ))}
                {item.kind === 'concrete' && (
                    <>
                        <Field label={t('item.mix')}>
                            {(props) => (
                                <select
                                    {...props}
                                    className="field"
                                    value={item.mix}
                                    onChange={(event) => set({ mix: event.target.value })}
                                >
                                    {MIXES.map((mix) => (
                                        <option key={mix} value={mix}>
                                            {t(`mix.${mix}` as Key)}
                                        </option>
                                    ))}
                                </select>
                            )}
                        </Field>
                        <Field label={t('item.aggregate')}>
                            {(props) => (
                                <select
                                    {...props}
                                    className="field"
                                    value={item.aggregate}
                                    onChange={(event) => set({ aggregate: event.target.value as 'khoa' | 'stone' })}
                                >
                                    <option value="khoa">{t('aggregate.khoa')}</option>
                                    <option value="stone">{t('aggregate.stone')}</option>
                                </select>
                            )}
                        </Field>
                    </>
                )}
                <p className="col-span-2 text-sm text-soft">{t('lines.hint')}</p>
            </section>
            <section className="grid gap-4" aria-live="polite">
                <Facts
                    rows={[
                        [t('table.quantity'), `${amount(result.rows[0].quantity)} ${label('unit', UNITS[item.kind])}`],
                        ...result.materials.map((part): [string, string] => [
                            priceName(part.key),
                            `${amount(part.amount, 1)} ${priceUnit(part.key)}`,
                        ]),
                        [t('total.labour'), money(result.labour)],
                        [t('quick.cost'), <strong key="cost">{money(result.direct)}</strong>],
                        [t('quick.unit_cost'), `${rate(result.rows[0].cost)} / ${label('unit', UNITS[item.kind])}`],
                    ]}
                />
                <p className="text-sm text-soft">{t('quick.with_waste')}</p>
            </section>
        </div>
    );
}

/** One of each unit in square feet, or in feet for lengths. */
const AREA = { sft: 1, katha: 720, decimal: 435.6, bigha: 14400, acre: 43560, sqm: 10.7639104 };
const LENGTH = { ft: 1, inch: 1 / 12, m: 3.280839895, hand: 1.5, yard: 3 };

function Units() {
    const { t } = useText();

    return (
        <div className="grid items-start gap-6 lg:grid-cols-2">
            <Convert title={t('units.area')} units={AREA} first="katha" start={5} />
            <Convert title={t('units.length')} units={LENGTH} first="ft" start={10} />
            <p className="text-sm text-soft lg:col-span-2">{t('units.note')}</p>
        </div>
    );
}

function Convert({ title, units, first, start }: { title: string; units: Record<string, number>; first: string; start: number }) {
    const { t, amount } = useText();
    const [unit, setUnit] = useState(first);
    const [value, setValue] = useState(start);

    return (
        <section className="sheet p-5">
            <h2 className="mb-4 text-xl">{title}</h2>
            <div className="mb-4 grid grid-cols-2 gap-3">
                <NumberInput aria-label={title} value={value} onChange={setValue} />
                <select className="field" aria-label={t('table.unit')} value={unit} onChange={(event) => setUnit(event.target.value)}>
                    {Object.keys(units).map((key) => (
                        <option key={key} value={key}>
                            {t(`units.${key}` as Key)}
                        </option>
                    ))}
                </select>
            </div>
            <dl className="divide-y divide-line" aria-live="polite">
                {Object.entries(units)
                    .filter(([key]) => key !== unit)
                    .map(([key, size]) => (
                        <div key={key} className="flex justify-between gap-3 py-2">
                            <dt className="text-soft">{t(`units.${key}` as Key)}</dt>
                            <dd className="font-semibold">{amount((value * units[unit]) / size, 3)}</dd>
                        </div>
                    ))}
            </dl>
        </section>
    );
}
