export type PasswordRequirement = {
  id: string;
  label: string;
  met: boolean;
};

export type PasswordStrength = {
  score: number;
  label: 'Weak' | 'Fair' | 'Good' | 'Strong';
  requirements: PasswordRequirement[];
  isValid: boolean;
};

export function evaluatePassword(password: string): PasswordStrength {
  const requirements: PasswordRequirement[] = [
    {
      id: 'length',
      label: 'At least 8 characters',
      met: password.length >= 8,
    },
    {
      id: 'lower',
      label: 'One lowercase letter',
      met: /[a-z]/.test(password),
    },
    {
      id: 'upper',
      label: 'One uppercase letter',
      met: /[A-Z]/.test(password),
    },
    {
      id: 'number',
      label: 'One number',
      met: /\d/.test(password),
    },
  ];

  const metCount = requirements.filter((r) => r.met).length;
  const score = metCount / requirements.length;
  const isValid = metCount === requirements.length;

  let label: PasswordStrength['label'] = 'Weak';
  if (isValid) label = 'Strong';
  else if (metCount >= 3) label = 'Good';
  else if (metCount >= 2) label = 'Fair';

  return { score, label, requirements, isValid };
}
