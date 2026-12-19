import { BACHELORS_PRESETS, MASTERS_PRESETS } from '../data/defaults';
import { AssessmentInput, BachelorsStream, ChildProfile, MastersOption } from '../types/assessment';
import { getYearsTo12thCompletion } from '../utils/formatters';

interface Props {
  data: AssessmentInput;
  onChange: (next: AssessmentInput) => void;
}

export function StepGoals({ data, onChange }: Props) {
  const { children, goals } = data;
  const currentYear = new Date().getFullYear();

  const updateChild = (id: string, patch: Partial<ChildProfile>) => {
    onChange({
      ...data,
      children: children.map((c) => (c.id === id ? { ...c, ...patch } : c)),
    });
  };

  const updateGoals = <K extends keyof AssessmentInput['goals']>(
    key: K,
    value: AssessmentInput['goals'][K]
  ) => {
    onChange({
      ...data,
      goals: { ...goals, [key]: value },
    });
  };

  return (
    <div>
      <div className="fsa-card">
        <h2>Step 4: Child Education (3 Phases) &amp; Marriage</h2>
        <p className="fsa-subtext">
          Enter costs in <strong>today’s rupees (₹)</strong>. The engine automatically inflates education at{' '}
          <strong>{data.assumptions.educationInflationPct}%</strong> and marriage/general goals at{' '}
          <strong>{data.assumptions.generalInflationPct}%</strong>.
        </p>

        {children.length === 0 ? (
          <p className="fsa-hint">
            No children were added in Step 1. You can go back to Step 1 to add children, or proceed with House, Car &amp; Retirement goals below.
          </p>
        ) : (
          children.map((child) => {
            const yearsTo12th = getYearsTo12thCompletion(child.currentClass, child.age);
            const bachelorsYear = currentYear + yearsTo12th;
            const mastersYear = bachelorsYear + Math.max(4, BACHELORS_PRESETS[child.bachelorsStream].durationYears);

            return (
              <div className="fsa-subpanel" key={child.id}>
                <div className="fsa-subpanel-top">
                  <strong>
                    {child.name} (Age {child.age}) — 12th Complete / Bachelor’s in {bachelorsYear}, Master’s in {mastersYear}
                  </strong>
                </div>

                <div className="fsa-grid-3">
                  <div className="fsa-field">
                    <label>Phase 1: Annual School Fee Today (Nursery–12th, ₹)</label>
                    <input
                      type="number"
                      min={0}
                      step={10000}
                      value={child.annualSchoolFeeToday}
                      onChange={(e) => updateChild(child.id, { annualSchoolFeeToday: Number(e.target.value) || 0 })}
                    />
                  </div>

                  <div className="fsa-field">
                    <label>Phase 2: Bachelor’s Stream (at Age 18)</label>
                    <select
                      value={child.bachelorsStream}
                      onChange={(e) => {
                        const stream = e.target.value as BachelorsStream;
                        updateChild(child.id, {
                          bachelorsStream: stream,
                          bachelorsCostToday: BACHELORS_PRESETS[stream].costToday,
                        });
                      }}
                    >
                      {Object.entries(BACHELORS_PRESETS).map(([key, info]) => (
                        <option key={key} value={key}>
                          {info.label}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="fsa-field">
                    <label>Bachelor’s Total Cost Today (₹)</label>
                    <input
                      type="number"
                      min={0}
                      step={100000}
                      value={child.bachelorsCostToday}
                      onChange={(e) => updateChild(child.id, { bachelorsCostToday: Number(e.target.value) || 0 })}
                    />
                  </div>

                  <div className="fsa-field">
                    <label>Phase 3: Master’s / Study Abroad (+4 yrs)</label>
                    <select
                      value={child.mastersOption}
                      onChange={(e) => {
                        const opt = e.target.value as MastersOption;
                        updateChild(child.id, {
                          mastersOption: opt,
                          mastersCostToday: MASTERS_PRESETS[opt].costToday,
                        });
                      }}
                    >
                      {Object.entries(MASTERS_PRESETS).map(([key, info]) => (
                        <option key={key} value={key}>
                          {info.label}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="fsa-field">
                    <label>Master’s / Abroad Total Cost Today (₹)</label>
                    <input
                      type="number"
                      min={0}
                      step={100000}
                      disabled={child.mastersOption === 'none'}
                      value={child.mastersCostToday}
                      onChange={(e) => updateChild(child.id, { mastersCostToday: Number(e.target.value) || 0 })}
                    />
                  </div>

                  <div className="fsa-field">
                    <label>Marriage Target Age &amp; Today’s Cost (₹)</label>
                    <div style={{ display: 'grid', gridTemplateColumns: '85px 1fr', gap: 8 }}>
                      <input
                        type="number"
                        min={21}
                        max={38}
                        value={child.marriageAge}
                        title="Target marriage age"
                        onChange={(e) => updateChild(child.id, { marriageAge: Number(e.target.value) || 27 })}
                      />
                      <input
                        type="number"
                        min={0}
                        step={100000}
                        value={child.marriageCostToday}
                        onChange={(e) => updateChild(child.id, { marriageCostToday: Number(e.target.value) || 0 })}
                      />
                    </div>
                  </div>
                </div>
              </div>
            );
          })
        )}
      </div>

      <div className="fsa-card">
        <h2>Major Lifestyle Goals: House &amp; Car</h2>

        <div className="fsa-subpanel">
          <label className="fsa-checkbox-row">
            <input
              type="checkbox"
              checked={goals.planHouse}
              onChange={(e) => updateGoals('planHouse', e.target.checked)}
            />
            <span>
              <strong>Plan to Buy a House / Upgrade Home</strong>
            </span>
          </label>
          {goals.planHouse && (
            <div className="fsa-grid-3" style={{ marginTop: 14 }}>
              <div className="fsa-field">
                <label>Target Purchase Year</label>
                <input
                  type="number"
                  min={currentYear}
                  max={currentYear + 35}
                  value={goals.houseTargetYear}
                  onChange={(e) => updateGoals('houseTargetYear', Number(e.target.value) || currentYear + 5)}
                />
              </div>
              <div className="fsa-field">
                <label>House Cost in Today’s Value (₹)</label>
                <input
                  type="number"
                  min={0}
                  step={500000}
                  value={goals.houseCostToday}
                  onChange={(e) => updateGoals('houseCostToday', Number(e.target.value) || 0)}
                />
              </div>
              <div className="fsa-field">
                <label>Down Payment (% — rest modeled as 15-yr loan)</label>
                <input
                  type="number"
                  min={10}
                  max={100}
                  step={5}
                  value={goals.houseDownPaymentPct}
                  onChange={(e) => updateGoals('houseDownPaymentPct', Number(e.target.value) || 30)}
                />
              </div>
            </div>
          )}
        </div>

        <div className="fsa-subpanel">
          <label className="fsa-checkbox-row">
            <input
              type="checkbox"
              checked={goals.planCar}
              onChange={(e) => updateGoals('planCar', e.target.checked)}
            />
            <span>
              <strong>Plan to Buy / Upgrade Car</strong>
            </span>
          </label>
          {goals.planCar && (
            <div className="fsa-grid-3" style={{ marginTop: 14 }}>
              <div className="fsa-field">
                <label>Target Purchase Year</label>
                <input
                  type="number"
                  min={currentYear}
                  max={currentYear + 35}
                  value={goals.carTargetYear}
                  onChange={(e) => updateGoals('carTargetYear', Number(e.target.value) || currentYear + 3)}
                />
              </div>
              <div className="fsa-field">
                <label>Car Cost in Today’s Value (₹)</label>
                <input
                  type="number"
                  min={0}
                  step={100000}
                  value={goals.carCostToday}
                  onChange={(e) => updateGoals('carCostToday', Number(e.target.value) || 0)}
                />
              </div>
              <div className="fsa-field">
                <label>Repeat Upgrade Cycle</label>
                <select
                  value={goals.carRepeatYears}
                  onChange={(e) => updateGoals('carRepeatYears', Number(e.target.value))}
                >
                  <option value={0}>One-time Purchase Only</option>
                  <option value={8}>Every 8 Years</option>
                  <option value={10}>Every 10 Years</option>
                  <option value={12}>Every 12 Years</option>
                </select>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
