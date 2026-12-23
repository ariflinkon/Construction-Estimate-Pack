import { Head, router, usePage } from '@inertiajs/react';
import { useState } from 'react';
import { RateList } from '@/components/rate-list';
import { Button, Title } from '@/components/ui';
import type { Prices } from '@/lib/estimate';
import { useText } from '@/lib/i18n';
import { to } from '@/lib/path';
import { type Market, startPrices } from '@/lib/templates';
import type { Shared } from '@/types';

export default function Rates({ market, own }: { market: Market; own: Prices | null }) {
    const { t } = useText();
    const { access } = usePage<Shared>().props;
    const [rates, setRates] = useState<Prices>(() => startPrices(market, own));
    const [busy, setBusy] = useState(false);

    return (
        <>
            <Head title={t('nav.rates')} />
            <Title note={t('rates.note')}>{t('nav.rates')}</Title>
            <form
                onSubmit={(event) => {
                    event.preventDefault();
                    router.put(
                        to('/rates'),
                        { rates: JSON.parse(JSON.stringify(rates)) },
                        { onStart: () => setBusy(true), onFinish: () => setBusy(false) },
                    );
                }}
            >
                <fieldset disabled={access?.state === 'read_only'} className="min-w-0">
                    <RateList rates={rates} market={market} onChange={setRates} />
                    <Button type="submit" disabled={busy}>
                        {t('common.save')}
                    </Button>
                </fieldset>
            </form>
        </>
    );
}
