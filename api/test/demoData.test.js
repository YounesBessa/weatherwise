import { describe, it, expect } from 'vitest';
import { require } from './helpers.js';

const { climateAt } = require('../scripts/demoData.js');

// 2026-06-15 at a given hour in Paris (UTC+2 in summer).
const at = (hour) => new Date(Date.UTC(2026, 5, 15, hour - 2, 0));

describe('simulated climate', () => {
    it('follows a daily cycle', () => {
        const night = climateAt(at(3), 'Europe/Paris', 0);
        const afternoon = climateAt(at(15), 'Europe/Paris', 0);
        expect(afternoon.temperature).toBeGreaterThan(night.temperature);
        expect(afternoon.humidity).toBeLessThan(night.humidity);
        expect(night.lighting).toBe(0);
        expect(afternoon.lighting).toBeGreaterThan(100);
    });

    it('stays within realistic indoor ranges', () => {
        for (let h = 0; h < 24 * 30; h += 1) {
            const r = climateAt(new Date(Date.UTC(2026, 0, 1) + h * 3600000));
            expect(r.temperature).toBeGreaterThan(16);
            expect(r.temperature).toBeLessThan(26);
            expect(r.humidity).toBeGreaterThanOrEqual(25);
            expect(r.humidity).toBeLessThanOrEqual(80);
            expect(r.lighting).toBeGreaterThanOrEqual(0);
            expect(r.lighting).toBeLessThan(1000);
        }
    });
});
