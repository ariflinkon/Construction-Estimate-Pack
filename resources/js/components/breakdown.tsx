import { CATEGORY, CategoryBadge } from '@/components/category';
import type { Result } from '@/lib/estimate';
import { useText } from '@/lib/i18n';

/** Where the money goes: one bar for each part of the work, longest means costliest. */
export function Breakdown({ result }: { result: Result }) {
    const { label, short, num } = useText();
    const most = Math.max(1, ...result.sections.map((section) => section.amount));

    return (
        <ul className="grid gap-3">
            {result.sections.map((section) => (
                <li key={section.key} data-tint={CATEGORY[section.key].tint}>
                    <span className="flex items-center justify-between gap-3">
                        <span className="flex min-w-0 items-center gap-2.5">
                            <CategoryBadge section={section.key} small />
                            {label('section', section.key)}
                        </span>
                        <span className="shrink-0 font-medium">
                            {short(section.amount)}{' '}
                            <span className="text-soft">{num(Math.round((100 * section.amount) / Math.max(1, result.subtotal)))}%</span>
                        </span>
                    </span>
                    <span className="mt-1.5 block h-2 rounded-full bg-sunk" aria-hidden>
                        <span className="block h-2 rounded-full bg-tint" style={{ width: `${(100 * section.amount) / most}%` }} />
                    </span>
                </li>
            ))}
        </ul>
    );
}

export function Materials({ result, prices = true }: { result: Result; prices?: boolean }) {
    const { t, priceName, priceUnit, amount, rate, money } = useText();
    const total = result.materials.reduce((sum, part) => sum + part.cost, 0);

    return (
        <div className="sheet overflow-x-auto" tabIndex={0} role="group" aria-label={t('tab.materials')}>
            <table className="w-full text-left">
                <thead>
                    <tr className="border-b border-line bg-sunk">
                        <th className="px-4 py-2 font-semibold">{t('table.material')}</th>
                        <th className="px-4 py-2 text-right font-semibold">{t('table.quantity')}</th>
                        {prices && (
                            <>
                                <th className="px-4 py-2 text-right font-semibold max-sm:hidden print:table-cell">{t('table.rate')}</th>
                                <th className="px-4 py-2 text-right font-semibold">{t('table.amount')}</th>
                            </>
                        )}
                    </tr>
                </thead>
                <tbody className="divide-y divide-line">
                    {result.materials.map((part) => (
                        <tr key={part.key}>
                            <td className="px-4 py-2.5">
                                {priceName(part.key)}
                                {prices && <span className="block text-sm text-soft sm:hidden print:hidden">× {rate(part.rate)}</span>}
                            </td>
                            <td className="px-4 py-2.5 text-right whitespace-nowrap">
                                {amount(Math.ceil(part.amount), 0)} {priceUnit(part.key)}
                            </td>
                            {prices && (
                                <>
                                    <td className="px-4 py-2.5 text-right whitespace-nowrap max-sm:hidden print:table-cell">
                                        {rate(part.rate)}
                                    </td>
                                    <td className="px-4 py-2.5 text-right whitespace-nowrap">{money(part.cost)}</td>
                                </>
                            )}
                        </tr>
                    ))}
                </tbody>
                {prices && (
                    <tfoot className="border-t border-line font-semibold">
                        <tr>
                            <td className="px-4 py-2.5" colSpan={2}>
                                {t('table.total')}
                            </td>
                            <td className="max-sm:hidden print:table-cell" />
                            <td className="px-4 py-2.5 text-right whitespace-nowrap">{money(total)}</td>
                        </tr>
                    </tfoot>
                )}
            </table>
        </div>
    );
}
