import { type InputHTMLAttributes, type ReactNode, useId, useState } from 'react';
import { useText } from '@/lib/i18n';
import { parseLength, plain } from '@/lib/length';
import { englishDigits } from '@/lib/money';

export function Field({
    label,
    hint,
    error,
    children,
    className = '',
}: {
    label: ReactNode;
    hint?: ReactNode;
    error?: string;
    children: (props: { id: string; 'aria-describedby': string | undefined; 'aria-invalid': boolean }) => ReactNode;
    className?: string;
}) {
    const id = useId();

    return (
        <div className={`min-w-0 ${className}`}>
            <label htmlFor={id} className="mb-1 block font-medium">
                {label}
            </label>
            {children({ id, 'aria-describedby': hint || error ? `${id}-note` : undefined, 'aria-invalid': Boolean(error) })}
            {(error || hint) && (
                <p id={`${id}-note`} className={`mt-1 text-sm ${error ? 'text-stop' : 'text-soft'}`}>
                    {error ?? hint}
                </p>
            )}
        </div>
    );
}

const parseNumber = (text: string): number | null => {
    const clean = englishDigits(text).replace(/[,\s৳%]/g, '');

    return /^(\d+\.?\d*|\.\d+)$/.test(clean) ? Number(clean) : null;
};

/** Takes Bangla or English digits. With `length` it also takes 12'6" and 3.2m, and keeps feet. */
export function NumberInput({
    value,
    onChange,
    onClear,
    length = false,
    className = '',
    ...props
}: Omit<InputHTMLAttributes<HTMLInputElement>, 'value' | 'onChange'> & {
    value: number | null;
    onChange: (value: number) => void;
    /** When an empty box means something else than zero. */
    onClear?: () => void;
    length?: boolean;
}) {
    const { num } = useText();
    const [text, setText] = useState<string | null>(null);
    const read = (raw: string) => (length ? parseLength(raw) : parseNumber(raw));
    const wrong = text !== null && text.trim() !== '' && read(text) === null;

    return (
        <input
            type="text"
            inputMode={length ? 'text' : 'decimal'}
            autoComplete="off"
            className={`field ${className}`}
            {...props}
            aria-invalid={wrong || props['aria-invalid'] === true || undefined}
            value={text ?? num(value === null ? '' : value === 0 && onClear ? '0' : plain(value))}
            onChange={(event) => {
                const raw = event.target.value;
                setText(raw);
                const parsed = read(raw);
                if (raw.trim() === '') {
                    if (onClear) {
                        onClear();
                    } else {
                        onChange(0);
                    }
                } else if (parsed !== null) {
                    onChange(parsed);
                }
            }}
            onBlur={() => setText(null)}
        />
    );
}
