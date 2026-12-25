import type { PageProps as InertiaPageProps } from '@inertiajs/core';
import type { EstimateData } from '@/lib/estimate';

export type Digits = 'bn' | 'en';

export interface Business {
    name: string;
    address?: string | null;
    phone?: string | null;
    email?: string | null;
    trade?: string;
    terms?: string | null;
    /** A small picture as a data address. */
    logo?: string | null;
}

export interface Access {
    state: 'trial' | 'active' | 'grace' | 'read_only';
    plan: string | null;
    ends_at: string | null;
    max_projects: number | null;
    room: boolean;
    own_brand: boolean;
    client_links: boolean;
}

export interface Shared extends InertiaPageProps {
    /** The look an administrator chose. A picture that is null is drawn. */
    brand: { name: string; light: string | null; dark: string | null; icon: string | null };
    locale: 'bn' | 'en';
    digits: Digits;
    /** The main site, geckox.net. */
    site: string;
    productPage: string;
    plansPage: string;
    supportEmail: string;
    flash: { success: string | null; error: string | null };
    user: { id: number; name: string; email: string; is_admin: boolean; business: Business | null } | null;
    access: Access | null;
}

export interface Project {
    id: number;
    name: string;
    client: string | null;
    place: string | null;
    data: EstimateData;
    revision: number;
    updated_at: string;
}
