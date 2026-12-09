import { useState, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useTitle } from '../../../hooks';
import { useFormik } from 'formik';
import {
  Box,
  Typography,
  Grid2 as Grid,
  FormControl,
  FormControlLabel,
  Divider,
  RadioGroup,
  Radio,
  Card,
  CardContent,
  Stack,
} from '@mui/material';
import { get, map, isNil, isEmpty, keys, difference } from 'lodash';
import getValidationSchema from '../../../validation/Therapist/create-therapist';
import { Services, TherapistServices } from '../../../services';
import { NOTIFICATION_UPDATE_THERAPIST } from '../../../helpers';
import { WORKING_TYPE } from '../../../constants/workingType';
import { business_hours } from '../../../constants/hours';
import InputWithLabel from '../../../components/Input/InputWithLabel';
import { useNotification } from '../../../context/NotificationContext';
import { DatePicker, LocalizationProvider } from '@mui/x-date-pickers';
import { AdapterMoment } from '@mui/x-date-pickers/AdapterMoment';
import moment from 'moment';
import { pathRoutes } from '../../../constants/breadcrumbPaths';
import { useTranslation } from 'react-i18next';
import InputWithNumber from '../../../components/Input/InputWithNumber';
import { useLocation } from '../../../context/LocationContext';
import {
  InputWithLabelV2,
  InputPhoneNumberCountry,
  SelectMultiple,
  SelectSingle,
  ButtonCustom,
  InputSelectDate,
} from '../../../components';

export default function DetailTherapist() {
  const { t, i18n } = useTranslation('global');
  useTitle(t('therapist.detail.title'));

  const navigate = useNavigate();
  const { id } = useParams();
  const { notification } = useNotification();

  const [detailTherapist, setDetailTherapist] = useState({});
  const [listService, setListService] = useState([]);
  const { locations } = useLocation();

  useEffect(() => {
    getDetailTherapist();
  }, [id]);

  useEffect(() => {
    getAllServices();
  }, []);

  const getAllServices = async () => {
    try {
      const response = await Services.getServicesByStatus();
      if (isEmpty(response)) {
        setListService([]);
        return;
      }
      setListService(response);
    } catch (error) {
      console.log(error);
    }
  };
  const getDetailTherapist = async () => {
    try {
      const response = await TherapistServices.getDetailTherapist(id);
      if (isEmpty(response)) {
        setDetailTherapist({});
        return;
      }
      setDetailTherapist(response);
    } catch (error) {
      console.log(error);
    }
  };

  const hasUpcomingBookingsInLocations = async (therapistId, locationIds) => {
    // Use therapistsBusyTime-slots API to check future busy time slots
    try {
      const response = await TherapistServices.getTimeSlotByTherapistId(therapistId);
      if (!response || !response.busy_slots || !Array.isArray(response.busy_slots)) return false;

      // Check if there are any busy time slots in the removed locations
      const hasBusySlots = response.busy_slots.some(slot => {
        const slotLocationId = get(slot, 'location_id');
        return locationIds.includes(slotLocationId);
      });

      return hasBusySlots;
    } catch (e) {
      console.error('Error checking busy time slots:', e);
      return false;
    }
  };

  const handleSubmitUpdateTherapist = async values => {
    try {
      // Guard: do not allow removing a location that has upcoming bookings
      const originalLocationIds = map(get(detailTherapist, 'locations', []), loc =>
        get(loc, 'id', '')
      ).filter(Boolean);
      const nextLocationIds = Array.isArray(values.locations)
        ? values.locations.filter(Boolean)
        : [];
      const removedLocationIds = difference(originalLocationIds, nextLocationIds);

      if (removedLocationIds.length > 0) {
        const hasFuture = await hasUpcomingBookingsInLocations(id, removedLocationIds);
        if (hasFuture) {
          notification({
            message: t('therapist.detail.errors.cannotChangeLocation'),
            severity: 'error',
            autoHideDuration: 10000,
          });
          return;
        }
      }

      const response = await TherapistServices.updateTherapist(id, {
        ...values,
        availability: {},
      });
      if (response === NOTIFICATION_UPDATE_THERAPIST.SUCCESS) {
        notification({ message: t('therapist.notifications.updatedSuccess'), severity: 'success' });
        navigate(pathRoutes.staticRoutes.therapists.path);
        return;
      }
      notification({ message: t('therapist.notifications.updatedFailed'), severity: 'error' });
    } catch (error) {
      console.error('Error updating location:', error);
      notification({ message: t('therapist.notifications.unexpected'), severity: 'error' });
    }
  };

  const formik = useFormik({
    initialValues: (() => {
      if (isNil(detailTherapist) || isEmpty(detailTherapist))
        return {
          working_type: WORKING_TYPE.FULLTIME, // Set default value
          services: [],
          locations: [],
          contact: {
            phone_number: '',
            country: 'US',
          },
        };

      const base = { ...detailTherapist };
      base.services = map(get(base, 'services', []), srv => get(srv, 'id', ''));
      base.locations = map(get(base, 'locations', []), loc => get(loc, 'id', ''));

      // Ensure working_type has a default value
      base.working_type = base.working_type || WORKING_TYPE.FULLTIME;

      if (base.date_of_birth) {
        base.date_of_birth = moment(base.date_of_birth);
      }

      const originalAvailability = get(base, 'availability', {});
      const normalizedAvailability = {};

      for (const day of keys(business_hours)) {
        const status = get(originalAvailability, `${day}.status`, 'off');
        const hours = get(originalAvailability, `${day}.hours`, '');
        normalizedAvailability[day] = { status, hours };
      }

      base.availability = normalizedAvailability;

      return base;
    })(),
    enableReinitialize: true,
    validationSchema: getValidationSchema(t),
    onSubmit: handleSubmitUpdateTherapist,
  });

  // Re-validate on language change
  useEffect(() => {
    formik.setFormikState(prev => ({ ...prev, validationSchema: getValidationSchema(t) }));
    formik.validateForm().then(errors => formik.setErrors(errors));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [i18n.language]);

  const handleBack = () => navigate(-1);

  // Options mapping for Selects (sync with CreateTherapists)
  const servicesOptions = map(listService, service => ({
    value: get(service, 'id', ''),
    label: get(service, 'name', ''),
  }));
  const locationsOptions = map(locations, location => ({
    value: get(location, 'id', ''),
    label: get(location, 'name', ''),
  }));
  const genderOptions = [
    { value: 'MALE', label: 'Male' },
    { value: 'FEMALE', label: 'Female' },
    { value: 'OTHER', label: 'Other' },
  ];

  return (
      <Box component="form" onSubmit={formik.handleSubmit} sx={{ p: 3 }}>
        <Box display="flex" justifyContent="space-between" alignItems="center" mb={3}>
          <Typography variant="h4" fontWeight="bold">
            {t('therapist.detail.heading')}
          </Typography>
        </Box>

        <Card sx={{ mb: 3 }}>
          <CardContent>
            <LocalizationProvider dateAdapter={AdapterMoment}>
              <Grid container spacing={3}>
                {/* General Information */}
                <Grid size={{ xs: 12, sm: 6 }}>
                  <InputWithLabelV2
                    label={t('therapist.detail.fields.fullName.label')}
                    name="first_name"
                    placeholder={t('therapist.detail.fields.fullName.placeholder')}
                    value={formik.values.first_name || ''}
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
                    label={t('therapist.detail.fields.email.label')}
                    name="contact.email"
                    typeInput="email"
                    placeholder={t('therapist.detail.fields.email.placeholder')}
                    value={get(formik.values, 'contact.email', '')}
                    onChange={formik.handleChange}
                    onBlur={() => formik.setFieldTouched('contact.email', true)}
                    errorMessage={
                      get(formik.touched, 'contact.email') && get(formik.errors, 'contact.email')
                        ? get(formik.errors, 'contact.email')
                        : ''
                    }
                    touch={Boolean(get(formik.touched, 'contact.email'))}
                    fullWidth={true}
                    readOnly
                  />
                  {get(formik.touched, 'contact.email') &&
                    !get(formik.errors, 'contact.email') && (
                      <Typography variant="caption" color="error">
                        {t('therapist.detail.fields.email.note')}
                      </Typography>
                    )}
                </Grid>

                <Grid size={{ xs: 12, sm: 3 }}>
                  <SelectSingle
                    label={t('therapist.detail.gender.label')}
                    name="gender"
                    value={formik.values.gender || ''}
                    onChange={formik.handleChange}
                    onBlur={formik.handleBlur}
                    options={[
                      { value: 'MALE', label: t('therapist.detail.gender.male') },
                      { value: 'FEMALE', label: t('therapist.detail.gender.female') },
                      { value: 'OTHER', label: t('therapist.detail.gender.other') },
                    ]}
                    placeholder={t('therapist.detail.gender.placeholder')}
                    errorMessage={
                      formik.touched.gender && formik.errors.gender ? formik.errors.gender : ''
                    }
                    touch={Boolean(formik.touched.gender)}
                    fullWidth={true}
                  />
                </Grid>

                <Grid size={{ xs: 12, sm: 3 }}>
                  <InputSelectDate
                    label={t('therapist.detail.fields.dateOfBirth.label')}
                    name="date_of_birth"
                    value={formik.values.date_of_birth ? moment(formik.values.date_of_birth) : null}
                    onChange={value =>
                      formik.setFieldValue(
                        'date_of_birth',
                        value ? value.format('YYYY-MM-DD') : null,
                        true
                      )
                    }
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
                    label={t('therapist.detail.fields.phone.label')}
                    name="contact.phone_number"
                    nameContry="contact.country"
                    placeholder={t('therapist.detail.fields.phone.placeholder')}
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

                {/* Email moved to the first row (replacing Last Name) */}

                {/* Job Information */}
                <Grid size={{ xs: 12 }}>
                  <Divider sx={{ my: 3 }} />
                  <Typography variant="h6">{t('therapist.detail.sections.job')}</Typography>
                </Grid>

                <Grid size={{ xs: 12, sm: 6 }}>
                  <SelectMultiple
                    label={t('therapist.detail.fields.services.label')}
                    name="services"
                    value={formik.values.services || []}
                    onChange={e => {
                      formik.setFieldValue('services', e.target.value);
                    }}
                    onBlur={formik.handleBlur}
                    options={servicesOptions}
                    placeholder={t('therapist.detail.fields.services.placeholder')}
                    errorMessage={
                      formik.touched.services && formik.errors.services
                        ? formik.errors.services
                        : ''
                    }
                    touch={Boolean(formik.touched.services)}
                    fullWidth={true}
                  />
                </Grid>

                <Grid size={{ xs: 12, sm: 6 }}>
                  <InputWithLabelV2
                    label={t('therapist.detail.fields.experience.label')}
                    name="years_of_experience"
                    placeholder={t('therapist.detail.fields.experience.placeholder')}
                    value={formik.values.years_of_experience || ''}
                    onChange={formik.handleChange}
                    onBlur={formik.handleBlur}
                    errorMessage={
                      formik.touched.years_of_experience &&
                      formik.errors.years_of_experience
                        ? formik.errors.years_of_experience
                        : ''
                    }
                    touch={Boolean(formik.touched.years_of_experience)}
                    fullWidth={true}
                  />
                </Grid>

                <Grid size={{ xs: 12, sm: 6 }}>
                  <InputWithLabelV2
                    label={t('therapist.detail.fields.certification.label')}
                    name="certification_details"
                    placeholder={t('therapist.detail.fields.certification.placeholder')}
                    value={formik.values.certification_details || ''}
                    onChange={formik.handleChange}
                    onBlur={formik.handleBlur}
                    errorMessage={
                      formik.touched.certification_details &&
                      formik.errors.certification_details
                        ? formik.errors.certification_details
                        : ''
                    }
                    touch={Boolean(formik.touched.certification_details)}
                    fullWidth={true}
                  />
                </Grid>

                <Grid size={{ xs: 12, sm: 6 }}>
                  <InputWithLabelV2
                    label={t('therapist.detail.fields.specialty.label')}
                    name="specialty"
                    placeholder={t('therapist.detail.fields.specialty.placeholder')}
                    value={formik.values.specialty || ''}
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
                    <Typography variant="labelInputStyle">{t('therapist.detail.workingType.label')}</Typography>
                    <FormControl
                      error={formik.touched.working_type && Boolean(formik.errors.working_type)}
                    >
                      <RadioGroup
                        row
                        name="working_type"
                        value={formik.values.working_type || WORKING_TYPE.FULLTIME}
                        onChange={e => {
                          const newType = e.target.value;
                          const currentLocations = Array.isArray(formik.values.locations)
                            ? formik.values.locations
                            : [];
                          if (newType === WORKING_TYPE.FULLTIME) {
                            formik.setFieldValue(
                              'locations',
                              currentLocations.length > 0 ? [currentLocations[0]] : []
                            );
                          }
                          formik.setFieldValue('working_type', newType);
                        }}
                      >
                        <FormControlLabel
                          value={WORKING_TYPE.FULLTIME}
                          control={
                            <Radio
                              checked={formik.values.working_type === WORKING_TYPE.FULLTIME}
                              sx={{
                                color: '#F36F40',
                                '&.Mui-checked': {
                                  color: '#F36F40',
                                },
                              }}
                            />
                          }
                          label={t('therapist.detail.workingType.fulltime')}
                        />
                        <FormControlLabel
                          value={WORKING_TYPE.PARTTIME}
                          control={
                            <Radio
                              checked={formik.values.working_type === WORKING_TYPE.PARTTIME}
                              sx={{
                                color: '#F36F40',
                                '&.Mui-checked': {
                                  color: '#F36F40',
                                },
                              }}
                            />
                          }
                          label={t('therapist.detail.workingType.parttime')}
                        />
                      </RadioGroup>
                    </FormControl>
                  </Box>
                </Grid>

                <Grid size={{ xs: 12, sm: 6 }}>
                  <InputWithLabelV2
                    label={t('therapist.detail.fields.ratePerHour.label')}
                    name="rate_per_hour"
                    placeholder={t('therapist.detail.fields.ratePerHour.placeholder')}
                    value={formik.values.rate_per_hour || ''}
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

                {/* Payment Information */}
                <Grid size={{ xs: 12 }}>
                  <Divider sx={{ my: 3 }} />
                  <Typography variant="h6">{t('therapist.detail.sections.payment')}</Typography>
                </Grid>

                <Grid size={{ xs: 12, sm: 6 }}>
                  <InputWithLabelV2
                    label={t('therapist.detail.fields.accountNumber.label')}
                    name="account_number"
                    placeholder={t('therapist.detail.fields.accountNumber.placeholder')}
                    value={formik.values.account_number || ''}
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
                    label={t('therapist.detail.fields.bankName.label')}
                    name="bank_name"
                    placeholder={t('therapist.detail.fields.bankName.placeholder')}
                    value={formik.values.bank_name || ''}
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
                    label={t('therapist.detail.fields.swiftCode.label')}
                    name="swift_code"
                    placeholder={t('therapist.detail.fields.swiftCode.placeholder')}
                    value={formik.values.swift_code || ''}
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
                      label={t('therapist.detail.fields.workLocation.label')}
                      name="locations"
                      value={formik.values.locations[0] || ''}
                      onChange={async e => {
                        const newValue = e.target.value;
                        const current = Array.isArray(formik.values.locations)
                          ? formik.values.locations
                          : [];
                        const next = [newValue];
                        const removed = difference(current, next);
                        if (removed.length > 0) {
                          const hasFuture = await hasUpcomingBookingsInLocations(id, removed);
                          if (hasFuture) {
                            notification({
                              message: t('therapist.detail.errors.cannotChangeLocation'),
                              severity: 'error',
                              autoHideDuration: 10000,
                            });
                            return;
                          }
                        }
                        formik.setFieldValue('locations', next);
                      }}
                      onBlur={formik.handleBlur}
                      options={locationsOptions}
                      placeholder={t('therapist.detail.fields.workLocation.placeholderSingle')}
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
                      name="locations"
                      value={formik.values.locations || []}
                      onChange={async e => {
                        const next = e.target.value;
                        const current = Array.isArray(formik.values.locations)
                          ? formik.values.locations
                          : [];
                        const removed = difference(current, next);
                        if (removed.length > 0) {
                          const hasFuture = await hasUpcomingBookingsInLocations(id, removed);
                          if (hasFuture) {
                            notification({
                              message: t('therapist.detail.errors.cannotChangeLocation'),
                              severity: 'error',
                              autoHideDuration: 10000,
                            });
                            return;
                          }
                        }
                        formik.setFieldValue('locations', next);
                      }}
                      onBlur={formik.handleBlur}
                      options={locationsOptions}
                      placeholder={t('therapist.detail.fields.workLocation.placeholder')}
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

        <Stack direction="row" spacing={2}>
          <ButtonCustom fullWidth variant="outline" size="lg" onClick={handleBack} type="button">
            {t('therapist.detail.actions.cancel')}
          </ButtonCustom>
          <ButtonCustom fullWidth type="submit" variant="default" size="lg">
            {t('therapist.detail.actions.save')}
          </ButtonCustom>
        </Stack>
      </Box>
  );
}