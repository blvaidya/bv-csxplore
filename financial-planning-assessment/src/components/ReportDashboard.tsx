import { FormEvent, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Lock,
  Printer,
  ShieldAlert,
  Unlock,
} from 'lucide-react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  ComposedChart,
  Legend,
  Line,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { buildClientToken, submitLead } from '../services/leadService';
import { AssessmentInput, AssessmentReport, LeadFormPayload, RiskLevel } from '../types/assessment';
import { formatINR, formatINRCompact } from '../utils/formatters';

interface Props {
  data: AssessmentInput;
  report: AssessmentReport;
  startedAtMs: number;
  isUnlocked: boolean;
  onUnlock: (message: string) => void;
  unlockBanner: string;
  onChangeAssumptions: (patch: Partial<AssessmentInput['assumptions']>) => void;
}

const PRIORITY_OPTIONS = [
  'Term Life Insurance',
  'Personal & Parents Health Insurance',
  'Child Education & Marriage Planning',
  'Retirement & Pension Planning',
  'Tax & Investment Optimization',
];

function riskLabel(level: RiskLevel): string {
  if (level === 'healthy') return 'On Track';
  if (level === 'caution') return 'Needs Attention';
  return 'High Gap';
}

export function ReportDashboard({
  data,
  report,
  startedAtMs,
  isUnlocked,
  onUnlock,
  unlockBanner,
  onChangeAssumptions,
}: Props) {
  const [fullName, setFullName] = useState(data.personal.fullName);
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [preferredMode, setPreferredMode] = useState<'whatsapp' | 'phone' | 'video'>('whatsapp');
  const [preferredTimeSlot, setPreferredTimeSlot] = useState('Weekday Evening (6–8 PM IST)');
  const [priorityAreas, setPriorityAreas] = useState<string[]>([
    'Term Life Insurance',
    'Retirement & Pension Planning',
  ]);
  const [consentAccepted, setConsentAccepted] = useState(false);
  const [honeypot, setHoneypot] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const scoreTone: RiskLevel =
    report.readinessScore >= 75 ? 'healthy' : report.readinessScore >= 50 ? 'caution' : 'critical';

  const togglePriority = (item: string) => {
    setPriorityAreas((prev) =>
      prev.includes(item) ? prev.filter((p) => p !== item) : [...prev, item]
    );
  };

  const handleLeadSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setErrorMsg('');

    const trimmedName = fullName.trim();
    const cleanedPhone = phone.replace(/[\s\-+]/g, '').replace(/^91(?=\d{10}$)/, '');
    const trimmedEmail = email.trim();

    if (trimmedName.length < 2) {
      setErrorMsg('Please enter your full name.');
      return;
    }
    if (!/^[6-9]\d{9}$/.test(cleanedPhone)) {
      setErrorMsg('Please enter a valid 10-digit Indian mobile / WhatsApp number.');
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      setErrorMsg('Please enter a valid email address.');
      return;
    }
    if (!consentAccepted) {
      setErrorMsg('Please accept the consent checkbox to unlock your detailed report and request a 1:1 discussion.');
      return;
    }

    const elapsedSeconds = Math.max(1, Math.round((Date.now() - startedAtMs) / 1000));
    const payload: LeadFormPayload = {
      fullName: trimmedName,
      phone: `+91${cleanedPhone}`,
      email: trimmedEmail,
      preferredMode,
      preferredTimeSlot,
      priorityAreas,
      consentAccepted,
      honeypot,
      elapsedSeconds,
      clientToken: buildClientToken(elapsedSeconds),
      summary: {
        currentAge: report.currentAge,
        cityTier: data.personal.cityTier,
        incomeMode: data.income.mode,
        hasInheritedIncome: data.income.hasInheritedIncome,
        childrenCount: data.children.length,
        readinessScore: report.readinessScore,
        termCoverGap: report.insuranceGaps.termCoverGap,
        healthCoverGap: report.insuranceGaps.healthCoverGap,
        totalEducationFutureCost: Math.round(report.totals.totalEducationFutureCost),
        retirementCorpusGap: Math.round(report.totals.retirementCorpusGap),
        incomeBelowHalfNominalAge: report.criticalAges.incomeBelowHalfNominalAge,
        incomeBelowHalfRealAge: report.criticalAges.incomeBelowHalfRealAge,
        corpusExhaustionAge: report.criticalAges.corpusExhaustionAge,
      },
    };

    try {
      setSubmitting(true);
      const result = await submitLead(payload);
      onUnlock(result.message);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Something went wrong. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  // Prepare chart series (in ₹ Lakhs for readability)
  const timelineData = report.yearlyRows.map((r) => ({
    age: r.age,
    year: r.year,
    incomeL: Number((r.totalIncome / 1e5).toFixed(2)),
    baselineExpL: Number(((r.livingExpenses + r.emiExpenses) / 1e5).toFixed(2)),
    milestoneExpL: Number(
      (
        (r.schoolingExpenses +
          r.bachelorsExpenses +
          r.mastersExpenses +
          r.marriageExpenses +
          r.houseExpenses +
          r.carExpenses) /
        1e5
      ).toFixed(2)
    ),
    corpusCr: Number((r.endingCorpus / 1e7).toFixed(2)),
  }));

  const postRetirementData = report.yearlyRows
    .filter((r) => r.age >= data.assumptions.retirementAge - 2)
    .map((r) => ({
      age: r.age,
      corpusCr: Number((r.endingCorpus / 1e7).toFixed(2)),
      sustainableNominalL: Number((r.sustainableIncomeNominal / 1e5).toFixed(2)),
      sustainableRealL: Number((r.sustainableIncomeReal / 1e5).toFixed(2)),
      halfCurrentIncomeL: Number((report.halfCurrentAnnualIncome / 1e5).toFixed(2)),
    }));

  const goalChartData = report.goalBreakdown.map((g) => ({
    name: g.name.length > 26 ? `${g.name.slice(0, 24)}…` : g.name,
    fundedL: Number((g.fundedEstimate / 1e5).toFixed(1)),
    gapL: Number((g.gap / 1e5).toFixed(1)),
  }));

  const whatsappNum = (import.meta.env.VITE_ADVISOR_WHATSAPP as string | undefined)?.trim();

  return (
    <div>
      {/* PART A: EXECUTIVE SUMMARY (ALWAYS VISIBLE) */}
      <div className="fsa-score-banner">
        <div className={`fsa-score-circle ${scoreTone}`}>
          <span className="fsa-score-num">{report.readinessScore}</span>
          <span className="fsa-score-label">Score / 100</span>
        </div>
        <div>
          <div style={{ fontSize: '0.8rem', textTransform: 'uppercase', letterSpacing: 1.2, color: '#93c5fd', fontWeight: 700 }}>
            Executive Financial Self-Assessment Summary
          </div>
          <h2 style={{ margin: '4px 0 8px', color: '#ffffff', fontSize: '1.5rem' }}>
            {data.personal.fullName ? `${data.personal.fullName}’s` : 'Your'} Family Financial Gap Snapshot
          </h2>
          <p style={{ margin: 0, color: '#cbd5e1', fontSize: '0.92rem' }}>
            Current Age: <strong>{report.currentAge}</strong> · Retirement Target:{' '}
            <strong>Age {data.assumptions.retirementAge}</strong> · Current Annual Income:{' '}
            <strong>{formatINRCompact(report.currentAnnualIncome)}</strong> · General Inflation:{' '}
            <strong>{data.assumptions.generalInflationPct}%</strong> · Education Inflation:{' '}
            <strong>{data.assumptions.educationInflationPct}%</strong>
          </p>
          <div className="fsa-badge-row">
            <span className={`fsa-badge ${report.riskBadges.protection}`}>
              Term Life: {riskLabel(report.riskBadges.protection)}
            </span>
            <span className={`fsa-badge ${report.riskBadges.health}`}>
              Health Cover: {riskLabel(report.riskBadges.health)}
            </span>
            <span className={`fsa-badge ${report.riskBadges.childGoals}`}>
              Child Goals: {riskLabel(report.riskBadges.childGoals)}
            </span>
            <span className={`fsa-badge ${report.riskBadges.retirement}`}>
              Retirement: {riskLabel(report.riskBadges.retirement)}
            </span>
            <span className={`fsa-badge ${report.riskBadges.debt}`}>
              Debt Ratio: {riskLabel(report.riskBadges.debt)}
            </span>
          </div>
        </div>
      </div>

      {/* Live Quick-Adjust Assumptions Bar */}
      <div className="fsa-card no-print" style={{ padding: '16px 20px' }}>
        <div className="fsa-grid-3">
          <div className="fsa-slider-card" style={{ padding: '10px 12px' }}>
            <div className="fsa-slider-top">
              <span style={{ fontSize: '0.82rem', fontWeight: 700 }}>General Inflation</span>
              <span className="fsa-slider-value" style={{ fontSize: '0.95rem' }}>
                {data.assumptions.generalInflationPct}%
              </span>
            </div>
            <input
              type="range"
              min={4}
              max={12}
              step={0.5}
              style={{ width: '100%', accentColor: 'var(--csx-blue)' }}
              value={data.assumptions.generalInflationPct}
              onChange={(e) => onChangeAssumptions({ generalInflationPct: Number(e.target.value) })}
            />
          </div>

          <div className="fsa-slider-card" style={{ padding: '10px 12px' }}>
            <div className="fsa-slider-top">
              <span style={{ fontSize: '0.82rem', fontWeight: 700 }}>Education Inflation</span>
              <span className="fsa-slider-value" style={{ fontSize: '0.95rem' }}>
                {data.assumptions.educationInflationPct}%
              </span>
            </div>
            <input
              type="range"
              min={8}
              max={22}
              step={0.5}
              style={{ width: '100%', accentColor: 'var(--csx-blue)' }}
              value={data.assumptions.educationInflationPct}
              onChange={(e) => onChangeAssumptions({ educationInflationPct: Number(e.target.value) })}
            />
          </div>

          <div className="fsa-slider-card" style={{ padding: '10px 12px' }}>
            <div className="fsa-slider-top">
              <span style={{ fontSize: '0.82rem', fontWeight: 700 }}>Retirement Age</span>
              <span className="fsa-slider-value" style={{ fontSize: '0.95rem' }}>
                {data.assumptions.retirementAge} yrs
              </span>
            </div>
            <input
              type="range"
              min={50}
              max={70}
              step={1}
              style={{ width: '100%', accentColor: 'var(--csx-blue)' }}
              value={data.assumptions.retirementAge}
              onChange={(e) => onChangeAssumptions({ retirementAge: Number(e.target.value) })}
            />
          </div>
        </div>
      </div>

      {/* Headline KPI Cards */}
      <div className="fsa-grid-4" style={{ marginBottom: 18 }}>
        <div className={`fsa-kpi-card ${report.totals.totalEducationFutureCost > 0 ? 'caution' : 'healthy'}`}>
          <div className="fsa-kpi-title">Total Future Education Cost</div>
          <div className="fsa-kpi-value">{formatINRCompact(report.totals.totalEducationFutureCost)}</div>
          <div className="fsa-kpi-sub">
            Schooling: {formatINRCompact(report.totals.totalSchoolingFutureCost)} · UG/PG:{' '}
            {formatINRCompact(report.totals.totalBachelorsFutureCost + report.totals.totalMastersFutureCost)}
          </div>
        </div>

        <div className={`fsa-kpi-card ${report.totals.retirementCorpusGap > 0 ? 'critical' : 'healthy'}`}>
          <div className="fsa-kpi-title">Retirement Corpus Gap (Age {data.assumptions.retirementAge})</div>
          <div className="fsa-kpi-value">{formatINRCompact(report.totals.retirementCorpusGap)}</div>
          <div className="fsa-kpi-sub">
            Required: {formatINRCompact(report.totals.requiredCorpusAtRetirement)} · Projected:{' '}
            {formatINRCompact(report.totals.projectedCorpusAtRetirement)}
          </div>
        </div>

        <div className={`fsa-kpi-card ${report.insuranceGaps.termCoverGap > 0 ? 'critical' : 'healthy'}`}>
          <div className="fsa-kpi-title">Term Life Insurance Gap</div>
          <div className="fsa-kpi-value">{formatINRCompact(report.insuranceGaps.termCoverGap)}</div>
          <div className="fsa-kpi-sub">
            Recommended: {formatINRCompact(report.insuranceGaps.recommendedTermCover)} · Existing:{' '}
            {formatINRCompact(report.insuranceGaps.existingLifeCover)}
          </div>
        </div>

        <div className={`fsa-kpi-card ${report.insuranceGaps.healthCoverGap > 0 ? 'critical' : 'healthy'}`}>
          <div className="fsa-kpi-title">Personal Health Cover Gap</div>
          <div className="fsa-kpi-value">{formatINRCompact(report.insuranceGaps.healthCoverGap)}</div>
          <div className="fsa-kpi-sub">
            {report.insuranceGaps.employerOnlyHealthWarning
              ? 'Warning: Relying only on employer cover'
              : `Recommended: ${formatINRCompact(report.insuranceGaps.recommendedPersonalHealth)}`}
          </div>
        </div>
      </div>

      {/* Dual Absolute + Inflation-Adjusted Post-60 Income Drop Alert */}
      <div className="fsa-alert-box">
        <h3 style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <AlertTriangle size={19} /> Post-Retirement Income Alert (Below 50% of Current Income:{' '}
          {formatINRCompact(report.halfCurrentAnnualIncome)}/yr)
        </h3>
        <div className="fsa-grid-3" style={{ marginTop: 10 }}>
          <div>
            <div style={{ fontSize: '0.8rem', fontWeight: 700, color: '#9a3412', textTransform: 'uppercase' }}>
              Inflation-Adjusted (Real Purchasing Power)
            </div>
            <div style={{ fontSize: '1.15rem', fontWeight: 800, color: 'var(--csx-dark)' }}>
              {report.criticalAges.incomeBelowHalfRealAge !== null
                ? `Drops below 50% at Age ${report.criticalAges.incomeBelowHalfRealAge}`
                : `Stays above 50% till Age ${data.assumptions.lifeExpectancy}`}
            </div>
            <div className="fsa-hint">
              Sustainable income at {data.assumptions.retirementAge} in today’s money:{' '}
              <strong>{formatINR(report.criticalAges.sustainableMonthlyAt60Real)}/mo</strong>
            </div>
          </div>

          <div>
            <div style={{ fontSize: '0.8rem', fontWeight: 700, color: '#9a3412', textTransform: 'uppercase' }}>
              Absolute (Nominal ₹) Terms
            </div>
            <div style={{ fontSize: '1.15rem', fontWeight: 800, color: 'var(--csx-dark)' }}>
              {report.criticalAges.incomeBelowHalfNominalAge !== null
                ? `Drops below 50% at Age ${report.criticalAges.incomeBelowHalfNominalAge}`
                : `Stays above 50% till Age ${data.assumptions.lifeExpectancy}`}
            </div>
            <div className="fsa-hint">
              Sustainable nominal income at {data.assumptions.retirementAge}:{' '}
              <strong>{formatINR(report.criticalAges.sustainableMonthlyAt60Nominal)}/mo</strong>
            </div>
          </div>

          <div>
            <div style={{ fontSize: '0.8rem', fontWeight: 700, color: '#9a3412', textTransform: 'uppercase' }}>
              Retirement Corpus Exhaustion
            </div>
            <div style={{ fontSize: '1.15rem', fontWeight: 800, color: 'var(--csx-dark)' }}>
              {report.criticalAges.corpusExhaustionAge !== null
                ? `Corpus hits ₹0 at Age ${report.criticalAges.corpusExhaustionAge}`
                : `Lasts beyond Age ${data.assumptions.lifeExpectancy}`}
            </div>
            <div className="fsa-hint">
              {report.totals.additionalMonthlySipNeeded > 0
                ? `Est. extra monthly savings needed: ${formatINR(report.totals.additionalMonthlySipNeeded)}/mo`
                : 'Retirement corpus is currently on track.'}
            </div>
          </div>
        </div>
      </div>

      {/* Preview Chart 1 (Always Visible): Lifetime Income vs Expenses & Milestone Spikes */}
      <div className="fsa-card">
        <h3>Lifetime Income vs. Expenses &amp; Milestone Spikes (₹ Lakhs / Year)</h3>
        <p className="fsa-subtext">
          Visualizes household income against baseline living + EMI costs and milestone spikes (12th/Bachelor’s, Master’s +4 yrs, Marriage, House, Car, and post-60 income cliff).
        </p>
        <div style={{ width: '100%', height: 320 }}>
          <ResponsiveContainer>
            <ComposedChart data={timelineData} margin={{ top: 10, right: 16, left: 0, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
              <XAxis dataKey="age" label={{ value: 'Age', position: 'insideBottomRight', offset: -4 }} />
              <YAxis tickFormatter={(v) => `₹${v}L`} />
              <Tooltip formatter={(val: number) => `₹${val} L`} labelFormatter={(age) => `Age ${age}`} />
              <Legend />
              <ReferenceLine
                x={data.assumptions.retirementAge}
                stroke="#0f172a"
                strokeDasharray="4 4"
                label={{ value: `Retire (${data.assumptions.retirementAge})`, position: 'top', fill: '#0f172a', fontSize: 11 }}
              />
              <Bar dataKey="baselineExpL" name="Living + EMIs (₹L)" stackId="exp" fill="#94a3b8" />
              <Bar dataKey="milestoneExpL" name="Milestones: Edu/Marriage/House/Car (₹L)" stackId="exp" fill="#f97316" />
              <Line
                type="monotone"
                dataKey="incomeL"
                name="Total Annual Income (₹L)"
                stroke="#15803d"
                strokeWidth={2.5}
                dot={false}
              />
            </ComposedChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* PART B: SOFT-GATE LEAD CAPTURE (SHOWN UNTIL UNLOCKED) */}
      {!isUnlocked ? (
        <div className="fsa-gate-wrapper no-print">
          <div className="fsa-blurred-preview" aria-hidden="true">
            <div className="fsa-grid-2">
              <div className="fsa-card">
                <h3>Post-60 Sustainable Income &amp; Corpus Depletion Curve</h3>
                <p>Detailed age-by-age comparison of absolute and inflation-adjusted post-retirement income.</p>
              </div>
              <div className="fsa-card">
                <h3>Year-by-Year Cash Flow &amp; Printable PDF Report</h3>
                <p>Full tabular breakdown from Age {report.currentAge} to Age {data.assumptions.lifeExpectancy}.</p>
              </div>
            </div>
          </div>

          <div style={{ maxWidth: 760, margin: '0 auto' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 8 }}>
              <Lock size={22} color="#15803d" />
              <h2 style={{ margin: 0, color: 'var(--csx-dark)' }}>
                Unlock Your Full Detailed Report, Year-by-Year Table &amp; Printable PDF
              </h2>
            </div>
            <p className="fsa-subtext">
              Share your contact details to immediately unlock your complete gap breakdown, retirement depletion chart, personalized product checklist, and request a complimentary <strong>1:1 financial &amp; insurance planning discussion</strong>.
            </p>

            {errorMsg && <div className="fsa-error-banner">{errorMsg}</div>}

            <form onSubmit={handleLeadSubmit}>
              {/* Honeypot anti-spam field — invisible to humans */}
              <div className="fsa-honeypot" aria-hidden="true">
                <label htmlFor="website_url">Website</label>
                <input
                  id="website_url"
                  name="website_url"
                  type="text"
                  tabIndex={-1}
                  autoComplete="off"
                  value={honeypot}
                  onChange={(e) => setHoneypot(e.target.value)}
                />
              </div>

              <div className="fsa-grid-3">
                <div className="fsa-field">
                  <label htmlFor="leadName">Full Name *</label>
                  <input
                    id="leadName"
                    type="text"
                    required
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="Your full name"
                  />
                </div>
                <div className="fsa-field">
                  <label htmlFor="leadPhone">Mobile / WhatsApp (+91) *</label>
                  <input
                    id="leadPhone"
                    type="tel"
                    required
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="10-digit Indian mobile"
                  />
                </div>
                <div className="fsa-field">
                  <label htmlFor="leadEmail">Email Address *</label>
                  <input
                    id="leadEmail"
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@example.com"
                  />
                </div>
              </div>

              <div className="fsa-grid-2" style={{ marginTop: 14 }}>
                <div className="fsa-field">
                  <label htmlFor="leadMode">Preferred Contact Mode</label>
                  <select
                    id="leadMode"
                    value={preferredMode}
                    onChange={(e) => setPreferredMode(e.target.value as 'whatsapp' | 'phone' | 'video')}
                  >
                    <option value="whatsapp">WhatsApp Message / Call</option>
                    <option value="phone">Phone Call</option>
                    <option value="video">1:1 Video Discussion</option>
                  </select>
                </div>
                <div className="fsa-field">
                  <label htmlFor="leadSlot">Preferred Time Slot</label>
                  <select
                    id="leadSlot"
                    value={preferredTimeSlot}
                    onChange={(e) => setPreferredTimeSlot(e.target.value)}
                  >
                    <option value="Weekday Morning (10 AM–1 PM IST)">Weekday Morning (10 AM–1 PM IST)</option>
                    <option value="Weekday Evening (6–8 PM IST)">Weekday Evening (6–8 PM IST)</option>
                    <option value="Weekend Morning (10 AM–1 PM IST)">Weekend Morning (10 AM–1 PM IST)</option>
                    <option value="Weekend Afternoon (3–6 PM IST)">Weekend Afternoon (3–6 PM IST)</option>
                  </select>
                </div>
              </div>

              <div style={{ marginTop: 14 }}>
                <div style={{ fontSize: '0.85rem', fontWeight: 600, color: 'var(--csx-slate)', marginBottom: 8 }}>
                  Topics You’d Like to Discuss 1:1
                </div>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10 }}>
                  {PRIORITY_OPTIONS.map((topic) => (
                    <label
                      key={topic}
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: 6,
                        padding: '6px 10px',
                        borderRadius: 8,
                        border: '1px solid #cbd5e1',
                        background: priorityAreas.includes(topic) ? '#eff6ff' : '#ffffff',
                        fontSize: '0.84rem',
                        cursor: 'pointer',
                      }}
                    >
                      <input
                        type="checkbox"
                        checked={priorityAreas.includes(topic)}
                        onChange={() => togglePriority(topic)}
                      />
                      {topic}
                    </label>
                  ))}
                </div>
              </div>

              <label className="fsa-checkbox-row" style={{ marginTop: 16 }}>
                <input
                  type="checkbox"
                  checked={consentAccepted}
                  onChange={(e) => setConsentAccepted(e.target.checked)}
                />
                <span>
                  I consent to share my contact details and high-level financial gap summary with Balchandra Vaidya / CSXplore Solutions for a 1:1 financial, insurance, and savings planning discussion (in accordance with India’s DPDP Act).
                </span>
              </label>

              <div style={{ marginTop: 18, display: 'flex', flexWrap: 'wrap', gap: 12, alignItems: 'center' }}>
                <button type="submit" className="fsa-btn fsa-btn-green" disabled={submitting}>
                  <Unlock size={17} />
                  {submitting ? 'Unlocking Detailed Report…' : 'Unlock Full Report & Request 1:1 Discussion'}
                </button>
                <span className="fsa-hint">No spam. Your raw numbers remain private in your browser.</span>
              </div>
            </form>
          </div>
        </div>
      ) : (
        /* PART C: UNLOCKED DETAILED REPORT */
        <div>
          <div className="fsa-success-banner no-print" style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: 12 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <CheckCircle2 size={20} />
              <span>{unlockBanner || 'Full Detailed Report Unlocked!'}</span>
            </div>
            <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
              <button type="button" className="fsa-btn fsa-btn-primary fsa-btn-sm" onClick={() => window.print()}>
                <Printer size={15} /> Print / Save as PDF
              </button>
              {whatsappNum && (
                <a
                  className="fsa-btn fsa-btn-green fsa-btn-sm"
                  target="_blank"
                  rel="noopener noreferrer"
                  href={`https://wa.me/${whatsappNum}?text=${encodeURIComponent(
                    `Hi, I just completed the CSXplore Financial Self-Assessment (Score: ${report.readinessScore}/100) and would like to schedule a 1:1 discussion.`
                  )}`}
                >
                  Chat on WhatsApp
                </a>
              )}
            </div>
          </div>

          {/* Chart 2 & Chart 3 */}
          <div className="fsa-grid-2">
            <div className="fsa-card">
              <h3>Post-Retirement Sustainable Income vs. 50% Current Income (₹L/yr)</h3>
              <p className="fsa-subtext">
                Shows both <strong>Absolute (Nominal ₹)</strong> and <strong>Inflation-Adjusted (Real)</strong> sustainable income after age {data.assumptions.retirementAge}.
              </p>
              <div style={{ width: '100%', height: 280 }}>
                <ResponsiveContainer>
                  <AreaChart data={postRetirementData} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                    <XAxis dataKey="age" />
                    <YAxis tickFormatter={(v) => `₹${v}L`} />
                    <Tooltip formatter={(val: number) => `₹${val} L`} labelFormatter={(age) => `Age ${age}`} />
                    <Legend />
                    <ReferenceLine
                      y={Number((report.halfCurrentAnnualIncome / 1e5).toFixed(2))}
                      stroke="#dc2626"
                      strokeDasharray="4 4"
                      label={{ value: '50% Current Income', position: 'insideTopRight', fill: '#dc2626', fontSize: 11 }}
                    />
                    <Area
                      type="monotone"
                      dataKey="sustainableNominalL"
                      name="Absolute (Nominal ₹L)"
                      stroke="#2563eb"
                      fill="#dbeafe"
                    />
                    <Area
                      type="monotone"
                      dataKey="sustainableRealL"
                      name="Inflation-Adjusted (Real ₹L)"
                      stroke="#ea580c"
                      fill="#ffedd5"
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="fsa-card">
              <h3>Goal-by-Goal Funding vs. Gap Breakdown (₹ Lakhs)</h3>
              <p className="fsa-subtext">
                Compares projected inflation-adjusted goal costs against estimated funding capacity.
              </p>
              <div style={{ width: '100%', height: 280 }}>
                <ResponsiveContainer>
                  <BarChart data={goalChartData} layout="vertical" margin={{ top: 5, right: 16, left: 10, bottom: 5 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                    <XAxis type="number" tickFormatter={(v) => `₹${v}L`} />
                    <YAxis type="category" dataKey="name" width={140} tick={{ fontSize: 11 }} />
                    <Tooltip formatter={(val: number) => `₹${val} L`} />
                    <Legend />
                    <Bar dataKey="fundedL" name="Est. Funded (₹L)" stackId="g" fill="#16a34a" />
                    <Bar dataKey="gapL" name="Funding Gap (₹L)" stackId="g" fill="#ef4444" />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>

          {/* Personalized Action Plan / Insurance & Product Mapping */}
          <div className="fsa-card">
            <h3 style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <ShieldAlert size={19} color="#2563eb" /> Priority Financial &amp; Insurance Gap Recommendations
            </h3>
            {report.recommendations.length === 0 ? (
              <p className="fsa-hint">Your current financial trajectory looks well-balanced across protection, goals, and retirement.</p>
            ) : (
              report.recommendations.map((rec) => (
                <div className={`fsa-rec-card ${rec.priority}`} key={rec.id}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, marginBottom: 4 }}>
                    <strong>{rec.title}</strong>
                    <span className={`fsa-badge ${rec.priority}`}>{rec.category}</span>
                  </div>
                  <p style={{ margin: '0 0 6px', fontSize: '0.88rem', color: 'var(--csx-text)' }}>{rec.summary}</p>
                  <div style={{ fontSize: '0.85rem', color: 'var(--csx-blue-dark)', fontWeight: 600 }}>
                    Next Step: {rec.action}
                  </div>
                </div>
              ))
            )}
          </div>

          {/* Complete Year-by-Year Cash Flow & Milestone Table */}
          <div className="fsa-card">
            <h3>Complete Year-by-Year Cash Flow &amp; Milestone Projection</h3>
            <p className="fsa-subtext">
              Rows highlighted in red indicate cash-flow stress years; blue marks your target retirement age ({data.assumptions.retirementAge}).
            </p>
            <div className="fsa-table-wrap" style={{ maxHeight: 480 }}>
              <table className="fsa-table">
                <thead>
                  <tr>
                    <th>Year (Age)</th>
                    <th>Income</th>
                    <th>Living + EMI</th>
                    <th>Education</th>
                    <th>Other Goals</th>
                    <th>Ending Corpus</th>
                    <th>Post-60 Income (Abs / Real)</th>
                    <th>Milestones</th>
                  </tr>
                </thead>
                <tbody>
                  {report.yearlyRows.map((row) => {
                    const eduTotal = row.schoolingExpenses + row.bachelorsExpenses + row.mastersExpenses;
                    const otherGoals = row.marriageExpenses + row.houseExpenses + row.carExpenses;
                    const rowClass =
                      row.age === data.assumptions.retirementAge
                        ? 'retire-row'
                        : row.isStressYear
                          ? 'stress-row'
                          : '';

                    return (
                      <tr key={row.year} className={rowClass}>
                        <td>
                          {row.year} ({row.age})
                        </td>
                        <td>{formatINRCompact(row.totalIncome)}</td>
                        <td>{formatINRCompact(row.livingExpenses + row.emiExpenses)}</td>
                        <td>{eduTotal > 0 ? formatINRCompact(eduTotal) : '—'}</td>
                        <td>{otherGoals > 0 ? formatINRCompact(otherGoals) : '—'}</td>
                        <td>{formatINRCompact(row.endingCorpus)}</td>
                        <td>
                          {row.isPostRetirement
                            ? `${formatINRCompact(row.sustainableIncomeNominal)} / ${formatINRCompact(row.sustainableIncomeReal)}`
                            : '—'}
                        </td>
                        <td>
                          {row.milestones.length > 0
                            ? row.milestones.map((m) => (
                                <span className="fsa-milestone-tag" key={m}>
                                  {m}
                                </span>
                              ))
                            : '—'}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
