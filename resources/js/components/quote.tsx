import { usePage } from '@inertiajs/react';
import type { Quote } from '@/lib/estimate';
import { useText } from '@/lib/i18n';
import type { Shared } from '@/types';

/** The top of every printed page set: who made it, for whom and when. */
export function Letterhead({
    quote,
    title,
}: {
    quote: Pick<Quote, 'company' | 'title' | 'client' | 'place' | 'date' | 'valid'>;
    title: string;
}) {
    const { t, date } = useText();
    const { company } = quote;

    return (
        <header className="mb-6">
            <div className="flex flex-wrap items-start justify-between gap-4 border-b-2 border-brand pb-4">
                <div className="flex min-w-0 items-center gap-4">
                    {company.logo && <img src={company.logo} alt="" className="max-h-16 max-w-40 object-contain" />}
                    <div>
                        <p className="font-display text-xl font-bold">{company.name}</p>
                        <p className="text-sm text-soft">{[company.address, company.phone, company.email].filter(Boolean).join(' · ')}</p>
                    </div>
                </div>
                <div className="text-right text-sm">
                    <p className="font-display text-lg font-semibold">{title}</p>
                    <p>{date(quote.date)}</p>
                </div>
            </div>
            <h1 className="mt-4 text-2xl font-bold">{quote.title}</h1>
            <p className="text-soft">
                {[quote.client && t('report.for', { name: quote.client }), quote.place].filter(Boolean).join(' · ')}
            </p>
        </header>
    );
}

/** What the client sees. `blank` leaves the prices empty, for others to fill in. */
export function QuoteView({ quote, blank = false }: { quote: Quote; blank?: boolean }) {
    const { t, label, amount, rate, money, date } = useText();
    const { brand } = usePage<Shared>().props;
    let number = 0;
    const cell = 'px-2 py-1.5 align-top sm:px-3';
    // On a phone these stand under the name of the work, so the amount stays in sight.
    const wide = `${cell} hidden sm:table-cell print:table-cell`;

    return (
        <>
            <Letterhead quote={quote} title={t(blank ? 'report.boq' : 'report.client')} />
            {!blank && (
                <div className="mb-6 flex flex-wrap items-end justify-between gap-4 rounded-xl bg-note-wash p-4">
                    <div>
                        <p className="text-sm text-soft">{t('total.total')}</p>
                        <p className="font-display text-3xl font-bold">{money(quote.total)}</p>
                    </div>
                    <p className="text-sm">
                        {quote.area > 0 && t('total.per_sft', { rate: rate(Math.round(quote.total / quote.area)) })}
                        {quote.valid > 0 && <span className="block text-soft">{t('report.valid', { n: quote.valid })}</span>}
                    </p>
                </div>
            )}
            <div className="overflow-x-auto" tabIndex={0} role="group" aria-label={t('report.boq')}>
                <table className="w-full text-left text-[0.95rem]">
                    <thead>
                        <tr className="border-b-2 border-line text-sm">
                            <th className={cell}>{t('table.no')}</th>
                            <th className={cell}>{t('table.work')}</th>
                            <th className={`${wide} text-right`}>{t('table.quantity')}</th>
                            <th className={wide}>{t('table.unit')}</th>
                            <th className={`${wide} text-right`}>{t('table.rate')}</th>
                            <th className={`${cell} text-right`}>{t('table.amount')}</th>
                        </tr>
                    </thead>
                    {quote.sections.map((section) => (
                        <tbody key={section.key} className="break-inside-avoid-page">
                            <tr className="bg-sunk font-semibold">
                                <td className={cell} colSpan={2}>
                                    {label('section', section.key)}
                                </td>
                                <td className={wide} colSpan={3} />
                                <td className={`${cell} text-right whitespace-nowrap`}>{!blank && money(section.amount)}</td>
                            </tr>
                            {section.rows.map((row, index) => (
                                <tr key={index} className="border-b border-line break-inside-avoid">
                                    <td className={cell}>{amount(++number, 0)}</td>
                                    <td className={`${cell} wrap-anywhere`}>
                                        {row.title}
                                        <span className="block text-sm text-soft sm:hidden print:hidden">
                                            {amount(row.quantity)} {label('unit', row.unit)}
                                            {!blank && ` × ${rate(row.rate)}`}
                                        </span>
                                    </td>
                                    <td className={`${wide} text-right whitespace-nowrap`}>{amount(row.quantity)}</td>
                                    <td className={wide}>{label('unit', row.unit)}</td>
                                    <td className={`${wide} text-right whitespace-nowrap`}>{!blank && amount(row.rate)}</td>
                                    <td className={`${cell} text-right whitespace-nowrap`}>{!blank && money(row.amount)}</td>
                                </tr>
                            ))}
                        </tbody>
                    ))}
                    {!blank && (
                        <tbody className="break-inside-avoid">
                            {[
                                [t('total.subtotal'), quote.subtotal],
                                [t('settings.contingency_short'), quote.contingency],
                                [t('report.vat', { n: amount(quote.vatRate) }), quote.vat],
                            ]
                                .filter(([, value], index) => index === 0 || Number(value) > 0)
                                .map(([name, value]) => (
                                    <tr key={name}>
                                        <td className={`${cell} text-right`} colSpan={2}>
                                            {name}
                                        </td>
                                        <td className={wide} colSpan={3} />
                                        <td className={`${cell} text-right whitespace-nowrap`}>{money(Number(value))}</td>
                                    </tr>
                                ))}
                            <tr className="border-t-2 border-brand text-lg font-bold">
                                <td className={`${cell} text-right`} colSpan={2}>
                                    {t('total.total')}
                                </td>
                                <td className={wide} colSpan={3} />
                                <td className={`${cell} text-right whitespace-nowrap`}>{money(quote.total)}</td>
                            </tr>
                        </tbody>
                    )}
                </table>
            </div>
            {!blank && quote.stages.length > 0 && (
                <section className="mt-8 break-inside-avoid">
                    <h2 className="mb-2 text-lg">{t('tab.payments')}</h2>
                    <table className="w-full text-left text-[0.95rem]">
                        <tbody>
                            {quote.stages.map((stage, index) => (
                                <tr key={index} className="border-b border-line">
                                    <td className={cell}>{stage.title}</td>
                                    <td className={cell}>{stage.date && date(stage.date)}</td>
                                    <td className={`${cell} text-right`}>{amount(stage.percent)}%</td>
                                    <td className={`${cell} text-right whitespace-nowrap`}>{money(stage.amount)}</td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </section>
            )}
            {[quote.note, quote.terms].filter(Boolean).map((text, index) => (
                <section key={index} className="mt-6 break-inside-avoid">
                    <h2 className="mb-1 text-lg">{t(text === quote.note && index === 0 ? 'project.note' : 'business.terms')}</h2>
                    <p className="whitespace-pre-line">{text}</p>
                </section>
            ))}
            <div className="mt-16 hidden justify-between gap-8 break-inside-avoid print:flex">
                <p className="w-56 border-t border-ink pt-1 text-center text-sm">{t('report.sign_client')}</p>
                <p className="w-56 border-t border-ink pt-1 text-center text-sm">{quote.company.name}</p>
            </div>
            {quote.mark && <p className="mt-8 text-center text-sm text-soft">{t('report.mark', { name: brand.name })}</p>}
        </>
    );
}
