// @vitest-environment jsdom
import { createElement } from 'react';
import { describe, it, expect, afterEach } from 'vitest';
import { render, cleanup } from '@testing-library/react';
import { SnowBackground } from './components/SnowBackground.jsx';

describe('SnowBackground (efeito de neve em segundo plano)', () => {
    const originalMatchMedia = window.matchMedia;

    afterEach(() => {
        window.matchMedia = originalMatchMedia;
        cleanup();
    });

    it('renderiza canvas de neve no background sem interceptar ponteiro nem acessibilidade', () => {
        const { container } = render(createElement(SnowBackground));
        const wrapper = container.querySelector('.snow-bg');
        const canvas = container.querySelector('canvas[data-testid="SnowfallCanvas"]');

        expect(wrapper).not.toBeNull();
        expect(wrapper?.getAttribute('aria-hidden')).toBe('true');
        expect(canvas).not.toBeNull();
        expect(/** @type {HTMLElement} */ (canvas).style.position).toBe('fixed');
        expect(/** @type {HTMLElement} */ (canvas).style.pointerEvents).toBe('none');
    });

    it('desativa o efeito no modo simples (lowFidelity) e em prefers-reduced-motion', () => {
        const lowFi = render(createElement(SnowBackground, { lowFidelity: true }));
        expect(lowFi.container.querySelector('.snow-bg')).toBeNull();
        cleanup();

        window.matchMedia = query =>
            /** @type {MediaQueryList} */ ({
                matches: query === '(prefers-reduced-motion: reduce)',
                media: query,
                onchange: null,
                addEventListener: () => {},
                removeEventListener: () => {},
                addListener: () => {},
                removeListener: () => {},
                dispatchEvent: () => false,
            });

        const reduced = render(createElement(SnowBackground));
        expect(reduced.container.querySelector('.snow-bg')).toBeNull();
    });
});
