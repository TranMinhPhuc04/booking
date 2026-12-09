import { useState, useRef, useEffect, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { useTitle } from '../../../hooks';
import { useFormik } from 'formik';
import {
  Box,
  Typography,
  Checkbox,
  FormControlLabel,
  FormControl,
  RadioGroup,
  Radio,
  FormHelperText,
  Card,
  CardContent,
} from '@mui/material';
import Grid from '@mui/material/Grid2';
import {
  InputWithLabelV2,
  SelectSingle,
  SelectMultiple,
  ButtonCustom,
  InputNumberWithLabel,
  Notification,
} from '../../../components';
import { get, isEmpty, map } from 'lodash';
import buildValidationSchema from '../../../validation/Services/create-services';
import Services from '../../../services/Services.services';
import { commonSettings, USER_ID } from '../../../utils/settings';
import AccessTimeIcon from '@mui/icons-material/AccessTime';
import { CKEditor } from '@ckeditor/ckeditor5-react';
import ClassicEditor from '@ckeditor/ckeditor5-build-classic';
import { NOTIFICATION_CREATE_SERVICE } from '../../../helpers';
import { pathRoutes } from '../../../constants/breadcrumbPaths';
import { useNotification } from '../../../context/NotificationContext';
import Container from '../../../components/Container/Container';
import TextFieldNumber from '../../../components/Input/TextFieldNumber';
import { useTranslation } from 'react-i18next';

const CreateServices = () => {
  const { t } = useTranslation('global');
  useTitle(t('service.create.title'));
  //navigate
  const navigate = useNavigate();
  const { notification } = useNotification();
  // State lưu trữ ảnh upload
  const [listCategory, setListCategory] = useState([]);
  useEffect(() => {
    handleGetListCategory();
  }, []);
  const tags = ['Popular', 'New', 'Discount'];
  const serviceTypes = [
    { value: 'treatment', label: t('service.create.serviceType.treatment') },
    { value: 'touch-up', label: t('service.create.serviceType.touchUp') },
  ];
  const statusOptions = [
    { value: 'ACTIVE', label: t('service.create.fields.status.active') },
    { value: 'INACTIVE', label: t('service.create.fields.status.inactive') },
  ];
  const handleGetListCategory = async () => {
    try {
      const response = await Services.getAllServiceGroup();
      if (!isEmpty(response)) {
        setListCategory(response);
      }
    } catch (error) {
      console.error(error);
    }
  };

  const handleSubmitCreateServices = async values => {
    try {
      const response = await Services.createServices({
        ...values,
        created_by_admin_id: commonSettings.getStorage(USER_ID),
      });
      if (response === NOTIFICATION_CREATE_SERVICE.SUCCESS) {
        notification({ message: t('service.notifications.createdSuccess'), severity: 'success' });
        setTimeout(() => navigate(pathRoutes.staticRoutes.services.path), 500);
        return;
      }
      notification({ message: t('service.notifications.createdFailed'), severity: 'error' });
    } catch (error) {
      console.error('Error creating service:', error);
      notification({ message: t('service.notifications.unexpected'), severity: 'error' });
    }
  };

  const validationSchema = useMemo(() => buildValidationSchema(t), [t]);

  const formikBag = useFormik({
    initialValues: {
      name: '',
      description: '',
      service_group_id: '',
      service_type: 'treatment',
      visibility: 'public',
      status: 'ACTIVE',
      beforeTouchUpDate: 0,
      duration: undefined,
      deposit: 0,
      price: 0,
      is_complementary: true,
      tag: [],
      activeTouchUp: false,
    },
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

      await handleSubmitCreateServices(processedValues);
      setSubmitting(false);
    },
  });

  // Re-validate khi validationSchema thay đổi (khi đổi ngôn ngữ)
  useEffect(() => {
    // Re-validate form với validationSchema mới khi đổi ngôn ngữ
    const currentValues = formikBag.values;
    if (currentValues && Object.keys(currentValues).length > 0) {
      validationSchema
        .validate(currentValues, { abortEarly: false })
        .then(() => {
          // Clear errors nếu validation pass
          formikBag.setErrors({});
        })
        .catch(err => {
          // Set errors mới với messages đã được dịch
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
    errors,
    touched,
    handleChange,
    handleBlur,
    handleSubmit,
    setFieldValue,
    setFieldTouched,
  } = formikBag;
  return (
    <Box component="form" onSubmit={handleSubmit} sx={{ p: 3 }}>
      <Typography variant="h4" sx={{ marginBottom: 3, fontWeight: 'bold' }}>
        {t('service.create.heading')}
      </Typography>

      <Box sx={{ display: 'flex', flexDirection: 'column', gap: 3 }}>
        {/* Basic Information Card */}
        <Card>
          <CardContent>
            <Typography variant="h6" sx={{ mb: 2, fontWeight: 600 }}>
              {t('service.create.sections.basic')}
            </Typography>
            <Grid container spacing={3}>
              {/* Service Name */}
              <Grid size={{ xs: 12, sm: 6 }}>
                <InputWithLabelV2
                  label={t('service.create.fields.name.label')}
                  name="name"
                  placeholder={t('service.create.fields.name.placeholder')}
                  value={values.name}
                  onChange={handleChange}
                  onBlur={handleBlur}
                  errorMessage={errors.name || ''}
                  touch={Boolean(touched.name)}
                  fullWidth={true}
                />
              </Grid>

              {/* Service Group */}
              <Grid size={{ xs: 12, sm: 6 }}>
                <SelectSingle
                  label={t('service.create.fields.group.label')}
                  name="service_group_id"
                  placeholder={t('service.create.fields.group.placeholder')}
                  value={values.service_group_id}
                  onChange={handleChange}
                  onBlur={handleBlur}
                  options={listCategory.map(category => ({
                    value: get(category, 'id'),
                    label: get(category, 'name'),
                  }))}
                  errorMessage={errors.service_group_id || ''}
                  touch={Boolean(touched.service_group_id)}
                  fullWidth={true}
                />
              </Grid>

              {/* Service Type */}
              <Grid size={{ xs: 12, sm: 6 }}>
                <SelectSingle
                  label={t('service.create.fields.type.label')}
                  name="service_type"
                  placeholder={t('service.create.fields.type.placeholder')}
                  value={values.service_type}
                  onChange={handleChange}
                  onBlur={handleBlur}
                  options={serviceTypes}
                  errorMessage={errors.service_type || ''}
                  touch={Boolean(touched.service_type)}
                  fullWidth={true}
                />
              </Grid>

              {/* Complementary Service */}
              <Grid size={{ xs: 12, sm: 6 }}>
                <Typography sx={{ mb: 2, fontWeight: 500, fontSize: '14px', color: '#414651' }}>
                  {t('service.create.fields.complementary.label')}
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
                          '&.Mui-checked': {
                            color: '#F36F40',
                          },
                        }}
                      />
                    }
                    label={t('service.create.fields.complementary.enable')}
                    sx={{
                      '& .MuiFormControlLabel-label': {
                        fontFamily: 'Inter',
                        fontSize: '14px',
                        fontWeight: 400,
                        color: '#181D27',
                        lineHeight: '20px',
                      },
                    }}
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
              {t('service.create.sections.description')}
            </Typography>
            <CKEditor
              editor={ClassicEditor}
              data={values.description}
              onChange={(_, editor) => {
                const data = editor.getData();
                setFieldValue('description', data);
              }}
            />
            {errors.description && (
              <FormHelperText error sx={{ mt: 1 }}>
                {errors.description}
              </FormHelperText>
            )}
          </CardContent>
        </Card>

        {/* Pricing & Duration Card */}
        <Card>
          <CardContent>
            <Typography variant="h6" sx={{ mb: 2, fontWeight: 600 }}>
              {t('service.create.sections.pricing')}
            </Typography>
            <Grid container spacing={3}>
              {/* Price */}
              <Grid size={{ xs: 12, sm: 4 }}>
                <InputNumberWithLabel
                  label={t('service.create.fields.price.label')}
                  placeholder={t('service.create.fields.price.placeholder')}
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
                  errorMessage={errors.price || ''}
                  touch={Boolean(touched.price)}
                  allowNegative={false}
                  allowDecimal={true}
                  fullWidth={true}
                />
              </Grid>

              {/* Deposit */}
              <Grid size={{ xs: 12, sm: 4 }}>
                <InputNumberWithLabel
                  label={t('service.create.fields.deposit.label')}
                  placeholder={t('service.create.fields.deposit.placeholder')}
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
                  errorMessage={errors.deposit || ''}
                  touch={Boolean(touched.deposit)}
                  allowNegative={false}
                  allowDecimal={true}
                  fullWidth={true}
                />
              </Grid>

              {/* Duration */}
              <Grid size={{ xs: 12, sm: 4 }}>
                <InputNumberWithLabel
                  label={t('service.create.fields.duration.label')}
                  placeholder={t('service.create.fields.duration.placeholder')}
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
                  errorMessage={errors.duration || ''}
                  touch={Boolean(touched.duration)}
                  allowNegative={false}
                  allowDecimal={false}
                  min={1}
                  fullWidth={true}
                />
                <Typography
                  variant="caption"
                  sx={{ color: '#717680', fontSize: '12px', mt: 1, display: 'block' }}
                >
                  {t('service.create.fields.duration.hint')}
                </Typography>
              </Grid>
            </Grid>
          </CardContent>
        </Card>

        {/* Service Settings Card */}
        <Card>
          <CardContent>
            <Typography variant="h6" sx={{ mb: 2, fontWeight: 600 }}>
              {t('service.create.sections.settings')}
            </Typography>
            <Grid container spacing={3}>
              {/* Visibility */}
              <Grid size={{ xs: 12, sm: 4 }}>
                <Typography sx={{ mb: 2, fontWeight: 500, fontSize: '14px', color: '#414651', height: '20px', display: 'flex', alignItems: 'center' }}>
                  {t('service.create.fields.visibility.label')}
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
                      label={t('service.create.fields.visibility.public')}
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
                      label={t('service.create.fields.visibility.private')}
                    />
                  </RadioGroup>
                </FormControl>
                {errors.visibility && (
                  <Typography color="error" variant="caption">
                    {errors.visibility}
                  </Typography>
                )}
              </Grid>

              {/* Touch-up Settings */}
              <Grid size={{ xs: 12, sm: 4 }}>
                <Typography sx={{ mb: 2, fontWeight: 500, fontSize: '14px', color: '#414651', height: '20px', display: 'flex', alignItems: 'center' }}>
                  {t('service.create.fields.touchUp.label')}
                </Typography>
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, minHeight: '40px' }}>
                  <FormControlLabel
                    sx={{ flex: 1 }}
                    control={
                      <Checkbox
                        checked={values.activeTouchUp}
                        onChange={e => {
                          setFieldValue('activeTouchUp', e.target.checked);
                          if (!e.target.checked) {
                            setFieldValue('beforeTouchUpDate', 0);
                          }
                          setFieldTouched('beforeTouchUpDate', true);
                        }}
                      />
                    }
                    label={t('service.create.fields.touchUp.afterDays')}
                  />
                  <Box sx={{ width: '100px' }}>
                    <TextFieldNumber
                      name="beforeTouchUpDate"
                      size="small"
                      disabled={!values.activeTouchUp}
                      value={values.activeTouchUp ? values.beforeTouchUpDate : 0}
                      onChange={handleChange}
                      onBlur={handleBlur}
                      error={touched.beforeTouchUpDate && Boolean(errors.beforeTouchUpDate)}
                    />
                  </Box>
                </Box>
                {touched.beforeTouchUpDate && errors.beforeTouchUpDate && (
                  <Typography color="error" variant="caption" sx={{ mt: 1, display: 'block' }}>
                    {errors.beforeTouchUpDate}
                  </Typography>
                )}
              </Grid>

              {/* Status */}
              <Grid size={{ xs: 12, sm: 4 }}>
                <Typography sx={{ mb: 2, fontWeight: 500, fontSize: '14px', color: '#414651', height: '20px', display: 'flex', alignItems: 'center' }}>
                  {t('service.create.fields.status.label')}
                </Typography>
                <Box sx={{ minHeight: '40px', display: 'flex', alignItems: 'center' }}>
                  <SelectSingle
                    label=""
                    name="status"
                    placeholder={t('service.create.fields.status.placeholder')}
                    value={values.status}
                    onChange={handleChange}
                    onBlur={handleBlur}
                    options={statusOptions}
                    errorMessage={errors.status || ''}
                    touch={Boolean(touched.status)}
                    fullWidth
                  />
                </Box>
              </Grid>

              {/* Tags */}
              <Grid size={{ xs: 12 }}>
                <SelectMultiple
                  label={t('service.create.fields.tags.label')}
                  name="tag"
                  placeholder={t('service.create.fields.tags.placeholder')}
                  value={values.tag || []}
                  onChange={handleChange}
                  onBlur={handleBlur}
                  options={tags.map(tag => ({
                    value: tag,
                    label:
                      tag === 'Popular'
                        ? t('service.filters.tag.popular')
                        : tag === 'New'
                          ? t('service.filters.tag.new')
                          : t('service.filters.tag.discount'),
                  }))}
                  errorMessage={errors.tag || ''}
                  touch={Boolean(touched.tag)}
                  maxDisplayChips={3}
                  chipSize="small"
                  allowRemoveChips={true}
                  fullWidth={true}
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
            {t('service.create.actions.cancel')}
          </ButtonCustom>
          <ButtonCustom fullWidth variant="default" size="lg" type="submit">
            {t('service.create.actions.create')}
          </ButtonCustom>
        </Box>
      </Box>
    </Box>
  );
};

export default CreateServices;
