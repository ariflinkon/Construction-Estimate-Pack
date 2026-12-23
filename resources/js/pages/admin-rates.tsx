import { Head, router, usePage } from '@inertiajs/react';
import { ExternalLink } from 'lucide-react';
import { useState } from 'react';
import { Field, NumberInput } from '@/components/inputs';
import { GroupBadge, today } from '@/components/rate-list';
import { Button, ButtonAnchor, Notice, Title } from '@/components/ui';
import { PRICES } from '@/lib/estimate';
import { useText } from '@/lib/i18n';
import { to } from '@/lib/path';
import type { Market } from '@/lib/templates';

/** GeckoX publishes the market prices here. Saved estimates keep the prices they have. */
export default function AdminRates({ market, packagePrices }: { market: Market; packagePrices: string }) {
    const { t, label, priceName, priceUnit } = useText();
    const { errors } = usePage<{ errors: Record<string, string> }>().props;
    const [rows, setRows] = useState<Market>(() =>
        Object.fromEntries(
            PRICES.map((info) => [
                info.key,
                market[info.key] ?? {
                    rate: info.rate,
                    source: info.source ?? null,
                    url: info.url ?? null,
                    on: info.on,
                    estimated: info.estimated ?? false,
                },
            ]),
        ),
    );
    const [touched, setTouched] = useState<string[]>([]);
    // A new price needs its own source, so typing one clears the old source.
    const set = (key: string, change: Partial<Market[string]>) => {
        setRows({ ...rows, [key]: { ...rows[key], ...change } });
        setTouched([...new Set([...touched, key])]);
    };

    return (
        <>
            <Head title={t('nav.admin')} />
            <Title
                note={t('admin.note')}
                actions={
                    <ButtonAnchor look="plain" href={packagePrices}>
                        <ExternalLink className="size-5" aria-hidden />
                        {t('admin.packages')}
                    </ButtonAnchor>
                }
            >
                {t('nav.admin')}
            </Title>
            {Object.keys(errors).length > 0 && (
                <Notice tone="stop" className="mb-5">
                    {Object.values(errors)[0]}
                </Notice>
            )}
            <form
                className="grid gap-3"
                onSubmit={(event) => {
                    event.preventDefault();
                    router.put(
                        to('/admin/rates'),
                        { rates: Object.fromEntries(touched.map((key) => [key, { ...rows[key] }])) },
                        { preserveScroll: true, onSuccess: () => setTouched([]) },
                    );
                }}
            >
                {[...new Set(PRICES.map((info) => info.group))].map((group) => (
                    <section key={group} className="mb-4 grid gap-3">
                        <h2 className="flex items-center gap-3 text-lg">
                            <GroupBadge group={group} />
                            {label('rate_group', group)}
                        </h2>
                        {PRICES.filter((info) => info.group === group).map(({ key }) => (
                            <fieldset key={key} className="sheet grid items-end gap-3 p-4 sm:grid-cols-2 lg:grid-cols-[1fr_1fr_2fr_2fr]">
                                <legend className="float-left col-span-full font-semibold">
                                    {priceName(key)} <span className="font-normal text-soft">/ {priceUnit(key)}</span>
                                </legend>
                                <Field label={t('table.rate')} className="clear-both">
                                    {(props) => (
                                        <NumberInput
                                            {...props}
                                            value={rows[key].rate}
                                            onChange={(rate) => set(key, { rate, on: today(), estimated: false, source: null, url: null })}
                                        />
                                    )}
                                </Field>
                                <Field label={t('admin.on')}>
                                    {(props) => (
                                        <input
                                            {...props}
                                            type="date"
                                            required
                                            className="field"
                                            value={rows[key].on}
                                            onChange={(event) => set(key, { on: event.target.value })}
                                        />
                                    )}
                                </Field>
                                <Field label={t('admin.source')}>
                                    {(props) => (
                                        <input
                                            {...props}
                                            className="field"
                                            maxLength={200}
                                            value={rows[key].source ?? ''}
                                            onChange={(event) => set(key, { source: event.target.value || null })}
                                        />
                                    )}
                                </Field>
                                <Field label={t('admin.url')}>
                                    {(props) => (
                                        <input
                                            {...props}
                                            type="url"
                                            className="field"
                                            maxLength={500}
                                            value={rows[key].url ?? ''}
                                            onChange={(event) => set(key, { url: event.target.value || null })}
                                        />
                                    )}
                                </Field>
                                <label className="col-span-full flex min-h-11 items-center gap-3">
                                    <input
                                        type="checkbox"
                                        className="size-5 accent-brand"
                                        checked={rows[key].estimated}
                                        onChange={(event) => set(key, { estimated: event.target.checked })}
                                    />
                                    {t('rates.guess')}
                                </label>
                            </fieldset>
                        ))}
                    </section>
                ))}
                {touched.length > 0 && (
                    <div className="sticky bottom-20 lg:bottom-4">
                        <Button type="submit">{t('admin.publish', { n: touched.length })}</Button>
                    </div>
                )}
            </form>
        </>
    );
}
