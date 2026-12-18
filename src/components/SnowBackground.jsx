import { memo } from 'react';
import Snowfall from 'react-snowfall';
import { useMediaQuery } from '../hooks/useMediaQuery.js';

/** @type {import('react').CSSProperties} */
const SNOWFALL_STYLE = {
    position: 'fixed',
    inset: 0,
    width: '100%',
    height: '100%',
    pointerEvents: 'none',
};

const SNOW_SPEED = /** @type {[number, number]} */ ([0.4, 1.4]);
const SNOW_WIND = /** @type {[number, number]} */ ([-0.3, 0.8]);
const SNOW_RADIUS = /** @type {[number, number]} */ ([0.8, 2.6]);

export const SnowBackground = memo(
    /**
     * Efeito leve de neve em segundo plano usando `react-snowfall`.
     * Desativa automaticamente no modo de desempenho simples (`lowFidelity`)
     * ou quando `prefers-reduced-motion: reduce` está ativo.
     *
     * @param {{ lowFidelity?: boolean, lightTheme?: boolean }} props
     */
    function SnowBackground({ lowFidelity = false, lightTheme = false }) {
    const prefersReducedMotion = useMediaQuery('(prefers-reduced-motion: reduce)');
    const isMobile = useMediaQuery('(max-width: 767px)');

    if (lowFidelity || prefersReducedMotion) {
        return null;
    }

    const color = lightTheme
        ? 'rgba(103, 80, 164, 0.34)'
        : 'rgba(255, 255, 255, 0.72)';

    return (
        <div className="snow-bg" aria-hidden="true">
            <Snowfall
                color={color}
                snowflakeCount={isMobile ? 40 : 75}
                speed={SNOW_SPEED}
                wind={SNOW_WIND}
                radius={SNOW_RADIUS}
                style={SNOWFALL_STYLE}
            />
        </div>
    );
});
