import { Plus, Trash2, Users } from 'lucide-react';
import { CHILD_CLASS_OPTIONS, createDefaultChild } from '../data/defaults';
import { AssessmentInput, ChildClassOption, ChildProfile, CityTier, Gender, MaritalStatus } from '../types/assessment';
import { calculateAgeFromDob } from '../utils/formatters';

interface Props {
  data: AssessmentInput;
  onChange: (next: AssessmentInput) => void;
}

export function StepPersonal({ data, onChange }: Props) {
  const { personal, children } = data;
  const computedAge = calculateAgeFromDob(personal.dob);

  const updatePersonal = <K extends keyof AssessmentInput['personal']>(
    key: K,
    value: AssessmentInput['personal'][K]
  ) => {
    onChange({
      ...data,
      personal: { ...personal, [key]: value },
    });
  };

  const updateChild = (id: string, patch: Partial<ChildProfile>) => {
    onChange({
      ...data,
      children: children.map((c) => (c.id === id ? { ...c, ...patch } : c)),
    });
  };

  const addChild = () => {
    onChange({
      ...data,
      children: [...children, createDefaultChild(children.length)],
    });
  };

  const removeChild = (id: string) => {
    onChange({
      ...data,
      children: children.filter((c) => c.id !== id),
    });
  };

  return (
    <div>
      <div className="fsa-card">
        <h2>Step 1: Personal &amp; Family Profile</h2>
        <p className="fsa-subtext">
          Basic age and family details help map your exact timeline to child education milestones, marriage, and retirement at age 60.
        </p>

        <div className="fsa-grid-3">
          <div className="fsa-field">
            <label htmlFor="fullName">Full Name</label>
            <input
              id="fullName"
              type="text"
              placeholder="e.g., Rajesh Sharma"
              value={personal.fullName}
              onChange={(e) => updatePersonal('fullName', e.target.value)}
            />
          </div>

          <div className="fsa-field">
            <label htmlFor="dob">Date of Birth</label>
            <input
              id="dob"
              type="date"
              value={personal.dob}
              onChange={(e) => updatePersonal('dob', e.target.value)}
            />
            <span className="fsa-hint">Calculated Age: <strong>{computedAge} years</strong></span>
          </div>

          <div className="fsa-field">
            <label htmlFor="gender">Gender</label>
            <select
              id="gender"
              value={personal.gender}
              onChange={(e) => updatePersonal('gender', e.target.value as Gender)}
            >
              <option value="male">Male</option>
              <option value="female">Female</option>
              <option value="other">Prefer not to say</option>
            </select>
          </div>

          <div className="fsa-field">
            <label htmlFor="maritalStatus">Marital Status</label>
            <select
              id="maritalStatus"
              value={personal.maritalStatus}
              onChange={(e) => updatePersonal('maritalStatus', e.target.value as MaritalStatus)}
            >
              <option value="married">Married</option>
              <option value="single">Single</option>
            </select>
          </div>

          {personal.maritalStatus === 'married' && (
            <div className="fsa-field">
              <label htmlFor="spouseAge">Spouse Age (Years)</label>
              <input
                id="spouseAge"
                type="number"
                min={18}
                max={80}
                value={personal.spouseAge}
                onChange={(e) => updatePersonal('spouseAge', Number(e.target.value) || 0)}
              />
            </div>
          )}

          <div className="fsa-field">
            <label htmlFor="cityTier">City Tier (India)</label>
            <select
              id="cityTier"
              value={personal.cityTier}
              onChange={(e) => updatePersonal('cityTier', e.target.value as CityTier)}
            >
              <option value="metro">Metro (Bengaluru, Mumbai, Delhi NCR, etc.)</option>
              <option value="tier1">Tier-1 (Pune, Ahmedabad, Jaipur, etc.)</option>
              <option value="tier2">Tier-2 / Tier-3 City</option>
            </select>
          </div>
        </div>

        <div className="fsa-grid-2" style={{ marginTop: 16 }}>
          <div className="fsa-field">
            <label htmlFor="parentsCount">Dependent Parents</label>
            <select
              id="parentsCount"
              value={personal.dependentParentsCount}
              onChange={(e) => updatePersonal('dependentParentsCount', Number(e.target.value))}
            >
              <option value={0}>None</option>
              <option value={1}>1 Parent</option>
              <option value={2}>2 Parents</option>
              <option value={3}>3+ Parents / In-Laws</option>
            </select>
          </div>

          {personal.dependentParentsCount > 0 && (
            <div className="fsa-field">
              <label htmlFor="parentsSupport">Monthly Financial Support for Parents (₹)</label>
              <input
                id="parentsSupport"
                type="number"
                min={0}
                step={1000}
                value={personal.parentsMonthlySupport}
                onChange={(e) => updatePersonal('parentsMonthlySupport', Number(e.target.value) || 0)}
              />
            </div>
          )}
        </div>
      </div>

      <div className="fsa-card">
        <div className="fsa-card-header">
          <div>
            <h2 style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <Users size={20} /> Children Details
            </h2>
            <p className="fsa-subtext" style={{ marginBottom: 0 }}>
              Selecting each child’s current class automatically schedules 12th completion (Bachelor’s at 18) and Master’s (+4 years later).
            </p>
          </div>
          <button type="button" className="fsa-btn fsa-btn-secondary fsa-btn-sm" onClick={addChild}>
            <Plus size={16} /> Add Child
          </button>
        </div>

        {children.length === 0 ? (
          <p className="fsa-hint">No children added. Click "Add Child" if you want to plan for children’s education &amp; marriage.</p>
        ) : (
          children.map((child, idx) => (
            <div className="fsa-subpanel" key={child.id}>
              <div className="fsa-subpanel-top">
                <strong>Child #{idx + 1}</strong>
                <button
                  type="button"
                  className="fsa-btn fsa-btn-danger"
                  onClick={() => removeChild(child.id)}
                >
                  <Trash2 size={14} /> Remove
                </button>
              </div>
              <div className="fsa-grid-3">
                <div className="fsa-field">
                  <label>Child Name / Nickname</label>
                  <input
                    type="text"
                    value={child.name}
                    onChange={(e) => updateChild(child.id, { name: e.target.value })}
                  />
                </div>
                <div className="fsa-field">
                  <label>Current Class / Grade</label>
                  <select
                    value={child.currentClass}
                    onChange={(e) => {
                      const cls = e.target.value as ChildClassOption;
                      const match = CHILD_CLASS_OPTIONS.find((o) => o.value === cls);
                      updateChild(child.id, {
                        currentClass: cls,
                        age: match ? match.typicalAge : child.age,
                      });
                    }}
                  >
                    {CHILD_CLASS_OPTIONS.map((opt) => (
                      <option key={opt.value} value={opt.value}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="fsa-field">
                  <label>Child Current Age (Years)</label>
                  <input
                    type="number"
                    min={0}
                    max={25}
                    value={child.age}
                    onChange={(e) => updateChild(child.id, { age: Number(e.target.value) || 0 })}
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
