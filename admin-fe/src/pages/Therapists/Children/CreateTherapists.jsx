import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useFormik } from 'formik';
import { useTitle } from '../../../hooks';
import { AdapterMoment } from '@mui/x-date-pickers/AdapterMoment';
import {
  Box,
  Typography,
  FormControl,
  FormControlLabel,
  Grid2 as Grid,
  useTheme,
  Divider,
  Card,
  CardContent,
  Stack,
  RadioGroup,
  Radio,
} from '@mui/material';
import { DatePicker, LocalizationProvider } from '@mui/x-date-pickers';
import { map, get, isEmpty } from 'lodash';
import { initialValueCreateTherapist } from '../../../constants/initialValue';
import getValidationSchema from '../../../validation/Therapist/create-therapist';
import { TherapistServices, Services } from '../../../services';
import { commonSettings, USER_ID } from '../../../utils/settings';
import { convertAvailabilityByDate, NOTIFICATION_CREATE_THERAPIST } from '../../../helpers';
import { WORKING_TYPE } from '../../../constants/workingType';
import { business_hours_template_create } from '../../../constants/hours';
import InputNumberWithLabel from '../../../components/Input/InputNumberWithLabel';
import { useLocation } from '../../../context/LocationContext';
import { useNotification } from '../../../context/NotificationContext';
import { pathRoutes } from '../../../constants/breadcrumbPaths';
import {
  InputWithLabelV2,
  InputPhoneNumberCountry,
  SelectMultiple,
  SelectSingle,
  ButtonCustom,
  InputSelectDate,
} from '../../../components';
import { useTranslation } from 'react-i18next';

const CreateTherapists = () => {
  const { t, i18n } = useTranslation('global');
  useTitle(t('therapist.create.title'));
  const { locations } = useLocation();
  const { notification } = useNotification();
  const navigate = useNavigate();
  const theme = useTheme();
  const [listServices, setListServices] = useState([]);

  useEffect(() => {
    handleGetAllServices();
    // Reset selected services when locations change (tenant changes)
    formik.setFieldValue('services', []);
  }, [locations]);

  const getRandomColor = () => {
    const listColor = theme.palette.staffColor;
    const randomIndex = Math.floor(Math.random() * listColor.length);
    return listColor[randomIndex];
  };

  const handleGetAllServices = async () => {
    try {
      if (isEmpty(locations)) {
        setListServices([]);
        return;
      }
      const response = await Services.getAllServices();
      if (isEmpty(response)) {
        setListServices([]);
        return;
      }
      setListServices(response);
    } catch (error) {
      console.log(error);
      notification({
        message: t('therapist.create.notifications.fetchServicesFailed'),
        severity: 'error',
      });
    }
  };

  // Prepare services options for SelectMultiple
  const servicesOptions = map(listServices, service => ({
    value: get(service, 'id', ''),
    label: get(service, 'name', ''),
  }));

  const formik = useFormik({
    initialValues: initialValueCreateTherapist,
    validationSchema: getValidationSchema(t),
    onSubmit: async values => {
      try {
        const response = await TherapistServices.createTherapist({
          ...values,
          payment_method: 'Stripe',
          id: commonSettings.getStorage(USER_ID),
          created_by_admin_id: commonSettings.getStorage(USER_ID),
          is_verified: true,
          brand_id: '7',
          color: getRandomColor(),
          availability: {},
        });

        if (get(response, 'message') === NOTIFICATION_CREATE_THERAPIST.SUCCESS) {
          notification({
            message: t('therapist.notifications.createdSuccess'),
            severity: 'success',
          });
          // const payloadSetTimeTherapist = convertAvailabilityByDate({
          //   weekdayAvailability: business_hours_template_create,
          //   workingType: get(values, 'working_type'),
          //   locationId: get(response, 'location_id'),
          //   locationName: get(response, 'location_name'),
          // });
          // if (get(values, 'working_type') === WORKING_TYPE.FULLTIME) {
          //   await TherapistServices.setAvailabilityTimeForTherapist(
          //     get(response, 'therapistId', ''),
          //     payloadSetTimeTherapist
          //   );
          // }
          setTimeout(() => navigate(pathRoutes.staticRoutes.therapists.path), 500);
          return;
        } else {
          notification({ message: t('therapist.notifications.createdFailed'), severity: 'error' });
        }
      } catch (error) {
        console.error(error);
        notification({ message: t('therapist.notifications.unexpected'), severity: 'error' });
      }
    },
  });

  // Re-validate on language change so error messages update
  useEffect(() => {
    formik.setFormikState(prev => ({ ...prev, validationSchema: getValidationSchema(t) }));
    formik.validateForm().then(errors => formik.setErrors(errors));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [i18n.language]);

  const { values, errors, handleBlur } = formik;

  // Prepare locations options for SelectMultiple/SelectSingle
  const locationsOptions = map(locations, location => ({
    value: get(location, 'id', ''),
    label: get(location, 'name', ''),
  }));

  // Gender options for SelectSingle
  const genderOptions = [
    { value: 'MALE', label: t('therapist.create.gender.male') },
    { value: 'FEMALE', label: t('therapist.create.gender.female') },
    { value: 'OTHER', label: t('therapist.create.gender.other') },
  ];

  return (
    <Box component="form" onSubmit={formik.handleSubmit} sx={{ p: 3 }}>
      <Typography variant="h4" sx={{ mb: 3, fontWeight: 'bold' }}>
        {t('therapist.create.heading')}
      </Typography>

      {/* Single Card Layout */}
      <Card sx={{ mb: 3 }}>
        <CardContent>
          <LocalizationProvider dateAdapter={AdapterMoment}>
            <Grid container spacing={3}>
              {/* General Information */}
              <Grid size={{ xs: 12, sm: 6 }}>
                <InputWithLabelV2
                  label={t('therapist.create.fields.fullName.label')}
                  name="first_name"
                  placeholder={t('therapist.create.fields.fullName.placeholder')}
                  value={formik.values.first_name}
                  onChange={formik.handleChange}
                  onBlur={formik.handleBlur}
                  errorMessage={
                    formik.touched.first_name && formik.errors.first_name
                      ? formik.errors.first_name
                      : ''
                  }
                  touch={Boolean(formik.touched.first_name)}
                  fullWidth={true}
                />
              </Grid>

              <Grid size={{ xs: 12, sm: 6 }}>
                <InputWithLabelV2
                  label={t('therapist.create.fields.email.label')}
                  name="contact.email"
                  typeInput="email"
                  placeholder={t('therapist.create.fields.email.placeholder')}
                  value={get(formik.values, 'contact.email', '')}
                  onChange={formik.handleChange}
                  onBlur={formik.handleBlur}
                  errorMessage={
                    get(formik.touched, 'contact.email') && get(formik.errors, 'contact.email')
                      ? get(formik.errors, 'contact.email')
                      : ''
                  }
                  touch={Boolean(get(formik.touched, 'contact.email'))}
                  fullWidth={true}
                />
              </Grid>

              <Grid size={{ xs: 12, sm: 3 }}>
                <SelectSingle
                  label={t('therapist.create.gender.label')}
                  name="gender"
                  value={formik.values.gender}
                  onChange={formik.handleChange}
                  onBlur={formik.handleBlur}
                  options={genderOptions}
                  placeholder={t('therapist.create.gender.placeholder')}
                  errorMessage={
                    formik.touched.gender && formik.errors.gender ? formik.errors.gender : ''
                  }
                  touch={Boolean(formik.touched.gender)}
                  fullWidth={true}
                />
              </Grid>

              <Grid size={{ xs: 12, sm: 3 }}>
                <InputSelectDate
                  label={t('therapist.create.fields.dateOfBirth.label')}
                  name="date_of_birth"
                  value={formik.values.date_of_birth}
                  onChange={value => formik.setFieldValue('date_of_birth', value, true)}
                  onBlur={formik.handleBlur}
                  disableFuture
                  errorMessage={
                    formik.touched.date_of_birth && formik.errors.date_of_birth
                      ? formik.errors.date_of_birth
                      : ''
                  }
                  touch={Boolean(formik.touched.date_of_birth)}
                  fullWidth
                />
              </Grid>

              <Grid size={{ xs: 12, sm: 6 }}>
                <InputPhoneNumberCountry
                  label={t('therapist.create.fields.phone.label')}
                  name="contact.phone_number"
                  placeholder={t('therapist.create.fields.phone.placeholder')}
                  value={get(formik.values, 'contact.phone_number', '')}
                  onChange={formik.handleChange}
                  onBlur={formik.handleBlur}
                  errorMessage={
                    get(formik.touched, 'contact.phone_number') &&
                    get(formik.errors, 'contact.phone_number')
                      ? get(formik.errors, 'contact.phone_number')
                      : ''
                  }
                  touch={Boolean(get(formik.touched, 'contact.phone_number'))}
                  fullWidth={true}
                />
              </Grid>

              {/* Job Information Section */}
              <Grid size={{ xs: 12 }}>
                <Divider sx={{ my: 3 }} />
                <Typography variant="h6">{t('therapist.create.sections.job')}</Typography>
              </Grid>

              <Grid size={{ xs: 12, sm: 6 }}>
                <SelectMultiple
                  label={t('therapist.create.fields.services.label')}
                  name="services"
                  value={values.services}
                  onChange={e => {
                    formik.setFieldValue('services', e.target.value);
                  }}
                  onBlur={handleBlur}
                  options={servicesOptions}
                  placeholder={t('therapist.create.fields.services.placeholder')}
                  errorMessage={formik.touched.services && errors.services ? errors.services : ''}
                  touch={Boolean(formik.touched.services)}
                  fullWidth={true}
                />
              </Grid>

              <Grid size={{ xs: 12, sm: 6 }}>
                <InputNumberWithLabel
                  placeholder={t('therapist.create.fields.experience.placeholder')}
                  label={t('therapist.create.fields.experience.label')}
                  name="years_of_experience"
                  value={formik.values.years_of_experience}
                  onChange={formik.handleChange}
                  onBlur={formik.handleBlur}
                  errorMessage={
                    formik.touched.years_of_experience && formik.errors.years_of_experience
                      ? formik.errors.years_of_experience
                      : ''
                  }
                  touch={Boolean(formik.touched.years_of_experience)}
                  fullWidth={true}
                />
              </Grid>

              <Grid size={{ xs: 12, sm: 6 }}>
                <InputWithLabelV2
                  label={t('therapist.create.fields.certification.label')}
                  name="certification_details"
                  placeholder={t('therapist.create.fields.certification.placeholder')}
                  value={formik.values.certification_details}
                  onChange={formik.handleChange}
                  onBlur={formik.handleBlur}
                  errorMessage={
                    formik.touched.certification_details && formik.errors.certification_details
                      ? formik.errors.certification_details
                      : ''
                  }
                  touch={Boolean(formik.touched.certification_details)}
                  fullWidth={true}
                />
              </Grid>

              <Grid size={{ xs: 12, sm: 6 }}>
                <InputWithLabelV2
                  label={t('therapist.create.fields.specialty.label')}
                  name="specialty"
                  placeholder={t('therapist.create.fields.specialty.placeholder')}
                  value={formik.values.specialty}
                  onChange={formik.handleChange}
                  onBlur={formik.handleBlur}
                  errorMessage={
                    formik.touched.specialty && formik.errors.specialty
                      ? formik.errors.specialty
                      : ''
                  }
                  touch={Boolean(formik.touched.specialty)}
                  fullWidth={true}
                />
              </Grid>

              <Grid size={{ xs: 12, sm: 6 }}>
                <Box sx={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                  <Typography variant="labelInputStyle">
                    {t('therapist.create.workingType.label')}
                  </Typography>
                  <FormControl
                    error={formik.touched.working_type && Boolean(formik.errors.working_type)}
                  >
                    <RadioGroup
                      row
                      name="working_type"
                      value={formik.values.working_type}
                      onChange={e => {
                        formik.setFieldValue('working_type', e.target.value);
                        formik.setFieldValue('locations', []);
                      }}
                    >
                      <FormControlLabel
                        value={WORKING_TYPE.FULLTIME}
                        control={
                          <Radio
                            sx={{
                              color: '#F36F40',
                              '&.Mui-checked': {
                                color: '#F36F40',
                              },
                            }}
                          />
                        }
                        label={t('therapist.create.workingType.fulltime')}
                      />
                      <FormControlLabel
                        value={WORKING_TYPE.PARTTIME}
                        control={
                          <Radio
                            sx={{
                              color: '#F36F40',
                              '&.Mui-checked': {
                                color: '#F36F40',
                              },
                            }}
                          />
                        }
                        label={t('therapist.create.workingType.parttime')}
                      />
                    </RadioGroup>
                    {formik.touched.working_type && formik.errors.working_type && (
                      <Typography color="error" variant="caption" sx={{ mt: 0.5 }}>
                        {formik.errors.working_type}
                      </Typography>
                    )}
                  </FormControl>
                </Box>
              </Grid>

              <Grid size={{ xs: 12, sm: 6 }}>
                <InputNumberWithLabel
                  placeholder={t('therapist.create.fields.ratePerHour.placeholder')}
                  label={t('therapist.create.fields.ratePerHour.label')}
                  name="rate_per_hour"
                  value={formik.values.rate_per_hour}
                  onChange={formik.handleChange}
                  onBlur={formik.handleBlur}
                  errorMessage={
                    formik.touched.rate_per_hour && formik.errors.rate_per_hour
                      ? formik.errors.rate_per_hour
                      : ''
                  }
                  touch={Boolean(formik.touched.rate_per_hour)}
                  fullWidth={true}
                />
              </Grid>

              {/* Payment Information Section */}
              <Grid size={{ xs: 12 }}>
                <Divider sx={{ my: 3 }} />
                <Typography variant="h6">{t('therapist.create.sections.payment')}</Typography>
              </Grid>

              <Grid size={{ xs: 12, sm: 6 }}>
                <InputWithLabelV2
                  label={t('therapist.create.fields.accountNumber.label')}
                  name="account_number"
                  placeholder={t('therapist.create.fields.accountNumber.placeholder')}
                  value={formik.values.account_number}
                  onChange={formik.handleChange}
                  onBlur={formik.handleBlur}
                  errorMessage={
                    formik.touched.account_number && formik.errors.account_number
                      ? formik.errors.account_number
                      : ''
                  }
                  touch={Boolean(formik.touched.account_number)}
                  fullWidth={true}
                />
              </Grid>

              <Grid size={{ xs: 12, sm: 6 }}>
                <InputWithLabelV2
                  label={t('therapist.create.fields.bankName.label')}
                  name="bank_name"
                  placeholder={t('therapist.create.fields.bankName.placeholder')}
                  value={formik.values.bank_name}
                  onChange={formik.handleChange}
                  onBlur={formik.handleBlur}
                  errorMessage={
                    formik.touched.bank_name && formik.errors.bank_name
                      ? formik.errors.bank_name
                      : ''
                  }
                  touch={Boolean(formik.touched.bank_name)}
                  fullWidth={true}
                />
              </Grid>

              <Grid size={{ xs: 12, sm: 6 }}>
                <InputWithLabelV2
                  label={t('therapist.create.fields.swiftCode.label')}
                  name="swift_code"
                  placeholder={t('therapist.create.fields.swiftCode.placeholder')}
                  value={formik.values.swift_code}
                  onChange={formik.handleChange}
                  onBlur={formik.handleBlur}
                  errorMessage={
                    formik.touched.swift_code && formik.errors.swift_code
                      ? formik.errors.swift_code
                      : ''
                  }
                  touch={Boolean(formik.touched.swift_code)}
                  fullWidth={true}
                />
              </Grid>

              <Grid size={{ xs: 12 }}>
                {formik.values.working_type === WORKING_TYPE.FULLTIME ? (
                  <SelectSingle
                    label={t('therapist.create.fields.workLocation.label')}
                    name="locations"
                    value={formik.values.locations[0] || ''}
                    onChange={e => {
                      formik.setFieldValue('locations', [e.target.value]);
                    }}
                    onBlur={formik.handleBlur}
                    options={locationsOptions}
                    placeholder={t('therapist.create.fields.workLocation.placeholderSingle')}
                    errorMessage={
                      formik.touched.locations && formik.errors.locations
                        ? formik.errors.locations
                        : ''
                    }
                    touch={Boolean(formik.touched.locations)}
                    fullWidth={true}
                  />
                ) : (
                  <SelectMultiple
                    label={t('therapist.create.fields.workLocation.label')}
                    name="locations"
                    value={formik.values.locations || []}
                    onChange={e => {
                      formik.setFieldValue('locations', e.target.value);
                    }}
                    onBlur={formik.handleBlur}
                    options={locationsOptions}
                    placeholder={t('therapist.create.fields.workLocation.placeholder')}
                    errorMessage={
                      formik.touched.locations && formik.errors.locations
                        ? formik.errors.locations
                        : ''
                    }
                    touch={Boolean(formik.touched.locations)}
                    fullWidth={true}
                  />
                )}
              </Grid>
            </Grid>
          </LocalizationProvider>
        </CardContent>
      </Card>

      {/* Buttons */}
      <Stack direction="row" spacing={2}>
        <ButtonCustom
          fullWidth
          variant="outline"
          size="lg"
          onClick={() => navigate(-1)}
          type="button"
        >
          {t('therapist.create.actions.cancel')}
        </ButtonCustom>

        <ButtonCustom fullWidth type="submit" variant="default" size="lg">
          {t('therapist.create.actions.submit')}
        </ButtonCustom>
      </Stack>
    </Box>
  );
};

export default CreateTherapists;
