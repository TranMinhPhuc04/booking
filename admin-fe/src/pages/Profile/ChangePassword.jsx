import React, { useState, useMemo } from 'react';
import { useFormik } from 'formik';
import * as Yup from 'yup';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';

import InputWithLabelV2 from '../../components/Input/InputWithLabelV2';
import ButtonCustom from '../../components/Button/ButtonCustom';
import AuthServices from '../../services/Auth.services';
import { useNotification } from '../../context/NotificationContext';

const ChangePassword = () => {
  const { t } = useTranslation('global');
  const navigate = useNavigate();
  const { notification } = useNotification();
  const [isSubmitting, setIsSubmitting] = useState(false);

  const validationSchema = useMemo(
    () =>
      Yup.object({
        old_password: Yup.string().required(t('changePassword.validation.oldPasswordRequired')),
        new_password: Yup.string()
          .required(t('changePassword.validation.newPasswordRequired'))
          .min(8, t('changePassword.validation.minLength')),
        confirm_new_password: Yup.string()
          .required(t('changePassword.validation.confirmPasswordRequired'))
          .oneOf(
            [Yup.ref('new_password'), null],
            t('changePassword.validation.passwordsMustMatch')
          ),
      }),
    [t]
  );

  const formik = useFormik({
    initialValues: {
      old_password: '',
      new_password: '',
      confirm_new_password: '',
    },
    validationSchema,
    onSubmit: async values => {
      setIsSubmitting(true);

      try {
        const payload = {
          old_password: values.old_password,
          new_password: values.new_password,
          confirm_new_password: values.confirm_new_password,
        };

        await AuthServices.changePassword(payload);
        notification({
          message: t('changePassword.successMessage'),
          severity: 'success',
          duration: 3000,
        });
        formik.resetForm();
      } catch (error) {
        const errorCode = error?.code;
        let errorMessageKey = 'changePassword.errors.default';

        switch (errorCode) {
          case 400:
            errorMessageKey = `changePassword.errors.${error?.message || 'badRequest'}`;
            break;
          case 401:
            errorMessageKey = 'changePassword.errors.unauthorized';
            break;
          case 500:
            errorMessageKey = 'changePassword.errors.serverError';
            break;
          default:
            errorMessageKey = 'changePassword.errors.default';
        }

        notification({
          message: t(errorMessageKey),
          severity: 'error',
          duration: 3000,
        });
      } finally {
        setIsSubmitting(false);
      }
    },
  });

  return (
    <div className="flex items-center justify-center min-h-screen bg-gray-50">
      <div className="bg-white rounded-xl shadow-md p-8 w-full max-w-md">
        <h2 className="font-inter text-2xl font-bold leading-8 text-[#181D27] text-center mb-8">
          {t('changePassword.title')}
        </h2>

        <form onSubmit={formik.handleSubmit} className="flex flex-col gap-5">
          <InputWithLabelV2
            label={t('changePassword.oldPassword')}
            placeholder={t('changePassword.oldPasswordPlaceholder')}
            typeInput="password"
            name="old_password"
            value={formik.values.old_password}
            onChange={formik.handleChange}
            onBlur={formik.handleBlur}
            errorMessage={formik.errors.old_password}
            touch={formik.touched.old_password}
          />

          <InputWithLabelV2
            label={t('changePassword.newPassword')}
            placeholder={t('changePassword.newPasswordPlaceholder')}
            typeInput="password"
            name="new_password"
            value={formik.values.new_password}
            onChange={formik.handleChange}
            onBlur={formik.handleBlur}
            errorMessage={formik.errors.new_password}
            touch={formik.touched.new_password}
          />

          <InputWithLabelV2
            label={t('changePassword.confirmPassword')}
            placeholder={t('changePassword.confirmPasswordPlaceholder')}
            typeInput="password"
            name="confirm_new_password"
            value={formik.values.confirm_new_password}
            onChange={formik.handleChange}
            onBlur={formik.handleBlur}
            errorMessage={formik.errors.confirm_new_password}
            touch={formik.touched.confirm_new_password}
          />

          <div className="flex gap-3 mt-2">
            <ButtonCustom
              variant="outline"
              size="lg"
              fullWidth
              onClick={() => navigate('/profile')}
              disabled={isSubmitting}
            >
              {t('changePassword.cancel')}
            </ButtonCustom>

            <ButtonCustom
              variant="default"
              size="lg"
              fullWidth
              type="submit"
              loading={isSubmitting}
              disabled={!formik.dirty || !formik.isValid}
            >
              {t('changePassword.saveChanges')}
            </ButtonCustom>
          </div>
        </form>
      </div>
    </div>
  );
};

export default ChangePassword;
