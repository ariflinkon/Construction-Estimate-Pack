import { Head, Link, router, usePage } from '@inertiajs/react';
import { Calculator, Copy, FileText, Plus, Tags, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { Badge } from '@/components/category';
import { Button, ButtonAnchor, ButtonLink, Dialog, Empty, Notice, Title } from '@/components/ui';
import { useText } from '@/lib/i18n';
import { to } from '@/lib/path';
import type { Shared } from '@/types';

interface Row {
    id: number;
    name: string;
    client: string | null;
    place: string | null;
    total: number | string;
    area: number | string;
    updated_at: string;
}

const STARTS = [
    { href: '/projects/new', key: 'new', icon: Plus, tint: 'steel' },
    { href: '/quick', key: 'quick', icon: Calculator, tint: 'leaf' },
    { href: '/rates', key: 'rates', icon: Tags, tint: 'earth' },
] as const;

export default function Projects({ projects }: { projects: Row[] }) {
    const { t, short, rate, date } = useText();
    const { access, plansPage, errors } = usePage<Shared & { errors: Record<string, string> }>().props;
    const [search, setSearch] = useState('');
    const [gone, setGone] = useState<Row | null>(null);
    const words = search.trim().toLowerCase();
    const found = projects.filter((row) => `${row.name} ${row.client ?? ''} ${row.place ?? ''}`.toLowerCase().includes(words));
    const add = access?.room ? (
        <ButtonLink href={to('/projects/new')}>
            <Plus className="size-5" aria-hidden />
            {t('projects.new')}
        </ButtonLink>
    ) : (
        access?.state !== 'read_only' && <ButtonAnchor href={plansPage}>{t('projects.more_room')}</ButtonAnchor>
    );

    return (
        <>
            <Head title={t('nav.projects')} />
            <Title
                note={
                    access?.max_projects
                        ? t('projects.used', { used: projects.length, all: access.max_projects })
                        : projects.length > 0 && t('projects.count', { n: projects.length })
                }
                actions={projects.length > 0 && !access?.room && add}
            >
                {t('nav.projects')}
            </Title>
            {errors.name && (
                <Notice tone="stop" className="mb-5">
                    {errors.name}
                </Notice>
            )}
            <ul className="mb-6 grid gap-3 sm:grid-cols-3">
                {STARTS.map(({ href, key, icon, tint }) => (
                    <li key={key}>
                        <Link href={to(href)} className="sheet flex h-full items-center gap-3 p-4 transition-colors hover:border-brand">
                            <Badge icon={icon} tint={tint} />
                            <span>
                                <span className="block font-semibold">{t(`start.${key}`)}</span>
                                <span className="block text-sm text-soft">{t(`start.${key}_note`)}</span>
                            </span>
                        </Link>
                    </li>
                ))}
            </ul>
            {projects.length === 0 ? (
                <Empty title={t('projects.empty')} action={add}>
                    {t('projects.empty_note')}
                </Empty>
            ) : (
                <>
                    {projects.length > 6 && (
                        <input
                            type="search"
                            className="field mb-4 max-w-md"
                            aria-label={t('projects.search')}
                            placeholder={t('projects.search')}
                            value={search}
                            onChange={(event) => setSearch(event.target.value)}
                        />
                    )}
                    <ul className="grid gap-4 md:grid-cols-2">
                        {found.map((row) => (
                            <li key={row.id} className="sheet flex flex-col p-5">
                                <Link href={to(`/projects/${row.id}`)} className="min-w-0 rounded">
                                    <h2 className="text-lg wrap-anywhere">{row.name}</h2>
                                    <p className="text-soft wrap-anywhere">
                                        {[row.client, row.place].filter(Boolean).join(' · ') || '\u00a0'}
                                    </p>
                                    <p className="mt-3 font-display text-2xl font-bold">{short(Number(row.total))}</p>
                                    <p className="text-sm text-soft">
                                        {Number(row.area) > 0 &&
                                            `${t('total.per_sft', { rate: rate(Math.round(Number(row.total) / Number(row.area))) })} · `}
                                        {date(row.updated_at)}
                                    </p>
                                </Link>
                                <span className="mt-3 -mb-2 -ml-3 flex flex-wrap">
                                    <ButtonLink look="quiet" className="px-3" href={to(`/projects/${row.id}/report?type=client`)}>
                                        <FileText className="size-4" aria-hidden />
                                        {t('report.client')}
                                    </ButtonLink>
                                    {access?.room && (
                                        <Button
                                            look="quiet"
                                            className="px-3"
                                            onClick={() => router.post(to(`/projects/${row.id}/copy`))}
                                            aria-label={`${t('projects.copy')}: ${row.name}`}
                                        >
                                            <Copy className="size-4" aria-hidden />
                                            {t('projects.copy')}
                                        </Button>
                                    )}
                                    <Button
                                        look="quiet"
                                        className="px-3"
                                        onClick={() => setGone(row)}
                                        aria-label={`${t('common.delete')}: ${row.name}`}
                                    >
                                        <Trash2 className="size-4" aria-hidden />
                                        {t('common.delete')}
                                    </Button>
                                </span>
                            </li>
                        ))}
                    </ul>
                    {found.length === 0 && <p className="text-soft">{t('projects.not_found')}</p>}
                </>
            )}
            <Dialog title={t('projects.delete')} open={gone !== null} onClose={() => setGone(null)}>
                <p className="mb-5">{t('projects.delete_note', { name: gone?.name ?? '' })}</p>
                <span className="flex flex-wrap gap-3">
                    <Button
                        look="danger"
                        onClick={() => {
                            router.delete(to(`/projects/${gone?.id}`));
                            setGone(null);
                        }}
                    >
                        {t('common.delete')}
                    </Button>
                    <Button look="plain" onClick={() => setGone(null)}>
                        {t('common.cancel')}
                    </Button>
                </span>
            </Dialog>
        </>
    );
}
