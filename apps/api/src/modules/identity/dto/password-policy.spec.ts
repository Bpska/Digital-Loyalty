import 'reflect-metadata';
import { ClientPlatform } from '@prisma/client';
import { validate, type ValidationError } from 'class-validator';
import { ChangeCustomerPasswordDto } from '../../customer/customer.dto';
import { RegisterCustomerDto } from './register-customer.dto';
import { LoginDto } from './login.dto';
import { ResetPasswordDto } from './reset-password.dto';
import { ChangePasswordDto } from './change-password.dto';

// Never include submitted values or DTOs in assertion output.
async function valid(dto: object): Promise<boolean> {
  const errors: ValidationError[] = await validate(dto, {
    validationError: { target: false, value: false },
  });
  return errors.length === 0;
}

const cases = [
  { label: 'required', value: '', accepted: false },
  { label: 'below minimum', value: 'a'.repeat(7), accepted: false },
  { label: 'minimum, letters only', value: 'a'.repeat(8), accepted: true },
  { label: 'digits only', value: '1'.repeat(8), accepted: true },
  { label: 'spaces preserved', value: '  demo  ', accepted: true },
  { label: 'maximum', value: 'a'.repeat(128), accepted: true },
  { label: 'over maximum', value: 'a'.repeat(129), accepted: false },
  { label: 'Unicode below minimum', value: '😀'.repeat(7), accepted: false },
  { label: 'Unicode within maximum', value: '😀'.repeat(65), accepted: true },
  { label: 'presentation selectors below minimum', value: '☀️'.repeat(7), accepted: false },
  { label: 'presentation selectors at minimum', value: '☀️'.repeat(8), accepted: true },
];

describe('Approved customer password policy', () => {
  it.each(cases)('registration/reset/change enforce $label', async ({ value, accepted }) => {
    const register = Object.assign(new RegisterCustomerDto(), {
      name: 'Dummy Customer', email: 'dummy@example.test', phone: '+919876543210',
      deviceId: 'test-device', platform: ClientPlatform.ANDROID, password: value,
    });
    const reset = Object.assign(new ResetPasswordDto(), {
      otp: '123456', resetToken: 'dummy-reset-token-for-unit-test', newPassword: value,
    });
    const identityChange = Object.assign(new ChangePasswordDto(), {
      currentPassword: 'old123', newPassword: value,
    });
    const customerChange = Object.assign(new ChangeCustomerPasswordDto(), {
      currentPassword: 'old123', newPassword: value,
    });
    for (const dto of [register, reset, identityChange, customerChange]) {
      expect(await valid(dto)).toBe(accepted);
    }
  });

  it.each([
    { label: 'legacy short', value: 'old123' },
    { label: 'surrounding spaces', value: '  old123  ' },
    { label: 'legacy long', value: 'a'.repeat(129) },
  ])('login accepts an existing $label credential without modification', async ({ value }) => {
    const login = Object.assign(new LoginDto(), { email: 'dummy@example.test', password: value });
    expect(await valid(login)).toBe(true);
    expect(login.password === value).toBe(true);
  });

  it('login and both current-password endpoints still reject empty credentials', async () => {
    const login = Object.assign(new LoginDto(), { email: 'dummy@example.test', password: '' });
    expect(await valid(login)).toBe(false);
    for (const Type of [ChangePasswordDto, ChangeCustomerPasswordDto]) {
      expect(await valid(Object.assign(new Type(), { currentPassword: '', newPassword: 'Demo2026!' }))).toBe(false);
    }
  });
});
