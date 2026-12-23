import { Head, router, usePage } from '@inertiajs/react';
import { Brush, Building2, FilePlus2, Fence, Layers } from 'lucide-react';
import { type FormEvent, useMemo, useState } from 'react';
import { Breakdown } from '@/components/breakdown';
import { Badge } from '@/components/category';
import { HOUSE, HouseForm, sensible } from '@/components/house-form';
import { Field } from '@/components/inputs';
import { Button, ButtonAnchor, Notice, Title } from '@/components/ui';
import { estimate, type Prices } from '@/lib/estimate';
import { useText } from '@/lib/i18n';
import { to } from '@/lib/path';
import { blank, boundary, type House, house, type Market, renovation, roof, startPrices } from '@/lib/templates';
import type { Shared } from '@/types';

const KINDS = [
    ['house', Building2, 'steel'],
    ['roof', Layers, 'earth'],
    ['boundary', Fence, 'brick'],
    ['renovation', Brush, 'violet'],
    ['blank', FilePlus2, 'slate'],
] as const;
type Kind = (typeof KINDS)[number][0];

/** The free calculator sends its answers along in the address. */
function asked(): House {
    const query = new URLSearchParams(window.location.search);
    const number = (key: string, fallback: number) => Number(query.get(key)) || fallback;
    const finish = query.get('finish');

    return sensible({
        length: number('length', HOUSE.length),
        width: number('width', HOUSE.width),
        floors: number('floors', HOUSE.floors),
        aggregate: query.get('aggregate') === 'khoa' ? 'khoa' : 'stone',
        finish: finish === 'economy' || finish === 'premium' ? finish : 'standard',
    });
}

export default function CreateProject({ market, own }: { market: Market; own: Prices | null }) {
    const { t, label, money, rate } = useText();
    const { access, plansPage, errors } = usePage<Shared & { errors: Record<string, string> }>().props;
    const [kind, setKind] = useState<Kind>('house');
    const [size, setSize] = useState<House>(asked);
    const [busy, setBusy] = useState(false);
    const data = useMemo(() => {
        const prices = startPrices(market, own);
        const words = (key: string) => label(key.split('.')[0], key.split('.').slice(1).join('.'));
        const make = { house, roof, boundary, renovation };

        return kind === 'blank' ? blank(words, prices) : make[kind](words, prices, sensible(size));
    }, [kind, size, market, own, label]);
    const result = useMemo(() => estimate(data), [data]);

    function save(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        const form = new FormData(event.currentTarget);
        const text = (name: string) => String(form.get(name) ?? '').trim();
        router.post(
            to('/projects'),
            // Plain JSON: the estimate is only numbers and words.
            JSON.parse(
                JSON.stringify({
                    name: text('name'),
                    client: text('client'),
                    place: text('place'),
                    total: result.total,
                    area: data.area,
                    data,
                }),
            ),
            { onStart: () => setBusy(true), onFinish: () => setBusy(false) },
        );
    }

    return (
        <>
            <Head title={t('projects.new')} />
            <Title note={t('create.note')}>{t('projects.new')}</Title>
            {!access?.room && (
                <Notice tone="gap" className="mb-5">
                    {t(access?.state === 'read_only' ? 'access.read_only' : 'create.no_room')}{' '}
                    <a className="link" href={plansPage}>
                        {t('access.see_plans')}
                    </a>
                </Notice>
            )}
            <form onSubmit={save} className="grid items-start gap-6 lg:grid-cols-[1fr_22rem]">
                <div className="grid gap-6">
                    <fieldset>
                        <legend className="mb-3 font-display text-xl font-semibold">{t('create.what')}</legend>
                        <div className="grid gap-3 sm:grid-cols-2">
                            {KINDS.map(([key, icon, tint]) => (
                                <label
                                    key={key}
                                    className="sheet flex cursor-pointer items-start gap-3 p-4 has-checked:border-brand has-checked:ring-2 has-checked:ring-brand has-focus-visible:outline-3"
                                >
                                    <input
                                        type="radio"
                                        name="kind"
                                        className="sr-only"
                                        checked={kind === key}
                                        onChange={() => setKind(key)}
                                    />
                                    <Badge icon={icon} tint={tint} />
                                    <span>
                                        <span className="block font-semibold">{t(`template.${key}`)}</span>
                                        <span className="block text-sm text-soft">{t(`template.${key}_note`)}</span>
                                    </span>
                                </label>
                            ))}
                        </div>
                    </fieldset>
                    {kind !== 'blank' && (
                        <section className="sheet p-5">
                            <h2 className="mb-4 text-xl">{t('create.size')}</h2>
                            <HouseForm value={size} onChange={setSize} full={kind === 'house'} />
                        </section>
                    )}
                    <section className="sheet grid gap-4 p-5 sm:grid-cols-2">
                        <Field label={t('project.name')} error={errors.name} className="sm:col-span-2">
                            {(props) => (
                                <input
                                    {...props}
                                    name="name"
                                    className="field"
                                    required
                                    maxLength={150}
                                    placeholder={t('project.name_example')}
                                />
                            )}
                        </Field>
                        <Field label={t('project.client')} hint={t('common.optional')} error={errors.client}>
                            {(props) => <input {...props} name="client" className="field" maxLength={160} />}
                        </Field>
                        <Field label={t('project.place')} hint={t('common.optional')} error={errors.place}>
                            {(props) => <input {...props} name="place" className="field" maxLength={200} />}
                        </Field>
                    </section>
                </div>
                <aside className="sheet p-5 lg:sticky lg:top-6">
                    {kind === 'blank' ? (
                        <p className="text-soft">{t('create.blank_note')}</p>
                    ) : (
                        <>
                            <p className="text-soft">{t('total.first')}</p>
                            <p className="font-display text-3xl font-bold" aria-live="polite">
                                {money(result.total)}
                            </p>
                            {data.area > 0 && (
                                <p className="mb-5 text-soft">{t('total.per_sft', { rate: rate(Math.round(result.total / data.area)) })}</p>
                            )}
                            <Breakdown result={result} />
                            <p className="mt-4 text-sm text-soft">{t('create.first_note')}</p>
                        </>
                    )}
                    {access?.room ? (
                        <Button type="submit" className="mt-5 w-full" disabled={busy}>
                            {t('create.save')}
                        </Button>
                    ) : (
                        <ButtonAnchor href={plansPage} className="mt-5 w-full">
                            {t('access.see_plans')}
                        </ButtonAnchor>
                    )}
                </aside>
            </form>
        </>
    );
}
