import type { OperatorFormValues, PasswordPolicy, VehicleEntryInput } from '../types/alpr';

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export interface ValidationOutcome<T extends string = string> {
  valid: boolean;
  errors: Partial<Record<T, string>>;
}

export function validateLoginFields(params: {
  identifier: string;
  password: string;
  roleLabel?: string;
}): ValidationOutcome<'identifier' | 'password'> {
  const errors: Partial<Record<'identifier' | 'password', string>> = {};
  const trimmedId = (params.identifier || '').trim();
  const trimmedPass = (params.password || '').trim();
  const fieldLabel = params.roleLabel ? `${params.roleLabel} ID or username` : 'Username or ID';

  if (!trimmedId) {
    errors.identifier = `${fieldLabel} is required.`;
  } else if (trimmedId.length < 3) {
    errors.identifier = `${fieldLabel} must be at least 3 characters.`;
  }

  if (!trimmedPass) {
    errors.password = 'Password is required.';
  } else if (trimmedPass.length < 6) {
    errors.password = 'Password must be at least 6 characters.';
  }

  return {
    valid: Object.keys(errors).length === 0,
    errors,
  };
}

export function validatePasswordChange(
  fields: {
    currentPassword: string;
    newPassword: string;
    confirmPassword: string;
  },
  policy: PasswordPolicy = {
    minLength: 8,
    requireUppercase: true,
    requireNumber: true,
    requireSpecialChar: false,
    expirationDays: 90,
    maxFailedAttempts: 5,
  }
): ValidationOutcome<'currentPassword' | 'newPassword' | 'confirmPassword'> {
  const errors: Partial<Record<'currentPassword' | 'newPassword' | 'confirmPassword', string>> = {};

  if (!fields.currentPassword) {
    errors.currentPassword = 'Enter your current password.';
  }

  if (!fields.newPassword) {
    errors.newPassword = 'Enter a new password.';
  } else {
    if (fields.newPassword.length < (policy.minLength || 8)) {
      errors.newPassword = `New password must be at least ${policy.minLength || 8} characters.`;
    } else if (policy.requireUppercase && !/[A-Z]/.test(fields.newPassword)) {
      errors.newPassword = 'New password must include at least one uppercase letter.';
    } else if (policy.requireNumber && !/\d/.test(fields.newPassword)) {
      errors.newPassword = 'New password must include at least one number.';
    } else if (policy.requireSpecialChar && !/[!@#$%^&*(),.?":{}|<>]/.test(fields.newPassword)) {
      errors.newPassword = 'New password must include at least one special character.';
    } else if (fields.currentPassword && fields.newPassword === fields.currentPassword) {
      errors.newPassword = 'New password must differ from current password.';
    }
  }

  if (!fields.confirmPassword) {
    errors.confirmPassword = 'Confirm your new password.';
  } else if (fields.newPassword && fields.confirmPassword !== fields.newPassword) {
    errors.confirmPassword = 'Password confirmation does not match.';
  }

  return {
    valid: Object.keys(errors).length === 0,
    errors,
  };
}

export function validateOperatorFields(
  form: OperatorFormValues
): ValidationOutcome<'operatorId' | 'username' | 'name' | 'email'> {
  const errors: Partial<Record<'operatorId' | 'username' | 'name' | 'email', string>> = {};

  if (!(form.operatorId || '').trim()) {
    errors.operatorId = 'Operator ID is required (e.g., OP-2085).';
  } else if (!/^[A-Za-z0-9_-]{3,24}$/.test(form.operatorId.trim())) {
    errors.operatorId = 'Operator ID must be 3–24 alphanumeric, dash, or underscore characters.';
  }

  if (!(form.name || '').trim()) {
    errors.name = 'Full name is required.';
  }

  if (!(form.username || '').trim()) {
    errors.username = 'Username is required.';
  } else if ((form.username || '').trim().length < 3) {
    errors.username = 'Username must be at least 3 characters.';
  }

  if (!(form.email || '').trim()) {
    errors.email = 'Email address is required.';
  } else if (!EMAIL_REGEX.test(form.email.trim())) {
    errors.email = 'Enter a valid email address.';
  }

  return {
    valid: Object.keys(errors).length === 0,
    errors,
  };
}

export function validateVehicleEntryFields(
  form: Pick<VehicleEntryInput, 'plateNumber' | 'vehicleType' | 'driverName' | 'entryPurpose'>
): ValidationOutcome<'plateNumber' | 'vehicleType' | 'driverName' | 'entryPurpose'> {
  const errors: Partial<Record<'plateNumber' | 'vehicleType' | 'driverName' | 'entryPurpose', string>> = {};
  const plate = (form.plateNumber || '').trim().toUpperCase();

  if (!plate || plate === 'UNREADABLE') {
    errors.plateNumber = 'Enter a valid license plate number.';
  } else if (!/^[A-Z0-9 -]{4,16}$/.test(plate)) {
    errors.plateNumber = 'Plate number must be 4–16 alphanumeric characters.';
  }

  if (!(form.vehicleType || '').trim()) {
    errors.vehicleType = 'Select a vehicle category.';
  }

  if (!(form.driverName || '').trim()) {
    errors.driverName = 'Driver or owner name is required.';
  }

  if (!(form.entryPurpose || '').trim()) {
    errors.entryPurpose = 'Select an entry purpose.';
  }

  return {
    valid: Object.keys(errors).length === 0,
    errors,
  };
}
