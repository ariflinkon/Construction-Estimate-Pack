import { Link, router, usePage } from '@inertiajs/react';
import {
    Calculator,
    ChevronsLeft,
    ChevronsRight,
    Crown,
    ExternalLink,
    FolderOpen,
    LogOut,
    Settings,
    Tags,
    UploadCloud,
} from 'lucide-react';
import { type PropsWithChildren, useState } from 'react';
import { Dialog, Notice } from '@/components/ui';
import { Brand, Mark } from '@/components/brand';
import { Flash, LanguageButton, ThemeButton } from '@/layouts/shared';
import { type Key, useText } from '@/lib/i18n';
import { to } from '@/lib/path';
import type { Shared } from '@/types';

const MENU = 'estimate-menu';
/** The menu is small unless this person opened it: the figures need the width. */
function wasOpen(): boolean {
    try {
        return localStorage.getItem(MENU) === 'wide';
    } catch {
        return false;
    }
}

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
    const { brand } = props;
    const [open, setOpen] = useState(false);
    const [wide, setWide] = useState(wasOpen);
    const { user, access, site, plansPage } = props;
    const active = (href: string): boolean => url.startsWith(to(href));

    function resize() {
        setWide(!wide);
        try {
            localStorage.setItem(MENU, wide ? 'small' : 'wide');
        } catch {
            // Without storage it only lasts until the next page.
        }
    }

    const entry = (item: Item) => (
        <Link
            key={item.href}
            href={to(item.href)}
            onClick={() => setOpen(false)}
            aria-current={active(item.href) ? 'page' : undefined}
            className="flex min-h-11 items-center gap-3 rounded-xl px-3 font-medium transition-colors hover:bg-current/10 aria-[current=page]:bg-signal aria-[current=page]:text-rail"
        >
            <item.icon className="size-5 shrink-0" aria-hidden />
            {t(item.label)}
        </Link>
    );
    const smallEntry = (item: Item) => (
        <Link
            key={item.href}
            href={to(item.href)}
            aria-current={active(item.href) ? 'page' : undefined}
            className="flex min-h-15 flex-col items-center justify-center gap-1 rounded-xl px-1 py-2 text-center text-xs leading-tight font-medium transition-colors hover:bg-current/10 aria-[current=page]:bg-signal aria-[current=page]:text-rail"
        >
            <item.icon className="size-5.5 shrink-0" aria-hidden />
            {t(item.label)}
        </Link>
    );
    const plan = access && (
        <div className="rounded-2xl border border-current/15 bg-current/5 p-4">
            <p className="flex items-center gap-2 font-semibold">
                <Crown className="size-4 text-signal" aria-hidden />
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
                    className="mt-3 flex min-h-11 items-center justify-center rounded-xl bg-signal px-3 font-semibold text-rail hover:brightness-95"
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
        <span aria-hidden className="grid size-9 place-items-center rounded-full bg-brand font-display font-bold text-on-brand">
            {Array.from(user?.name ?? '')[0]}
        </span>
    );

    return (
        <div className="min-h-dvh lg:grid lg:grid-cols-[auto_1fr]">
            <a href="#content" className="sr-only focus:not-sr-only focus:fixed focus:z-50 focus:bg-sheet focus:p-3">
                {t('nav.skip')}
            </a>
            <div className={`no-print sticky top-0 z-20 hidden h-dvh transition-[width] duration-200 lg:block ${wide ? 'w-70' : 'w-24'}`}>
                <aside className={`deep flex h-full flex-col gap-1 overflow-x-hidden overflow-y-auto ${wide ? 'p-4' : 'p-2'}`}>
                    <Link
                        href={to('/projects')}
                        className={`rounded-lg pt-2 ${wide ? 'mb-6 px-2' : 'mb-4 justify-self-center self-center'}`}
                    >
                        {wide ? <Brand ground="dark" /> : <Mark title={brand.name} />}
                    </Link>
                    <nav id="side-menu" className="grid gap-1" aria-label={t('nav.main')}>
                        {(user?.is_admin ? [...items, adminItem] : items).map(wide ? entry : smallEntry)}
                    </nav>
                    <div className="mt-auto pt-6">
                        {wide
                            ? plan
                            : access && (
                                  <a
                                      href={plansPage}
                                      className="flex flex-col items-center gap-1 rounded-xl border border-current/15 bg-current/5 px-1 py-2.5 text-center text-xs leading-tight font-medium hover:bg-current/10"
                                  >
                                      <Crown className="size-5 text-signal" aria-hidden />
                                      {access.plan ?? t('plan.none')}
                                  </a>
                              )}
                    </div>
                </aside>
                {/* Half on the menu and half on the page, in the middle of the edge, where nobody misses it. */}
                <button
                    type="button"
                    onClick={resize}
                    aria-expanded={wide}
                    aria-controls="side-menu"
                    aria-label={t(wide ? 'nav.small' : 'nav.wide')}
                    title={t(wide ? 'nav.small' : 'nav.wide')}
                    className="absolute top-[max(50%,24rem)] right-0 flex h-11 translate-x-1/2 -translate-y-1/2 items-center gap-2 rounded-full border-3 border-paper bg-signal px-2 font-semibold text-rail shadow-lg hover:brightness-95"
                >
                    {wide ? <ChevronsLeft className="size-6" aria-hidden /> : <ChevronsRight className="size-6" aria-hidden />}
                </button>
                {wide && (
                    <p className="pointer-events-none absolute top-[max(50%,24rem)] right-8 max-w-50 -translate-y-1/2 text-right text-sm leading-snug text-[#eaf0f7]">
                        <strong className="block text-signal">{t('nav.small')}</strong>
                        {t('nav.small_note')}
                    </p>
                )}
            </div>

            <div className="min-w-0 pb-24 lg:pb-0">
                <header className="no-print deep flex items-center justify-between px-4 py-2.5 lg:hidden">
                    <Link href={to('/projects')} className="min-w-0 rounded-lg">
                        <Brand ground="dark" />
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
                <main id="content" className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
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
                        <span className="rounded-full px-3 py-0.5 group-aria-[current=page]:bg-signal group-aria-[current=page]:text-rail">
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
