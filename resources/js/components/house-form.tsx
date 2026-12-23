import { Field, NumberInput } from '@/components/inputs';
import { useText } from '@/lib/i18n';
import type { House } from '@/lib/templates';

export const HOUSE: House = { length: 40, width: 30, floors: 2, aggregate: 'stone', finish: 'standard' };
const within = (value: number, low: number, high: number) => Math.min(high, Math.max(low, value));
/** Keeps half-typed numbers from making a silly house. */
export const sensible = (house: House): House => ({
    ...house,
    length: within(house.length, 5, 500),
    width: within(house.width, 5, 500),
    floors: within(Math.round(house.floors), 1, 10),
});

/** The five answers a first estimate needs. */
export function HouseForm({ value, onChange, full = true }: { value: House; onChange: (house: House) => void; full?: boolean }) {
    const { t } = useText();
    const set = (change: Partial<House>) => onChange({ ...value, ...change });

    return (
        <div className="grid grid-cols-2 gap-4">
            <Field label={t('house.length')} hint={t('house.length_hint')}>
                {(props) => <NumberInput {...props} length value={value.length} onChange={(length) => set({ length })} />}
            </Field>
            <Field label={t('house.width')}>
                {(props) => <NumberInput {...props} length value={value.width} onChange={(width) => set({ width })} />}
            </Field>
            {full && (
                <>
                    <Field label={t('house.floors')}>
                        {(props) => (
                            <select
                                {...props}
                                className="field"
                                value={value.floors}
                                onChange={(event) => set({ floors: Number(event.target.value) })}
                            >
                                {[1, 2, 3, 4, 5, 6].map((floors) => (
                                    <option key={floors} value={floors}>
                                        {t('house.floor_count', { n: floors })}
                                    </option>
                                ))}
                            </select>
                        )}
                    </Field>
                    <Field label={t('house.finish')}>
                        {(props) => (
                            <select
                                {...props}
                                className="field"
                                value={value.finish}
                                onChange={(event) => set({ finish: event.target.value as House['finish'] })}
                            >
                                {(['economy', 'standard', 'premium'] as const).map((finish) => (
                                    <option key={finish} value={finish}>
                                        {t(`finish.${finish}`)}
                                    </option>
                                ))}
                            </select>
                        )}
                    </Field>
                </>
            )}
            <Field label={t('item.aggregate')} className="col-span-2">
                {(props) => (
                    <select
                        {...props}
                        className="field"
                        value={value.aggregate}
                        onChange={(event) => set({ aggregate: event.target.value as House['aggregate'] })}
                    >
                        <option value="stone">{t('aggregate.stone')}</option>
                        <option value="khoa">{t('aggregate.khoa')}</option>
                    </select>
                )}
            </Field>
        </div>
    );
}
