import { describe, expect, it, vi } from 'vitest';
import { ApiApplicantSource, NotConfiguredError } from '../../src/adapters/ApplicantSource';
import { fixtureAdapter } from '../../src/adapters/fixtureAdapter';
import {
  invalidDemoSources,
  loadRuleSet,
  releaseSources,
  validateReleaseNow,
} from '../../src/adapters/rulesetLoader';
import { randomEvaluationId, systemClock } from '../../src/lib/clock';
import { logger, type DiagEvent } from '../../src/lib/logger';

describe('logger', () => {
  it('passes identifiers through and drops anything that is not an identifier', () => {
    const seen: DiagEvent[] = [];
    logger.setSink((e) => seen.push(e));
    logger.diag({
      category: 'config',
      code: 'UNKNOWN_OPERATOR',
      ruleId: 'R-DTI-HIGH',
      ruleSetVersion: '1.0.0',
    });
    logger.diag({ category: 'input', code: 'OUT_OF_RANGE', field: 'debtToIncomeRatio' });
    // A caller trying to smuggle a value through a field slot is sanitized away.
    logger.diag({
      category: 'input',
      code: 'X Y 900000' as Uppercase<string>,
      field: '9,00,000 INR',
      ruleId: '<b>',
    });
    logger.setSink(null);
    expect(seen).toEqual([
      {
        category: 'config',
        code: 'UNKNOWN_OPERATOR',
        ruleId: 'R-DTI-HIGH',
        ruleSetVersion: '1.0.0',
      },
      { category: 'input', code: 'OUT_OF_RANGE', field: 'debtToIncomeRatio' },
      { category: 'input', code: 'INVALID_CODE' },
    ]);
  });

  it('uses the console only in development', () => {
    const spy = vi.spyOn(console, 'info').mockImplementation(() => {});
    logger.diag({ category: 'app', code: 'STARTED' });
    expect(spy.mock.calls.length).toBe(import.meta.env.DEV ? 1 : 0);
    spy.mockRestore();
  });
});

describe('clock and ids', () => {
  it('system clock returns a Date; ids are UUID v4', () => {
    expect(systemClock.now()).toBeInstanceOf(Date);
    expect(randomEvaluationId()).toMatch(
      /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/,
    );
    expect(randomEvaluationId()).not.toBe(randomEvaluationId());
  });
});

describe('adapters', () => {
  it('fixture adapter lists synthetic samples and returns copies', async () => {
    const list = fixtureAdapter.listSamples();
    expect(list.map((s) => s.id)).toContain('FX-01');
    expect(list.every((s) => s.synthetic)).toBe(true);
    const a = await fixtureAdapter.loadSample('FX-01');
    const b = await fixtureAdapter.loadSample('FX-01');
    expect(a).toEqual(b);
    expect(a).not.toBe(b);
    await expect(fixtureAdapter.loadSample('FX-99')).rejects.toThrow();
  });

  it('API adapter is a documented stub', async () => {
    const api = new ApiApplicantSource();
    expect(() => api.listSamples()).toThrow(NotConfiguredError);
    await expect(api.loadSample()).rejects.toBeInstanceOf(NotConfiguredError);
  });

  it('discovers release rule sets newest first and validates them', async () => {
    const releases = releaseSources();
    const labels = releases.map((r) => r.label);
    expect(labels).toEqual(expect.arrayContaining(['1.1.0', '1.0.0']));
    expect(labels.indexOf('1.1.0')).toBeLessThan(labels.indexOf('1.0.0'));
    for (const r of releases) {
      expect(validateReleaseNow(r).result.ok).toBe(true);
      expect((await loadRuleSet(r)).result.ok).toBe(true);
    }
  });

  it('discovers invalid demo configs, which all fail closed', async () => {
    const demos = invalidDemoSources();
    expect(demos).toHaveLength(10);
    for (const d of demos) expect((await loadRuleSet(d)).result.ok).toBe(false);
  });
});
