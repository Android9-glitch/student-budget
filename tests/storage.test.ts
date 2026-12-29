import { describe, expect, it } from 'vitest';
import { exportStateJson, importStateJson } from '../src/core/storage';
import { createInitialState } from '../src/data/defaults';

describe('storage JSON export/import validation', () => {
  it('round-trips valid state', () => {
    const s = createInitialState('2026-05-01');
    s.onboardingCompleted = true;
    const raw = exportStateJson(s);
    const res = importStateJson(raw);
    expect(res.ok).toBe(true);
    if (res.ok) {
      expect(res.state.budgetCycle.totalInitial).toBe(s.budgetCycle.totalInitial);
      expect(res.state.shortcuts.length).toBe(s.shortcuts.length);
    }
  });

  it('rejects malformed or incompatible JSON cleanly', () => {
    expect(importStateJson('').ok).toBe(false);
    expect(importStateJson('{broken').ok).toBe(false);
    expect(importStateJson(JSON.stringify({ schemaVersion: 99 })).ok).toBe(false);
    expect(importStateJson(JSON.stringify({ schemaVersion: 1, budgetCycle: null })).ok).toBe(false);
  });
});
