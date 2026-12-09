import { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useFormik } from 'formik';
import { useTitle } from '../../../hooks';
import {
  Box,
  Typography,
  Card,
  CardContent,
  Divider,
  Stack,
  Grid2 as Grid,
} from '@mui/material';
import { InputPhoneNumberCountry, InputWithLabelV2, SelectSingle, SelectTime, ButtonCustom, Notification } from '../../../components';
import { get, map, isEmpty } from 'lodash';
import { initialValueCreateLocation } from '../../../constants/initialValue';
import buildCreateLocationSchema from '../../../validation/Locations/create-location';
import { LocationServices, Services, TherapistServices } from '../../../services';
import { commonSettings, USER_ID } from '../../../utils/settings';
import { NOTIFICATION_CREATE_LOCATION } from '../../../helpers';
import { pathRoutes } from '../../../constants/breadcrumbPaths';
import moment from 'moment';
import { useTenant } from '../../../context/TenantContext';
import TextFieldNumber from '../../../components/Input/TextFieldNumber';
import { useTranslation } from 'react-i18next';

const CreateLocation = () => {
  const { t } = useTranslation('global');
  useTitle(t('location.create.title'));
  const navigate = useNavigate();
  const notificationRef = useRef(null);
  const { tenantId } = useTenant();
  const [tempStart, setTempStart] = useState({});
  const [tempEnd, setTempEnd] = useState({});

  const handleSubmitCreateLocations = async values => {
    try {
      // Format business hours before submitting
      const formattedValues = {
        ...values,
        business_hours: Object.keys(values.business_hours).reduce((acc, day) => {
          const dayData = values.business_hours[day];
          acc[day] = {
            status: dayData.status,
            hours: dayData.hours || '',
          };
          return acc;
        }, {}),
        services: [],
        therapists: [],
        brand_id: tenantId,
        status: 'ACTIVE',
        created_by_admin_id: commonSettings.getStorage(USER_ID),
      };

      const response = await LocationServices.createLocation(formattedValues);

      if (notificationRef.current) {
        if (response === NOTIFICATION_CREATE_LOCATION.SUCCESS) {
          notificationRef.current.showNotification(response, 'success');
          setTimeout(() => navigate(pathRoutes.staticRoutes.locations.path), 500);
        } else {
          notificationRef.current.showNotification(response, 'error');
        }
      }
    } catch (error) {
      console.log(error);
      if (notificationRef.current) {
        notificationRef.current.showNotification(t('location.notifications.unexpected'), 'error');
      }
    }
  };

  const validationSchema = useMemo(() => buildCreateLocationSchema(t), [t]);

  const formik = useFormik({
    initialValues: initialValueCreateLocation,
    validationSchema,
    onSubmit: handleSubmitCreateLocations,
  });

  const { values, errors, handleChange, handleBlur, handleSubmit, setFieldValue, touched } = formik;

  useEffect(() => {
    formik.validateForm().then((validationErrors) => {
      formik.setErrors(validationErrors);
    });
  }, [validationSchema]);

  const handleCancel = () => {
    // Nếu muốn reset form:
    formik.resetForm();
    // Nếu muốn quay về list:
    navigate(pathRoutes.staticRoutes.locations.path);
  };

  /**
   * Days of week in correct order (Monday to Sunday)
   * Keys match API data format (Capitalized)
   */
  const daysOfWeek = [
    'Monday',
    'Tuesday',
    'Wednesday',
    'Thursday',
    'Friday',
    'Saturday',
    'Sunday'
  ];

  return (
    <>
      <Box component="form" onSubmit={handleSubmit} sx={{ p: 3 }}>
        <Typography variant="h4" sx={{ mb: 3, fontWeight: 'bold' }}>
          {t('location.create.heading')}
        </Typography>

        {/* Single Card Layout */}
        <Card sx={{ mb: 3 }}>
          <CardContent>
            <Grid container spacing={3}>
              {/* Location Name - Full Width */}
              <Grid size={{ xs: 12 }}>
                <InputWithLabelV2
                  label={t('location.common.fields.name')}
                  name="name"
                  placeholder={t('location.placeholders.name')}
                  value={values.name}
                  onChange={handleChange}
                  onBlur={handleBlur}
                  errorMessage={touched.name && errors.name ? errors.name : ''}
                  touch={Boolean(touched.name)}
                  fullWidth={true}
                />
              </Grid>

              {/* Street - Full Width */}
              <Grid size={{ xs: 12 }}>
                <InputWithLabelV2
                  label={t('location.common.fields.address.street')}
                  name="address.street"
                  placeholder={t('location.placeholders.address.street')}
                  value={get(values, 'address.street', '')}
                  onChange={handleChange}
                  onBlur={handleBlur}
                  errorMessage={get(touched, 'address.street') && get(errors, 'address.street') ? get(errors, 'address.street') : ''}
                  touch={Boolean(get(touched, 'address.street'))}
                  fullWidth={true}
                />
              </Grid>

              {/* City & State - 50% each */}
              <Grid size={{ xs: 12, sm: 6 }}>
                <InputWithLabelV2
                  label={t('location.common.fields.address.city')}
                  name="address.city"
                  placeholder={t('location.placeholders.address.city')}
                  value={get(values, 'address.city', '')}
                  onChange={handleChange}
                  onBlur={handleBlur}
                  errorMessage={get(touched, 'address.city') && get(errors, 'address.city') ? get(errors, 'address.city') : ''}
                  touch={Boolean(get(touched, 'address.city'))}
                  fullWidth={true}
                />
              </Grid>
              <Grid size={{ xs: 12, sm: 6 }}>
                <InputWithLabelV2
                  label={t('location.common.fields.address.state')}
                  name="address.state"
                  placeholder={t('location.placeholders.address.state')}
                  value={get(values, 'address.state', '')}
                  onChange={handleChange}
                  onBlur={handleBlur}
                  errorMessage={get(touched, 'address.state') && get(errors, 'address.state') ? get(errors, 'address.state') : ''}
                  touch={Boolean(get(touched, 'address.state'))}
                  fullWidth={true}
                />
              </Grid>

              {/* Postal Code & Country - 50% each */}
              <Grid size={{ xs: 12, sm: 6 }}>
                <InputWithLabelV2
                  label={t('location.common.fields.address.postal_code')}
                  name="address.postal_code"
                  placeholder={t('location.placeholders.address.postal_code')}
                  value={get(values, 'address.postal_code', '')}
                  onChange={handleChange}
                  onBlur={handleBlur}
                  errorMessage={get(touched, 'address.postal_code') && get(errors, 'address.postal_code') ? get(errors, 'address.postal_code') : ''}
                  touch={Boolean(get(touched, 'address.postal_code'))}
                  fullWidth={true}
                />
              </Grid>
              <Grid size={{ xs: 12, sm: 6 }}>
                <InputWithLabelV2
                  label={t('location.common.fields.address.country')}
                  name="address.country"
                  placeholder={t('location.placeholders.address.country')}
                  value={get(values, 'address.country', '')}
                  onChange={handleChange}
                  onBlur={handleBlur}
                  errorMessage={get(touched, 'address.country') && get(errors, 'address.country') ? get(errors, 'address.country') : ''}
                  touch={Boolean(get(touched, 'address.country'))}
                  fullWidth={true}
                />
              </Grid>

              {/* Phone & Email - 50% each */}
              <Grid size={{ xs: 12, sm: 6 }}>
                <InputPhoneNumberCountry
                  label={t('location.common.fields.contact.phone_number')}
                  name="contact.phone_number"
                  placeholder={t('location.placeholders.contact.phone_number')}
                  value={get(values, 'contact.phone_number', '')}
                  onChange={handleChange}
                  onBlur={handleBlur}
                  errorMessage={get(touched, 'contact.phone_number') && get(errors, 'contact.phone_number') ? get(errors, 'contact.phone_number') : ''}
                  touch={Boolean(get(touched, 'contact.phone_number'))}
                  fullWidth={true}
                />
              </Grid>
              <Grid size={{ xs: 12, sm: 6 }}>
                <InputWithLabelV2
                  label={t('location.common.fields.contact.email')}
                  name="contact.email"
                  typeInput="email"
                  placeholder={t('location.placeholders.contact.email')}
                  value={get(values, 'contact.email', '')}
                  onChange={handleChange}
                  onBlur={handleBlur}
                  errorMessage={get(touched, 'contact.email') && get(errors, 'contact.email') ? get(errors, 'contact.email') : ''}
                  touch={Boolean(get(touched, 'contact.email'))}
                  fullWidth={true}
                />
              </Grid>

              {/* Business Hours Section */}
              <Grid size={{ xs: 12 }}>
                <Divider sx={{ my: 3 }} />
                <Typography variant="h6" sx={{ mb: 2 }}>
                  {t('location.create.sections.business')}
                </Typography>
              </Grid>

              {daysOfWeek.map(day => {
                const fieldStatus = `business_hours.${day}.status`;
                const fieldHours = `business_hours.${day}.hours`;
                const statusValue = get(values, fieldStatus, 'off');
                const isOff = statusValue === 'off';

                // Options cho SelectSingle
                const statusOptions = [
                  { value: 'on', label: t('location.common.status.on') },
                  { value: 'off', label: t('location.common.status.off') }
                ];

                return (
                  <Grid size={{ xs: 12, sm: 6 }} key={day}>
                    <Stack direction="row" spacing={2} alignItems="center">
                      <Box sx={{ width: '40%' }}>
                        <SelectSingle
                          label={t('location.common.status.label', { day: t(`location.common.days.${day.toLowerCase()}`) })}
                          name={fieldStatus}
                          value={statusValue}
                          onChange={(event) => {
                            handleChange(event);
                            // Reset hours when status changes to off
                            if (event.target.value === 'off') {
                              setFieldValue(fieldHours, '');
                            }
                          }}
                          onBlur={handleBlur}
                          options={statusOptions}
                          placeholder={t('location.placeholders.status')}
                          errorMessage={get(touched, fieldStatus) && get(errors, fieldStatus) ? get(errors, fieldStatus) : ''}
                          touch={Boolean(get(touched, fieldStatus))}
                          fullWidth={true}
                        />
                      </Box>

                      <SelectTime
                        label={t('location.common.time.start')}
                        name={`business_hours.${day}.from`}
                        value={tempStart[day] ? moment(tempStart[day]).format('hh:mm A') : ''}
                        onChange={(event) => {
                          const timeString = event.target.value;
                          const momentObj = moment(timeString, 'hh:mm A');
                          const end = tempEnd[day];
                          setTempStart(prev => ({ ...prev, [day]: momentObj }));

                          if (momentObj && end) {
                            if (moment(end).isSameOrBefore(momentObj)) {
                              setFieldValue(fieldHours, '');
                              return;
                            }
                            const fromFormatted = momentObj.format('hh:mm A');
                            const toFormatted = moment(end).format('hh:mm A');
                            const formatted = `${fromFormatted} - ${toFormatted}`;
                            setFieldValue(fieldHours, formatted);
                          }
                        }}
                        onBlur={handleBlur}
                        disabled={isOff}
                        placeholder={t('location.placeholders.time.start')}
                        stepMinutes={30}
                        errorMessage={get(touched, fieldHours) && get(errors, fieldHours) ? get(errors, fieldHours) : ''}
                        touch={Boolean(get(touched, fieldHours))}
                        fullWidth={true}
                      />

                      <SelectTime
                        label={t('location.common.time.end')}
                        name={`business_hours.${day}.to`}
                        value={tempEnd[day] ? moment(tempEnd[day]).format('hh:mm A') : ''}
                        onChange={(event) => {
                          const timeString = event.target.value;
                          const momentObj = moment(timeString, 'hh:mm A');
                          const start = tempStart[day];
                          setTempEnd(prev => ({ ...prev, [day]: momentObj }));

                          if (start && momentObj) {
                            if (momentObj.isSameOrBefore(moment(start))) {
                              setFieldValue(fieldHours, '');
                              return;
                            }
                            const fromFormatted = moment(start).format('hh:mm A');
                            const toFormatted = momentObj.format('hh:mm A');
                            const formatted = `${fromFormatted} - ${toFormatted}`;
                            setFieldValue(fieldHours, formatted);
                          }
                        }}
                        onBlur={handleBlur}
                        disabled={isOff}
                        placeholder={t('location.placeholders.time.end')}
                        stepMinutes={30}
                        errorMessage={get(touched, fieldHours) && get(errors, fieldHours) ? get(errors, fieldHours) : ''}
                        touch={Boolean(get(touched, fieldHours))}
                        fullWidth={true}
                      />
                    </Stack>
                  </Grid>
                );
              })}
            </Grid>
          </CardContent>
        </Card>

        {/* Buttons */}
        <Stack direction="row" spacing={2}>
          <ButtonCustom
            fullWidth
            variant="outline"
            size="lg"
            onClick={handleCancel}
            type="button"
          >
            {t('location.create.actions.cancel')}
          </ButtonCustom>

          <ButtonCustom
            fullWidth
            type="submit"
            variant="default"
            size="lg"
          >
            {t('location.create.actions.submit')}
          </ButtonCustom>
        </Stack>
      </Box>

      <Notification
        ref={notificationRef}
        open={false}
        onClose={() => { }}
        message=""
        severity="info"
      />
    </>
  );
};

export default CreateLocation;
