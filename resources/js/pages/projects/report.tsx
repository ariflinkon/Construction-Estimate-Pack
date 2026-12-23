import { Head, Link, usePage } from '@inertiajs/react';
import { ArrowLeft, Printer } from 'lucide-react';
import { useMemo } from 'react';
import { Breakdown, Materials } from '@/components/breakdown';
import { Letterhead, QuoteView } from '@/components/quote';
import { Button, ButtonLink, Facts } from '@/components/ui';
import { estimate, makeQuote, UNITS } from '@/lib/estimate';
import { useText } from '@/lib/i18n';
import { to } from '@/lib/path';
import type { Project, Shared } from '@/types';

const TYPES = ['client', 'internal', 'boq', 'materials'] as const;
type Type = (typeof TYPES)[number];

/** Ready for paper. The browser's own print window makes the PDF, so Bangla letters come out right. */
export default function Report({ project }: { project: Project }) {
    const { props, url } = usePage<Shared>();
    const { t, label, amount, rate, money } = useText();
    const asked = new URLSearchParams(url.split('?')[1]).get('type') as Type;
    const type: Type = TYPES.includes(asked) ? asked : 'client';
    const { data } = project;
    const result = useMemo(() => estimate(data), [data]);
    const quote = useMemo(
        () => makeQuote(project, data, props.user?.business ?? { name: props.user?.name ?? '' }, props.access?.own_brand === true),
        [project, data, props.user, props.access],
    );

    return (
        <main className="mx-auto max-w-4xl p-3 sm:p-8 print:p-0">
            <Head title={`${project.name} ${t(`report.${type}`)}`} />
            <div className="no-print mb-4 grid gap-3">
                <div className="flex justify-between gap-2">
                    <ButtonLink look="plain" href={to(`/projects/${project.id}`)}>
                        <ArrowLeft className="size-5" aria-hidden />
                        {t('common.back')}
                    </ButtonLink>
                    <Button onClick={() => window.print()}>
                        <Printer className="size-5" aria-hidden />
                        {t('report.print')}
                    </Button>
                </div>
                <nav className="flex gap-1 overflow-x-auto" aria-label={t('show.share')}>
                    {TYPES.map((key) => (
                        <Link
                            key={key}
                            href={to(`/projects/${project.id}/report?type=${key}`)}
                            replace
                            aria-current={key === type ? 'page' : undefined}
                            className="inline-flex min-h-11 shrink-0 items-center rounded-xl px-3 font-medium hover:bg-sunk aria-[current=page]:bg-signal aria-[current=page]:text-rail"
                        >
                            {t(`report.${key}`)}
                        </Link>
                    ))}
                </nav>
                <p className="text-sm text-soft">{t(`report.${type}_note`)}</p>
            </div>
            <article className="sheet p-4 sm:p-10 print:border-0 print:p-0 print:shadow-none">
                {(type === 'client' || type === 'boq') && <QuoteView quote={quote} blank={type === 'boq'} />}
                {type === 'materials' && (
                    <>
                        <Letterhead quote={quote} title={t('report.materials')} />
                        <Materials result={result} prices={false} />
                        <p className="mt-3 text-sm text-soft">{t('materials.note')}</p>
                    </>
                )}
                {type === 'internal' && (
                    <>
                        <Letterhead quote={quote} title={t('report.internal')} />
                        <div className="mb-8 grid gap-6">
                            <Facts
                                rows={[
                                    [t('total.direct'), money(result.direct)],
                                    [t('total.margin'), money(result.subtotal - result.direct)],
                                    [t('settings.contingency'), money(result.contingency)],
                                    [t('settings.vat'), money(result.vat)],
                                    [t('total.total'), money(result.total)],
                                ]}
                            />
                            <Breakdown result={result} />
                        </div>
                        <div className="overflow-x-auto">
                            <table className="mb-8 w-full min-w-xl text-left text-sm print:min-w-0">
                                <thead>
                                    <tr className="border-b-2 border-line">
                                        {(['work', 'quantity', 'cost', 'rate', 'amount', 'gain'] as const).map((key) => (
                                            <th key={key} className={`px-2 py-1.5 ${key === 'work' ? '' : 'text-right'}`}>
                                                {t(`table.${key}`)}
                                            </th>
                                        ))}
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-line">
                                    {result.rows.map((row) => (
                                        <tr key={row.item.id} className="break-inside-avoid">
                                            <td className="px-2 py-1.5">{row.item.title}</td>
                                            <td className="px-2 py-1.5 text-right whitespace-nowrap">
                                                {amount(row.quantity)}{' '}
                                                {label('unit', row.item.kind === 'lump' ? row.item.unit : UNITS[row.item.kind])}
                                            </td>
                                            <td className="px-2 py-1.5 text-right">{rate(row.cost)}</td>
                                            <td className="px-2 py-1.5 text-right">{rate(row.rate)}</td>
                                            <td className="px-2 py-1.5 text-right">{money(row.amount)}</td>
                                            <td className="px-2 py-1.5 text-right">{money(row.amount - row.cost * row.quantity)}</td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                        <Materials result={result} />
                    </>
                )}
            </article>
        </main>
    );
}
