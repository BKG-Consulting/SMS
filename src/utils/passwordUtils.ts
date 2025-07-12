export interface PasswordValidationResult {
  isValid: boolean;
  errors: string[];
  requirements: {
    length: boolean;
    uppercase: boolean;
    lowercase: boolean;
    number: boolean;
    special: boolean;
  };
}

export const validatePassword = (password: string): PasswordValidationResult => {
  const errors: string[] = [];
  const requirements = {
    length: password.length >= 8,
    uppercase: /[A-Z]/.test(password),
    lowercase: /[a-z]/.test(password),
    number: /\d/.test(password),
    special: /[@$!%*?&]/.test(password),
  };

  if (!requirements.length) {
    errors.push('Password must be at least 8 characters long');
  }
  if (!requirements.uppercase) {
    errors.push('Password must contain at least one uppercase letter');
  }
  if (!requirements.lowercase) {
    errors.push('Password must contain at least one lowercase letter');
  }
  if (!requirements.number) {
    errors.push('Password must contain at least one number');
  }
  if (!requirements.special) {
    errors.push('Password must contain at least one special character (@$!%*?&)');
  }

  return {
    isValid: errors.length === 0,
    errors,
    requirements,
  };
};

export const getPasswordStrength = (password: string): 'weak' | 'medium' | 'strong' => {
  const validation = validatePassword(password);
  
  if (!validation.isValid) {
    return 'weak';
  }

  let score = 0;
  if (password.length >= 8) score++;
  if (password.length >= 12) score++;
  if (/[A-Z]/.test(password)) score++;
  if (/[a-z]/.test(password)) score++;
  if (/\d/.test(password)) score++;
  if (/[@$!%*?&]/.test(password)) score++;
  if (password.length >= 16) score++;

  if (score >= 6) return 'strong';
  if (score >= 4) return 'medium';
  return 'weak';
}; 