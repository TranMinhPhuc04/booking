import { useEffect, useState, useMemo } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { useFormik } from 'formik';
import { useTitle } from '../../../hooks';
import {
  Box,
  Button,
  Typography,
  FormControl,
  RadioGroup,
  Radio,
  FormControlLabel,
  FormHelperText,
  Checkbox,
  Card,
  CardContent,
} from '@mui/material';
import Grid from '@mui/material/Grid2';
import { get, map, isEmpty } from 'lodash';
import { Services, CategoryServices } from '../../../services';
import { initialValueCreateService } from '../../../constants/initialValue';
import { commonSettings, USER_ID } from '../../../utils/settings';
import { NOTIFICATION_UPDATE_SERVICE } from '../../../helpers';
import { CKEditor } from '@ckeditor/ckeditor5-react';
import ClassicEditor from '@ckeditor/ckeditor5-build-classic';
import { useNotification } from '../../../context/NotificationContext';
import AccessTimeIcon from '@mui/icons-material/AccessTime';
import { pathRoutes } from '../../../constants/breadcrumbPaths';
import {
  InputWithLabelV2,
  SelectSingle,
  SelectMultiple,
  ButtonCustom,
  InputNumberWithLabel,
} from '../../../components';
import buildValidationSchema from '../../../validation/Services/create-services';
import { useTranslation } from 'react-i18next';

const tags = ['Popular', 'New', 'Discount'];

export default function UpdateServices() {
  const { t } = useTranslation('global');
  useTitle(t('service.update.title'));
  const navigate = useNavigate();
  const location = useLocation();
  const serviceLocationState = get(location, 'state');
  const { notification } = useNotification();

  const [listCategory, setListCategory] = useState([]);

  const statusOptions = [
    { value: 'ACTIVE', label: t('service.update.fields.status.active') },
    { value: 'INACTIVE', label: t('service.update.fields.status.inactive') },
  ];

  const serviceTypes = [
    { value: 'treatment', label: t('service.update.serviceType.treatment') },
    { value: 'touch-up', label: t('service.update.serviceType.touchUp') },
  ];

  const validationSchema = useMemo(() => buildValidationSchema(t), [t]);

  const handleUpdateService = async values => {
    try {
      const updatedValues = {
        ...values,
        created_by_admin_id: commonSettings.getStorage(USER_ID),
      };

      const response = await Services.updateServices(
        get(serviceLocationState, 'id'),
        updatedValues
      );

      if (response === NOTIFICATION_UPDATE_SERVICE.SUCCESS) {
        notification({ message: 'Service updated successfully!', severity: 'success' });
        setTimeout(() => navigate(-1), 500);
        return;
      }
      notification({ message: response || 'An unexpected error occurred!', severity: 'error' });
    } catch (error) {
      console.error('Error updating service:', error);
      notification({ message: 'An unexpected error occurred!', severity: 'error' });
    }
  };

  const formikBag = useFormik({
    initialValues: initialValueCreateService,
    validationSchema,
    validateOnChange: true,
    validateOnBlur: true,
    validateOnSubmit: true,
    onSubmit: async (values, { setSubmitting, setTouched }) => {
      // Set tất cả fields đã touched để hiển thị lỗi
      setTouched({
        name: true,
        service_group_id: true,
        service_type: true,
        duration: true,
        deposit: true,
        price: true,
        visibility: true,
        status: true,
        tag: true,
        beforeTouchUpDate: true,
      });

      // Validate lại form
      const validationErrors = await formikBag.validateForm();
      if (Object.keys(validationErrors).length > 0) {
        console.log('Form has errors:', validationErrors);
        setSubmitting(false);
        return;
      }

      // Đảm bảo price và deposit không null hoặc empty, duration phải là string
      const processedValues = {
        ...values,
        price: values.price ?? 0,
        deposit: values.deposit ?? 0,
        duration: values.duration ? String(values.duration) : '',
      };

      await handleUpdateService(processedValues);
      setSubmitting(false);
    },
  });

  // Re-validate khi validationSchema thay đổi (khi đổi ngôn ngữ)
  useEffect(() => {
    const currentValues = formikBag.values;
    if (currentValues && Object.keys(currentValues).length > 0) {
      validationSchema
        .validate(currentValues, { abortEarly: false })
        .then(() => {
          formikBag.setErrors({});
        })
        .catch(err => {
          const newErrors = {};
          if (err.inner) {
            err.inner.forEach(error => {
              if (error.path) {
                newErrors[error.path] = error.message;
              }
            });
          }
          formikBag.setErrors(newErrors);
        });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [validationSchema]);

  const {
    values,
    handleChange,
    handleBlur,
    handleSubmit,
    setFieldValue,
    setValues,
    touched,
    errors,
    setFieldTouched,
  } = formikBag;

  useEffect(() => {
    getAllCategory();
  }, []);

  const getAllCategory = async () => {
    try {
      const response = await CategoryServices.getListCategory();
      if (isEmpty(response)) {
        setListCategory(response);
        return;
      }
      setListCategory(response);
    } catch (error) {
      console.log(error);
    }
  };

  useEffect(() => {
    if (serviceLocationState) {
      const durationValue = get(serviceLocationState, 'duration');
      setValues({
        id: get(serviceLocationState, 'id', ''),
        name: get(serviceLocationState, 'name', ''),
        description: get(serviceLocationState, 'description', ''),
        duration:
          durationValue === '' || durationValue === null || durationValue === undefined
            ? undefined
            : Number(durationValue),
        price: get(serviceLocationState, 'price', 0),
        tag: get(serviceLocationState, 'tag', []),
        image_of_service: '',
        status: get(serviceLocationState, 'status', 'ACTIVE'),
        service_group_id: get(serviceLocationState, 'service_group.id', get(serviceLocationState, 'service_group_id', '')),
        service_type: get(serviceLocationState, 'service_type', 'treatment'),
        visibility: get(serviceLocationState, 'visibility', 'public'),
        beforeTouchUpDate: get(serviceLocationState, 'beforeTouchUpDate', 0),
        deposit: get(serviceLocationState, 'deposit', 0),
        activeTouchUp: get(serviceLocationState, 'beforeTouchUpDate', 0) > 0,
        is_complementary: get(serviceLocationState, 'is_complementary', false),
      });
    }
  }, [serviceLocationState, setValues]);

  const categoryOptions = map(listCategory, category => ({
    value: get(category, 'id', ''),
    label: get(category, 'name', ''),
  }));

  return (
    <Box component="form" onSubmit={handleSubmit} sx={{ p: 3 }}>
      <Typography variant="h4" sx={{ marginBottom: 3, fontWeight: 'bold' }}>
        {t('service.update.heading')}
      </Typography>

      <Box sx={{ display: 'flex', flexDirection: 'column', gap: 3 }}>
        {/* Basic Information Card */}
        <Card>
          <CardContent>
            <Typography variant="h6" sx={{ mb: 2, fontWeight: 600 }}>
              {t('service.update.sections.basic')}
            </Typography>
            <Grid container spacing={3}>
              {/* Service Name */}
              <Grid size={{ xs: 12, sm: 6 }}>
                <InputWithLabelV2
                  label={t('service.update.fields.name.label')}
                  name="name"
                  placeholder={t('service.update.fields.name.placeholder')}
                  value={values.name}
                  onChange={handleChange}
                  onBlur={handleBlur}
                  errorMessage={touched.name && errors.name ? String(errors.name) : ''}
                  touch={Boolean(touched.name)}
                  fullWidth
                />
              </Grid>

              {/* Service Group */}
              <Grid size={{ xs: 12, sm: 6 }}>
                <SelectSingle
                  label={t('service.update.fields.group.label')}
                  name="service_group_id"
                  placeholder={t('service.update.fields.group.placeholder')}
                  value={values.service_group_id}
                  onChange={handleChange}
                  onBlur={handleBlur}
                  options={categoryOptions}
                  errorMessage={
                    touched.service_group_id && errors.service_group_id
                      ? String(errors.service_group_id)
                      : ''
                  }
                  touch={Boolean(touched.service_group_id)}
                  fullWidth
                />
              </Grid>

              {/* Service Type */}
              <Grid size={{ xs: 12, sm: 6 }}>
                <SelectSingle
                  label={t('service.update.fields.type.label')}
                  name="service_type"
                  placeholder={t('service.update.fields.type.placeholder')}
                  value={values.service_type}
                  onChange={handleChange}
                  onBlur={handleBlur}
                  options={serviceTypes}
                  errorMessage={
                    touched.service_type && errors.service_type ? String(errors.service_type) : ''
                  }
                  touch={Boolean(touched.service_type)}
                  fullWidth
                />
              </Grid>

              {/* Complementary Service */}
              <Grid size={{ xs: 12, sm: 6 }}>
                <Typography sx={{ mb: 2, fontWeight: 500, fontSize: '14px', color: '#414651' }}>
                  {t('service.update.fields.complementary.label')}
                </Typography>
                <Box sx={{ display: 'flex', alignItems: 'center' }}>
                  <FormControlLabel
                    control={
                      <Checkbox
                        checked={values.is_complementary}
                        onChange={e => {
                          setFieldValue('is_complementary', e.target.checked);
                        }}
                        sx={{
                          color: '#D5D7DA',
                          '&.Mui-checked': { color: '#F36F40' },
                        }}
                      />
                    }
                    label={t('service.update.fields.complementary.enable')}
                  />
                </Box>
              </Grid>
            </Grid>
          </CardContent>
        </Card>

        {/* Description Card */}
        <Card>
          <CardContent>
            <Typography variant="h6" sx={{ mb: 2, fontWeight: 600 }}>
              {t('service.update.sections.description')}
            </Typography>
            <CKEditor
              editor={ClassicEditor}
              data={values.description || ''}
              onChange={(_, editor) => {
                const data = editor.getData();
                setFieldValue('description', data);
              }}
            />
            {errors.description && (
              <FormHelperText error sx={{ mt: 1 }}>
                {String(errors.description)}
              </FormHelperText>
            )}
          </CardContent>
        </Card>

        {/* Pricing & Duration Card */}
        <Card>
          <CardContent>
            <Typography variant="h6" sx={{ mb: 2, fontWeight: 600 }}>
              {t('service.update.sections.pricing')}
            </Typography>
            <Grid container spacing={3}>
              {/* Price */}
              <Grid size={{ xs: 12, sm: 4 }}>
                <InputNumberWithLabel
                  label={t('service.update.fields.price.label')}
                  placeholder={t('service.update.fields.price.placeholder')}
                  prefixIcon={<Typography>$</Typography>}
                  name="price"
                  value={values.price}
                  onChange={e => {
                    const value = e.target.value;
                    // Giữ nguyên string để có thể nhập dấu chấm
                    if (value === '') {
                      setFieldValue('price', 0);
                    } else if (value === '.') {
                      setFieldValue('price', '0.');
                    } else {
                      // Chỉ convert nếu không kết thúc bằng dấu chấm
                      const numValue = Number(value);
                      if (!isNaN(numValue) && !value.endsWith('.')) {
                        setFieldValue('price', numValue);
                      } else {
                        // Giữ nguyên string nếu đang nhập dấu chấm
                        setFieldValue('price', value);
                      }
                    }
                  }}
                  onBlur={e => {
                    const value = e.target.value;
                    if (value === '' || value === '.') {
                      setFieldValue('price', 0);
                    } else {
                      // Convert sang number khi blur
                      const numValue = Number(value);
                      setFieldValue('price', isNaN(numValue) ? 0 : numValue);
                    }
                  }}
                  errorMessage={touched.price && errors.price ? String(errors.price) : ''}
                  touch={Boolean(touched.price)}
                  allowNegative={false}
                  allowDecimal
                  fullWidth
                />
              </Grid>

              {/* Deposit */}
              <Grid size={{ xs: 12, sm: 4 }}>
                <InputNumberWithLabel
                  label={t('service.update.fields.deposit.label')}
                  placeholder={t('service.update.fields.deposit.placeholder')}
                  prefixIcon={<Typography>$</Typography>}
                  name="deposit"
                  value={values.deposit}
                  onChange={e => {
                    const value = e.target.value;
                    // Giữ nguyên string để có thể nhập dấu chấm
                    if (value === '') {
                      setFieldValue('deposit', 0);
                    } else if (value === '.') {
                      setFieldValue('deposit', '0.');
                    } else {
                      // Chỉ convert nếu không kết thúc bằng dấu chấm
                      const numValue = Number(value);
                      if (!isNaN(numValue) && !value.endsWith('.')) {
                        setFieldValue('deposit', numValue);
                      } else {
                        // Giữ nguyên string nếu đang nhập dấu chấm
                        setFieldValue('deposit', value);
                      }
                    }
                  }}
                  onBlur={e => {
                    const value = e.target.value;
                    if (value === '' || value === '.') {
                      setFieldValue('deposit', 0);
                    } else {
                      // Convert sang number khi blur
                      const numValue = Number(value);
                      setFieldValue('deposit', isNaN(numValue) ? 0 : numValue);
                    }
                  }}
                  errorMessage={touched.deposit && errors.deposit ? String(errors.deposit) : ''}
                  touch={Boolean(touched.deposit)}
                  allowNegative={false}
                  allowDecimal
                  fullWidth
                />
              </Grid>

              {/* Duration */}
              <Grid size={{ xs: 12, sm: 4 }}>
                <InputNumberWithLabel
                  label={t('service.update.fields.duration.label')}
                  placeholder={t('service.update.fields.duration.placeholder')}
                  prefixIcon={<AccessTimeIcon />}
                  name="duration"
                  value={values.duration ?? ''}
                  onChange={e => {
                    const value = e.target.value;
                    setFieldValue('duration', value === '' ? undefined : Number(value));
                  }}
                  onBlur={e => {
                    const value = e.target.value;
                    if (value === '') {
                      setFieldValue('duration', undefined);
                    }
                    handleBlur(e);
                  }}
                  errorMessage={touched.duration && errors.duration ? String(errors.duration) : ''}
                  touch={Boolean(touched.duration)}
                  allowNegative={false}
                  allowDecimal={false}
                  min={1}
                  fullWidth
                />
                <Typography
                  variant="caption"
                  sx={{ color: '#717680', fontSize: '12px', mt: 1, display: 'block' }}
                >
                  {t('service.update.fields.duration.hint')}
                </Typography>
              </Grid>
            </Grid>
          </CardContent>
        </Card>

        {/* Service Settings Card */}
        <Card>
          <CardContent>
            <Typography variant="h6" sx={{ mb: 2, fontWeight: 600 }}>
              {t('service.update.sections.settings')}
            </Typography>
            <Grid container spacing={3}>
              {/* Visibility */}
              <Grid size={{ xs: 12, sm: 4 }}>
                <Typography sx={{ mb: 2, fontWeight: 500, fontSize: '14px', color: '#414651', height: '20px', display: 'flex', alignItems: 'center' }}>
                  {t('service.update.fields.visibility.label')}
                </Typography>
                <FormControl fullWidth>
                  <RadioGroup
                    row
                    aria-labelledby="visibility-label"
                    name="visibility"
                    value={values.visibility}
                    onChange={handleChange}
                    onBlur={handleBlur}
                    sx={{ minHeight: '40px', display: 'flex', alignItems: 'center' }}
                  >
                    <FormControlLabel
                      sx={{ flex: 1 }}
                      value="public"
                      control={
                        <Radio
                          sx={{
                            '&.Mui-checked': {
                              color: '#f57d54',
                            },
                          }}
                        />
                      }
                      label={t('service.update.fields.visibility.public')}
                    />
                    <FormControlLabel
                      sx={{ flex: 1 }}
                      value="private"
                      control={
                        <Radio
                          sx={{
                            '&.Mui-checked': {
                              color: '#f57d54',
                            },
                          }}
                        />
                      }
                      label={t('service.update.fields.visibility.private')}
                    />
                  </RadioGroup>
                </FormControl>
                {errors.visibility && (
                  <Typography color="error" variant="caption">
                    {String(errors.visibility)}
                  </Typography>
                )}
              </Grid>

              {/* Touch-up Settings */}
              <Grid size={{ xs: 12, sm: 4 }}>
                <Typography sx={{ mb: 2, fontWeight: 500, fontSize: '14px', color: '#414651', height: '20px', display: 'flex', alignItems: 'center' }}>
                  {t('service.update.fields.touchUp.label')}
                </Typography>
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, minHeight: '40px' }}>
                  <FormControlLabel
                    sx={{ flex: 1 }}
                    control={
                      <Checkbox
                        checked={values.activeTouchUp || Number(values.beforeTouchUpDate ?? 0) > 0}
                        onChange={e => {
                          setFieldValue('activeTouchUp', e.target.checked);
                          if (!e.target.checked) setFieldValue('beforeTouchUpDate', 0);
                          setFieldTouched('beforeTouchUpDate', true);
                        }}
                      />
                    }
                    label={t('service.update.fields.touchUp.afterDays')}
                  />
                  <Box sx={{ width: '100px' }}>
                    <InputNumberWithLabel
                      name="beforeTouchUpDate"
                      value={values.activeTouchUp ? values.beforeTouchUpDate : 0}
                      onChange={handleChange}
                      onBlur={handleBlur}
                      allowDecimal={false}
                      allowNegative={false}
                      disabled={!values.activeTouchUp}
                      fullWidth
                    />
                  </Box>
                </Box>
                {touched.beforeTouchUpDate && errors.beforeTouchUpDate && (
                  <Typography color="error" variant="caption" sx={{ mt: 1, display: 'block' }}>
                    {String(errors.beforeTouchUpDate)}
                  </Typography>
                )}
              </Grid>

              {/* Status */}
              <Grid size={{ xs: 12, sm: 4 }}>
                <Typography sx={{ mb: 2, fontWeight: 500, fontSize: '14px', color: '#414651', height: '20px', display: 'flex', alignItems: 'center' }}>
                  {t('service.update.fields.status.label')}
                </Typography>
                <Box sx={{ minHeight: '40px', display: 'flex', alignItems: 'center' }}>
                  <SelectSingle
                    label=""
                    name="status"
                    placeholder={t('service.update.fields.status.placeholder')}
                    value={values.status || 'ACTIVE'}
                    onChange={handleChange}
                    onBlur={handleBlur}
                    options={statusOptions}
                    errorMessage={touched.status && errors.status ? String(errors.status) : ''}
                    touch={Boolean(touched.status)}
                    fullWidth
                  />
                </Box>
              </Grid>

              {/* Tags */}
              <Grid size={{ xs: 12 }}>
                <SelectMultiple
                  label={t('service.update.fields.tags.label')}
                  name="tag"
                  placeholder={t('service.update.fields.tags.placeholder')}
                  value={values.tag || []}
                  onChange={handleChange}
                  onBlur={handleBlur}
                  options={tags.map(tag => ({ value: tag, label: tag }))}
                  errorMessage={touched.tag && errors.tag ? String(errors.tag) : ''}
                  touch={Boolean(touched.tag)}
                  maxDisplayChips={3}
                  chipSize="small"
                  allowRemoveChips
                  fullWidth
                />
              </Grid>
            </Grid>
          </CardContent>
        </Card>

        {/* Action Buttons */}
        <Box sx={{ display: 'flex', gap: 2, mt: 2 }}>
          <ButtonCustom
            fullWidth
            variant="outline"
            size="lg"
            onClick={() => navigate(pathRoutes.staticRoutes.services.path)}
          >
            {t('service.update.actions.cancel')}
          </ButtonCustom>
          <ButtonCustom fullWidth variant="default" size="lg" type="submit">
            {t('service.update.actions.update')}
          </ButtonCustom>
        </Box>
      </Box>
    </Box>
  );
}
