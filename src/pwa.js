/* ===================================================
   PWA Service Worker Registration & Update Checks
   =================================================== */

const DEFAULT_UPDATE_INTERVAL_MS = 30 * 60 * 1000;
const DEFAULT_MIN_CHECK_INTERVAL_MS = 5 * 1000;

/**
 * Configura verificação automática de atualização do Service Worker ao retornar
 * para a aba (`visibilitychange`), ao reconectar (`online`) e periodicamente.
 *
 * @param {string} swUrl
 * @param {ServiceWorkerRegistration} registration
 * @param {{
 *   intervalMs?: number,
 *   minCheckIntervalMs?: number,
 *   fetchFn?: typeof fetch | null,
 *   doc?: Document | null,
 *   win?: Window | null,
 *   nav?: Navigator | null,
 *   nowFn?: () => number,
 * }} [options]
 * @returns {() => void} Função para remover listeners e timer
 */
export function attachPwaUpdateChecks(swUrl, registration, options = {}) {
    const {
        intervalMs = DEFAULT_UPDATE_INTERVAL_MS,
        minCheckIntervalMs = DEFAULT_MIN_CHECK_INTERVAL_MS,
        fetchFn = typeof fetch === 'function' ? fetch : null,
        doc = typeof document !== 'undefined' ? document : null,
        win = typeof window !== 'undefined' ? window : null,
        nav = typeof navigator !== 'undefined' ? navigator : null,
        nowFn = () => Date.now(),
    } = options;

    if (!registration) return () => {};

    let checking = false;
    let lastCheckedAt = -Infinity;

    async function checkForUpdates() {
        if (checking || registration.installing) return;
        if (nav && nav.onLine === false) return;

        const now = nowFn();
        if (now - lastCheckedAt < minCheckIntervalMs) return;

        checking = true;
        lastCheckedAt = now;
        try {
            if (fetchFn) {
                const resp = await fetchFn(swUrl, {
                    cache: 'no-store',
                    headers: {
                        cache: 'no-store',
                        'cache-control': 'no-cache',
                    },
                });
                if (!resp || resp.status !== 200) return;
            }
            await registration.update();
        } catch {
            // Ignora falhas de rede/offline para não interromper o uso local
        } finally {
            checking = false;
        }
    }

    function handleVisibilityChange() {
        if (doc?.visibilityState === 'visible') {
            void checkForUpdates();
        }
    }

    function handleOnline() {
        void checkForUpdates();
    }

    doc?.addEventListener('visibilitychange', handleVisibilityChange);
    win?.addEventListener('online', handleOnline);

    const timerId =
        intervalMs > 0 && win
            ? win.setInterval(() => {
                  if (!doc || doc.visibilityState === 'visible') {
                      void checkForUpdates();
                  }
              }, intervalMs)
            : null;

    return () => {
        doc?.removeEventListener('visibilitychange', handleVisibilityChange);
        win?.removeEventListener('online', handleOnline);
        if (timerId !== null && win) {
            win.clearInterval(timerId);
        }
    };
}

/**
 * Registra o Service Worker via `virtual:pwa-register` com `immediate: true`
 * e ativa verificações automáticas de atualização após o registro.
 *
 * @param {import('virtual:pwa-register').RegisterSWOptions extends infer _ ? (options?: import('virtual:pwa-register').RegisterSWOptions) => (reloadPage?: boolean) => Promise<void> : never} registerSWFn
 * @param {Parameters<typeof attachPwaUpdateChecks>[2]} [options]
 * @returns {() => void}
 */
export function registerPwaUpdates(registerSWFn, options = {}) {
    if (typeof registerSWFn !== 'function') return () => {};

    let cleanup = () => {};
    registerSWFn({
        immediate: true,
        onRegisteredSW(swUrl, registration) {
            cleanup();
            if (registration) {
                cleanup = attachPwaUpdateChecks(swUrl, registration, options);
            }
        },
    });

    return () => cleanup();
}
