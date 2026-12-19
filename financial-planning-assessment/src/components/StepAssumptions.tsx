import { AssessmentInput } from '../types/assessment';

interface Props {
  data: AssessmentInput;
  onChange: (next: AssessmentInput) => void;
}

interface SliderConfig {
  key: keyof AssessmentInput['assumptions'];
  label: string;
  hint: string;
  min: number;
  max: number;
  step: number;
  suffix: string;
}

const SLIDERS: SliderConfig[] = [
  {
    key: 'generalInflationPct',
    label: 'General Inflation Rate',
    hint: 'Indian household lifestyle, marriage, house & medical baseline (Default: 8%)',
    min: 4,
    max: 12,
    step: 0.5,
    suffix: '%',
  },
  {
    key: 'educationInflationPct',
    label: 'Education Inflation Rate',
    hint: 'Applies to Schooling, Bachelor’s & Master’s / Study Abroad (Default: 16%)',
    min: 8,
    max: 22,
    step: 0.5,
    suffix: '%',
  },
  {
    key: 'retirementAge',
    label: 'Target Retirement Age',
    hint: 'Age when active primary salary stops (Default: 60 years)',
    min: 50,
    max: 70,
    step: 1,
    suffix: ' yrs',
  },
  {
    key: 'lifeExpectancy',
    label: 'Planning Horizon (Life Expectancy)',
    hint: 'Age till which retirement corpus should last (Default: 85 years)',
    min: 75,
    max: 95,
    step: 1,
    suffix: ' yrs',
  },
  {
    key: 'preRetirementReturnPct',
    label: 'Expected Pre-Retirement Return',
    hint: 'Blended return across EPF, NPS, PPF, Mutual Funds & Debt (Default: 10%)',
    min: 6,
    max: 15,
    step: 0.5,
    suffix: '%',
  },
  {
    key: 'postRetirementReturnPct',
    label: 'Post-Retirement Safe Return',
    hint: 'Conservative annuity / SWP / debt return after retirement (Default: 7%)',
    min: 4,
    max: 10,
    step: 0.5,
    suffix: '%',
  },
  {
    key: 'postRetirementExpenseRatioPct',
    label: 'Post-Retirement Living Expense Ratio',
    hint: '% of pre-retirement household living expenses needed after retirement (Default: 80%)',
    min: 50,
    max: 100,
    step: 5,
    suffix: '%',
  },
];

export function StepAssumptions({ data, onChange }: Props) {
  const { assumptions } = data;

  const update = (key: keyof AssessmentInput['assumptions'], value: number, min: number, max: number) => {
    const clamped = Math.min(max, Math.max(min, Number(value.toFixed(1))));
    onChange({
      ...data,
      assumptions: { ...assumptions, [key]: clamped },
    });
  };

  return (
    <div className="fsa-card">
      <h2>Step 5: Inflation &amp; Retirement Assumptions</h2>
      <p className="fsa-subtext">
        Pre-configured with realistic Indian defaults (8% general inflation, 16% education inflation, retirement at 60). Use the sliders or −/+ buttons to test conservative or optimistic scenarios.
      </p>

      <div className="fsa-grid-2">
        {SLIDERS.map((s) => {
          const val = assumptions[s.key];
          return (
            <div className="fsa-slider-card" key={s.key}>
              <div className="fsa-slider-top">
                <label htmlFor={`slider-${s.key}`} style={{ fontWeight: 700, color: 'var(--csx-dark)' }}>
                  {s.label}
                </label>
                <span className="fsa-slider-value">
                  {val}
                  {s.suffix}
                </span>
              </div>
              <div className="fsa-slider-controls">
                <button
                  type="button"
                  className="fsa-step-mini"
                  aria-label={`Decrease ${s.label}`}
                  onClick={() => update(s.key, val - s.step, s.min, s.max)}
                >
                  −
                </button>
                <input
                  id={`slider-${s.key}`}
                  type="range"
                  min={s.min}
                  max={s.max}
                  step={s.step}
                  value={val}
                  onChange={(e) => update(s.key, Number(e.target.value), s.min, s.max)}
                />
                <button
                  type="button"
                  className="fsa-step-mini"
                  aria-label={`Increase ${s.label}`}
                  onClick={() => update(s.key, val + s.step, s.min, s.max)}
                >
                  +
                </button>
              </div>
              <div className="fsa-hint" style={{ marginTop: 6 }}>
                {s.hint}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
