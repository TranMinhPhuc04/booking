import { useRef, useState, useEffect, useMemo } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useFormik } from 'formik';
import { useTitle } from '../../../hooks';
import {
  Box,
  TextField,
  MenuItem,
  Typography,
  Card,
  CardContent,
  Divider,
  Stack,
  Grid2 as Grid,
} from '@mui/material';
import { InputPhoneNumberCountry, InputWithLabelV2, SelectSingle, SelectTime, ButtonCustom, Notification } from '../../../components';
import { map, keys, get, isEmpty, isNil } from 'lodash'; // Importing isNil
import buildUpdateLocationSchema from '../../../validation/Locations/update-locations';
import { LocationServices } from '../../../services';
import { NOTIFICATION_UPDATE_LOCATION } from '../../../helpers/Notification';
import moment from 'moment';
import { usePermissions } from '../../../context/PermissionContext';
import { useTranslation } from 'react-i18next';

const DetailLocation = () => {
  const { t } = useTranslation('global');
  useTitle(t('location.detail.title'));

  const navigate = useNavigate();
  const { id } = useParams();
  const notificationRef = useRef(null);

  // Store location details
  const [locationDetail, setLocationDetail] = useState({});

  // State to toggle edit mode
  const [isEditMode, setIsEditMode] = useState(false);
  const updateLocationSchema = useMemo(() => buildUpdateLocationSchema(t), [t]);

  const { canManage } = usePermissions();
  const canEdit = canManage('locations', 'edit');

  // Fetch location detail once component is mounted
  useEffect(() => {
    fetchLocationDetail();
  }, []);

  /**
   * Fetch location detail by ID
   * Use `isNil` and `isEmpty` to handle null/undefined or empty objects
   */
  const fetchLocationDetail = async () => {
    try {
      const detailRes = await LocationServices.getDetailLocation(id);

      // If response is null/undefined or empty => set to {}
      if (isNil(detailRes) || isEmpty(detailRes)) {
        setLocationDetail({});
        return;
      }

      setLocationDetail(detailRes);
    } catch (error) {
      console.error('Error fetching location detail:', error);
      setLocationDetail({});
    }
  };

  /**
   * Submit updated location data
   */
  const handleSubmitUpdateLocation = async values => {
    try {
      // Format business hours
      const businessHoursPayload = {};
      Object.keys(values.business_hours).forEach(day => {
        const dayData = values.business_hours[day];
        const status = dayData.status;

        // Format time strings back to 12-hour format with AM/PM
        const fromStr = dayData.from?.format('hh:mm A') || '';
        const toStr = dayData.to?.format('hh:mm A') || '';

        businessHoursPayload[day] = {
          status,
          hours: status === 'on' ? `${fromStr} - ${toStr}` : '',
        };
      });

      const payload = {
        ...values,
        business_hours: businessHoursPayload,
      };

      const response = await LocationServices.updateLocations(id, payload);

      if (notificationRef.current) {
        if (response === NOTIFICATION_UPDATE_LOCATION.SUCCESS) {
          notificationRef.current.showNotification(response, 'success');
          setIsEditMode(false);
          setTimeout(() => navigate(-1), 500);
        } else {
          notificationRef.current.showNotification(response, 'error');
        }
      }
    } catch (error) {
      console.error('Error updating location:', error);
      if (notificationRef.current) {
        notificationRef.current.showNotification(t('location.notifications.unexpected'), 'error');
      }
    }
  };

  /**
   * Initialize Formik form
   * If in edit mode => convert locationDetail.services/therapists from array of objects to array of IDs
   */
  const formik = useFormik({
    initialValues: (() => {
      // If locationDetail is empty or null => return an empty object
      if (isNil(locationDetail) || isEmpty(locationDetail)) return {};

      // Clone detail
      const base = { ...locationDetail };

      // Convert services to array of IDs if in edit mode
      if (isEditMode && Array.isArray(base.services)) {
        base.services = base.services.map(svc => (svc.id ? svc.id : svc));
      }

      // Convert therapists to array of IDs if in edit mode
      if (isEditMode && Array.isArray(base.therapists)) {
        base.therapists = base.therapists.map(th => (th.id ? th.id : th));
      }

      const parseHourRange = (str = '') => {
        const [from, to] = str.split(' - ');
        return {
          from: from ? moment(from.trim(), 'hh:mm A') : null,
          to: to ? moment(to.trim(), 'hh:mm A') : null,
        };
      };

      if (base.business_hours) {
        const converted = {};
        for (const day of Object.keys(base.business_hours)) {
          const status = base.business_hours[day]?.status || 'off';
          const { from, to } = parseHourRange(base.business_hours[day]?.hours || '');
          converted[day] = { status, from, to };
        }
        base.business_hours = converted;
      }

      return base;
    })(),
    enableReinitialize: true, // Re-init form when locationDetail / isEditMode changes
    validationSchema: updateLocationSchema,
    onSubmit: (values, { setSubmitting }) => {
      handleSubmitUpdateLocation(values);
      setSubmitting(false);
    },
  });

  const { values, errors, touched, handleChange, handleBlur, handleSubmit, setFieldValue } = formik;

  useEffect(() => {
    formik.validateForm().then((validationErrors) => {
      formik.setErrors(validationErrors);
    });
  }, [updateLocationSchema]);

  /**
   * Helper function: get field error if touched & has error
   */
  const getFieldError = fieldPath =>
    get(errors, fieldPath) && get(touched, fieldPath) ? get(errors, fieldPath) : '';

  /**
   * Helper functions for time conversion
   */
  const convertMomentToTimeString = (momentObj) => {
    if (!momentObj) return '';
    return momentObj.format('hh:mm A');
  };

  const convertTimeStringToMoment = (timeString) => {
    if (!timeString) return null;
    return moment(timeString, 'hh:mm A');
  };

  /**
   * Toggle edit mode
   */
  const handleEditMode = () => setIsEditMode(prev => !prev);

  /**
   * Return to previous page
   */
  const handleBack = () => navigate(-1);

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
      <Box sx={{ p: 3 }}>
        {/* Header */}
        <Box display="flex" justifyContent="space-between" alignItems="center" mb={3}>
          <Typography variant="h4" fontWeight="bold">
            {t('location.detail.heading')}
          </Typography>
          <Stack direction="row" spacing={2}>
            <ButtonCustom variant="outline" onClick={handleBack}>
              {t('location.detail.actions.back')}
            </ButtonCustom>
            {canEdit && (
              <ButtonCustom variant="default" onClick={handleEditMode}>
                {isEditMode ? t('location.detail.actions.cancel') : t('location.detail.actions.edit')}
              </ButtonCustom>
            )}
          </Stack>
        </Box>

        <Box
          component="form"
          onSubmit={e => {
            e.preventDefault();
            handleSubmit(e);
          }}
        >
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
                    value={get(values, 'name', '')}
                    onChange={handleChange}
                    onBlur={handleBlur}
                    errorMessage={getFieldError('name')}
                    touch={Boolean(get(touched, 'name'))}
                    disabled={!isEditMode}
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
                    errorMessage={getFieldError('address.street')}
                    touch={Boolean(get(touched, 'address.street'))}
                    disabled={!isEditMode}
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
                    errorMessage={getFieldError('address.city')}
                    touch={Boolean(get(touched, 'address.city'))}
                    disabled={!isEditMode}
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
                    errorMessage={getFieldError('address.state')}
                    touch={Boolean(get(touched, 'address.state'))}
                    disabled={!isEditMode}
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
                    errorMessage={getFieldError('address.postal_code')}
                    touch={Boolean(get(touched, 'address.postal_code'))}
                    disabled={!isEditMode}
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
                    errorMessage={getFieldError('address.country')}
                    touch={Boolean(get(touched, 'address.country'))}
                    disabled={!isEditMode}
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
                    errorMessage={getFieldError('contact.phone_number')}
                    touch={Boolean(get(touched, 'contact.phone_number'))}
                    disabled={!isEditMode}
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
                    errorMessage={getFieldError('contact.email')}
                    touch={Boolean(get(touched, 'contact.email'))}
                    disabled={!isEditMode}
                    fullWidth={true}
                  />
                </Grid>

                {/* Business Hours Section */}
                <Grid size={{ xs: 12 }}>
                  <Divider sx={{ my: 3 }} />
                  <Typography variant="h6" sx={{ mb: 2 }}>
                    {t('location.detail.sections.business')}
                  </Typography>
                </Grid>

                {
                  map(daysOfWeek, day => {
                    // Skip if this day doesn't exist in business_hours
                    if (!get(values, `business_hours.${day}`)) {
                      return null;
                    }
                    const statusPath = `business_hours.${day}.status`;
                    const statusValue = get(values, statusPath, 'off');
                    const isOff = statusValue === 'off';
                    const dayKey = day.toLowerCase();
                    const dayLabel = t(`location.common.days.${dayKey}`) || day;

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
                              label={t('location.common.status.label', { day: dayLabel })}
                              name={statusPath}
                              value={statusValue}
                              onChange={handleChange}
                              onBlur={handleBlur}
                              disabled={!isEditMode}
                              options={statusOptions}
                              placeholder={t('location.placeholders.status')}
                              errorMessage={getFieldError(statusPath)}
                              touch={Boolean(get(touched, statusPath))}
                              fullWidth={true}
                            />
                          </Box>

                          <SelectTime
                            label={t('location.common.time.start')}
                            name={`business_hours.${day}.from`}
                            value={convertMomentToTimeString(values.business_hours[day]?.from)}
                            onChange={(event) => {
                              const timeString = event.target.value;
                              const momentObj = convertTimeStringToMoment(timeString);
                              setFieldValue(`business_hours.${day}.from`, momentObj);
                            }}
                            onBlur={() => {
                              // Trigger blur for validation
                              handleBlur({ target: { name: `business_hours.${day}.from` } });
                            }}
                            disabled={isOff || !isEditMode}
                            placeholder={t('location.placeholders.time.start')}
                            stepMinutes={30}
                            errorMessage={getFieldError(`business_hours.${day}.from`)}
                            touch={Boolean(get(touched, `business_hours.${day}.from`))}
                            fullWidth={true}
                          />

                          <SelectTime
                            label={t('location.common.time.end')}
                            name={`business_hours.${day}.to`}
                            value={convertMomentToTimeString(values.business_hours[day]?.to)}
                            onChange={(event) => {
                              const timeString = event.target.value;
                              const momentObj = convertTimeStringToMoment(timeString);
                              setFieldValue(`business_hours.${day}.to`, momentObj);
                            }}
                            onBlur={() => {
                              // Trigger blur for validation
                              handleBlur({ target: { name: `business_hours.${day}.to` } });
                            }}
                            disabled={isOff || !isEditMode}
                            placeholder={t('location.placeholders.time.end')}
                            stepMinutes={30}
                            errorMessage={getFieldError(`business_hours.${day}.to`)}
                            touch={Boolean(get(touched, `business_hours.${day}.to`))}
                            fullWidth={true}
                          />
                        </Stack >
                      </Grid >
                    );
                  })}
              </Grid >
            </CardContent >
          </Card >

          {/* Save button (only visible in edit mode) */}
          {
            isEditMode && (
              <ButtonCustom
                fullWidth
                type="submit"
                variant="default"
                size="lg"
              >
                {t('location.detail.actions.save')}
              </ButtonCustom >

            )
          }
        </Box >
      </Box >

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

export default DetailLocation;
