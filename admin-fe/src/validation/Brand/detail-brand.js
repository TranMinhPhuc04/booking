import * as Yup from 'yup';
import { phoneValidationSchema } from '../bookingValidation';

export const getValidationSchema = (t) =>
  Yup.object({
    name: Yup.string().required(t('brand.detail.validation.nameRequired')),
    email: Yup.string().test('email-format', t('brand.detail.validation.emailInvalid'), function (value) {
      if (!value || value.length === 0) return true;
      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      return emailRegex.test(value);
    }),
    phone_number: phoneValidationSchema(t('brand.detail.validation.phoneRequired') || 'Phone number is required'),
    address: Yup.string(),
    description: Yup.string(),
  });
