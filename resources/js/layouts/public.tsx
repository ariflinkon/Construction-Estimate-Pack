import { usePage } from '@inertiajs/react';
import type { PropsWithChildren } from 'react';
import { ButtonAnchor } from '@/components/ui';
import { Brand } from '@/components/brand';
import { Flash, LanguageButton, ThemeButton } from '@/layouts/shared';
import { useText } from '@/lib/i18n';
import { to } from '@/lib/path';
import type { Shared } from '@/types';

/** The free calculators, open to everyone. */
export default function PublicLayout({ children }: PropsWithChildren) {
    const { site, user, productPage } = usePage<Shared>().props;
    const { t } = useText();

    return (
        <div className="min-h-dvh">
            <header className="deep">
                <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-x-1 gap-y-3 px-4 py-3 sm:px-6">
                    <a href={site} className="mr-auto min-w-0 rounded-lg">
                        <Brand ground="dark" />
                    </a>
                    <LanguageButton />
                    <span className="max-sm:hidden">
                        <ThemeButton />
                    </span>
                    <a
                        href={to(user ? '/projects' : '/login')}
                        className="inline-flex min-h-11 items-center rounded-xl bg-signal px-4 font-semibold text-rail hover:brightness-95"
                    >
                        {t(user ? 'nav.projects' : 'quick.sign_in')}
                    </a>
                </div>
            </header>
            <main id="content" className="mx-auto max-w-6xl px-4 py-6 sm:px-6 lg:py-8">
                <Flash />
                {children}
            </main>
            <footer className="mx-auto max-w-6xl px-4 pb-10 sm:px-6">
                <ButtonAnchor look="quiet" href={productPage}>
                    {t('quick.about')}
                </ButtonAnchor>
            </footer>
        </div>
    );
}
