import { useCallback, useEffect, useRef, useState } from 'react';
import { to } from '@/lib/path';

export type SaveState = 'saved' | 'waiting' | 'saving' | 'offline' | 'conflict' | 'signed_out' | 'refused';

const draftKey = (id: number): string => `estimate-draft-${id}`;

/** The cookie of this app stands before the main site's, whose path is shorter. */
function token(): string {
    const cookie = document.cookie.split('; ').find((part) => part.startsWith('XSRF-TOKEN='));

    return decodeURIComponent(cookie?.slice('XSRF-TOKEN='.length) ?? '');
}

export function readDraft<T>(id: number): T | null {
    try {
        return JSON.parse(localStorage.getItem(draftKey(id)) ?? 'null') as T | null;
    } catch {
        return null;
    }
}

export function dropDraft(id: number): void {
    try {
        localStorage.removeItem(draftKey(id));
    } catch {
        // Private windows may refuse storage. Saving to the account still works.
    }
}

/** What this tab saved last. The browser's back button brings old page data, which must not win over it. */
const known = new Map<number, { revision: number; value: object }>();
export function newest<T extends object>(id: number, revision: number, value: T): { revision: number; value: T } {
    const own = known.get(id);

    return own && own.revision > revision ? { revision: own.revision, value: own.value as T } : { revision, value };
}

/**
 * Saves a moment after the last change. Until the server has it, the same thing is kept in this browser,
 * so a lost connection or a closed tab loses nothing.
 */
export function useAutosave<T extends object>(id: number, startRevision: number, value: T, enabled: boolean) {
    const [state, setState] = useState<SaveState>('saved');
    const revision = useRef(startRevision);
    const latest = useRef(value);
    const saved = useRef(value);
    const running = useRef<Promise<boolean> | null>(null);
    const stopped = useRef(false);

    const flush = useCallback(async (): Promise<boolean> => {
        if (running.current) {
            await running.current;
        }
        if (latest.current === saved.current) {
            return true;
        }
        if (stopped.current) {
            return false;
        }
        const sending = latest.current;
        const work = async (): Promise<boolean> => {
            setState('saving');
            try {
                const response = await fetch(to(`/projects/${id}`), {
                    method: 'PUT',
                    credentials: 'same-origin',
                    headers: { 'Content-Type': 'application/json', Accept: 'application/json', 'X-XSRF-TOKEN': token() },
                    body: JSON.stringify({ revision: revision.current, ...sending }),
                });
                if (!response.ok) {
                    stopped.current = response.status === 409;
                    setState(
                        response.status === 409
                            ? 'conflict'
                            : [401, 419].includes(response.status)
                              ? 'signed_out'
                              : [403, 404, 422].includes(response.status)
                                ? 'refused'
                                : 'offline',
                    );

                    return false;
                }
                revision.current = ((await response.json()) as { revision: number }).revision;
                saved.current = sending;
                known.set(id, { revision: revision.current, value: sending });
                if (latest.current === sending) {
                    dropDraft(id);
                    setState('saved');
                }

                return true;
            } catch {
                setState('offline');

                return false;
            }
        };
        running.current = work();
        const done = await running.current;
        running.current = null;

        return done;
    }, [id]);

    useEffect(() => {
        latest.current = value;
        if (!enabled || value === saved.current) {
            return;
        }
        try {
            localStorage.setItem(draftKey(id), JSON.stringify(value));
        } catch {
            // Storage is full or refused. The server copy follows in a moment.
        }
        if (stopped.current) {
            return;
        }
        setState((now) => (now === 'saving' ? now : 'waiting'));
        const timer = setTimeout(() => void flush(), 900);

        return () => clearTimeout(timer);
    }, [value, enabled, flush, id]);

    useEffect(() => {
        const again = () => void flush();
        window.addEventListener('online', again);
        const timer = setInterval(() => {
            if (latest.current !== saved.current) {
                void flush();
            }
        }, 20_000);

        return () => {
            window.removeEventListener('online', again);
            clearInterval(timer);
            // Leaving the page: send what the last pause had not sent yet.
            void flush();
        };
    }, [flush]);

    return { state, flush };
}
