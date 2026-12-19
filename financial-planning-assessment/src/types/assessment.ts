export type Gender = 'male' | 'female' | 'other';
export type MaritalStatus = 'single' | 'married';
export type CityTier = 'metro' | 'tier1' | 'tier2';
export type IncomeMode = 'single' | 'dual';

export type ChildClassOption =
  | 'pre-school'
  | 'nursery'
  | 'lkg'
  | 'ukg'
  | '1'
  | '2'
  | '3'
  | '4'
  | '5'
  | '6'
  | '7'
  | '8'
  | '9'
  | '10'
  | '11'
  | '12'
  | 'college';

export type BachelorsStream =
  | 'engineering'
  | 'medicine_private'
  | 'medicine_govt'
  | 'law'
  | 'management'
  | 'custom';

export type MastersOption = 'none' | 'india_masters' | 'study_abroad' | 'custom';

export type LoanType = 'home' | 'car' | 'education' | 'personal';

export interface ChildProfile {
  id: string;
  name: string;
  age: number;
  currentClass: ChildClassOption;
  annualSchoolFeeToday: number;
  bachelorsStream: BachelorsStream;
  bachelorsCostToday: number;
  mastersOption: MastersOption;
  mastersCostToday: number;
  marriageAge: number;
  marriageCostToday: number;
}

export interface LoanItem {
  id: string;
  type: LoanType;
  label: string;
  outstandingPrincipal: number;
  monthlyEmi: number;
  remainingYears: number;
}

export interface AssessmentInput {
  personal: {
    fullName: string;
    dob: string; // YYYY-MM-DD
    gender: Gender;
    maritalStatus: MaritalStatus;
    spouseAge: number;
    cityTier: CityTier;
    dependentParentsCount: number;
    parentsMonthlySupport: number;
  };
  children: ChildProfile[];
  income: {
    mode: IncomeMode;
    primaryMonthlyNet: number;
    primaryAnnualGrowthPct: number;
    spouseMonthlyNet: number;
    spouseAnnualGrowthPct: number;
    spouseRetirementAge: number;
    hasInheritedIncome: boolean;
    inheritedMonthlyPassive: number;
    inheritedExistingCorpus: number;
    inheritedFutureLumpSum: number;
    inheritedFutureYear: number;
  };
  expenses: {
    monthlyHouseholdLiving: number;
    loans: LoanItem[];
  };
  existingAssets: {
    epfBalance: number;
    epfMonthlyContribution: number;
    ppfBalance: number;
    ppfAnnualContribution: number;
    npsBalance: number;
    npsAnnualContribution: number;
    mutualFundsEquity: number;
    fdDebtSavings: number;
    goldOtherAssets: number;
    termLifeCover: number;
    endowmentUlipCover: number;
    endowmentExpectedMaturity: number;
    endowmentMaturityAge: number;
    annualLifePremium: number;
    employerHealthCover: number;
    personalHealthCover: number;
    parentsHealthCover: number;
  };
  goals: {
    planHouse: boolean;
    houseTargetYear: number;
    houseCostToday: number;
    houseDownPaymentPct: number;
    planCar: boolean;
    carTargetYear: number;
    carCostToday: number;
    carRepeatYears: number; // 0 = one-time
  };
  assumptions: {
    retirementAge: number;
    lifeExpectancy: number;
    generalInflationPct: number;
    educationInflationPct: number;
    preRetirementReturnPct: number;
    postRetirementReturnPct: number;
    postRetirementExpenseRatioPct: number;
  };
}

export type RiskLevel = 'healthy' | 'caution' | 'critical';

export interface YearlyProjectionRow {
  year: number;
  age: number;
  activeIncome: number;
  passiveIncome: number;
  maturityInflow: number;
  totalIncome: number;
  livingExpenses: number;
  emiExpenses: number;
  schoolingExpenses: number;
  bachelorsExpenses: number;
  mastersExpenses: number;
  marriageExpenses: number;
  houseExpenses: number;
  carExpenses: number;
  totalExpenses: number;
  netCashFlow: number;
  startingCorpus: number;
  investmentGrowth: number;
  endingCorpus: number;
  milestones: string[];
  isPostRetirement: boolean;
  isStressYear: boolean;
  sustainableIncomeNominal: number;
  sustainableIncomeReal: number;
  totalExpensesReal: number;
}

export interface GoalSummary {
  id: string;
  name: string;
  category: 'education' | 'marriage' | 'house' | 'car' | 'retirement';
  targetYear: number;
  costToday: number;
  futureCost: number;
  fundedEstimate: number;
  gap: number;
}

export interface RecommendationItem {
  id: string;
  title: string;
  category: 'Term Insurance' | 'Health Insurance' | 'Child Planning' | 'Retirement' | 'Cash Flow';
  priority: RiskLevel;
  summary: string;
  action: string;
}

export interface AssessmentReport {
  currentYear: number;
  currentAge: number;
  currentAnnualIncome: number;
  halfCurrentAnnualIncome: number;
  readinessScore: number;
  riskBadges: {
    protection: RiskLevel;
    health: RiskLevel;
    childGoals: RiskLevel;
    retirement: RiskLevel;
    debt: RiskLevel;
  };
  yearlyRows: YearlyProjectionRow[];
  goalBreakdown: GoalSummary[];
  totals: {
    totalSchoolingFutureCost: number;
    totalBachelorsFutureCost: number;
    totalMastersFutureCost: number;
    totalEducationFutureCost: number;
    totalMarriageFutureCost: number;
    totalHouseFutureCost: number;
    totalCarFutureCost: number;
    projectedCorpusAtRetirement: number;
    requiredCorpusAtRetirement: number;
    retirementCorpusGap: number;
    additionalMonthlySipNeeded: number;
    totalOutstandingLoans: number;
  };
  criticalAges: {
    incomeBelowHalfNominalAge: number | null;
    incomeBelowHalfRealAge: number | null;
    corpusExhaustionAge: number | null;
    firstCashFlowStressYear: number | null;
    sustainableMonthlyAt60Nominal: number;
    sustainableMonthlyAt60Real: number;
  };
  insuranceGaps: {
    recommendedTermCover: number;
    existingLifeCover: number;
    termCoverGap: number;
    recommendedPersonalHealth: number;
    existingPersonalHealth: number;
    healthCoverGap: number;
    employerOnlyHealthWarning: boolean;
    parentsHealthWarning: boolean;
  };
  recommendations: RecommendationItem[];
}

export interface LeadFormPayload {
  fullName: string;
  phone: string;
  email: string;
  preferredMode: 'whatsapp' | 'phone' | 'video';
  preferredTimeSlot: string;
  priorityAreas: string[];
  consentAccepted: boolean;
  honeypot: string;
  elapsedSeconds: number;
  clientToken: string;
  summary: {
    currentAge: number;
    cityTier: CityTier;
    incomeMode: IncomeMode;
    hasInheritedIncome: boolean;
    childrenCount: number;
    readinessScore: number;
    termCoverGap: number;
    healthCoverGap: number;
    totalEducationFutureCost: number;
    retirementCorpusGap: number;
    incomeBelowHalfNominalAge: number | null;
    incomeBelowHalfRealAge: number | null;
    corpusExhaustionAge: number | null;
  };
}
