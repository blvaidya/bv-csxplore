import { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowLeft, ArrowRight, RotateCcw, ShieldCheck } from 'lucide-react';
import { ReportDashboard } from './components/ReportDashboard';
import { StepAssetsInsurance } from './components/StepAssetsInsurance';
import { StepAssumptions } from './components/StepAssumptions';
import { StepGoals } from './components/StepGoals';
import { StepIncomeExpenses } from './components/StepIncomeExpenses';
import { StepPersonal } from './components/StepPersonal';
import { createInitialAssessmentInput } from './data/defaults';
import { runFinancialAssessment } from './engine/calculator';
import { AssessmentInput } from './types/assessment';

const STORAGE_KEY = 'csxplore_financial_assessment_v1';

const STEPS = [
  { num: 1, title: 'Personal & Family' },
  { num: 2, title: 'Income & Loans' },
  { num: 3, title: 'PF, NPS & Insurance' },
  { num: 4, title: 'Life Goals' },
  { num: 5, title: 'Assumptions' },
  { num: 6, title: 'Gap Report' },
];

function loadSavedInput(): AssessmentInput {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return createInitialAssessmentInput();
    const parsed = JSON.parse(raw) as Partial<AssessmentInput>;
    const defaults = createInitialAssessmentInput();
    return {
      personal: { ...defaults.personal, ...parsed.personal },
      children: Array.isArray(parsed.children) ? parsed.children : defaults.children,
      income: { ...defaults.income, ...parsed.income },
      expenses: { ...defaults.expenses, ...parsed.expenses },
      existingAssets: { ...defaults.existingAssets, ...parsed.existingAssets },
      goals: { ...defaults.goals, ...parsed.goals },
      assumptions: { ...defaults.assumptions, ...parsed.assumptions },
    };
  } catch {
    return createInitialAssessmentInput();
  }
}

export function App() {
  const [step, setStep] = useState<number>(1);
  const [data, setData] = useState<AssessmentInput>(() => loadSavedInput());
  const [isUnlocked, setIsUnlocked] = useState<boolean>(false);
  const [unlockBanner, setUnlockBanner] = useState<string>('');
  const startedAtRef = useRef<number>(Date.now());

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
    } catch {
      // Ignore storage quota errors in private browsing
    }
  }, [data]);

  const report = useMemo(() => runFinancialAssessment(data), [data]);

  const handleClearData = () => {
    const fresh = createInitialAssessmentInput();
    setData(fresh);
    setStep(1);
    setIsUnlocked(false);
    setUnlockBanner('');
    try {
      localStorage.removeItem(STORAGE_KEY);
    } catch {
      // Ignore
    }
  };

  const handleQuickAssumptionChange = (patch: Partial<AssessmentInput['assumptions']>) => {
    setData((prev) => ({
      ...prev,
      assumptions: { ...prev.assumptions, ...patch },
    }));
  };

  return (
    <div className="fsa-shell">
      <header className="fsa-topbar no-print">
        <a className="fsa-brand" href="../">
          CSXplore <span className="fsa-brand-accent">· Financial Self-Assessment</span>
        </a>
        <div className="fsa-topbar-actions">
          <span className="fsa-trust-pill">
            <ShieldCheck size={15} /> 100% Private Browser Calculation
          </span>
          <button
            type="button"
            className="fsa-btn fsa-btn-secondary fsa-btn-sm"
            onClick={handleClearData}
            title="Reset all inputs and clear local browser storage"
          >
            <RotateCcw size={14} /> Clear My Data
          </button>
        </div>
      </header>

      <section className="fsa-hero">
        <div className="fsa-eyebrow">CSXplore Solutions · India Personal Finance Checkup</div>
        <h1>Financial Readiness &amp; Gap Self-Assessment</h1>
        <p>
          Map your household income (single, dual, or inherited), project inflation-adjusted milestones across 3-phase child education, marriage, house, car, and retirement at 60, and uncover insurance or retirement gaps in minutes.
        </p>
      </section>

      <nav className="fsa-stepper no-print" aria-label="Assessment Steps">
        {STEPS.map((s) => (
          <button
            key={s.num}
            type="button"
            className={`fsa-step-btn ${step === s.num ? 'active' : step > s.num ? 'completed' : ''}`}
            onClick={() => setStep(s.num)}
          >
            <span className="fsa-step-num">Step {s.num}</span>
            <span className="fsa-step-title">{s.title}</span>
          </button>
        ))}
      </nav>

      <main>
        {step === 1 && <StepPersonal data={data} onChange={setData} />}
        {step === 2 && <StepIncomeExpenses data={data} onChange={setData} />}
        {step === 3 && <StepAssetsInsurance data={data} onChange={setData} />}
        {step === 4 && <StepGoals data={data} onChange={setData} />}
        {step === 5 && <StepAssumptions data={data} onChange={setData} />}
        {step === 6 && (
          <ReportDashboard
            data={data}
            report={report}
            startedAtMs={startedAtRef.current}
            isUnlocked={isUnlocked}
            unlockBanner={unlockBanner}
            onUnlock={(msg) => {
              setIsUnlocked(true);
              setUnlockBanner(msg);
            }}
            onChangeAssumptions={handleQuickAssumptionChange}
          />
        )}
      </main>

      <div className="fsa-nav-bar no-print">
        <div>
          {step > 1 && (
            <button
              type="button"
              className="fsa-btn fsa-btn-secondary"
              onClick={() => {
                setStep((s) => Math.max(1, s - 1));
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
            >
              <ArrowLeft size={16} /> Previous Step
            </button>
          )}
        </div>
        <div>
          {step < 6 && (
            <button
              type="button"
              className={`fsa-btn ${step === 5 ? 'fsa-btn-green' : 'fsa-btn-primary'}`}
              onClick={() => {
                setStep((s) => Math.min(6, s + 1));
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
            >
              {step === 5 ? 'Generate Gap Analysis Report' : 'Next Step'} <ArrowRight size={16} />
            </button>
          )}
        </div>
      </div>

      <footer className="fsa-footer">
        <p style={{ margin: '0 0 6px' }}>
          <strong>Disclaimer:</strong> This Financial Self-Assessment tool is provided by CSXplore Solutions strictly for financial awareness and educational planning. Projections are illustrative estimates based on user-entered assumptions (inflation, returns, retirement age) and do not constitute guaranteed returns or formal SEBI-registered investment advice.
        </p>
        <p style={{ margin: 0 }}>
          Privacy: All calculations run locally in your browser. Contact details and high-level gap summaries are transmitted only when you explicitly submit the 1:1 discussion form.
        </p>
      </footer>
    </div>
  );
}

export default App;
