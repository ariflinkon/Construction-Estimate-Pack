import { Head, router, usePage } from '@inertiajs/react';
import {
    CalendarClock,
    ChartPie,
    Check,
    CloudOff,
    Download,
    FileText,
    Link2,
    LoaderCircle,
    Plus,
    Ruler,
    ShoppingCart,
    Tags,
    Trash2,
    Wallet,
} from 'lucide-react';
import { type ReactNode, useEffect, useMemo, useState } from 'react';
import { Breakdown, Materials } from '@/components/breakdown';
import { CategoryBadge, CostBar } from '@/components/category';
import { Field, NumberInput } from '@/components/inputs';
import { RateList, today } from '@/components/rate-list';
import { Button, Dialog, Facts, Notice, Section, Tabs } from '@/components/ui';
import { Work } from '@/components/work';
import {
    age,
    estimate,
    type EstimateData,
    instalments,
    makeQuote,
    MATERIALS,
    newId,
    OLD_DAYS,
    type Prices,
    type Result,
    type Settings,
    withChange,
} from '@/lib/estimate';
import { type Key, useText } from '@/lib/i18n';
import { to } from '@/lib/path';
import { dropDraft, newest, readDraft, type SaveState, useAutosave } from '@/lib/save';
import type { Market } from '@/lib/templates';
import type { Project, Shared } from '@/types';

interface ShareRow {
    id: number;
    url: string;
    total: number | string;
    opened_at: string | null;
    created_at: string;
}
interface Saved {
    name: string;
    client: string | null;
    place: string | null;
    total: number;
    area: number;
    data: EstimateData;
}
/** In the order people work: count, set the price, then follow the money while building. */
const GROUPS = [
    {
        key: 'count',
        tabs: [
            ['work', Ruler],
            ['rates', Tags],
            ['materials', ShoppingCart],
        ],
    },
    { key: 'price', tabs: [['summary', ChartPie]] },
    {
        key: 'build',
        tabs: [
            ['payments', CalendarClock],
            ['spent', Wallet],
        ],
    },
] as const;
type Tab = (typeof GROUPS)[number]['tabs'][number][0];
const TABS: Tab[] = GROUPS.flatMap((group) => group.tabs.map(([key]) => key));
type Change = (change: Partial<EstimateData>) => void;

export default function ShowProject({
    project,
    market,
    own,
    shares,
}: {
    project: Project;
    market: Market;
    own: Prices | null;
    shares: ShareRow[];
}) {
    const text = useText();
    const { t, money, rate } = text;
    const { access, user } = usePage<Shared>().props;
    const writable = access !== null && access.state !== 'read_only';
    const [start] = useState(() =>
        newest<Saved>(project.id, project.revision, {
            name: project.name,
            client: project.client,
            place: project.place,
            total: 0,
            area: 0,
            data: project.data,
        }),
    );
    const [value, setValue] = useState<Saved>(start.value);
    const [draft, setDraft] = useState(() => readDraft<Saved>(project.id));
    const [tab, setTab] = useState<Tab>(() => {
        const asked = window.location.hash.slice(1) as Tab;

        return TABS.includes(asked) ? asked : 'work';
    });
    const [sharing, setSharing] = useState(false);
    const { data } = value;
    const result = useMemo(() => estimate(data), [data]);
    const { state, flush } = useAutosave(project.id, start.revision, value, writable && draft === null);

    const edit = (change: Partial<Saved>) =>
        setValue((old) => {
            const next = { ...old, ...change };

            return { ...next, total: estimate(next.data).total, area: next.data.area };
        });
    const change: Change = (part) =>
        setValue((old) => {
            const next = { ...old.data, ...part };

            return { ...old, data: next, total: estimate(next).total, area: next.area };
        });

    useEffect(() => {
        window.history.replaceState(window.history.state, '', `#${tab}`);
    }, [tab]);

    const open = async (type: string) => {
        if (!writable || (await flush())) {
            router.visit(to(`/projects/${project.id}/report?type=${type}`));
        }
    };
    const excel = async (full: boolean) => {
        const { downloadExcel } = await import('@/lib/excel');
        downloadExcel(value, result, text, full);
    };
    const oldPrices = Object.values(data.rates).filter((price) => age(price.on) > OLD_DAYS).length;

    return (
        <>
            <Head title={value.name} />
            <header className="mb-5 grid gap-4 lg:grid-cols-[1fr_auto] lg:items-end">
                <div className="min-w-0">
                    <input
                        aria-label={t('project.name')}
                        className="-ml-2 w-full rounded-lg border border-transparent bg-transparent px-2 font-display text-2xl font-bold hover:border-line focus:border-edge sm:text-3xl"
                        value={value.name}
                        maxLength={160}
                        disabled={!writable}
                        onChange={(event) => edit({ name: event.target.value })}
                    />
                    <SaveLine state={state} writable={writable} />
                </div>
                <div className="flex flex-wrap gap-2">
                    <Button look="plain" onClick={() => void open('client')}>
                        <FileText className="size-5" aria-hidden />
                        {t('show.pdf')}
                    </Button>
                    <Button look="plain" onClick={() => void excel(true)}>
                        <Download className="size-5" aria-hidden />
                        Excel
                    </Button>
                    <Button onClick={() => setSharing(true)}>
                        <Link2 className="size-5" aria-hidden />
                        {t('show.share')}
                    </Button>
                </div>
            </header>

            {draft && writable && (
                <Notice tone="gap" className="mb-5">
                    <p>{t('save.draft')}</p>
                    <span className="mt-3 flex flex-wrap gap-2">
                        <Button
                            onClick={() => {
                                setValue(draft);
                                setDraft(null);
                            }}
                        >
                            {t('save.draft_use')}
                        </Button>
                        <Button
                            look="plain"
                            onClick={() => {
                                dropDraft(project.id);
                                setDraft(null);
                            }}
                        >
                            {t('save.draft_drop')}
                        </Button>
                    </span>
                </Notice>
            )}

            <div className="deep mb-5 flex flex-wrap items-end justify-between gap-x-8 gap-y-3 rounded-2xl p-5">
                <div>
                    <p className="opacity-80">{t('total.total')}</p>
                    <p className="font-display text-3xl font-bold sm:text-4xl" aria-live="polite">
                        {money(result.total)}
                    </p>
                </div>
                <dl className="flex flex-wrap gap-x-8 gap-y-2">
                    {data.area > 0 && (
                        <div>
                            <dt className="text-sm opacity-80">{t('total.sft')}</dt>
                            <dd className="font-semibold">{rate(Math.round(result.total / data.area))}</dd>
                        </div>
                    )}
                    <div>
                        <dt className="text-sm opacity-80">{t('total.direct')}</dt>
                        <dd className="font-semibold">{money(result.direct)}</dd>
                    </div>
                    <div>
                        <dt className="text-sm opacity-80">{t('total.margin')}</dt>
                        <dd className="font-semibold">{money(result.subtotal - result.direct)}</dd>
                    </div>
                </dl>
                <span className="w-full">
                    <CostBar result={result} />
                </span>
            </div>

            <Tabs
                label={t('show.tabs')}
                value={tab}
                onChange={setTab}
                groups={GROUPS.map((group) => ({
                    label: t(`tab_group.${group.key}`),
                    tabs: group.tabs.map(([key, icon]) => ({ key, icon, label: t(`tab.${key}`) })),
                }))}
            />
            <div role="tabpanel" id="tab-panel" aria-labelledby={`tab-${tab}`}>
                {tab === 'work' && <Work data={data} result={result} writable={writable} onItems={(items) => change({ items })} />}
                {tab === 'materials' && (
                    <Section
                        title={t('tab.materials')}
                        note={t('materials.note')}
                        actions={
                            <Button look="plain" onClick={() => void open('materials')}>
                                {t('report.materials')}
                            </Button>
                        }
                    >
                        <Materials result={result} />
                    </Section>
                )}
                <fieldset disabled={!writable} className="min-w-0">
                    {tab === 'rates' && (
                        <>
                            <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
                                <p className="max-w-2xl text-soft">
                                    {t('rates.project_note')} {oldPrices > 0 && t('rates.old_count', { n: oldPrices })}
                                </p>
                                {own && writable && (
                                    <Button look="plain" onClick={() => change({ rates: { ...data.rates, ...own } })}>
                                        {t('rates.use_own')}
                                    </Button>
                                )}
                            </div>
                            <RateList rates={data.rates} market={market} onChange={(rates) => change({ rates })} />
                        </>
                    )}
                    {tab === 'summary' && <Summary value={value} result={result} change={change} edit={edit} />}
                    {tab === 'payments' && <Payments data={data} result={result} change={change} />}
                    {tab === 'spent' && <Spent data={data} result={result} change={change} />}
                </fieldset>
            </div>

            <Dialog title={t('show.share')} open={sharing} onClose={() => setSharing(false)}>
                <div className="grid gap-5">
                    <div className="grid gap-2 sm:grid-cols-2">
                        {(['client', 'internal', 'boq', 'materials'] as const).map((type) => (
                            <button
                                key={type}
                                type="button"
                                onClick={() => void open(type)}
                                className="rounded-xl border border-line px-4 py-3 text-left hover:bg-sunk"
                            >
                                <span className="block font-semibold">{t(`report.${type}`)}</span>
                                <span className="block text-sm text-soft">{t(`report.${type}_note`)}</span>
                            </button>
                        ))}
                        <button
                            type="button"
                            onClick={() => void excel(false)}
                            className="rounded-xl border border-line px-4 py-3 text-left hover:bg-sunk sm:col-span-2"
                        >
                            <span className="block font-semibold">{t('show.excel_client')}</span>
                            <span className="block text-sm text-soft">{t('show.excel_client_note')}</span>
                        </button>
                    </div>
                    <Links
                        project={project.id}
                        shares={shares}
                        allowed={access?.client_links === true}
                        make={() =>
                            makeQuote(value, data, { ...(user?.business ?? { name: user?.name ?? '' }) }, access?.own_brand === true)
                        }
                    />
                </div>
            </Dialog>
        </>
    );
}

function SaveLine({ state, writable }: { state: SaveState; writable: boolean }) {
    const { t } = useText();
    if (!writable) {
        return <p className="text-soft">{t('save.read_only')}</p>;
    }
    const bad = ['offline', 'conflict', 'signed_out', 'refused'].includes(state);
    const Icon = bad ? CloudOff : state === 'saved' ? Check : LoaderCircle;

    return (
        <p role="status" className={`flex items-center gap-1.5 text-sm ${bad ? 'text-stop' : 'text-soft'}`}>
            <Icon className={`size-4 shrink-0 ${state === 'saving' ? 'animate-spin' : ''}`} aria-hidden />
            <span>
                {t(`save.${state}`)}{' '}
                {(state === 'conflict' || state === 'signed_out') && (
                    <button type="button" className="link" onClick={() => window.location.reload()}>
                        {t('save.reload')}
                    </button>
                )}
            </span>
        </p>
    );
}

function Links({
    project,
    shares,
    allowed,
    make,
}: {
    project: number;
    shares: ShareRow[];
    allowed: boolean;
    make: () => ReturnType<typeof makeQuote>;
}) {
    const { t, money, date } = useText();
    const { plansPage } = usePage<Shared>().props;
    const [copied, setCopied] = useState<number | null>(null);
    const stay = { preserveScroll: true, preserveState: true } as const;

    return (
        <section>
            <h3 className="text-lg">{t('link.title')}</h3>
            <p className="mb-3 text-soft">{t('link.note')}</p>
            {allowed ? (
                <Button onClick={() => router.post(to(`/projects/${project}/links`), { quote: JSON.parse(JSON.stringify(make())) }, stay)}>
                    <Plus className="size-5" aria-hidden />
                    {t('link.make')}
                </Button>
            ) : (
                <p>
                    {t('link.not_allowed')}{' '}
                    <a className="link" href={plansPage}>
                        {t('access.see_plans')}
                    </a>
                </p>
            )}
            <ul className="mt-4 grid gap-2">
                {shares.map((share) => (
                    <li key={share.id} className="rounded-xl border border-line px-4 py-3">
                        <p className="flex flex-wrap justify-between gap-2">
                            <span className="font-medium">{money(Number(share.total))}</span>
                            <span className="text-sm text-soft">
                                {share.opened_at ? t('link.opened', { date: date(share.opened_at) }) : t('link.not_opened')}
                            </span>
                        </p>
                        <span className="-mx-3 -mb-2 flex flex-wrap">
                            <Button
                                look="quiet"
                                className="px-3"
                                onClick={() => void navigator.clipboard.writeText(share.url).then(() => setCopied(share.id))}
                            >
                                {t(copied === share.id ? 'link.copied' : 'link.copy')}
                            </Button>
                            <a
                                className="inline-flex min-h-11 items-center px-3 font-semibold text-brand"
                                href={`https://wa.me/?text=${encodeURIComponent(share.url)}`}
                                target="_blank"
                                rel="noreferrer"
                            >
                                WhatsApp
                            </a>
                            <Button
                                look="quiet"
                                className="px-3 text-stop"
                                onClick={() => router.delete(to(`/projects/${project}/links/${share.id}`), stay)}
                            >
                                {t('link.close')}
                            </Button>
                        </span>
                    </li>
                ))}
            </ul>
        </section>
    );
}

function Percent({
    label,
    value,
    onChange,
    hint,
}: {
    label: ReactNode;
    value: number;
    onChange: (value: number) => void;
    hint?: ReactNode;
}) {
    return (
        <Field label={label} hint={hint}>
            {(props) => <NumberInput {...props} value={value} onChange={(next) => onChange(Math.min(next, 100))} />}
        </Field>
    );
}

function Summary({
    value,
    result,
    change,
    edit,
}: {
    value: Saved;
    result: Result;
    change: Change;
    edit: (change: Partial<Saved>) => void;
}) {
    const { t, money, priceName } = useText();
    const { data } = value;
    const set = (part: Partial<Settings>) => change({ settings: { ...data.settings, ...part } });
    const [what, setWhat] = useState<Record<string, number>>({});
    const moved = estimate(withChange(data, what)).total;

    return (
        <div className="grid items-start gap-6 lg:grid-cols-2">
            <div className="grid gap-6">
                <section className="sheet p-5">
                    <h2 className="mb-4 text-xl">{t('summary.where')}</h2>
                    <Breakdown result={result} />
                </section>
                <Facts
                    rows={[
                        [t('total.direct'), money(result.direct)],
                        [t('total.labour'), money(result.labour)],
                        [t('total.subtotal'), money(result.subtotal)],
                        [t('settings.contingency'), money(result.contingency)],
                        [t('settings.vat'), money(result.vat)],
                        [t('total.total'), <strong key="total">{money(result.total)}</strong>],
                    ]}
                />
                <section className="sheet p-5">
                    <h2 className="text-xl">{t('what_if.title')}</h2>
                    <p className="mb-4 text-soft">{t('what_if.note')}</p>
                    {['rod', 'cement'].map((key) => (
                        <label key={key} className="mb-4 block">
                            <span className="flex justify-between gap-3">
                                <span>{priceName(key)}</span>
                                <span className="font-medium">
                                    {t('what_if.percent', { n: `${(what[key] ?? 0) > 0 ? '+' : ''}${what[key] ?? 0}` })}
                                </span>
                            </span>
                            <input
                                type="range"
                                min={-30}
                                max={30}
                                step={1}
                                value={what[key] ?? 0}
                                onChange={(event) => setWhat({ ...what, [key]: Number(event.target.value) })}
                                className="h-11 w-full accent-brand"
                            />
                        </label>
                    ))}
                    <p aria-live="polite">
                        {t('what_if.answer')} <strong>{money(moved)}</strong>{' '}
                        <span className={moved > result.total ? 'text-stop' : 'text-good'}>
                            {moved !== result.total && `(${moved > result.total ? '+' : ''}${money(moved - result.total)})`}
                        </span>
                    </p>
                </section>
            </div>
            <div className="grid gap-6">
                <section className="sheet grid grid-cols-2 gap-4 p-5">
                    <h2 className="col-span-2 text-xl">{t('settings.percents')}</h2>
                    <Percent label={t('settings.overhead')} value={data.settings.overhead} onChange={(overhead) => set({ overhead })} />
                    <Percent label={t('settings.profit')} value={data.settings.profit} onChange={(profit) => set({ profit })} />
                    <Percent
                        label={t('settings.contingency')}
                        value={data.settings.contingency}
                        onChange={(contingency) => set({ contingency })}
                    />
                    <Percent label={t('settings.vat')} value={data.settings.vat} onChange={(vat) => set({ vat })} />
                    <p className="col-span-2 text-sm text-soft">{t('settings.percents_note')}</p>
                </section>
                <section className="sheet grid grid-cols-2 gap-4 p-5 sm:grid-cols-3">
                    <h2 className="col-span-full text-xl">{t('settings.waste')}</h2>
                    {MATERIALS.map((key) => (
                        <Percent
                            key={key}
                            label={<span className="text-sm">{priceName(key)}</span>}
                            value={data.settings.waste[key] ?? 0}
                            onChange={(waste) => set({ waste: { ...data.settings.waste, [key]: waste } })}
                        />
                    ))}
                </section>
                <section className="sheet grid gap-4 p-5 sm:grid-cols-2">
                    <h2 className="col-span-full text-xl">{t('project.about')}</h2>
                    <Field label={t('project.client')}>
                        {(props) => (
                            <input
                                {...props}
                                className="field"
                                maxLength={160}
                                value={value.client ?? ''}
                                onChange={(event) => edit({ client: event.target.value })}
                            />
                        )}
                    </Field>
                    <Field label={t('project.place')}>
                        {(props) => (
                            <input
                                {...props}
                                className="field"
                                maxLength={200}
                                value={value.place ?? ''}
                                onChange={(event) => edit({ place: event.target.value })}
                            />
                        )}
                    </Field>
                    <Field label={t('project.area')} hint={t('project.area_hint')}>
                        {(props) => <NumberInput {...props} value={data.area} onChange={(area) => change({ area })} />}
                    </Field>
                    <Field label={t('project.valid')}>
                        {(props) => (
                            <NumberInput {...props} value={data.valid} onChange={(valid) => change({ valid: Math.round(valid) })} />
                        )}
                    </Field>
                    <Field label={t('project.note')} hint={t('project.note_hint')} className="sm:col-span-2">
                        {(props) => (
                            <textarea
                                {...props}
                                className="field"
                                rows={3}
                                maxLength={2000}
                                value={data.note}
                                onChange={(event) => change({ note: event.target.value })}
                            />
                        )}
                    </Field>
                </section>
            </div>
        </div>
    );
}

function Payments({ data, result, change }: { data: EstimateData; result: Result; change: Change }) {
    const { t, money, amount } = useText();
    const parts = instalments(data.stages, result.total);
    const sum = Math.round(data.stages.reduce((total, stage) => total + stage.percent, 0) * 100) / 100;
    const set = (id: string, part: Partial<EstimateData['stages'][number]>) =>
        change({ stages: data.stages.map((stage) => (stage.id === id ? { ...stage, ...part } : stage)) });

    return (
        <Section title={t('tab.payments')} note={t('payments.note')}>
            {sum !== 100 && (
                <Notice tone="gap" className="mb-4">
                    {t('payments.sum', { n: amount(sum) })}
                </Notice>
            )}
            <ul className="grid gap-3">
                {data.stages.map((stage, index) => (
                    <li key={stage.id} className="sheet grid grid-cols-2 items-end gap-3 p-4 lg:grid-cols-[2fr_1fr_1fr_1fr_auto]">
                        <Field label={t('payments.stage', { n: index + 1 })} className="col-span-2 lg:col-span-1">
                            {(props) => (
                                <input
                                    {...props}
                                    className="field"
                                    maxLength={160}
                                    value={stage.title}
                                    onChange={(event) => set(stage.id, { title: event.target.value })}
                                />
                            )}
                        </Field>
                        <Field label={t('payments.percent')}>
                            {(props) => (
                                <NumberInput
                                    {...props}
                                    value={stage.percent}
                                    onChange={(percent) => set(stage.id, { percent: Math.min(percent, 100) })}
                                />
                            )}
                        </Field>
                        <Field label={t('payments.date')}>
                            {(props) => (
                                <input
                                    {...props}
                                    type="date"
                                    className="field"
                                    value={stage.date}
                                    min={undefined}
                                    max="2100-12-31"
                                    onChange={(event) => set(stage.id, { date: event.target.value })}
                                />
                            )}
                        </Field>
                        <p className="self-center text-lg font-semibold lg:self-end lg:pb-2.5 lg:text-right">{money(parts[index])}</p>
                        <button
                            type="button"
                            aria-label={t('lines.remove', { name: stage.title })}
                            onClick={() => change({ stages: data.stages.filter((other) => other.id !== stage.id) })}
                            className="grid size-11 place-items-center justify-self-end rounded-lg text-soft hover:bg-sunk"
                        >
                            <Trash2 className="size-4" aria-hidden />
                        </button>
                    </li>
                ))}
            </ul>
            <Button
                look="plain"
                className="mt-4"
                onClick={() =>
                    change({
                        stages: [
                            ...data.stages,
                            { id: newId(), title: '', percent: Math.max(0, Math.round((100 - sum) * 100) / 100), date: today() },
                        ],
                    })
                }
            >
                <Plus className="size-4" aria-hidden />
                {t('payments.add')}
            </Button>
        </Section>
    );
}

function Spent({ data, result, change }: { data: EstimateData; result: Result; change: Change }) {
    const { t, label, money } = useText();
    const spent = result.sections.reduce((sum, section) => sum + (data.spent[section.key] ?? 0), 0);
    const difference = (planned: number, real: number) =>
        real === 0 ? (
            <span className="text-soft">{t('spent.none')}</span>
        ) : (
            <span className={real > planned ? 'text-stop' : 'text-good'}>
                {t((real > planned ? 'spent.over' : 'spent.left') as Key, { amount: money(Math.abs(planned - real)) })}
            </span>
        );

    return (
        <Section title={t('tab.spent')} note={t('spent.note')}>
            <ul className="sheet divide-y divide-line">
                {result.sections.map((section) => (
                    <li key={section.key} className="grid items-center gap-x-4 gap-y-2 p-4 sm:grid-cols-[1fr_12rem_12rem]">
                        <span className="flex items-center gap-3">
                            <CategoryBadge section={section.key} />
                            <span>
                                <span className="block font-medium">{label('section', section.key)}</span>
                                <span className="text-sm text-soft">
                                    {t('spent.planned')} {money(section.direct)}
                                </span>
                            </span>
                        </span>
                        <NumberInput
                            aria-label={`${label('section', section.key)}: ${t('spent.real')}`}
                            placeholder={t('spent.real')}
                            value={data.spent[section.key] ?? 0}
                            onChange={(value) => change({ spent: { ...data.spent, [section.key]: value } })}
                        />
                        <span className="sm:text-right">{difference(section.direct, data.spent[section.key] ?? 0)}</span>
                    </li>
                ))}
                <li className="flex flex-wrap justify-between gap-2 p-4 font-semibold">
                    <span>
                        {t('spent.all')} {money(spent)} / {money(result.direct)}
                    </span>
                    {difference(result.direct, spent)}
                </li>
            </ul>
        </Section>
    );
}
