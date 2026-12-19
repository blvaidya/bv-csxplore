import { AssessmentInput } from '../types/assessment';

interface Props {
  data: AssessmentInput;
  onChange: (next: AssessmentInput) => void;
}

export function StepAssetsInsurance({ data, onChange }: Props) {
  const { existingAssets } = data;

  const update = <K extends keyof AssessmentInput['existingAssets']>(
    key: K,
    value: AssessmentInput['existingAssets'][K]
  ) => {
    onChange({
      ...data,
      existingAssets: { ...existingAssets, [key]: value },
    });
  };

  return (
    <div>
      <div className="fsa-card">
        <h2>Step 3: Existing Retirement Accounts &amp; Investments</h2>
        <p className="fsa-subtext">
          Include PF, NPS, PPF, and other investments so we can project your realistic retirement corpus at age 60.
        </p>

        <div className="fsa-grid-3">
          <div className="fsa-field">
            <label>EPF / PF Current Balance (₹)</label>
            <input
              type="number"
              min={0}
              step={50000}
              value={existingAssets.epfBalance}
              onChange={(e) => update('epfBalance', Number(e.target.value) || 0)}
            />
          </div>
          <div className="fsa-field">
            <label>EPF Monthly Contribution (Self + Employer, ₹)</label>
            <input
              type="number"
              min={0}
              step={1000}
              value={existingAssets.epfMonthlyContribution}
              onChange={(e) => update('epfMonthlyContribution', Number(e.target.value) || 0)}
            />
          </div>
          <div className="fsa-field">
            <label>NPS Current Corpus (₹)</label>
            <input
              type="number"
              min={0}
              step={25000}
              value={existingAssets.npsBalance}
              onChange={(e) => update('npsBalance', Number(e.target.value) || 0)}
            />
          </div>

          <div className="fsa-field">
            <label>NPS Annual Contribution (₹)</label>
            <input
              type="number"
              min={0}
              step={5000}
              value={existingAssets.npsAnnualContribution}
              onChange={(e) => update('npsAnnualContribution', Number(e.target.value) || 0)}
            />
          </div>
          <div className="fsa-field">
            <label>PPF Current Balance (₹)</label>
            <input
              type="number"
              min={0}
              step={25000}
              value={existingAssets.ppfBalance}
              onChange={(e) => update('ppfBalance', Number(e.target.value) || 0)}
            />
          </div>
          <div className="fsa-field">
            <label>PPF Annual Contribution (₹)</label>
            <input
              type="number"
              min={0}
              step={5000}
              value={existingAssets.ppfAnnualContribution}
              onChange={(e) => update('ppfAnnualContribution', Number(e.target.value) || 0)}
            />
          </div>

          <div className="fsa-field">
            <label>Mutual Funds &amp; Direct Equity (₹)</label>
            <input
              type="number"
              min={0}
              step={50000}
              value={existingAssets.mutualFundsEquity}
              onChange={(e) => update('mutualFundsEquity', Number(e.target.value) || 0)}
            />
          </div>
          <div className="fsa-field">
            <label>FD / RD / Savings / Debt (₹)</label>
            <input
              type="number"
              min={0}
              step={50000}
              value={existingAssets.fdDebtSavings}
              onChange={(e) => update('fdDebtSavings', Number(e.target.value) || 0)}
            />
          </div>
          <div className="fsa-field">
            <label>Gold / Investment Real Estate (₹)</label>
            <input
              type="number"
              min={0}
              step={50000}
              value={existingAssets.goldOtherAssets}
              onChange={(e) => update('goldOtherAssets', Number(e.target.value) || 0)}
            />
          </div>
        </div>
      </div>

      <div className="fsa-card">
        <h2>Existing Life &amp; Health Insurance</h2>
        <p className="fsa-subtext">
          Helps identify protection gaps across Term Life cover, personal Family Floater health insurance, and parents’ cover.
        </p>

        <div className="fsa-grid-3">
          <div className="fsa-field">
            <label>Term Life Insurance Sum Assured (₹)</label>
            <input
              type="number"
              min={0}
              step={500000}
              value={existingAssets.termLifeCover}
              onChange={(e) => update('termLifeCover', Number(e.target.value) || 0)}
            />
          </div>
          <div className="fsa-field">
            <label>LIC / Endowment / ULIP Sum Assured (₹)</label>
            <input
              type="number"
              min={0}
              step={100000}
              value={existingAssets.endowmentUlipCover}
              onChange={(e) => update('endowmentUlipCover', Number(e.target.value) || 0)}
            />
          </div>
          <div className="fsa-field">
            <label>Total Annual Life Insurance Premium (₹)</label>
            <input
              type="number"
              min={0}
              step={2000}
              value={existingAssets.annualLifePremium}
              onChange={(e) => update('annualLifePremium', Number(e.target.value) || 0)}
            />
          </div>

          <div className="fsa-field">
            <label>Expected Policy Maturity Value (₹, Optional)</label>
            <input
              type="number"
              min={0}
              step={100000}
              value={existingAssets.endowmentExpectedMaturity}
              onChange={(e) => update('endowmentExpectedMaturity', Number(e.target.value) || 0)}
            />
          </div>
          <div className="fsa-field">
            <label>Policy Maturity at Your Age</label>
            <input
              type="number"
              min={30}
              max={75}
              value={existingAssets.endowmentMaturityAge}
              onChange={(e) => update('endowmentMaturityAge', Number(e.target.value) || 55)}
            />
          </div>
        </div>

        <div className="fsa-grid-3" style={{ marginTop: 16 }}>
          <div className="fsa-field">
            <label>Employer / Corporate Health Cover (₹)</label>
            <input
              type="number"
              min={0}
              step={100000}
              value={existingAssets.employerHealthCover}
              onChange={(e) => update('employerHealthCover', Number(e.target.value) || 0)}
            />
          </div>
          <div className="fsa-field">
            <label>Personal Family Floater Health Cover (₹)</label>
            <input
              type="number"
              min={0}
              step={100000}
              value={existingAssets.personalHealthCover}
              onChange={(e) => update('personalHealthCover', Number(e.target.value) || 0)}
            />
            <span className="fsa-hint">Independent of your employer</span>
          </div>
          <div className="fsa-field">
            <label>Parents’ Dedicated Health Cover (₹)</label>
            <input
              type="number"
              min={0}
              step={100000}
              value={existingAssets.parentsHealthCover}
              onChange={(e) => update('parentsHealthCover', Number(e.target.value) || 0)}
            />
          </div>
        </div>
      </div>
    </div>
  );
}
