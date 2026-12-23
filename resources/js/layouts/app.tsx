import { Link, router, usePage } from '@inertiajs/react';
import { Calculator, Crown, ExternalLink, FolderOpen, LogOut, Settings, Tags, UploadCloud } from 'lucide-react';
import { type PropsWithChildren, useState } from 'react';
import { Dialog, Notice } from '@/components/ui';
import { Brand, Flash, LanguageButton, ThemeButton } from '@/layouts/shared';
import { type Key, useText } from '@/lib/i18n';
import { to } from '@/lib/path';
import type { Shared } from '@/types';

type Item = { href: string; label: Key; icon: typeof Calculator };

const items: Item[] = [
    { href: '/projects', label: 'nav.projects', icon: FolderOpen },
    { href: '/quick', label: 'nav.quick', icon: Calculator },
    { href: '/rates', label: 'nav.rates', icon: Tags },
    { href: '/settings', label: 'nav.settings', icon: Settings },
];
const adminItem: Item = { href: '/admin/rates', label: 'nav.admin', icon: UploadCloud };

/** The customer's own panel. It has no part of the website's menu or footer. */
export default function AppLayout({ children }: PropsWithChildren) {
    const { props, url } = usePage<Shared>();
    const { t, days } = useText();
    const [open, setOpen] = useState(false);
    const { user, access, site, plansPage } = props;
    const active = (href: string): boolean => url.startsWith(to(href));

    const entry = (item: Item) => (
        <Link
            key={item.href}
            href={to(item.href)}
            onClick={() => setOpen(false)}
            aria-current={active(item.href) ? 'page' : undefined}
            className="flex min-h-11 items-center gap-3 rounded-xl px-3 font-medium transition-colors hover:bg-current/10 aria-[current=page]:bg-lime aria-[current=page]:text-rail"
        >
            <item.icon className="size-5 shrink-0" aria-hidden />
            {t(item.label)}
        </Link>
    );
    const plan = access && (
        <div className="rounded-2xl border border-current/15 bg-current/5 p-4">
            <p className="flex items-center gap-2 font-semibold">
                <Crown className="size-4 text-lime" aria-hidden />
                {access.plan ?? t('plan.none')}
            </p>
            <p className="mt-0.5 text-sm opacity-80">
                {access.state === 'read_only' || !access.ends_at
                    ? t(access.state === 'read_only' ? 'plan.read_only' : 'plan.active')
                    : t(`plan.${access.state}`, { n: days(access.ends_at) })}
            </p>
            {access.state !== 'active' && (
                <a
                    href={plansPage}
                    className="mt-3 flex min-h-11 items-center justify-center rounded-xl bg-lime px-3 font-semibold text-rail hover:brightness-95"
                >
                    {t('plan.choose')}
                </a>
            )}
        </div>
    );
    const account = (
        <>
            <a href={`${site}/account`} className="flex min-h-11 items-center gap-3 rounded-lg px-3 hover:bg-sunk">
                <ExternalLink className="size-5" aria-hidden />
                {t('nav.account')}
            </a>
            <button
                type="button"
                onClick={() => router.post(to('/logout'))}
                className="flex min-h-11 w-full items-center gap-3 rounded-lg px-3 hover:bg-sunk"
            >
                <LogOut className="size-5" aria-hidden />
                {t('nav.logout')}
            </button>
        </>
    );
    const initial = (
        <span aria-hidden className="grid size-9 place-items-center rounded-full bg-teal font-display font-bold text-on-teal">
            {Array.from(user?.name ?? '')[0]}
        </span>
    );

    return (
        <div className="min-h-dvh lg:grid lg:grid-cols-[17.5rem_1fr]">
            <a href="#content" className="sr-only focus:not-sr-only focus:fixed focus:z-50 focus:bg-sheet focus:p-3">
                {t('nav.skip')}
            </a>
            <aside className="no-print deep sticky top-0 hidden h-dvh flex-col gap-1 overflow-y-auto p-4 lg:flex">
                <Link href={to('/projects')} className="mb-6 rounded-lg px-2 pt-2">
                    <Brand />
                </Link>
                <nav className="grid gap-1" aria-label={t('nav.main')}>
                    {items.map(entry)}
                    {user?.is_admin && entry(adminItem)}
                </nav>
                <div className="mt-auto pt-6">{plan}</div>
            </aside>

            <div className="min-w-0 pb-24 lg:pb-0">
                <header className="no-print deep flex items-center justify-between px-4 py-2.5 lg:hidden">
                    <Link href={to('/projects')} className="min-w-0 rounded-lg">
                        <Brand />
                    </Link>
                    <button type="button" onClick={() => setOpen(true)} aria-label={t('nav.menu')} className="rounded-full p-1">
                        {initial}
                    </button>
                </header>
                <header className="no-print hidden items-center justify-end gap-1 border-b border-line px-8 py-3 lg:flex">
                    <LanguageButton />
                    <ThemeButton />
                    <details className="relative">
                        <summary className="flex min-h-11 cursor-pointer list-none items-center gap-3 rounded-xl px-2 hover:bg-current/5 [&::-webkit-details-marker]:hidden">
                            {initial}
                            <span className="grid max-w-44 text-left leading-tight">
                                <span className="truncate font-semibold">{user?.name}</span>
                                <span className="truncate text-sm text-soft">{user?.business?.name}</span>
                            </span>
                        </summary>
                        <div className="sheet absolute right-0 z-30 mt-2 w-64 p-2">{account}</div>
                    </details>
                </header>
                <main id="content" className="mx-auto max-w-6xl px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
                    {access && (access.state === 'read_only' || access.state === 'grace') && (
                        <Notice tone="gap" className="no-print mb-5">
                            {t(`access.${access.state}`)}{' '}
                            <a className="link" href={plansPage}>
                                {t('access.see_plans')}
                            </a>
                        </Notice>
                    )}
                    <Flash />
                    {children}
                </main>
            </div>

            <nav
                className="no-print fixed inset-x-0 bottom-0 z-20 flex border-t border-line bg-sheet pb-[env(safe-area-inset-bottom)] lg:hidden"
                aria-label={t('nav.main')}
            >
                {items.map((item) => (
                    <Link
                        key={item.href}
                        href={to(item.href)}
                        aria-current={active(item.href) ? 'page' : undefined}
                        className="group flex min-h-15 min-w-0 flex-1 flex-col items-center justify-center gap-0.5 text-xs font-medium text-soft aria-[current=page]:text-ink"
                    >
                        <span className="rounded-full px-3 py-0.5 group-aria-[current=page]:bg-lime group-aria-[current=page]:text-rail">
                            <item.icon className="size-5" aria-hidden />
                        </span>
                        {t(item.label)}
                    </Link>
                ))}
            </nav>
            <Dialog title={user?.name ?? ''} open={open} onClose={() => setOpen(false)}>
                <div className="deep rounded-2xl">{plan}</div>
                <div className="mt-3 grid gap-1">
                    {user?.is_admin && entry(adminItem)}
                    {account}
                    <span className="flex items-center justify-between">
                        <LanguageButton />
                        <ThemeButton />
                    </span>
                </div>
            </Dialog>
        </div>
    );
}
