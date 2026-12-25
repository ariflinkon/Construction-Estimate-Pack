import { createInertiaApp } from '@inertiajs/react';
import AppLayout from '@/layouts/app';
import PlainLayout from '@/layouts/plain';
import PublicLayout from '@/layouts/public';

// These print, so they bring no frame of their own.
const BARE = ['projects/report', 'shared'];
const PLAIN = ['error', 'sign-in-problem'];

const appTitle = document.querySelector<HTMLMetaElement>('meta[name="app-title"]')?.content ?? '';

void createInertiaApp({
    title: (title) => (title ? `${title} · ${appTitle}` : appTitle),
    layout: (name) => (BARE.includes(name) ? null : PLAIN.includes(name) ? PlainLayout : name === 'quick' ? PublicLayout : AppLayout),
    strictMode: true,
    progress: { color: 'var(--brand)' },
});
