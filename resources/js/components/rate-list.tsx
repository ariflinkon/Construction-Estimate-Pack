import { HardHat, Package } from 'lucide-react';
import { Badge } from '@/components/category';
import { NumberInput } from '@/components/inputs';
import { Tag } from '@/components/ui';
import { age, OLD_DAYS, PRICES, type Prices } from '@/lib/estimate';
import { useText } from '@/lib/i18n';
import type { Market } from '@/lib/templates';

export const today = (): string => new Date(Date.now() + 6 * 3_600_000).toISOString().slice(0, 10);

export const GroupBadge = ({ group }: { group: string }) =>
    group === 'labour' ? <Badge icon={HardHat} tint="earth" /> : <Badge icon={Package} tint="steel" />;

/** Every price with its source, its age and how far it is from the market. */
export function RateList({ rates, market, onChange }: { rates: Prices; market: Market; onChange: (rates: Prices) => void }) {
    const { t, label, locale, rate: show, date, num } = useText();

    return (
        <>
            {[...new Set(PRICES.map((info) => info.group))].map((group) => (
                <section key={group} className="mb-6">
                    <h3 className="mb-2 flex items-center gap-3 text-lg">
                        <GroupBadge group={group} />
                        {label('rate_group', group)}
                    </h3>
                    <ul className="sheet divide-y divide-line">
                        {PRICES.filter((info) => info.group === group).map((info) => {
                            const price = rates[info.key];
                            const now = market[info.key];
                            if (!price) {
                                return null;
                            }
                            const name = locale === 'en' ? info.name_en : info.name_bn;
                            const guess = price.from === 'market' && now?.estimated;
                            const old = age(price.on) > OLD_DAYS;

                            return (
                                <li key={info.key} className="grid items-center gap-x-4 gap-y-2 px-4 py-3 sm:grid-cols-[1fr_12rem]">
                                    <span className="min-w-0">
                                        <span className="font-medium">{name}</span>{' '}
                                        {guess ? (
                                            <Tag tone="gap">{t('rates.guess')}</Tag>
                                        ) : (
                                            old && <Tag tone="gap">{t('rates.old', { n: age(price.on) })}</Tag>
                                        )}
                                        <span className="mt-0.5 block text-sm text-soft">
                                            {price.from === 'own'
                                                ? t('rates.own', { date: date(price.on) })
                                                : (now?.source ?? t('rates.start', { date: date(price.on) }))}
                                            {now && now.rate !== price.rate && (
                                                <>
                                                    {' · '}
                                                    {t('rates.market')} {show(now.rate)}{' '}
                                                    <button
                                                        type="button"
                                                        className="link min-h-6 px-1"
                                                        onClick={() =>
                                                            onChange({
                                                                ...rates,
                                                                [info.key]: { rate: now.rate, on: now.on, from: 'market' },
                                                            })
                                                        }
                                                    >
                                                        {t('rates.use')}
                                                    </button>
                                                </>
                                            )}
                                        </span>
                                    </span>
                                    <span className="flex items-center gap-2">
                                        <NumberInput
                                            aria-label={`${name}, ${num('৳')}`}
                                            className="text-right"
                                            value={price.rate}
                                            onChange={(rate) => onChange({ ...rates, [info.key]: { rate, on: today(), from: 'own' } })}
                                        />
                                        <span className="w-16 shrink-0 text-sm text-soft">
                                            / {locale === 'en' ? info.unit_en : info.unit_bn}
                                        </span>
                                    </span>
                                </li>
                            );
                        })}
                    </ul>
                </section>
            ))}
        </>
    );
}
