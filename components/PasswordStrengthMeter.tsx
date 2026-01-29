import React from 'react';

interface PasswordStrengthMeterProps {
  password: string;
}

export const PasswordStrengthMeter: React.FC<PasswordStrengthMeterProps> = ({ password }) => {
  const getStrength = (pass: string) => {
    let score = 0;
    if (!pass) return 0;
    if (pass.length >= 8) score++;
    if (/[A-Z]/.test(pass)) score++;
    if (/[a-z]/.test(pass)) score++;
    if (/\d/.test(pass)) score++;
    if (/[@$!%*?&]/.test(pass)) score++;
    return score;
  };

  const strength = getStrength(password);

  const getLabel = () => {
    switch (strength) {
      case 0: return 'Enter Password';
      case 1: return 'Very Weak';
      case 2: return 'Weak';
      case 3: return 'Medium';
      case 4: return 'Strong';
      case 5: return 'Very Strong';
      default: return '';
    }
  };

  const getColor = () => {
    switch (strength) {
      case 0: return 'bg-stone-200';
      case 1: return 'bg-red-500';
      case 2: return 'bg-orange-500';
      case 3: return 'bg-yellow-500';
      case 4: return 'bg-green-500';
      case 5: return 'bg-green-600';
      default: return 'bg-stone-200';
    }
  };

  return (
    <div className="mt-2">
      <div className="flex justify-between text-xs text-stone-500 mb-1">
        <span>Strength</span>
        <span className="font-medium">{getLabel()}</span>
      </div>
      <div className="h-1.5 w-full bg-stone-200 rounded-full overflow-hidden">
        <div 
            className={`h-full ${getColor()} transition-all duration-300`} 
            style={{ width: `${(strength / 5) * 100}%` }}
        />
      </div>
      <ul className="text-xs text-stone-500 mt-2 space-y-1 list-disc pl-4">
          <li className={password.length >= 8 ? 'text-green-600' : ''}>At least 8 characters</li>
          <li className={/[A-Z]/.test(password) ? 'text-green-600' : ''}>Uppercase letter</li>
          <li className={/[a-z]/.test(password) ? 'text-green-600' : ''}>Lowercase letter</li>
          <li className={/\d/.test(password) ? 'text-green-600' : ''}>Number</li>
          <li className={/[@$!%*?&]/.test(password) ? 'text-green-600' : ''}>Special char (@$!%*?&)</li>
      </ul>
    </div>
  );
};
