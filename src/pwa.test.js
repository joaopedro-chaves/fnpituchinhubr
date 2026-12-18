// @vitest-environment jsdom
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { attachPwaUpdateChecks, registerPwaUpdates } from './pwa.js';

describe('Atualização automática do PWA (src/pwa.js)', () => {
    let visibilityState = 'hidden';

    beforeEach(() => {
        visibilityState = 'hidden';
        Object.defineProperty(document, 'visibilityState', {
            configurable: true,
            get: () => visibilityState,
        });
    });

    afterEach(() => {
        vi.restoreAllMocks();
        vi.useRealTimers();
    });

    it('registra SW com immediate: true e verifica atualização quando a aba volta a ficar visível', async () => {
        const update = vi.fn().mockResolvedValue(undefined);
        const fetchFn = vi.fn().mockResolvedValue({ status: 200 });
        let currentNow = 10_000;

        /** @type {any} */
        let capturedOptions = null;
        const registerSWMock = vi.fn(opts => {
            capturedOptions = opts;
            opts.onRegisteredSW?.('./sw.js', { installing: null, update });
            return async () => {};
        });

        const cleanup = registerPwaUpdates(registerSWMock, {
            fetchFn,
            intervalMs: 0,
            minCheckIntervalMs: 5_000,
            nowFn: () => currentNow,
        });

        expect(registerSWMock).toHaveBeenCalledTimes(1);
        expect(capturedOptions.immediate).toBe(true);

        // Quando oculta, não verifica
        visibilityState = 'hidden';
        document.dispatchEvent(new Event('visibilitychange'));
        expect(fetchFn).not.toHaveBeenCalled();

        // Quando volta a ficar visível, busca sw.js sem cache e chama registration.update()
        visibilityState = 'visible';
        document.dispatchEvent(new Event('visibilitychange'));
        await vi.waitFor(() => expect(update).toHaveBeenCalledTimes(1));
        expect(fetchFn).toHaveBeenCalledWith('./sw.js', {
            cache: 'no-store',
            headers: {
                cache: 'no-store',
                'cache-control': 'no-cache',
            },
        });

        // Dentro do intervalo mínimo, não duplica
        document.dispatchEvent(new Event('visibilitychange'));
        await Promise.resolve();
        expect(update).toHaveBeenCalledTimes(1);

        // Após o intervalo mínimo, verifica novamente
        currentNow += 6_000;
        document.dispatchEvent(new Event('visibilitychange'));
        await vi.waitFor(() => expect(update).toHaveBeenCalledTimes(2));

        // Após cleanup, não escuta mais visibilitychange
        cleanup();
        currentNow += 10_000;
        document.dispatchEvent(new Event('visibilitychange'));
        await Promise.resolve();
        expect(update).toHaveBeenCalledTimes(2);
    });

    it('ignora checagem quando offline, quando já existe SW instalando ou se fetch falhar', async () => {
        const update = vi.fn().mockResolvedValue(undefined);
        const fetchFn = vi.fn().mockRejectedValue(new Error('Network error'));
        let now = 20_000;
        const nav = /** @type {Navigator} */ ({ onLine: false });
        const registration = /** @type {ServiceWorkerRegistration} */ (/** @type {unknown} */ ({
            installing: null,
            update,
        }));

        const cleanup = attachPwaUpdateChecks('./sw.js', registration, {
            fetchFn,
            nav,
            intervalMs: 0,
            minCheckIntervalMs: 1_000,
            nowFn: () => now,
        });

        // Offline: não tenta buscar
        visibilityState = 'visible';
        document.dispatchEvent(new Event('visibilitychange'));
        expect(fetchFn).not.toHaveBeenCalled();

        // Volta online com erro de rede: não lança nem chama update()
        Object.defineProperty(nav, 'onLine', { value: true, configurable: true });
        window.dispatchEvent(new Event('online'));
        await vi.waitFor(() => expect(fetchFn).toHaveBeenCalledTimes(1));
        expect(update).not.toHaveBeenCalled();

        // SW já instalando: pula checagem
        now += 5_000;
        Object.defineProperty(registration, 'installing', { value: {}, configurable: true });
        document.dispatchEvent(new Event('visibilitychange'));
        expect(fetchFn).toHaveBeenCalledTimes(1);

        cleanup();
    });

    it('dispara checagem periódica apenas enquanto a página está visível', async () => {
        vi.useFakeTimers();
        const update = vi.fn().mockResolvedValue(undefined);
        const fetchFn = vi.fn().mockResolvedValue({ status: 200 });
        const registration = /** @type {ServiceWorkerRegistration} */ (/** @type {unknown} */ ({
            installing: null,
            update,
        }));

        const cleanup = attachPwaUpdateChecks('./sw.js', registration, {
            fetchFn,
            intervalMs: 30_000,
            minCheckIntervalMs: 1_000,
            nowFn: () => Date.now(),
        });

        // Aba oculta: timer não dispara checagem
        visibilityState = 'hidden';
        await vi.advanceTimersByTimeAsync(30_000);
        expect(update).not.toHaveBeenCalled();

        // Aba visível: timer dispara checagem
        visibilityState = 'visible';
        await vi.advanceTimersByTimeAsync(30_000);
        expect(update).toHaveBeenCalledTimes(1);

        cleanup();
    });
});
