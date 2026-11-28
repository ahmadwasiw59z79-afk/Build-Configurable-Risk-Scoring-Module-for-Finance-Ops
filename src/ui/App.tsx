import { useCallback, useEffect, useMemo, useReducer, useRef, useState } from 'react';
import appConfig from '../../config/app-config.json';
import type { ApplicantSource } from '../adapters/ApplicantSource';
import { fixtureAdapter } from '../adapters/fixtureAdapter';
import {
  invalidDemoSources,
  loadRuleSet,
  releaseSources,
  validateReleaseNow,
  type LoadedRuleSet,
  type RuleSetSource,
} from '../adapters/rulesetLoader';
import { evaluate } from '../domain/scorer';
import { browserDownloader, type Downloader } from '../export/download';
import { exportFileName } from '../export/allowlist';
import { toCsv } from '../export/toCsv';
import { toJson } from '../export/toJson';
import { randomEvaluationId, systemClock, type Clock, type IdSource } from '../lib/clock';
import { logger } from '../lib/logger';
import {
  canEvaluate,
  canExport,
  initialReviewState,
  reviewReducer,
  type ConfigProblem,
  type FormValues,
} from '../state/reviewMachine';
import { applicantSchema } from '../validation/applicantSchema';
import { requiredFieldsPresent, validateApplicantInput } from '../validation/inputValidator';
import { ComparePanel } from './ComparePanel';
import { ErrorSummary } from './ErrorSummary';
import { ExportBar } from './ExportBar';
import { FactorTable } from './FactorTable';
import { ProfileForm, fieldDomId } from './ProfileForm';
import { ResultPanel } from './ResultPanel';
import { RulesPanel } from './RulesPanel';

export interface AppProps {
  source?: ApplicantSource;
  downloader?: Downloader;
  clock?: Clock;
  newId?: IdSource;
  /** Show invalid demo configs in the version selector (dev or `?demo=config-error`). */
  showInvalidConfigs?: boolean;
  /** Start with an invalid demo config selected (`?demo=config-error`). */
  startWithConfigError?: boolean;
}

const DEMO_CONFIG_KEY = 'invalid-demo:unknown-operator';

function problemFrom(loaded: LoadedRuleSet): ConfigProblem | null {
  if (loaded.result.ok) return null;
  return { source: loaded.source.path, ruleSetVersion: null, issues: loaded.result.issues };
}

/** Raw profile (numbers/strings) → form strings. Unknown keys are not shown in the form. */
function toFormValues(raw: Readonly<Record<string, unknown>>): FormValues {
  const out: Record<string, string> = {};
  for (const f of applicantSchema.fields) {
    const v = raw[f.id];
    out[f.id] = v === undefined || v === null ? '' : String(v);
  }
  return out;
}

export function App({
  source = fixtureAdapter,
  downloader = browserDownloader,
  clock = systemClock,
  newId = randomEvaluationId,
  showInvalidConfigs = false,
  startWithConfigError = false,
}: AppProps) {
  const releases = useMemo(() => releaseSources(), []);
  const demos = useMemo(
    () => (showInvalidConfigs ? invalidDemoSources() : []),
    [showInvalidConfigs],
  );
  const allSources = useMemo(() => [...releases, ...demos], [releases, demos]);
  const samples = useMemo(() => source.listSamples(), [source]);

  const defaultKey = `release:${appConfig.defaultRuleSetVersion}`;
  const initialKey = startWithConfigError && demos.length > 0 ? DEMO_CONFIG_KEY : defaultKey;

  // The default release is validated synchronously so the first render is already correct.
  const [selectedKey, setSelectedKey] = useState(initialKey);
  const [loaded, setLoaded] = useState<LoadedRuleSet | null>(() => {
    const src = releases.find((r) => r.key === initialKey);
    return src ? validateReleaseNow(src) : null;
  });

  const [state, dispatch] = useReducer(reviewReducer, initialReviewState, (s) => {
    const src = releases.find((r) => r.key === initialKey);
    if (src) {
      const problem = problemFrom(validateReleaseNow(src));
      return problem ? reviewReducer(s, { type: 'RULESET_INVALID', problem }) : s;
    }
    const demo = demos.find((d) => d.key === initialKey);
    if (demo) {
      // Resolved asynchronously below; nothing can be scored until then.
      return reviewReducer(s, {
        type: 'RULESET_INVALID',
        problem: { source: demo.path, ruleSetVersion: null, issues: [] },
      });
    }
    return reviewReducer(s, {
      type: 'RULESET_INVALID',
      problem: {
        source: 'config/app-config.json',
        ruleSetVersion: appConfig.defaultRuleSetVersion,
        issues: [
          {
            code: 'DEFAULT_VERSION_NOT_FOUND',
            path: '/defaultRuleSetVersion',
            message: `No file config/rulesets/ruleset-${appConfig.defaultRuleSetVersion}.json exists.`,
          },
        ],
      },
    });
  });

  const tokenRef = useRef(0);
  const selectedKeyRef = useRef(initialKey);
  const lastExportRef = useRef<'json' | 'csv'>('json');
  const summaryRef = useRef<HTMLDivElement>(null);

  const applyLoaded = useCallback((next: LoadedRuleSet) => {
    setLoaded(next);
    const problem = problemFrom(next);
    if (problem) {
      logger.diag({
        category: 'config',
        code: 'CONFIG_INVALID',
        ruleSetVersion: next.source.label,
      });
      dispatch({ type: 'RULESET_INVALID', problem });
    } else {
      dispatch({ type: 'RULESET_VALID' });
    }
  }, []);

  const selectRuleSet = useCallback(
    (key: string) => {
      setSelectedKey(key);
      selectedKeyRef.current = key;
      const src: RuleSetSource | undefined = allSources.find((s) => s.key === key);
      if (!src) return;
      // Validate on every selection. Never fall back to another version.
      if (src.kind === 'release') {
        applyLoaded(validateReleaseNow(src));
        return;
      }
      // Lazily loaded demo config: nothing can be scored until it has been validated.
      setLoaded(null);
      dispatch({
        type: 'RULESET_INVALID',
        problem: { source: src.path, ruleSetVersion: null, issues: [] },
      });
      void loadRuleSet(src).then((next) => {
        // Ignore a slow load if the reviewer has since picked another version.
        if (selectedKeyRef.current === next.source.key) applyLoaded(next);
      });
    },
    [allSources, applyLoaded],
  );

  // `?demo=config-error`: load the invalid demo config on start.
  useEffect(() => {
    const demo = demos.find((d) => d.key === initialKey);
    if (!demo) return;
    void loadRuleSet(demo).then((next) => {
      if (selectedKeyRef.current === next.source.key) applyLoaded(next);
    });
  }, [demos, initialKey, applyLoaded]);

  // Move focus to the first invalid field whenever the machine asks for it.
  useEffect(() => {
    if (state.focusRequest === 0) return;
    const first = state.issues[0];
    const el = first ? document.getElementById(fieldDomId(first.field)) : null;
    if (el) el.focus();
    else summaryRef.current?.focus();
    // Only re-run when a new focus request is made.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state.focusRequest]);

  // On narrow screens the result sits below the form and rules; bring it into view
  // after each new evaluation. Focus stays where the reviewer put it.
  const resultId = state.result?.evaluationId;
  useEffect(() => {
    if (!resultId) return;
    const panel = document.querySelector('.result');
    if (!panel || typeof panel.scrollIntoView !== 'function') return;
    const top = panel.getBoundingClientRect().top;
    if (top < 0 || top > window.innerHeight * 0.6) {
      const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
      panel.scrollIntoView({ block: 'start', behavior: reduce ? 'auto' : 'smooth' });
    }
  }, [resultId]);

  const activeRuleSet = loaded?.result.ok ? loaded.result.ruleSet : null;
  const requiredPresent = requiredFieldsPresent(state.values, applicantSchema);
  const evaluateEnabled = activeRuleSet !== null && canEvaluate(state, requiredPresent);
  const exportEnabled = canExport(state);

  const onEvaluate = () => {
    if (!evaluateEnabled || !activeRuleSet || !loaded) return;
    tokenRef.current += 1;
    const token = tokenRef.current;
    const values = state.values;
    const ruleSet = activeRuleSet;
    dispatch({ type: 'EVALUATE_REQUESTED', token });

    // Deferred so the "Evaluating…" state can paint; stale tokens are discarded.
    setTimeout(() => {
      const parsed = validateApplicantInput(values, applicantSchema);
      if (!parsed.ok) {
        parsed.issues.forEach((i) =>
          logger.diag({ category: 'input', code: i.code, field: i.field }),
        );
        dispatch({ type: 'EVALUATION_INVALID', token, issues: parsed.issues });
        return;
      }
      try {
        const result = evaluate(parsed.input, ruleSet, {
          evaluationId: newId(),
          now: () => clock.now(),
        });
        dispatch({ type: 'EVALUATION_SUCCEEDED', token, result });
      } catch {
        logger.diag({
          category: 'scoring',
          code: 'SCORING_INVARIANT',
          ruleSetVersion: ruleSet.ruleSetVersion,
        });
        dispatch({
          type: 'EVALUATION_FAILED',
          token,
          problem: {
            source: loaded.source.path,
            ruleSetVersion: ruleSet.ruleSetVersion,
            issues: [
              {
                code: 'SCORING_INVARIANT',
                path: '/',
                message:
                  'The scoring engine could not produce a trustworthy score. No score is shown.',
              },
            ],
          },
        });
      }
    }, 0);
  };

  const onLoadSample = (id: string) => {
    void source.loadSample(id).then((raw) => {
      const check = validateApplicantInput(raw, applicantSchema);
      dispatch({
        type: 'SAMPLE_LOADED',
        values: toFormValues(raw),
        issues: check.ok ? [] : check.issues,
      });
    });
  };

  const runExport = (kind: 'json' | 'csv') => {
    const result = state.result;
    if (!canExport(state) || !result) return;
    lastExportRef.current = kind;
    try {
      downloader(
        kind === 'json'
          ? {
              name: exportFileName(result, 'json'),
              mime: 'application/json',
              content: toJson(result),
            }
          : { name: exportFileName(result, 'csv'), mime: 'text/csv', content: toCsv(result) },
      );
      dispatch({ type: 'EXPORT_SUCCEEDED' });
    } catch {
      logger.diag({
        category: 'export',
        code: 'EXPORT_FAILED',
        ruleSetVersion: result.ruleSetVersion,
      });
      dispatch({ type: 'EXPORT_FAILED' });
    }
  };

  let evaluateHint: string | null = null;
  if (state.status === 'configError')
    evaluateHint = 'Evaluate is unavailable: the rule set failed validation.';
  else if (state.status === 'invalid')
    evaluateHint = 'Correct the fields listed above, then evaluate.';
  else if (!requiredPresent) evaluateHint = 'Complete all required fields to evaluate.';

  let exportHint: string | null = null;
  if (!exportEnabled) {
    exportHint =
      state.result && state.stale
        ? 'Re-evaluate to export: inputs or the rule-set version changed.'
        : 'Export is available after a completed evaluation.';
  }

  const footerVersion = activeRuleSet?.ruleSetVersion ?? 'NOT LOADED';

  // Scale marks come from the rule set that produced the result, never from another version.
  const scaleMarks =
    activeRuleSet && state.result && activeRuleSet.ruleSetVersion === state.result.ruleSetVersion
      ? { bands: activeRuleSet.riskBands, threshold: activeRuleSet.highRisk.scoreAtOrAbove }
      : null;

  return (
    <div className="page">
      <header className="topbar">
        <span className="meta">G495 / Finance Ops</span>
        <span className="meta">Risk review</span>
      </header>

      <main className="main" id="main">
        <div className="intro">
          <h1 className="page-title">Configurable risk review</h1>
          <p className="decision-note" role="note">
            Prototype for human review. This is decision support — not an approval or rejection, and
            not a validated predictive model. All rules and thresholds are illustrative.
          </p>
        </div>

        <div className="grid">
          <div className="col col--left">
            <ErrorSummary ref={summaryRef} schema={applicantSchema} issues={state.issues} />
            <ProfileForm
              schema={applicantSchema}
              values={state.values}
              issues={state.issues}
              samples={samples}
              canEvaluate={evaluateEnabled}
              evaluating={state.status === 'evaluating'}
              evaluateHint={evaluateHint}
              confirmingClear={state.confirmingClear}
              onFieldChange={(field, value) => dispatch({ type: 'FIELD_CHANGED', field, value })}
              onLoadSample={onLoadSample}
              onEvaluate={onEvaluate}
              onClear={() => dispatch({ type: 'CLEAR_REQUESTED' })}
              onClearConfirm={() => dispatch({ type: 'CLEAR_CONFIRMED' })}
              onClearCancel={() => dispatch({ type: 'CLEAR_CANCELLED' })}
            />
            <RulesPanel
              releases={releases}
              demos={demos}
              selectedKey={selectedKey}
              loaded={loaded}
              onSelect={selectRuleSet}
            />
          </div>

          <div className="col col--right">
            <ResultPanel
              status={state.status}
              result={state.result}
              stale={state.stale}
              configProblem={state.configProblem}
              scaleMarks={scaleMarks}
            />
            {state.result ? <FactorTable result={state.result} stale={state.stale} /> : null}
            <ExportBar
              enabled={exportEnabled}
              hint={exportHint}
              failed={state.status === 'exportError'}
              onExport={runExport}
              onRetry={() => runExport(lastExportRef.current)}
            />
            {state.result && !state.stale && exportEnabled ? (
              <ComparePanel releases={releases} values={state.values} result={state.result} />
            ) : null}
          </div>
        </div>
      </main>

      <footer className="footer">
        <span className="meta">G495 · Configurable risk scoring · Prototype</span>
        <span className="meta" data-testid="footer-version">
          Rule-set {footerVersion}
        </span>
      </footer>
    </div>
  );
}
