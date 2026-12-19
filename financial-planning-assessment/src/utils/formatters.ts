import { ChildClassOption } from '../types/assessment';

export function formatINR(value: number): string {
  if (!Number.isFinite(value)) return '₹0';
  const sign = value < 0 ? '-' : '';
  const abs = Math.round(Math.abs(value));
  return `${sign}₹${abs.toLocaleString('en-IN')}`;
}

export function formatINRCompact(value: number): string {
  if (!Number.isFinite(value)) return '₹0';
  const sign = value < 0 ? '-' : '';
  const abs = Math.abs(value);

  if (abs >= 1e7) {
    return `${sign}₹${(abs / 1e7).toFixed(2)} Cr`;
  }
  if (abs >= 1e5) {
    return `${sign}₹${(abs / 1e5).toFixed(2)} L`;
  }
  if (abs >= 1e3) {
    return `${sign}₹${(abs / 1e3).toFixed(1)} K`;
  }
  return `${sign}₹${Math.round(abs).toLocaleString('en-IN')}`;
}

export function calculateAgeFromDob(dob: string, referenceDate: Date = new Date()): number {
  if (!dob) return 35;
  const parsed = new Date(dob);
  if (Number.isNaN(parsed.getTime())) return 35;
  let age = referenceDate.getFullYear() - parsed.getFullYear();
  const monthDiff = referenceDate.getMonth() - parsed.getMonth();
  if (monthDiff < 0 || (monthDiff === 0 && referenceDate.getDate() < parsed.getDate())) {
    age -= 1;
  }
  return Math.max(18, Math.min(75, age));
}

/**
 * Computes years until a child finishes Class 12 (starts Bachelor's at ~age 18).
 * Uses Current Class when available so milestone timing aligns accurately with school progression.
 */
export function getYearsTo12thCompletion(currentClass: ChildClassOption, childAge: number): number {
  switch (currentClass) {
    case 'pre-school':
      return Math.max(1, 18 - Math.max(0, childAge));
    case 'nursery':
      return 15;
    case 'lkg':
      return 14;
    case 'ukg':
      return 13;
    case 'college':
      return 0;
    default: {
      const grade = Number(currentClass);
      if (Number.isFinite(grade) && grade >= 1 && grade <= 12) {
        return Math.max(1, 13 - grade);
      }
      return Math.max(0, 18 - childAge);
    }
  }
}

export function getYearsUntilSchoolStarts(currentClass: ChildClassOption, childAge: number): number {
  if (currentClass === 'pre-school') {
    return Math.max(0, 3 - childAge);
  }
  return 0;
}
