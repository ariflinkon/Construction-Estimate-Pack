import { Head, useForm, usePage } from '@inertiajs/react';
import { type ChangeEvent, useState } from 'react';
import { Field } from '@/components/inputs';
import { Button, Title } from '@/components/ui';
import { type Key, useText } from '@/lib/i18n';
import { to } from '@/lib/path';
import type { Shared } from '@/types';

/** Shrinks a picture until it is small enough to keep with the account. */
async function smallPicture(file: File): Promise<string> {
    const picture = await createImageBitmap(file);
    for (const size of [480, 320, 200]) {
        const scale = Math.min(1, size / Math.max(picture.width, picture.height));
        const canvas = document.createElement('canvas');
        canvas.width = Math.max(1, Math.round(picture.width * scale));
        canvas.height = Math.max(1, Math.round(picture.height * scale));
        canvas.getContext('2d')?.drawImage(picture, 0, 0, canvas.width, canvas.height);
        const data = canvas.toDataURL('image/png');
        if (data.length < 390_000) {
            return data;
        }
    }
    throw new Error('The picture stays too large.');
}

export default function Settings() {
    const { t } = useText();
    const { user, access, plansPage } = usePage<Shared>().props;
    const business = user?.business;
    const form = useForm({
        name: business?.name ?? '',
        address: business?.address ?? '',
        phone: business?.phone ?? '',
        email: business?.email ?? '',
        trade: business?.trade ?? 'contractor',
        terms: business?.terms ?? '',
        logo: business?.logo ?? null,
    });
    const [badPicture, setBadPicture] = useState(false);
    const { data, setData, errors } = form;

    async function choose(event: ChangeEvent<HTMLInputElement>) {
        const file = event.target.files?.[0];
        if (!file) {
            return;
        }
        try {
            setData('logo', await smallPicture(file));
            setBadPicture(false);
        } catch {
            setBadPicture(true);
        }
    }

    const box = (name: 'name' | 'address' | 'phone' | 'email', type = 'text') => (
        <Field label={t(`business.${name}`)} error={errors[name]}>
            {(props) => (
                <input
                    {...props}
                    type={type}
                    className="field"
                    maxLength={160}
                    required={name === 'name'}
                    value={data[name]}
                    onChange={(event) => setData(name, event.target.value)}
                />
            )}
        </Field>
    );

    return (
        <>
            <Head title={t('nav.settings')} />
            <Title note={t('business.note')}>{t('nav.settings')}</Title>
            <form
                onSubmit={(event) => {
                    event.preventDefault();
                    form.put(to('/settings'), { preserveScroll: true });
                }}
            >
                <fieldset disabled={access?.state === 'read_only'} className="sheet grid min-w-0 gap-5 p-5 sm:grid-cols-2">
                    {box('name')}
                    <Field label={t('business.trade')} error={errors.trade}>
                        {(props) => (
                            <select
                                {...props}
                                className="field"
                                value={data.trade}
                                onChange={(event) => setData('trade', event.target.value)}
                            >
                                {['contractor', 'engineer', 'owner', 'developer'].map((trade) => (
                                    <option key={trade} value={trade}>
                                        {t(`trade.${trade}` as Key)}
                                    </option>
                                ))}
                            </select>
                        )}
                    </Field>
                    {box('phone', 'tel')}
                    {box('email', 'email')}
                    <div className="sm:col-span-2">{box('address')}</div>
                    <Field
                        label={t('business.logo')}
                        error={badPicture ? t('business.bad_logo') : errors.logo}
                        hint={
                            access?.own_brand ? (
                                t('business.logo_hint')
                            ) : (
                                <>
                                    {t('business.logo_plan')}{' '}
                                    <a className="link" href={plansPage}>
                                        {t('access.see_plans')}
                                    </a>
                                </>
                            )
                        }
                        className="sm:col-span-2"
                    >
                        {(props) => (
                            <span className="flex flex-wrap items-center gap-4">
                                {data.logo && (
                                    <img src={data.logo} alt="" className="max-h-16 max-w-40 rounded bg-white object-contain p-1" />
                                )}
                                <input
                                    {...props}
                                    type="file"
                                    accept="image/png,image/jpeg,image/webp"
                                    className="field max-w-sm"
                                    onChange={(event) => void choose(event)}
                                />
                                {data.logo && (
                                    <Button look="quiet" onClick={() => setData('logo', null)}>
                                        {t('business.no_logo')}
                                    </Button>
                                )}
                            </span>
                        )}
                    </Field>
                    <Field label={t('business.terms')} hint={t('business.terms_hint')} error={errors.terms} className="sm:col-span-2">
                        {(props) => (
                            <textarea
                                {...props}
                                className="field"
                                rows={5}
                                maxLength={3000}
                                value={data.terms}
                                onChange={(event) => setData('terms', event.target.value)}
                            />
                        )}
                    </Field>
                    <Button type="submit" className="justify-self-start" disabled={form.processing}>
                        {t('common.save')}
                    </Button>
                </fieldset>
            </form>
        </>
    );
}
