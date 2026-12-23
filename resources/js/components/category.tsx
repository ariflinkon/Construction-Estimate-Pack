import { BrickWall, Building2, DoorOpen, type LucideIcon, Package, PaintRoller, PlugZap, Shovel } from 'lucide-react';
import type { Result, SectionKey } from '@/lib/estimate';
import { useText } from '@/lib/i18n';

export type Tint = 'earth' | 'steel' | 'brick' | 'violet' | 'leaf' | 'rose' | 'slate';

/** The colour and picture of each category of work. They are the same wherever the category is named. */
export const CATEGORY: Record<SectionKey, { tint: Tint; icon: LucideIcon }> = {
    foundation: { tint: 'earth', icon: Shovel },
    structure: { tint: 'steel', icon: Building2 },
    masonry: { tint: 'brick', icon: BrickWall },
    finish: { tint: 'violet', icon: PaintRoller },
    openings: { tint: 'leaf', icon: DoorOpen },
    services: { tint: 'rose', icon: PlugZap },
    other: { tint: 'slate', icon: Package },
};

export function Badge({ icon: Icon, tint, small = false }: { icon: LucideIcon; tint: Tint; small?: boolean }) {
    return (
        <span
            data-tint={tint}
            aria-hidden
            className={`grid shrink-0 place-items-center bg-tint-wash text-tint ${small ? 'size-8 rounded-lg' : 'size-10 rounded-xl'}`}
        >
            <Icon className={small ? 'size-4.5' : 'size-5.5'} />
        </span>
    );
}

export const CategoryBadge = ({ section, small }: { section: SectionKey; small?: boolean }) => (
    <Badge {...CATEGORY[section]} small={small} />
);

/** The whole cost as one bar, each category as wide as its share. The same figures stand in words beside it. */
export function CostBar({ result }: { result: Result }) {
    const { label, num } = useText();
    const all = Math.max(1, result.subtotal);

    return (
        <span className="flex h-3 gap-0.5 overflow-hidden rounded-full" aria-hidden>
            {result.sections.map((section) => (
                <span
                    key={section.key}
                    data-tint={CATEGORY[section.key].tint}
                    title={`${label('section', section.key)}: ${num(Math.round((100 * section.amount) / all))}%`}
                    className="bg-tint"
                    style={{ width: `${(100 * section.amount) / all}%` }}
                />
            ))}
        </span>
    );
}
