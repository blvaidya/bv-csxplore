import { BACHELORS_PRESETS, MASTERS_PRESETS } from '../data/defaults';
import {
  AssessmentInput,
  AssessmentReport,
  GoalSummary,
  RecommendationItem,
  RiskLevel,
  YearlyProjectionRow,
} from '../types/assessment';
import { calculateAgeFromDob, getYearsTo12thCompletion, getYearsUntilSchoolStarts } from '../utils/formatters';

function compound(pv: number, ratePct: number, years: number): number {
  if (pv <= 0 || years <= 0) return Math.max(0, pv);
  return pv * Math.pow(1 + ratePct / 100, years);
}

/**
 * Calculates sustainable annual payout (annuity-style) from a corpus over remainingYears
 * assuming postRetirementReturnPct annual return.
 */
function calculateSustainableAnnualPayout(corpus: number, annualReturnPct: number, remainingYears: number): number {
  if (corpus <= 0 || remainingYears <= 0) return 0;
  const r = annualReturnPct / 100;
  if (r <= 0.0001) return corpus / remainingYears;
  const factor = (r * Math.pow(1 + r, remainingYears)) / (Math.pow(1 + r, remainingYears) - 1);
  return corpus * factor;
}

/**
 * Calculates the corpus required at retirement to fund inflation-adjusted expenses
 * from retirementAge to lifeExpectancy.
 */
function calculateRequiredRetirementCorpus(
  firstYearRetirementExpense: number,
  postReturnPct: number,
  inflationPct: number,
  retirementYears: number
): number {
  if (firstYearRetirementExpense <= 0 || retirementYears <= 0) return 0;
  const r = postReturnPct / 100;
  const g = inflationPct / 100;
  let pv = 0;
  for (let t = 0; t < retirementYears; t += 1) {
    const expenseInYear = firstYearRetirementExpense * Math.pow(1 + g, t);
    pv += expenseInYear / Math.pow(1 + r, t + 1);
  }
  return pv;
}

/**
 * Monthly SIP required to close a target corpus gap in `years` at `annualReturnPct`.
 */
function calculateMonthlySipForTarget(targetAmount: number, annualReturnPct: number, years: number): number {
  if (targetAmount <= 0 || years <= 0) return 0;
  const months = Math.max(1, Math.round(years * 12));
  const monthlyRate = annualReturnPct / 100 / 12;
  if (monthlyRate <= 0.00001) return targetAmount / months;
  const fvFactor = ((Math.pow(1 + monthlyRate, months) - 1) / monthlyRate) * (1 + monthlyRate);
  return targetAmount / fvFactor;
}

export function runFinancialAssessment(input: AssessmentInput, referenceDate: Date = new Date()): AssessmentReport {
  const currentYear = referenceDate.getFullYear();
  const currentAge = calculateAgeFromDob(input.personal.dob, referenceDate);
  const {
    retirementAge,
    lifeExpectancy,
    generalInflationPct,
    educationInflationPct,
    preRetirementReturnPct,
    postRetirementReturnPct,
    postRetirementExpenseRatioPct,
  } = input.assumptions;

  const effectiveLifeExpectancy = Math.max(retirementAge + 5, lifeExpectancy);
  const horizonYears = Math.max(10, effectiveLifeExpectancy - currentAge);

  const primaryAnnualToday = Math.max(0, input.income.primaryMonthlyNet) * 12;
  const spouseAnnualToday =
    input.income.mode === 'dual' && input.personal.maritalStatus === 'married'
      ? Math.max(0, input.income.spouseMonthlyNet) * 12
      : 0;
  const passiveAnnualToday = input.income.hasInheritedIncome
    ? Math.max(0, input.income.inheritedMonthlyPassive) * 12
    : 0;

  const currentAnnualIncome = primaryAnnualToday + spouseAnnualToday + passiveAnnualToday;
  const halfCurrentAnnualIncome = currentAnnualIncome * 0.5;

  const baseLivingAnnualToday =
    (Math.max(0, input.expenses.monthlyHouseholdLiving) + Math.max(0, input.personal.parentsMonthlySupport)) * 12;

  const totalOutstandingLoans = input.expenses.loans.reduce(
    (sum, loan) => sum + Math.max(0, loan.outstandingPrincipal),
    0
  );

  // Initial investable + retirement corpus today
  let corpus =
    Math.max(0, input.existingAssets.epfBalance) +
    Math.max(0, input.existingAssets.ppfBalance) +
    Math.max(0, input.existingAssets.npsBalance) +
    Math.max(0, input.existingAssets.mutualFundsEquity) +
    Math.max(0, input.existingAssets.fdDebtSavings) +
    Math.max(0, input.existingAssets.goldOtherAssets) +
    (input.income.hasInheritedIncome ? Math.max(0, input.income.inheritedExistingCorpus) : 0);

  // Mandatory recurring retirement contributions (EPF + PPF + NPS) treated as savings into corpus
  const annualDedicatedRetirementContrib =
    Math.max(0, input.existingAssets.epfMonthlyContribution) * 12 +
    Math.max(0, input.existingAssets.ppfAnnualContribution) +
    Math.max(0, input.existingAssets.npsAnnualContribution);

  const yearlyRows: YearlyProjectionRow[] = [];
  const goalBreakdown: GoalSummary[] = [];

  // Track totals across horizon
  let totalSchoolingFutureCost = 0;
  let totalBachelorsFutureCost = 0;
  let totalMastersFutureCost = 0;
  let totalMarriageFutureCost = 0;
  let totalHouseFutureCost = 0;
  let totalCarFutureCost = 0;

  // Pre-compute per-child milestone schedules
  const childSchedules = input.children.map((child) => {
    const yearsTo12th = getYearsTo12thCompletion(child.currentClass, child.age);
    const schoolStartOffset = getYearsUntilSchoolStarts(child.currentClass, child.age);
    const bachelorsStartYear = currentYear + yearsTo12th;
    const bachelorsDuration = BACHELORS_PRESETS[child.bachelorsStream].durationYears;
    // Master's starts 4 years after 12th completion (or right after bachelor's if 5-yr MBBS/Law)
    const mastersStartYear = bachelorsStartYear + Math.max(4, bachelorsDuration);
    const mastersDuration = MASTERS_PRESETS[child.mastersOption].durationYears;
    const marriageOffset = Math.max(1, child.marriageAge - child.age);
    const marriageYear = currentYear + marriageOffset;

    return {
      child,
      schoolStartYear: currentYear + schoolStartOffset,
      schoolEndYear: child.currentClass === 'college' ? currentYear - 1 : bachelorsStartYear - 1,
      bachelorsStartYear,
      bachelorsEndYear: bachelorsStartYear + bachelorsDuration - 1,
      bachelorsDuration,
      mastersStartYear,
      mastersEndYear: mastersDuration > 0 ? mastersStartYear + mastersDuration - 1 : -1,
      mastersDuration,
      marriageYear,
    };
  });

  // Track per-goal totals for goal breakdown chart
  const childSchoolTotals = new Map<string, number>();
  const childBachelorsTotals = new Map<string, number>();
  const childMastersTotals = new Map<string, number>();
  const childMarriageTotals = new Map<string, number>();

  let projectedCorpusAtRetirement = corpus;
  let firstYearRetirementExpense = 0;
  let incomeBelowHalfNominalAge: number | null = null;
  let incomeBelowHalfRealAge: number | null = null;
  let corpusExhaustionAge: number | null = null;
  let firstCashFlowStressYear: number | null = null;
  let sustainableMonthlyAt60Nominal = 0;
  let sustainableMonthlyAt60Real = 0;

  const spouseAgeStart = input.personal.maritalStatus === 'married' ? input.personal.spouseAge : currentAge;

  for (let offset = 0; offset <= horizonYears; offset += 1) {
    const year = currentYear + offset;
    const age = currentAge + offset;
    const spouseAge = spouseAgeStart + offset;
    const isPostRetirement = age >= retirementAge;
    const milestones: string[] = [];

    if (age === retirementAge) {
      milestones.push(`Retirement (Age ${retirementAge})`);
      projectedCorpusAtRetirement = Math.max(0, corpus);
    }

    // 1. Income calculation
    const primaryIncome = !isPostRetirement
      ? compound(primaryAnnualToday, input.income.primaryAnnualGrowthPct, offset)
      : 0;

    const spouseWorking =
      input.income.mode === 'dual' &&
      input.personal.maritalStatus === 'married' &&
      spouseAge < input.income.spouseRetirementAge;

    const spouseIncome = spouseWorking
      ? compound(spouseAnnualToday, input.income.spouseAnnualGrowthPct, offset)
      : 0;

    const activeIncome = primaryIncome + spouseIncome;
    const passiveIncome = input.income.hasInheritedIncome
      ? compound(passiveAnnualToday, Math.min(generalInflationPct, 6), offset)
      : 0;

    let maturityInflow = 0;
    if (
      input.existingAssets.endowmentExpectedMaturity > 0 &&
      age === input.existingAssets.endowmentMaturityAge
    ) {
      maturityInflow += input.existingAssets.endowmentExpectedMaturity;
      milestones.push('Insurance Policy Maturity');
    }
    if (
      input.income.hasInheritedIncome &&
      input.income.inheritedFutureLumpSum > 0 &&
      year === input.income.inheritedFutureYear
    ) {
      maturityInflow += input.income.inheritedFutureLumpSum;
      milestones.push('Expected Inheritance Inflow');
    }

    const totalIncome = activeIncome + passiveIncome + maturityInflow;

    // 2. Expenses calculation
    const baseInflatedLiving = compound(baseLivingAnnualToday, generalInflationPct, offset);
    const livingExpenses = isPostRetirement
      ? baseInflatedLiving * (postRetirementExpenseRatioPct / 100)
      : baseInflatedLiving;

    if (age === retirementAge) {
      firstYearRetirementExpense = livingExpenses;
    }

    // EMIs active while remainingYears > offset
    const emiExpenses = input.expenses.loans.reduce((sum, loan) => {
      if (offset < loan.remainingYears) {
        return sum + Math.max(0, loan.monthlyEmi) * 12;
      }
      return sum;
    }, 0);

    // Life insurance premium during earning years
    const insurancePremium = !isPostRetirement ? Math.max(0, input.existingAssets.annualLifePremium) : 0;

    // Child Education & Marriage milestones
    let schoolingExpenses = 0;
    let bachelorsExpenses = 0;
    let mastersExpenses = 0;
    let marriageExpenses = 0;

    for (const sched of childSchedules) {
      const { child } = sched;
      if (year >= sched.schoolStartYear && year <= sched.schoolEndYear && child.annualSchoolFeeToday > 0) {
        const fee = compound(child.annualSchoolFeeToday, educationInflationPct, offset);
        schoolingExpenses += fee;
        childSchoolTotals.set(child.id, (childSchoolTotals.get(child.id) ?? 0) + fee);
      }

      if (
        year >= sched.bachelorsStartYear &&
        year <= sched.bachelorsEndYear &&
        child.bachelorsCostToday > 0 &&
        sched.bachelorsDuration > 0
      ) {
        const annualCost = compound(child.bachelorsCostToday / sched.bachelorsDuration, educationInflationPct, offset);
        bachelorsExpenses += annualCost;
        childBachelorsTotals.set(child.id, (childBachelorsTotals.get(child.id) ?? 0) + annualCost);
        if (year === sched.bachelorsStartYear) {
          milestones.push(`${child.name}: 12th Complete / Bachelor's Starts`);
        }
      }

      if (
        sched.mastersDuration > 0 &&
        year >= sched.mastersStartYear &&
        year <= sched.mastersEndYear &&
        child.mastersCostToday > 0
      ) {
        const annualCost = compound(child.mastersCostToday / sched.mastersDuration, educationInflationPct, offset);
        mastersExpenses += annualCost;
        childMastersTotals.set(child.id, (childMastersTotals.get(child.id) ?? 0) + annualCost);
        if (year === sched.mastersStartYear) {
          milestones.push(
            `${child.name}: ${child.mastersOption === 'study_abroad' ? 'Study Abroad' : "Master's"} (+4 yrs)`
          );
        }
      }

      if (year === sched.marriageYear && child.marriageCostToday > 0) {
        const cost = compound(child.marriageCostToday, generalInflationPct, offset);
        marriageExpenses += cost;
        childMarriageTotals.set(child.id, (childMarriageTotals.get(child.id) ?? 0) + cost);
        milestones.push(`${child.name}: Marriage`);
      }
    }

    // House Purchase milestone
    let houseExpenses = 0;
    if (input.goals.planHouse && input.goals.houseCostToday > 0) {
      const targetYear = input.goals.houseTargetYear;
      const downPct = Math.min(100, Math.max(10, input.goals.houseDownPaymentPct)) / 100;
      const houseFutureTotal = compound(input.goals.houseCostToday, generalInflationPct, Math.max(0, targetYear - currentYear));

      if (year === targetYear) {
        houseExpenses += houseFutureTotal * downPct;
        milestones.push('House Purchase');
      }
      // If financed (<100% down payment), model a 15-year loan EMI at 8.5% p.a.
      if (downPct < 1 && year >= targetYear && year < targetYear + 15) {
        const loanAmt = houseFutureTotal * (1 - downPct);
        const r = 0.085 / 12;
        const n = 15 * 12;
        const monthly = (loanAmt * r * Math.pow(1 + r, n)) / (Math.pow(1 + r, n) - 1);
        houseExpenses += monthly * 12;
      }
    }

    // Car Purchase / Upgrade milestone
    let carExpenses = 0;
    if (input.goals.planCar && input.goals.carCostToday > 0 && year >= input.goals.carTargetYear) {
      const yearsSinceFirst = year - input.goals.carTargetYear;
      const isCarYear =
        yearsSinceFirst === 0 ||
        (input.goals.carRepeatYears > 0 && yearsSinceFirst % input.goals.carRepeatYears === 0 && age <= 72);
      if (isCarYear) {
        carExpenses = compound(input.goals.carCostToday, generalInflationPct, offset);
        milestones.push(yearsSinceFirst === 0 ? 'Car Purchase' : 'Car Upgrade');
      }
    }

    totalSchoolingFutureCost += schoolingExpenses;
    totalBachelorsFutureCost += bachelorsExpenses;
    totalMastersFutureCost += mastersExpenses;
    totalMarriageFutureCost += marriageExpenses;
    totalHouseFutureCost += houseExpenses;
    totalCarFutureCost += carExpenses;

    const totalExpenses =
      livingExpenses +
      emiExpenses +
      insurancePremium +
      schoolingExpenses +
      bachelorsExpenses +
      mastersExpenses +
      marriageExpenses +
      houseExpenses +
      carExpenses;

    const netCashFlow = totalIncome - totalExpenses;
    const isStressYear = !isPostRetirement && netCashFlow < 0;
    if (isStressYear && firstCashFlowStressYear === null) {
      firstCashFlowStressYear = year;
    }

    // 3. Corpus evolution
    const startingCorpus = corpus;
    const growthRate = isPostRetirement ? postRetirementReturnPct : preRetirementReturnPct;
    const investmentGrowth = startingCorpus > 0 ? startingCorpus * (growthRate / 100) : 0;

    // During working years, dedicated EPF/PPF/NPS contributions also grow corpus
    const retirementContribBoost = !isPostRetirement
      ? compound(annualDedicatedRetirementContrib, Math.min(input.income.primaryAnnualGrowthPct, 6), offset) * 0.5
      : 0;

    // Surplus adds to corpus; deficits draw down from corpus
    let endingCorpus = startingCorpus + investmentGrowth + netCashFlow + retirementContribBoost;
    if (endingCorpus < 0) {
      endingCorpus = 0;
    }

    // 4. Post-retirement sustainable income (both Absolute/Nominal and Inflation-Adjusted/Real)
    const remainingRetirementYears = Math.max(1, effectiveLifeExpectancy - age + 1);
    const sustainableCorpusPayout = isPostRetirement
      ? calculateSustainableAnnualPayout(startingCorpus, postRetirementReturnPct, remainingRetirementYears)
      : 0;
    const sustainableIncomeNominal = isPostRetirement
      ? activeIncome + passiveIncome + sustainableCorpusPayout
      : totalIncome;
    const inflationDeflator = Math.pow(1 + generalInflationPct / 100, offset);
    const sustainableIncomeReal = sustainableIncomeNominal / inflationDeflator;
    const totalExpensesReal = totalExpenses / inflationDeflator;

    if (age === retirementAge) {
      sustainableMonthlyAt60Nominal = sustainableIncomeNominal / 12;
      sustainableMonthlyAt60Real = sustainableIncomeReal / 12;
    }

    if (isPostRetirement) {
      if (incomeBelowHalfNominalAge === null && sustainableIncomeNominal < halfCurrentAnnualIncome) {
        incomeBelowHalfNominalAge = age;
      }
      if (incomeBelowHalfRealAge === null && sustainableIncomeReal < halfCurrentAnnualIncome) {
        incomeBelowHalfRealAge = age;
      }
      if (corpusExhaustionAge === null && endingCorpus <= 0) {
        corpusExhaustionAge = age;
      }
    }

    yearlyRows.push({
      year,
      age,
      activeIncome,
      passiveIncome,
      maturityInflow,
      totalIncome,
      livingExpenses,
      emiExpenses,
      schoolingExpenses,
      bachelorsExpenses,
      mastersExpenses,
      marriageExpenses,
      houseExpenses,
      carExpenses,
      totalExpenses,
      netCashFlow,
      startingCorpus,
      investmentGrowth,
      endingCorpus,
      milestones,
      isPostRetirement,
      isStressYear,
      sustainableIncomeNominal,
      sustainableIncomeReal,
      totalExpensesReal,
    });

    corpus = endingCorpus;
  }

  // Retirement Corpus Requirement at Retirement Age
  const retirementDuration = Math.max(1, effectiveLifeExpectancy - retirementAge);
  const requiredCorpusAtRetirement = calculateRequiredRetirementCorpus(
    firstYearRetirementExpense || compound(baseLivingAnnualToday * (postRetirementExpenseRatioPct / 100), generalInflationPct, Math.max(0, retirementAge - currentAge)),
    postRetirementReturnPct,
    generalInflationPct,
    retirementDuration
  );
  const retirementCorpusGap = Math.max(0, requiredCorpusAtRetirement - projectedCorpusAtRetirement);
  const yearsToRetirement = Math.max(1, retirementAge - currentAge);
  const additionalMonthlySipNeeded = calculateMonthlySipForTarget(
    retirementCorpusGap,
    preRetirementReturnPct,
    yearsToRetirement
  );

  // Build Goal Breakdown list
  const totalEducationFutureCost = totalSchoolingFutureCost + totalBachelorsFutureCost + totalMastersFutureCost;

  for (const sched of childSchedules) {
    const { child } = sched;
    const schoolTotal = childSchoolTotals.get(child.id) ?? 0;
    const bachTotal = childBachelorsTotals.get(child.id) ?? 0;
    const mastTotal = childMastersTotals.get(child.id) ?? 0;
    const eduTotal = schoolTotal + bachTotal + mastTotal;

    if (eduTotal > 0) {
      goalBreakdown.push({
        id: `edu-${child.id}`,
        name: `${child.name} — Education (All 3 Phases)`,
        category: 'education',
        targetYear: sched.bachelorsStartYear,
        costToday: child.annualSchoolFeeToday + child.bachelorsCostToday + child.mastersCostToday,
        futureCost: eduTotal,
        fundedEstimate: Math.min(eduTotal, eduTotal * (firstCashFlowStressYear ? 0.55 : 0.85)),
        gap: Math.max(0, eduTotal - Math.min(eduTotal, eduTotal * (firstCashFlowStressYear ? 0.55 : 0.85))),
      });
    }

    const marrTotal = childMarriageTotals.get(child.id) ?? 0;
    if (marrTotal > 0) {
      goalBreakdown.push({
        id: `marr-${child.id}`,
        name: `${child.name} — Marriage`,
        category: 'marriage',
        targetYear: sched.marriageYear,
        costToday: child.marriageCostToday,
        futureCost: marrTotal,
        fundedEstimate: Math.min(marrTotal, marrTotal * (retirementCorpusGap > 0 ? 0.4 : 0.9)),
        gap: Math.max(0, marrTotal - Math.min(marrTotal, marrTotal * (retirementCorpusGap > 0 ? 0.4 : 0.9))),
      });
    }
  }

  if (totalHouseFutureCost > 0) {
    goalBreakdown.push({
      id: 'goal-house',
      name: 'House Purchase',
      category: 'house',
      targetYear: input.goals.houseTargetYear,
      costToday: input.goals.houseCostToday,
      futureCost: totalHouseFutureCost,
      fundedEstimate: Math.min(totalHouseFutureCost, totalHouseFutureCost * 0.65),
      gap: Math.max(0, totalHouseFutureCost * 0.35),
    });
  }

  if (totalCarFutureCost > 0) {
    goalBreakdown.push({
      id: 'goal-car',
      name: 'Car Purchase / Upgrades',
      category: 'car',
      targetYear: input.goals.carTargetYear,
      costToday: input.goals.carCostToday,
      futureCost: totalCarFutureCost,
      fundedEstimate: Math.min(totalCarFutureCost, totalCarFutureCost * 0.75),
      gap: Math.max(0, totalCarFutureCost * 0.25),
    });
  }

  goalBreakdown.push({
    id: 'goal-retirement',
    name: `Retirement Corpus (Age ${retirementAge}–${effectiveLifeExpectancy})`,
    category: 'retirement',
    targetYear: currentYear + Math.max(0, retirementAge - currentAge),
    costToday: baseLivingAnnualToday * 20,
    futureCost: requiredCorpusAtRetirement,
    fundedEstimate: Math.min(requiredCorpusAtRetirement, projectedCorpusAtRetirement),
    gap: retirementCorpusGap,
  });

  // 5. Insurance & Protection Gap Analysis
  const liquidAssets =
    Math.max(0, input.existingAssets.mutualFundsEquity) +
    Math.max(0, input.existingAssets.fdDebtSavings) +
    Math.max(0, input.existingAssets.ppfBalance);
  const existingLifeCover =
    Math.max(0, input.existingAssets.termLifeCover) + Math.max(0, input.existingAssets.endowmentUlipCover);
  const presentEducationGoalNeed = input.children.reduce(
    (sum, c) => sum + c.bachelorsCostToday + c.mastersCostToday,
    0
  );
  const recommendedTermCover = Math.max(
    0,
    Math.round(currentAnnualIncome * 12 + totalOutstandingLoans + presentEducationGoalNeed - liquidAssets)
  );
  const termCoverGap = Math.max(0, recommendedTermCover - existingLifeCover);

  const recommendedPersonalHealth =
    input.personal.cityTier === 'metro' ? 2000000 : input.personal.cityTier === 'tier1' ? 1500000 : 1000000;
  const existingPersonalHealth = Math.max(0, input.existingAssets.personalHealthCover);
  const healthCoverGap = Math.max(0, recommendedPersonalHealth - existingPersonalHealth);
  const employerOnlyHealthWarning = existingPersonalHealth === 0 && input.existingAssets.employerHealthCover > 0;
  const parentsHealthWarning =
    input.personal.dependentParentsCount > 0 && input.existingAssets.parentsHealthCover < 500000;

  // 6. Risk Badges & Overall Financial Readiness Score (0-100)
  const protectionRisk: RiskLevel =
    termCoverGap <= 0 ? 'healthy' : termCoverGap <= recommendedTermCover * 0.35 ? 'caution' : 'critical';

  const healthRisk: RiskLevel =
    healthCoverGap <= 0 && !parentsHealthWarning
      ? 'healthy'
      : existingPersonalHealth >= recommendedPersonalHealth * 0.5
        ? 'caution'
        : 'critical';

  const retirementCoverageRatio =
    requiredCorpusAtRetirement > 0 ? projectedCorpusAtRetirement / requiredCorpusAtRetirement : 1;
  const retirementRisk: RiskLevel =
    retirementCoverageRatio >= 0.95 && corpusExhaustionAge === null
      ? 'healthy'
      : retirementCoverageRatio >= 0.65
        ? 'caution'
        : 'critical';

  const childGoalsRisk: RiskLevel =
    input.children.length === 0
      ? 'healthy'
      : firstCashFlowStressYear === null && retirementRisk !== 'critical'
        ? 'healthy'
        : firstCashFlowStressYear !== null
          ? 'critical'
          : 'caution';

  const totalAnnualEmi = input.expenses.loans.reduce((sum, l) => sum + Math.max(0, l.monthlyEmi) * 12, 0);
  const emiRatio = currentAnnualIncome > 0 ? totalAnnualEmi / currentAnnualIncome : 0;
  const debtRisk: RiskLevel = emiRatio <= 0.3 ? 'healthy' : emiRatio <= 0.45 ? 'caution' : 'critical';

  let score = 100;
  if (protectionRisk === 'critical') score -= 22;
  else if (protectionRisk === 'caution') score -= 10;

  if (healthRisk === 'critical') score -= 18;
  else if (healthRisk === 'caution') score -= 8;

  if (retirementRisk === 'critical') score -= 28;
  else if (retirementRisk === 'caution') score -= 14;

  if (childGoalsRisk === 'critical') score -= 16;
  else if (childGoalsRisk === 'caution') score -= 8;

  if (debtRisk === 'critical') score -= 12;
  else if (debtRisk === 'caution') score -= 5;

  const readinessScore = Math.max(12, Math.min(98, Math.round(score)));

  // 7. Actionable Recommendations
  const recommendations: RecommendationItem[] = [];

  if (termCoverGap > 0) {
    recommendations.push({
      id: 'rec-term',
      title: 'Close Your Term Life Insurance Protection Gap',
      category: 'Term Insurance',
      priority: protectionRisk,
      summary: `Your recommended family protection cover is higher than your existing life cover to safeguard outstanding loans and children's education.`,
      action: `Review a pure Term Life Insurance plan to bridge the shortfall with appropriate riders (Critical Illness / Waiver of Premium).`,
    });
  }

  if (healthCoverGap > 0 || employerOnlyHealthWarning || parentsHealthWarning) {
    recommendations.push({
      id: 'rec-health',
      title: employerOnlyHealthWarning
        ? 'Do Not Rely Solely on Employer Health Insurance'
        : 'Strengthen Personal & Parents’ Health Cover',
      category: 'Health Insurance',
      priority: healthRisk,
      summary: employerOnlyHealthWarning
        ? 'Corporate health cover ends if you switch jobs, take a break, or retire—when medical premiums and waiting periods are steepest.'
        : 'Medical inflation in India (~14% p.a.) can quickly erode retirement savings during a single hospitalization.',
      action: 'Consider a personal Family Floater base policy + Super Top-up, plus dedicated senior citizen health coverage for dependent parents.',
    });
  }

  if (totalEducationFutureCost > 0) {
    recommendations.push({
      id: 'rec-child',
      title: 'Protect Against 16% Education Inflation Spikes',
      category: 'Child Planning',
      priority: childGoalsRisk,
      summary: `Schooling, Bachelor's (at 18), and Master's/Abroad (+4 yrs) create steep lump-sum cash outflows.`,
      action: 'Ring-fence child education funds early using goal-mapped SIPs and child protection plans with Waiver-of-Premium benefits.',
    });
  }

  if (retirementCorpusGap > 0 || corpusExhaustionAge !== null) {
    recommendations.push({
      id: 'rec-retirement',
      title: 'Bridge Your Post-60 Retirement Income Shortfall',
      category: 'Retirement',
      priority: retirementRisk,
      summary: corpusExhaustionAge
        ? `At current savings and ${generalInflationPct}% inflation, your retirement corpus may run out by age ${corpusExhaustionAge}.`
        : `Projected PF, NPS, and investments fall short of the corpus required to sustain inflation-adjusted living expenses till age ${effectiveLifeExpectancy}.`,
      action: 'Increase structured retirement contributions (NPS Tier-1, VPF/EPF, equity SIPs) and evaluate guaranteed lifelong annuity/pension ladders.',
    });
  }

  if (firstCashFlowStressYear !== null) {
    recommendations.push({
      id: 'rec-cashflow',
      title: `Plan Ahead for Cash-Flow Stress Starting ${firstCashFlowStressYear}`,
      category: 'Cash Flow',
      priority: 'caution',
      summary: `Projected annual outflows (living + EMIs + major milestones) exceed annual income in ${firstCashFlowStressYear}.`,
      action: 'Build a dedicated short-term goal bucket 3–5 years before major milestones so you avoid high-interest borrowing or forced equity liquidation.',
    });
  }

  return {
    currentYear,
    currentAge,
    currentAnnualIncome,
    halfCurrentAnnualIncome,
    readinessScore,
    riskBadges: {
      protection: protectionRisk,
      health: healthRisk,
      childGoals: childGoalsRisk,
      retirement: retirementRisk,
      debt: debtRisk,
    },
    yearlyRows,
    goalBreakdown,
    totals: {
      totalSchoolingFutureCost,
      totalBachelorsFutureCost,
      totalMastersFutureCost,
      totalEducationFutureCost,
      totalMarriageFutureCost,
      totalHouseFutureCost,
      totalCarFutureCost,
      projectedCorpusAtRetirement,
      requiredCorpusAtRetirement,
      retirementCorpusGap,
      additionalMonthlySipNeeded,
      totalOutstandingLoans,
    },
    criticalAges: {
      incomeBelowHalfNominalAge,
      incomeBelowHalfRealAge,
      corpusExhaustionAge,
      firstCashFlowStressYear,
      sustainableMonthlyAt60Nominal,
      sustainableMonthlyAt60Real,
    },
    insuranceGaps: {
      recommendedTermCover,
      existingLifeCover,
      termCoverGap,
      recommendedPersonalHealth,
      existingPersonalHealth,
      healthCoverGap,
      employerOnlyHealthWarning,
      parentsHealthWarning,
    },
    recommendations,
  };
}
