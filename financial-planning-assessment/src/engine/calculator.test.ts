import { describe, expect, it } from 'vitest';
import { createInitialAssessmentInput } from '../data/defaults';
import { runFinancialAssessment } from './calculator';

describe('runFinancialAssessment', () => {
  it('computes 3-phase child education milestones from current class', () => {
    const input = createInitialAssessmentInput();
    // Child in Class 8 -> 5 years to 12th completion -> Bachelor's starts in 2031, Master's in 2035
    input.children = [
      {
        id: 'c1',
        name: 'Aarav',
        age: 13,
        currentClass: '8',
        annualSchoolFeeToday: 150000,
        bachelorsStream: 'engineering',
        bachelorsCostToday: 1600000,
        mastersOption: 'study_abroad',
        mastersCostToday: 6000000,
        marriageAge: 27,
        marriageCostToday: 2000000,
      },
    ];

    const refDate = new Date('2026-06-01');
    const report = runFinancialAssessment(input, refDate);

    expect(report.totals.totalSchoolingFutureCost).toBeGreaterThan(0);
    expect(report.totals.totalBachelorsFutureCost).toBeGreaterThan(1600000);
    expect(report.totals.totalMastersFutureCost).toBeGreaterThan(6000000);

    const bachRow = report.yearlyRows.find((r) => r.year === 2031);
    expect(bachRow?.bachelorsExpenses).toBeGreaterThan(0);
    expect(bachRow?.milestones.some((m) => m.includes("Bachelor's Starts"))).toBe(true);

    const mastRow = report.yearlyRows.find((r) => r.year === 2035);
    expect(mastRow?.mastersExpenses).toBeGreaterThan(0);
    expect(mastRow?.milestones.some((m) => m.includes('Study Abroad'))).toBe(true);
  });

  it('tracks both nominal and inflation-adjusted post-60 income drop ages', () => {
    const input = createInitialAssessmentInput();
    input.existingAssets.epfBalance = 200000;
    input.existingAssets.mutualFundsEquity = 100000;
    input.existingAssets.fdDebtSavings = 0;
    input.existingAssets.ppfBalance = 0;
    input.existingAssets.npsBalance = 0;
    input.existingAssets.goldOtherAssets = 0;
    input.expenses.monthlyHouseholdLiving = 110000;

    const report = runFinancialAssessment(input, new Date('2026-06-01'));
    expect(report.criticalAges.incomeBelowHalfRealAge).not.toBeNull();
    expect(report.criticalAges.incomeBelowHalfNominalAge).not.toBeNull();
    expect(report.criticalAges.incomeBelowHalfRealAge!).toBeLessThanOrEqual(
      report.criticalAges.incomeBelowHalfNominalAge!
    );
  });

  it('increases total income when dual and inherited income are enabled', () => {
    const singleInput = createInitialAssessmentInput();
    const dualInput = createInitialAssessmentInput();
    dualInput.income.mode = 'dual';
    dualInput.income.spouseMonthlyNet = 100000;
    dualInput.income.hasInheritedIncome = true;
    dualInput.income.inheritedMonthlyPassive = 30000;

    const r1 = runFinancialAssessment(singleInput, new Date('2026-06-01'));
    const r2 = runFinancialAssessment(dualInput, new Date('2026-06-01'));

    expect(r2.currentAnnualIncome).toBeGreaterThan(r1.currentAnnualIncome);
  });

  it('responds dynamically to education inflation changes', () => {
    const lowEdu = createInitialAssessmentInput();
    lowEdu.assumptions.educationInflationPct = 10;

    const highEdu = createInitialAssessmentInput();
    highEdu.assumptions.educationInflationPct = 18;

    const rLow = runFinancialAssessment(lowEdu, new Date('2026-06-01'));
    const rHigh = runFinancialAssessment(highEdu, new Date('2026-06-01'));

    expect(rHigh.totals.totalEducationFutureCost).toBeGreaterThan(rLow.totals.totalEducationFutureCost);
  });
});
