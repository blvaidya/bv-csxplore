import { Plus, Trash2 } from 'lucide-react';
import { AssessmentInput, LoanItem, LoanType } from '../types/assessment';
import { formatINR } from '../utils/formatters';

interface Props {
  data: AssessmentInput;
  onChange: (next: AssessmentInput) => void;
}

export function StepIncomeExpenses({ data, onChange }: Props) {
  const { income, expenses, personal } = data;

  const updateIncome = <K extends keyof AssessmentInput['income']>(
    key: K,
    value: AssessmentInput['income'][K]
  ) => {
    onChange({
      ...data,
      income: { ...income, [key]: value },
    });
  };

  const addLoan = () => {
    const newLoan: LoanItem = {
      id: `loan-${Date.now()}`,
      type: 'car',
      label: 'Car / Personal Loan',
      outstandingPrincipal: 500000,
      monthlyEmi: 12000,
      remainingYears: 4,
    };
    onChange({
      ...data,
      expenses: { ...expenses, loans: [...expenses.loans, newLoan] },
    });
  };

  const updateLoan = (id: string, patch: Partial<LoanItem>) => {
    onChange({
      ...data,
      expenses: {
        ...expenses,
        loans: expenses.loans.map((l) => (l.id === id ? { ...l, ...patch } : l)),
      },
    });
  };

  const removeLoan = (id: string) => {
    onChange({
      ...data,
      expenses: {
        ...expenses,
        loans: expenses.loans.filter((l) => l.id !== id),
      },
    });
  };

  const totalMonthlyIncome =
    income.primaryMonthlyNet +
    (income.mode === 'dual' && personal.maritalStatus === 'married' ? income.spouseMonthlyNet : 0) +
    (income.hasInheritedIncome ? income.inheritedMonthlyPassive : 0);

  return (
    <div>
      <div className="fsa-card">
        <h2>Step 2: Income Sources (Single, Dual &amp; Inherited)</h2>
        <p className="fsa-subtext">
          Choose your household earning structure. Monthly total today: <strong>{formatINR(totalMonthlyIncome)} / month</strong>.
        </p>

        <div className="fsa-field" style={{ marginBottom: 16 }}>
          <label>Household Earning Type</label>
          <div className="fsa-toggle-group">
            <button
              type="button"
              className={`fsa-toggle-btn ${income.mode === 'single' ? 'active' : ''}`}
              onClick={() => updateIncome('mode', 'single')}
            >
              Single Income
            </button>
            <button
              type="button"
              className={`fsa-toggle-btn ${income.mode === 'dual' ? 'active' : ''}`}
              onClick={() => {
                onChange({
                  ...data,
                  personal: { ...personal, maritalStatus: 'married' },
                  income: {
                    ...income,
                    mode: 'dual',
                    spouseMonthlyNet: income.spouseMonthlyNet || 80000,
                  },
                });
              }}
            >
              Dual Income (Self + Spouse)
            </button>
          </div>
        </div>

        <div className="fsa-grid-2">
          <div className="fsa-field">
            <label>Primary Monthly Net Take-Home Income (₹)</label>
            <input
              type="number"
              min={0}
              step={5000}
              value={income.primaryMonthlyNet}
              onChange={(e) => updateIncome('primaryMonthlyNet', Number(e.target.value) || 0)}
            />
          </div>
          <div className="fsa-field">
            <label>Expected Annual Salary Growth (%)</label>
            <input
              type="number"
              min={0}
              max={25}
              step={0.5}
              value={income.primaryAnnualGrowthPct}
              onChange={(e) => updateIncome('primaryAnnualGrowthPct', Number(e.target.value) || 0)}
            />
          </div>
        </div>

        {income.mode === 'dual' && (
          <div className="fsa-subpanel" style={{ marginTop: 16 }}>
            <h3>Spouse Income Details</h3>
            <div className="fsa-grid-3">
              <div className="fsa-field">
                <label>Spouse Monthly Net Income (₹)</label>
                <input
                  type="number"
                  min={0}
                  step={5000}
                  value={income.spouseMonthlyNet}
                  onChange={(e) => updateIncome('spouseMonthlyNet', Number(e.target.value) || 0)}
                />
              </div>
              <div className="fsa-field">
                <label>Spouse Annual Growth (%)</label>
                <input
                  type="number"
                  min={0}
                  max={25}
                  step={0.5}
                  value={income.spouseAnnualGrowthPct}
                  onChange={(e) => updateIncome('spouseAnnualGrowthPct', Number(e.target.value) || 0)}
                />
              </div>
              <div className="fsa-field">
                <label>Spouse Retirement Age</label>
                <input
                  type="number"
                  min={45}
                  max={75}
                  value={income.spouseRetirementAge}
                  onChange={(e) => updateIncome('spouseRetirementAge', Number(e.target.value) || 60)}
                />
              </div>
            </div>
          </div>
        )}

        <div className="fsa-subpanel" style={{ marginTop: 16 }}>
          <label className="fsa-checkbox-row">
            <input
              type="checkbox"
              checked={income.hasInheritedIncome}
              onChange={(e) => updateIncome('hasInheritedIncome', e.target.checked)}
            />
            <span>
              <strong>Include Inherited / Passive Income</strong> (rental property, family business, ancestral corpus, or expected inheritance)
            </span>
          </label>

          {income.hasInheritedIncome && (
            <div className="fsa-grid-2" style={{ marginTop: 14 }}>
              <div className="fsa-field">
                <label>Recurring Monthly Passive / Inherited Income (₹)</label>
                <input
                  type="number"
                  min={0}
                  step={2000}
                  value={income.inheritedMonthlyPassive}
                  onChange={(e) => updateIncome('inheritedMonthlyPassive', Number(e.target.value) || 0)}
                />
              </div>
              <div className="fsa-field">
                <label>Existing Inherited Liquid Corpus (₹)</label>
                <input
                  type="number"
                  min={0}
                  step={50000}
                  value={income.inheritedExistingCorpus}
                  onChange={(e) => updateIncome('inheritedExistingCorpus', Number(e.target.value) || 0)}
                />
              </div>
              <div className="fsa-field">
                <label>Expected Future Lump-Sum Inheritance (₹, Optional)</label>
                <input
                  type="number"
                  min={0}
                  step={100000}
                  value={income.inheritedFutureLumpSum}
                  onChange={(e) => updateIncome('inheritedFutureLumpSum', Number(e.target.value) || 0)}
                />
              </div>
              <div className="fsa-field">
                <label>Expected Year of Lump-Sum Inflow</label>
                <input
                  type="number"
                  min={new Date().getFullYear()}
                  max={new Date().getFullYear() + 45}
                  value={income.inheritedFutureYear}
                  onChange={(e) => updateIncome('inheritedFutureYear', Number(e.target.value) || new Date().getFullYear() + 10)}
                />
              </div>
            </div>
          )}
        </div>
      </div>

      <div className="fsa-card">
        <h2>Household Expenses &amp; Active Loans</h2>
        <div className="fsa-field" style={{ maxWidth: 420, marginBottom: 18 }}>
          <label>Monthly Household Living Expenses (₹)</label>
          <input
            type="number"
            min={0}
            step={2000}
            value={expenses.monthlyHouseholdLiving}
            onChange={(e) =>
              onChange({
                ...data,
                expenses: { ...expenses, monthlyHouseholdLiving: Number(e.target.value) || 0 },
              })
            }
          />
          <span className="fsa-hint">
            Include groceries, utilities, rent/maintenance, lifestyle &amp; routine medical. Exclude EMIs and school fees (entered separately).
          </span>
        </div>

        <div className="fsa-card-header">
          <h3>Active Loans / EMIs</h3>
          <button type="button" className="fsa-btn fsa-btn-secondary fsa-btn-sm" onClick={addLoan}>
            <Plus size={16} /> Add Loan
          </button>
        </div>

        {expenses.loans.length === 0 ? (
          <p className="fsa-hint">No active loans added.</p>
        ) : (
          expenses.loans.map((loan) => (
            <div className="fsa-subpanel" key={loan.id}>
              <div className="fsa-subpanel-top">
                <strong>{loan.label || 'Loan'}</strong>
                <button
                  type="button"
                  className="fsa-btn fsa-btn-danger"
                  onClick={() => removeLoan(loan.id)}
                >
                  <Trash2 size={14} /> Remove
                </button>
              </div>
              <div className="fsa-grid-4">
                <div className="fsa-field">
                  <label>Loan Type</label>
                  <select
                    value={loan.type}
                    onChange={(e) => {
                      const t = e.target.value as LoanType;
                      const labels: Record<LoanType, string> = {
                        home: 'Home Loan',
                        car: 'Car Loan',
                        education: 'Education Loan',
                        personal: 'Personal Loan',
                      };
                      updateLoan(loan.id, { type: t, label: labels[t] });
                    }}
                  >
                    <option value="home">Home Loan</option>
                    <option value="car">Car Loan</option>
                    <option value="education">Education Loan</option>
                    <option value="personal">Personal Loan</option>
                  </select>
                </div>
                <div className="fsa-field">
                  <label>Outstanding Principal (₹)</label>
                  <input
                    type="number"
                    min={0}
                    step={50000}
                    value={loan.outstandingPrincipal}
                    onChange={(e) => updateLoan(loan.id, { outstandingPrincipal: Number(e.target.value) || 0 })}
                  />
                </div>
                <div className="fsa-field">
                  <label>Monthly EMI (₹)</label>
                  <input
                    type="number"
                    min={0}
                    step={1000}
                    value={loan.monthlyEmi}
                    onChange={(e) => updateLoan(loan.id, { monthlyEmi: Number(e.target.value) || 0 })}
                  />
                </div>
                <div className="fsa-field">
                  <label>Remaining Tenure (Yrs)</label>
                  <input
                    type="number"
                    min={1}
                    max={30}
                    value={loan.remainingYears}
                    onChange={(e) => updateLoan(loan.id, { remainingYears: Number(e.target.value) || 1 })}
                  />
                </div>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
