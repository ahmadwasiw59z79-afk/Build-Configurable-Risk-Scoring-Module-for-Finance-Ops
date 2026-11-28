import { cpus } from 'node:os';
import { describe, expect, it } from 'vitest';
import { evaluate } from '../../src/domain/scorer';
import { applicantSchema } from '../../src/validation/applicantSchema';
import { validateApplicantInput } from '../../src/validation/inputValidator';
import { ctx, FIXTURES, RS } from '../helpers';

/**
 * Sample workload only, not a production performance claim.
 * 10,000 evaluations cycling through the valid fixtures (validation + scoring).
 */
describe('performance sample', () => {
  it('runs 10,000 validate+evaluate cycles over the fixture set', () => {
    const profiles = FIXTURES.filter((f) => !('blocked' in f.expected['1.0.0'])).map(
      (f) => f.profile,
    );
    const c = ctx();
    const N = 10_000;
    // Warm-up
    for (let i = 0; i < 500; i += 1) {
      const p = validateApplicantInput(profiles[i % profiles.length]!, applicantSchema);
      if (p.ok) evaluate(p.input, RS['1.0.0'], c);
    }
    const start = performance.now();
    let checksum = 0;
    for (let i = 0; i < N; i += 1) {
      const p = validateApplicantInput(profiles[i % profiles.length]!, applicantSchema);
      if (p.ok) checksum += evaluate(p.input, RS['1.0.0'], c).score;
    }
    const ms = performance.now() - start;
    process.stdout.write(
      `\n[perf] ${N} evaluations in ${ms.toFixed(1)} ms (${((ms / N) * 1000).toFixed(1)} µs each) · ` +
        `Node ${process.version} · ${cpus()[0]?.model ?? 'unknown CPU'} × ${cpus().length}\n`,
    );
    expect(checksum).toBeGreaterThan(0);
    expect(ms).toBeLessThan(10_000);
  });
});
