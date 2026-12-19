import { AssessmentInput, BachelorsStream, ChildClassOption, ChildProfile, MastersOption } from '../types/assessment';

export const BACHELORS_PRESETS: Record<BachelorsStream, { label: string; costToday: number; durationYears: number }> = {
  engineering: { label: 'Engineering (B.Tech / B.E.)', costToday: 1500000, durationYears: 4 },
  medicine_private: { label: 'Medicine / MBBS (Private)', costToday: 6000000, durationYears: 5 },
  medicine_govt: { label: 'Medicine / MBBS (Govt)', costToday: 500000, durationYears: 5 },
  law: { label: 'Law (5-Yr Integrated LLB)', costToday: 1200000, durationYears: 5 },
  management: { label: 'Management / Commerce / Arts', costToday: 1000000, durationYears: 3 },
  custom: { label: 'Custom Stream', costToday: 1500000, durationYears: 4 },
};

export const MASTERS_PRESETS: Record<MastersOption, { label: string; costToday: number; durationYears: number }> = {
  none: { label: 'No Master’s Planned', costToday: 0, durationYears: 0 },
  india_masters: { label: 'Master’s in India (MBA / M.Tech / MD)', costToday: 2200000, durationYears: 2 },
  study_abroad: { label: 'Study Abroad (US / UK / Europe)', costToday: 7500000, durationYears: 2 },
  custom: { label: 'Custom Master’s / Abroad', costToday: 3000000, durationYears: 2 },
};

export const CHILD_CLASS_OPTIONS: { value: ChildClassOption; label: string; typicalAge: number }[] = [
  { value: 'pre-school', label: 'Not in School Yet (0–2 yrs)', typicalAge: 2 },
  { value: 'nursery', label: 'Nursery', typicalAge: 3 },
  { value: 'lkg', label: 'LKG', typicalAge: 4 },
  { value: 'ukg', label: 'UKG', typicalAge: 5 },
  { value: '1', label: 'Class 1', typicalAge: 6 },
  { value: '2', label: 'Class 2', typicalAge: 7 },
  { value: '3', label: 'Class 3', typicalAge: 8 },
  { value: '4', label: 'Class 4', typicalAge: 9 },
  { value: '5', label: 'Class 5', typicalAge: 10 },
  { value: '6', label: 'Class 6', typicalAge: 11 },
  { value: '7', label: 'Class 7', typicalAge: 12 },
  { value: '8', label: 'Class 8', typicalAge: 13 },
  { value: '9', label: 'Class 9', typicalAge: 14 },
  { value: '10', label: 'Class 10', typicalAge: 15 },
  { value: '11', label: 'Class 11', typicalAge: 16 },
  { value: '12', label: 'Class 12', typicalAge: 17 },
  { value: 'college', label: 'Already in College', typicalAge: 19 },
];

export function createDefaultChild(index: number): ChildProfile {
  return {
    id: `child-${Date.now()}-${index}`,
    name: `Child ${index + 1}`,
    age: 8,
    currentClass: '3',
    annualSchoolFeeToday: 150000,
    bachelorsStream: 'engineering',
    bachelorsCostToday: BACHELORS_PRESETS.engineering.costToday,
    mastersOption: 'india_masters',
    mastersCostToday: MASTERS_PRESETS.india_masters.costToday,
    marriageAge: 27,
    marriageCostToday: 2000000,
  };
}

export function createInitialAssessmentInput(): AssessmentInput {
  const currentYear = new Date().getFullYear();
  return {
    personal: {
      fullName: '',
      dob: `${currentYear - 36}-06-15`,
      gender: 'male',
      maritalStatus: 'married',
      spouseAge: 34,
      cityTier: 'metro',
      dependentParentsCount: 2,
      parentsMonthlySupport: 15000,
    },
    children: [
      {
        id: 'child-1',
        name: 'Child 1',
        age: 8,
        currentClass: '3',
        annualSchoolFeeToday: 150000,
        bachelorsStream: 'engineering',
        bachelorsCostToday: 1500000,
        mastersOption: 'india_masters',
        mastersCostToday: 2200000,
        marriageAge: 27,
        marriageCostToday: 2000000,
      },
    ],
    income: {
      mode: 'single',
      primaryMonthlyNet: 150000,
      primaryAnnualGrowthPct: 8,
      spouseMonthlyNet: 0,
      spouseAnnualGrowthPct: 7,
      spouseRetirementAge: 60,
      hasInheritedIncome: false,
      inheritedMonthlyPassive: 0,
      inheritedExistingCorpus: 0,
      inheritedFutureLumpSum: 0,
      inheritedFutureYear: currentYear + 10,
    },
    expenses: {
      monthlyHouseholdLiving: 65000,
      loans: [
        {
          id: 'loan-1',
          type: 'home',
          label: 'Home Loan',
          outstandingPrincipal: 4500000,
          monthlyEmi: 42000,
          remainingYears: 12,
        },
      ],
    },
    existingAssets: {
      epfBalance: 1200000,
      epfMonthlyContribution: 18000,
      ppfBalance: 300000,
      ppfAnnualContribution: 50000,
      npsBalance: 250000,
      npsAnnualContribution: 50000,
      mutualFundsEquity: 800000,
      fdDebtSavings: 400000,
      goldOtherAssets: 300000,
      termLifeCover: 10000000,
      endowmentUlipCover: 500000,
      endowmentExpectedMaturity: 800000,
      endowmentMaturityAge: 55,
      annualLifePremium: 35000,
      employerHealthCover: 500000,
      personalHealthCover: 0,
      parentsHealthCover: 0,
    },
    goals: {
      planHouse: false,
      houseTargetYear: currentYear + 6,
      houseCostToday: 10000000,
      houseDownPaymentPct: 30,
      planCar: true,
      carTargetYear: currentYear + 4,
      carCostToday: 1200000,
      carRepeatYears: 10,
    },
    assumptions: {
      retirementAge: 60,
      lifeExpectancy: 85,
      generalInflationPct: 8,
      educationInflationPct: 16,
      preRetirementReturnPct: 10,
      postRetirementReturnPct: 7,
      postRetirementExpenseRatioPct: 80,
    },
  };
}
