import { ChevronDown, Copy, LayoutList, Plus, Trash2 } from 'lucide-react';
import { type ReactNode, useState } from 'react';
import { Badge, CATEGORY, CategoryBadge, type Tint } from '@/components/category';
import { Field, NumberInput } from '@/components/inputs';
import { Button, Dialog, Empty, Tag } from '@/components/ui';
import {
    type Dim,
    DIMS,
    type EstimateData,
    type Item,
    type Kind,
    type Line,
    lineQuantity,
    MIXES,
    newId,
    type Result,
    type Row,
    SECTIONS,
    type SectionKey,
    unfinished,
    UNITS,
} from '@/lib/estimate';
import { type Key, useText } from '@/lib/i18n';

/** What people can add, with the section each usually belongs to. */
const CHOICES: { key: string; kind: Kind; section: SectionKey; more?: Partial<Item> }[] = [
    { key: 'earth', kind: 'earth', section: 'foundation' },
    { key: 'fill', kind: 'fill', section: 'foundation' },
    { key: 'concrete', kind: 'concrete', section: 'structure', more: { mix: '1:1.5:3', aggregate: 'stone' } },
    { key: 'rod', kind: 'rod', section: 'structure' },
    { key: 'rod_share', kind: 'rod_share', section: 'structure' },
    { key: 'shutter', kind: 'shutter', section: 'structure' },
    { key: 'brick10', kind: 'brick10', section: 'masonry', more: { sand: 5 } },
    { key: 'brick5', kind: 'brick5', section: 'masonry', more: { sand: 5 } },
    { key: 'plaster', kind: 'plaster', section: 'finish', more: { sand: 5, thick: 0.5 } },
    { key: 'tile', kind: 'tile', section: 'finish' },
    { key: 'paint', kind: 'paint', section: 'finish' },
    { key: 'lump', kind: 'lump', section: 'other', more: { own: 0 } },
];

const emptyLine = (): Line => ({ id: newId(), label: '', n: 1, l: 0, w: 0, h: 0 });

/** The heading of a measurement box. Rods read two of the boxes in their own way. */
export const dimKey = (kind: Kind, dim: Dim): Key => (kind === 'rod' || kind === 'rod_share' ? `dim.${kind}_${dim}` : `dim.${dim}`) as Key;
const isLength = (kind: Kind, dim: Dim): boolean => !(kind === 'rod' && dim === 'w') && kind !== 'rod_share';

export function Work({
    data,
    result,
    onItems,
    writable,
}: {
    data: EstimateData;
    result: Result;
    onItems: (items: Item[]) => void;
    writable: boolean;
}) {
    const { t, label, money } = useText();
    /** The category work is being added to, or "any". */
    const [adding, setAdding] = useState<SectionKey | 'any' | null>(null);
    const [shown, setShown] = useState<SectionKey | 'all'>('all');
    const [open, setOpen] = useState<string | null>(null);
    const change = (item: Item) => onItems(data.items.map((old) => (old.id === item.id ? item : old)));
    const rowsOf = (section: SectionKey) => result.rows.filter((row) => row.item.section === section);
    const amountOf = (section: SectionKey) => result.sections.find((entry) => entry.key === section)?.amount ?? 0;

    function add(choice: (typeof CHOICES)[number]) {
        const section = choice.kind === 'lump' && adding && adding !== 'any' ? adding : choice.section;
        const item: Item = {
            id: newId(),
            section,
            kind: choice.kind,
            title: choice.key === 'lump' ? '' : t(`kind.${choice.key}` as Key),
            lines: [emptyLine()],
            ...choice.more,
        };
        onItems([...data.items, item]);
        setAdding(null);
        setShown((now) => (now === 'all' ? now : section));
        setOpen(item.id);
    }

    const addButton = writable && (
        <Button onClick={() => setAdding('any')}>
            <Plus className="size-5" aria-hidden />
            {t('work.add')}
        </Button>
    );
    const own = CHOICES[CHOICES.length - 1];
    const choices = SECTIONS.filter((section) => adding === 'any' || adding === section).map((section) => ({
        section,
        list: CHOICES.filter((choice) => choice.section === section || (adding === section && choice === own)),
    }));

    if (data.items.length === 0 && adding === null) {
        return (
            <Empty title={t('work.empty')} action={addButton}>
                {t('work.empty_note')}
            </Empty>
        );
    }

    return (
        <div className="grid items-start gap-5 lg:grid-cols-[17.5rem_minmax(0,1fr)]">
            <div className="grid min-w-0 gap-3 lg:sticky lg:top-4">
                <h2 className="text-lg max-lg:sr-only">{t('work.categories')}</h2>
                <div role="group" aria-label={t('work.categories')} className="flex gap-2 overflow-x-auto pb-1 lg:grid lg:gap-1.5 lg:pb-0">
                    <CategoryButton
                        name={t('work.all')}
                        note={t('work.count', { n: data.items.length })}
                        amount={money(result.subtotal)}
                        badge={<Badge icon={LayoutList} tint="slate" small />}
                        tint="slate"
                        on={shown === 'all'}
                        onClick={() => setShown('all')}
                    />
                    {SECTIONS.map((section) => (
                        <CategoryButton
                            key={section}
                            name={label('section', section)}
                            note={t('work.count', { n: rowsOf(section).length })}
                            amount={money(amountOf(section))}
                            badge={<CategoryBadge section={section} small />}
                            tint={CATEGORY[section].tint}
                            on={shown === section}
                            onClick={() => setShown(section)}
                        />
                    ))}
                </div>
                <span className="grid max-lg:hidden">{addButton}</span>
            </div>
            <div className="min-w-0">
                {SECTIONS.filter((section) => (shown === 'all' ? rowsOf(section).length > 0 : shown === section)).map((section) => {
                    const name = label('section', section);

                    return (
                        <section key={section} data-tint={CATEGORY[section].tint} className="sheet mb-5 overflow-hidden">
                            <header className="flex flex-wrap items-center gap-x-3 gap-y-2 border-b border-line bg-tint-wash px-4 py-3">
                                <span aria-hidden className="grid size-10 shrink-0 place-items-center rounded-xl bg-tint text-sheet">
                                    <Picture section={section} />
                                </span>
                                <span className="min-w-0 flex-1">
                                    <h2 className="text-lg">{name}</h2>
                                    <span className="block text-sm text-soft">{t('work.count', { n: rowsOf(section).length })}</span>
                                </span>
                                <span className="font-display text-lg font-bold whitespace-nowrap">{money(amountOf(section))}</span>
                                {writable && (
                                    <button
                                        type="button"
                                        onClick={() => setAdding(section)}
                                        aria-label={t('work.add_to', { name })}
                                        title={t('work.add_to', { name })}
                                        className="grid size-11 place-items-center rounded-xl border border-tint text-tint hover:bg-sheet"
                                    >
                                        <Plus className="size-5" aria-hidden />
                                    </button>
                                )}
                            </header>
                            <div className="divide-y divide-line">
                                {rowsOf(section).length === 0 && <p className="px-4 py-6 text-center text-soft">{t('work.none_here')}</p>}
                                {rowsOf(section).map((row) => (
                                    <WorkRow
                                        key={row.item.id}
                                        row={row}
                                        writable={writable}
                                        open={open === row.item.id}
                                        onOpen={(now) => setOpen(now ? row.item.id : null)}
                                        onChange={change}
                                        onRemove={() => onItems(data.items.filter((item) => item.id !== row.item.id))}
                                        onCopy={() => {
                                            const copy = structuredClone(row.item);
                                            copy.id = newId();
                                            copy.lines.forEach((line) => (line.id = newId()));
                                            const at = data.items.indexOf(row.item) + 1;
                                            onItems([...data.items.slice(0, at), copy, ...data.items.slice(at)]);
                                            setOpen(copy.id);
                                        }}
                                    />
                                ))}
                            </div>
                        </section>
                    );
                })}
                <span className="grid lg:hidden">{addButton}</span>
            </div>
            <Dialog title={t('work.choose')} open={adding !== null} onClose={() => setAdding(null)}>
                <div className="grid gap-5">
                    {choices
                        .filter(({ list }) => list.length > 0)
                        .map(({ section, list }) => (
                            <section key={section}>
                                <h3 className="mb-2 flex items-center gap-2.5 text-base">
                                    <CategoryBadge section={section} small />
                                    {label('section', section)}
                                </h3>
                                <div className="grid gap-2 sm:grid-cols-2">
                                    {list.map((choice) => (
                                        <button
                                            key={choice.key}
                                            type="button"
                                            onClick={() => add(choice)}
                                            className="min-h-14 rounded-xl border border-line px-4 py-2 text-left hover:border-brand hover:bg-sunk"
                                        >
                                            <span className="block font-semibold">{t(`kind.${choice.key}` as Key)}</span>
                                            <span className="block text-sm text-soft">{t(`kind.${choice.key}_note` as Key)}</span>
                                        </button>
                                    ))}
                                </div>
                            </section>
                        ))}
                </div>
            </Dialog>
        </div>
    );
}

function Picture({ section }: { section: SectionKey }) {
    const Icon = CATEGORY[section].icon;

    return <Icon className="size-5.5" />;
}

function CategoryButton({
    name,
    note,
    amount,
    badge,
    tint,
    on,
    onClick,
}: {
    name: string;
    note: string;
    amount: string;
    badge: ReactNode;
    tint: Tint;
    on: boolean;
    onClick: () => void;
}) {
    return (
        <button
            type="button"
            data-tint={tint}
            aria-pressed={on}
            onClick={onClick}
            className="flex shrink-0 items-center gap-2.5 rounded-xl border border-line bg-sheet px-3 py-2 text-left leading-snug transition-colors hover:border-tint aria-pressed:border-tint aria-pressed:bg-tint-wash aria-pressed:ring-1 aria-pressed:ring-tint"
        >
            {badge}
            <span className="min-w-0 flex-1">
                <span className="block font-medium">{name}</span>
                <span className="flex justify-between gap-3 text-sm whitespace-nowrap text-soft">
                    <span className="max-lg:hidden">{note}</span>
                    <span>{amount}</span>
                </span>
            </span>
        </button>
    );
}

function WorkRow({
    row,
    writable,
    open,
    onOpen,
    onChange,
    onRemove,
    onCopy,
}: {
    row: Row;
    writable: boolean;
    open: boolean;
    onOpen: (open: boolean) => void;
    onChange: (item: Item) => void;
    onRemove: () => void;
    onCopy: () => void;
}) {
    const { t, label, amount, rate, money } = useText();
    const { item } = row;
    const missing = unfinished(item).length;
    const unit = item.kind === 'lump' ? label('unit', item.unit) : label('unit', UNITS[item.kind]);

    return (
        <div>
            <button
                type="button"
                aria-expanded={open}
                onClick={() => onOpen(!open)}
                className="grid w-full grid-cols-[1fr_auto] items-center gap-x-3 px-4 py-3 text-left hover:bg-sunk/60"
            >
                <span className="min-w-0">
                    <span className="font-medium wrap-anywhere">{item.title || t('work.untitled')}</span>{' '}
                    {missing > 0 && <Tag tone="gap">{t('work.missing')}</Tag>}
                    <span className="block text-sm text-soft">
                        {amount(row.quantity)} {unit} × {rate(row.rate)}
                    </span>
                </span>
                <span className="flex items-center gap-2 font-semibold whitespace-nowrap">
                    {money(row.amount)}
                    <ChevronDown className={`size-5 text-soft transition-transform ${open ? 'rotate-180' : ''}`} aria-hidden />
                </span>
            </button>
            {open && (
                <fieldset disabled={!writable} className="grid gap-5 border-t border-line bg-paper/60 px-4 py-4">
                    <legend className="sr-only">{item.title}</legend>
                    <ItemOptions item={item} onChange={onChange} />
                    <Lines item={item} onChange={onChange} />
                    {item.kind !== 'lump' && <UnitCost row={row} onChange={onChange} />}
                    {writable && (
                        <span className="-mx-3 -my-2 flex flex-wrap">
                            <Button look="quiet" className="px-3" onClick={onCopy}>
                                <Copy className="size-4" aria-hidden />
                                {t('projects.copy')}
                            </Button>
                            <Button look="quiet" className="px-3 text-stop" onClick={onRemove}>
                                <Trash2 className="size-4" aria-hidden />
                                {t('work.remove')}
                            </Button>
                        </span>
                    )}
                </fieldset>
            )}
        </div>
    );
}

function ItemOptions({ item, onChange }: { item: Item; onChange: (item: Item) => void }) {
    const { t, label } = useText();
    const set = (change: Partial<Item>) => onChange({ ...item, ...change });

    return (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <Field label={t('item.title')} className="sm:col-span-2">
                {(props) => (
                    <input
                        {...props}
                        className="field"
                        maxLength={300}
                        value={item.title}
                        onChange={(event) => set({ title: event.target.value })}
                    />
                )}
            </Field>
            <Field label={t('item.section')}>
                {(props) => (
                    <select
                        {...props}
                        className="field"
                        value={item.section}
                        onChange={(event) => set({ section: event.target.value as SectionKey })}
                    >
                        {SECTIONS.map((section) => (
                            <option key={section} value={section}>
                                {label('section', section)}
                            </option>
                        ))}
                    </select>
                )}
            </Field>
            {item.kind === 'concrete' && (
                <>
                    <Field label={t('item.mix')}>
                        {(props) => (
                            <select
                                {...props}
                                className="field"
                                value={item.mix ?? '1:2:4'}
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
                                value={item.aggregate ?? 'khoa'}
                                onChange={(event) => set({ aggregate: event.target.value as 'khoa' | 'stone' })}
                            >
                                <option value="stone">{t('aggregate.stone')}</option>
                                <option value="khoa">{t('aggregate.khoa')}</option>
                            </select>
                        )}
                    </Field>
                </>
            )}
            {['brick10', 'brick5', 'plaster'].includes(item.kind) && (
                <Field label={t('item.sand')}>
                    {(props) => (
                        <select
                            {...props}
                            className="field"
                            value={item.sand ?? 5}
                            onChange={(event) => set({ sand: Number(event.target.value) })}
                        >
                            {[3, 4, 5, 6].map((sand) => (
                                <option key={sand} value={sand}>
                                    {t('item.sand_ratio', { n: sand })}
                                </option>
                            ))}
                        </select>
                    )}
                </Field>
            )}
            {item.kind === 'plaster' && (
                <Field label={t('item.thick')}>
                    {(props) => <NumberInput {...props} value={item.thick ?? 0.5} onChange={(thick) => set({ thick })} />}
                </Field>
            )}
            {item.kind === 'lump' && (
                <>
                    <Field label={t('item.unit')} hint={t('item.unit_hint')}>
                        {(props) => (
                            <input
                                {...props}
                                className="field"
                                maxLength={30}
                                value={label('unit', item.unit)}
                                onChange={(event) => set({ unit: event.target.value })}
                            />
                        )}
                    </Field>
                    <Field label={t('item.cost')}>
                        {(props) => <NumberInput {...props} value={item.own ?? 0} onChange={(own) => set({ own })} />}
                    </Field>
                </>
            )}
        </div>
    );
}

function Lines({ item, onChange }: { item: Item; onChange: (item: Item) => void }) {
    const { t, label, amount } = useText();
    const dims = DIMS[item.kind];
    const set = (id: string, change: Partial<Line>) =>
        onChange({ ...item, lines: item.lines.map((line) => (line.id === id ? { ...line, ...change } : line)) });
    const canSubtract = !['rod', 'rod_share', 'lump'].includes(item.kind);
    const unit = item.kind === 'lump' ? label('unit', item.unit) : label('unit', UNITS[item.kind]);

    return (
        <div>
            <h3 className="mb-2 text-base">{t('lines.title')}</h3>
            <ul className="grid gap-3">
                {item.lines.map((line, index) => {
                    const name = line.label || t('lines.number', { n: index + 1 });

                    return (
                        <li
                            key={line.id}
                            className="sheet grid grid-cols-6 items-end gap-2 p-3 shadow-none lg:grid-cols-[2fr_repeat(4,1fr)_auto]"
                        >
                            <label className="col-span-6 min-w-0 text-sm lg:col-span-1">
                                <span className="mb-0.5 block text-soft">{t('lines.label')}</span>
                                <input
                                    className="field"
                                    maxLength={120}
                                    value={line.label}
                                    placeholder={t('lines.example')}
                                    onChange={(event) => set(line.id, { label: event.target.value })}
                                />
                            </label>
                            <label
                                className={`min-w-0 text-sm lg:col-span-1 ${dims.length === 3 ? 'col-span-3' : dims.length === 0 ? 'col-span-6' : 'col-span-2'}`}
                            >
                                <span className="mb-0.5 block text-soft">{t(item.kind === 'lump' ? 'dim.quantity' : 'dim.n')}</span>
                                <NumberInput value={line.n} onChange={(n) => set(line.id, { n })} />
                            </label>
                            {dims.map((dim) => (
                                <label
                                    key={dim}
                                    className={`min-w-0 text-sm lg:col-span-1 ${dims.length === 3 ? 'col-span-3' : 'col-span-2'}`}
                                >
                                    <span className="mb-0.5 block text-soft">{t(dimKey(item.kind, dim))}</span>
                                    <NumberInput
                                        length={isLength(item.kind, dim)}
                                        value={line[dim]}
                                        onChange={(value) => set(line.id, { [dim]: value })}
                                    />
                                </label>
                            ))}
                            <span className="col-span-6 flex items-center justify-between gap-2 lg:col-span-1 lg:col-start-6">
                                <span className={`px-1 whitespace-nowrap ${line.minus ? 'text-stop' : ''}`}>
                                    {amount(lineQuantity(item.kind, line))} {unit}
                                </span>
                                <span className="flex">
                                    {canSubtract && (
                                        <button
                                            type="button"
                                            aria-pressed={line.minus === true}
                                            onClick={() => set(line.id, { minus: !line.minus })}
                                            className="min-h-11 rounded-lg px-2 text-sm font-medium text-brand hover:bg-sunk aria-pressed:bg-stop-wash aria-pressed:text-stop"
                                        >
                                            {t('lines.minus')}
                                        </button>
                                    )}
                                    <button
                                        type="button"
                                        aria-label={t('lines.remove', { name })}
                                        onClick={() => onChange({ ...item, lines: item.lines.filter((other) => other.id !== line.id) })}
                                        className="grid size-11 place-items-center rounded-lg text-soft hover:bg-sunk"
                                    >
                                        <Trash2 className="size-4" aria-hidden />
                                    </button>
                                </span>
                            </span>
                        </li>
                    );
                })}
            </ul>
            <Button look="plain" className="mt-3" onClick={() => onChange({ ...item, lines: [...item.lines, emptyLine()] })}>
                <Plus className="size-4" aria-hidden />
                {t('lines.add')}
            </Button>
            {dims.length > 0 && (
                <p className="mt-2 text-sm text-soft">{t(item.kind === 'rod_share' ? 'lines.rod_share_hint' : 'lines.hint')}</p>
            )}
        </div>
    );
}

function UnitCost({ row, onChange }: { row: Row; onChange: (item: Item) => void }) {
    const { t, label, amount, rate, priceName, priceUnit } = useText();
    const { item } = row;
    const own = typeof item.own === 'number';
    const unit = label('unit', UNITS[item.kind]);

    return (
        <div>
            <h3 className="mb-2 text-base">{t('cost.title', { unit })}</h3>
            <ul className={`sheet divide-y divide-line shadow-none ${own ? 'opacity-60' : ''}`}>
                {row.parts.map((part) => (
                    <li key={part.key} className="flex justify-between gap-3 px-3 py-2 text-sm">
                        <span>
                            {priceName(part.key)}{' '}
                            <span className="text-soft">
                                {amount(part.amount, 3)} {priceUnit(part.key)} × {rate(part.rate)}
                            </span>
                        </span>
                        <span className="whitespace-nowrap">{rate(part.cost)}</span>
                    </li>
                ))}
                <li className="flex justify-between gap-3 px-3 py-2 font-semibold">
                    <span>{t('cost.yours')}</span>
                    <span>{rate(row.parts.reduce((sum, part) => sum + part.cost, 0))}</span>
                </li>
            </ul>
            <Field label={t('cost.own')} hint={t('cost.own_hint')} className="mt-4 max-w-xs">
                {(props) => (
                    <NumberInput
                        {...props}
                        value={item.own ?? null}
                        onChange={(value) => onChange({ ...item, own: value })}
                        onClear={() => onChange({ ...item, own: null })}
                    />
                )}
            </Field>
        </div>
    );
}
