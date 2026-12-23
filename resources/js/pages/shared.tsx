import { Head } from '@inertiajs/react';
import { Printer } from 'lucide-react';
import { QuoteView } from '@/components/quote';
import { Button } from '@/components/ui';
import { LanguageButton } from '@/layouts/shared';
import type { Quote } from '@/lib/estimate';
import { useText } from '@/lib/i18n';

export default function SharedQuote({ quote }: { quote: Quote }) {
    const { t } = useText();

    return (
        <main className="mx-auto max-w-4xl p-3 sm:p-8 print:p-0">
            <Head title={quote.title} />
            <div className="no-print mb-4 flex justify-between gap-2">
                <LanguageButton />
                <Button onClick={() => window.print()}>
                    <Printer className="size-5" aria-hidden />
                    {t('report.print')}
                </Button>
            </div>
            <article className="sheet p-4 sm:p-10 print:border-0 print:p-0 print:shadow-none">
                <QuoteView quote={quote} />
            </article>
        </main>
    );
}
