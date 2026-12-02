import { Cloud, CloudLightning, CloudRain, Sun } from 'lucide-react';
import type { WeatherType } from '../../store/useGameStore';

export function formatClock24h(hourFloat: number) {
    const hNorm = ((hourFloat % 24) + 24) % 24;
    const totalSec = Math.round(hNorm * 3600) % 86400;
    const hh = Math.floor(totalSec / 3600);
    const mm = Math.floor((totalSec % 3600) / 60);
    const ss = totalSec % 60;
    const label =
        hNorm >= 4.8 && hNorm < 5.7
            ? 'DAWN'
            : hNorm >= 5.7 && hNorm < 7.3
              ? 'SUNRISE'
              : hNorm >= 7.3 && hNorm < 10.5
                ? 'MORNING'
                : hNorm >= 10.5 && hNorm < 16.5
                  ? 'DAYLIGHT'
                  : hNorm >= 16.5 && hNorm < 17.6
                    ? 'GOLDEN HR'
                    : hNorm >= 17.6 && hNorm < 18.9
                      ? 'SUNSET'
                      : hNorm >= 18.9 && hNorm < 20.1
                        ? 'TWILIGHT'
                        : 'NIGHT';
    return {
        clock: `${String(hh).padStart(2, '0')}:${String(mm).padStart(2, '0')}`,
        clockWithSec: `${String(hh).padStart(2, '0')}:${String(mm).padStart(2, '0')}:${String(ss).padStart(2, '0')}`,
        label,
    };
}

export function WeatherBadge({ weather }: { weather: WeatherType }) {
    const Icon =
        weather === 'storm'
            ? CloudLightning
            : weather === 'rain' || weather === 'heavy-rain'
              ? CloudRain
              : weather === 'cloudy' || weather === 'fog'
                ? Cloud
                : Sun;
    const labels: Record<WeatherType, string> = {
        clear: 'Clear Sky',
        cloudy: 'Overcast',
        rain: 'Rain',
        'heavy-rain': 'Heavy Rain',
        fog: 'Coastal Fog',
        storm: 'Storm',
    };
    return (
        <span className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-300">
            <Icon className="h-3.5 w-3.5 text-[#ffc23a]" aria-hidden="true" />
            <span>{labels[weather]}</span>
        </span>
    );
}
