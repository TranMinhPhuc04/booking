import React from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import tenantServices from '../../../services/Tenant.services';
import { useState, useEffect, useRef, useMemo } from 'react';
import { Card, CardContent, Typography, Grid, Box, Avatar, Divider } from '@mui/material';
import {
  InputWithLabelV2,
  InputPhoneNumberCountry,
  ButtonCustom,
  SelectSingle,
} from '../../../components';
import { Edit as EditIcon, CameraAlt as CameraIcon } from '@mui/icons-material';
import { CKEditor } from '@ckeditor/ckeditor5-react';
import ClassicEditor from '@ckeditor/ckeditor5-build-classic';
import { Formik, Form, Field } from 'formik';
import { getValidationSchema } from '../../../validation/Brand/detail-brand';
import { useNotification } from '../../../context/NotificationContext';
import { useTenant } from './../../../context/TenantContext';
import { useTranslation } from 'react-i18next';
import { useTitle } from '../../../hooks';

const DetailBrand = () => {
  const { t } = useTranslation('global');
  useTitle(t('brand.detail.title'));
  const { id } = useParams();
  const navigate = useNavigate();
  const { notification } = useNotification();
  const { getTenants, tenantId } = useTenant();
  const [detailBrand, setDetailBrand] = useState({});
  const [isEditing, setIsEditing] = useState(false);
  const [loading, setLoading] = useState(false);
  const [uploadedImages, setUploadedImages] = useState([]);
  const [uploadLoading, setUploadLoading] = useState(false);
  const formikRef = useRef(null);
  const brandValidationSchema = useMemo(() => getValidationSchema(t), [t]);

  // Khi đổi tenant, điều hướng về danh sách brands
  const prevTenantIdRef = useRef(tenantId);
  useEffect(() => {
    if (prevTenantIdRef.current !== tenantId && tenantId !== undefined) {
      prevTenantIdRef.current = tenantId;
      navigate('/tools/brands');
    }
  }, [tenantId, navigate]);

  useEffect(() => {
    getDetailBrand();
  }, [id]);

  const getDetailBrand = async () => {
    try {
      setLoading(true);
      const response = await tenantServices.getDetailTenant(id);
      setDetailBrand(response.data);
    } catch (error) {
      notification({
        message: t('brand.detail.notifications.fetchFailed'),
        severity: 'error',
        duration: 3000,
      });
    } finally {
      setLoading(false);
    }
  };

  const handleEdit = () => {
    setIsEditing(true);
  };

  const handleCancel = () => {
    setIsEditing(false);
    setUploadedImages([]);
    if (formikRef.current) {
      formikRef.current.resetForm();
    }
  };

  const handleSave = async (values, { setSubmitting }) => {
    try {
      setLoading(true);

      let finalEditData = { ...values };

      // Upload hình ảnh trước nếu có
      if (uploadedImages.length > 0) {
        setUploadLoading(true);
        try {
          const formData = new FormData();
          uploadedImages.forEach((imageData, index) => {
            formData.append('image', imageData.file);
          });

          const uploadResponse = await tenantServices.uploadImageForTenant(formData);

          if (
            uploadResponse.data &&
            uploadResponse.data.urls &&
            uploadResponse.data.urls.length > 0
          ) {
            // Lấy URL đầu tiên từ response và cập nhật vào finalEditData
            const newLogoUrl = uploadResponse.data.urls[0];
            finalEditData.logo = newLogoUrl;
          }
        } catch (uploadError) {
          notification({
            message: t('brand.detail.notifications.uploadFailed'),
            severity: 'error',
            duration: 3000,
          });
          return;
        } finally {
          setUploadLoading(false);
        }
      }

      // Gọi API update brand với finalEditData đã được cập nhật logo
      const response = await tenantServices.updateTenant(id, finalEditData);

      // Cập nhật data từ response
      if (response.data && response.data.data) {
        setDetailBrand(response.data.data);
      } else {
        setDetailBrand(finalEditData);
      }

      setIsEditing(false);
      setUploadedImages([]);

      // Refresh danh sách brands trong context
      await getTenants();

      // Hiển thị thông báo thành công
      notification({
        message: t('brand.detail.notifications.updateSuccess'),
        severity: 'success',
        duration: 2000,
      });
    } catch (error) {
      // Hiển thị thông báo lỗi
      notification({
        message: t('brand.detail.notifications.updateFailed'),
        severity: 'error',
        duration: 3000,
      });
    } finally {
      setLoading(false);
      setSubmitting(false);
    }
  };

  const handleImageUpload = event => {
    const file = event.target.files[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setUploadedImages([{ file, url: reader.result }]);
      };
      reader.readAsDataURL(file);
    }
  };

  const currencyOptions = [
    { value: 'VND', label: 'VND' },
    { value: 'AUD', label: 'AUD' },
    { value: 'USD', label: 'USD' },
  ];

  const renderField = (
    label,
    field,
    type = 'text',
    values,
    errors,
    touched,
    handleChange,
    handleBlur
  ) => {
    if (isEditing) {
      const isPhoneField = field === 'phone_number';
      const isCurrencyField = field === 'currency';

      // Get placeholder based on field
      const getPlaceholder = field => {
        const placeholders = {
          name: t('brand.detail.placeholders.name'),
          phone_number: t('brand.detail.placeholders.phone'),
          email: t('brand.detail.placeholders.email'),
          website: t('brand.detail.placeholders.website'),
          address: t('brand.detail.placeholders.address'),
          description: t('brand.detail.placeholders.description'),
        };
        return placeholders[field] || label;
      };

      if (isPhoneField) {
        return (
          <InputPhoneNumberCountry
            label={label}
            name={field}
            placeholder={getPlaceholder(field)}
            value={values[field] || ''}
            onChange={handleChange}
            onBlur={handleBlur}
            errorMessage={errors[field] || ''}
            touch={Boolean(touched[field])}
            fullWidth={true}
          />
        );
      }

      if (isCurrencyField) {
        return (
          <SelectSingle
            label={label}
            name={field}
            placeholder={t('brand.detail.placeholders.currency') || 'Chọn currency'}
            value={values[field] || ''}
            onChange={handleChange}
            onBlur={handleBlur}
            options={currencyOptions}
            errorMessage={errors[field] || ''}
            touch={Boolean(touched[field])}
            fullWidth={true}
          />
        );
      }

      return (
        <InputWithLabelV2
          label={label}
          name={field}
          placeholder={getPlaceholder(field)}
          typeInput={type}
          value={values[field] || ''}
          onChange={handleChange}
          onBlur={handleBlur}
          errorMessage={errors[field] || ''}
          touch={Boolean(touched[field])}
          fullWidth={true}
        />
      );
    }

    return (
      <Box>
        <Typography variant="body2" color="textSecondary">
          {label}
        </Typography>
        <Typography variant="body1">{detailBrand[field] || t('brand.detail.empty')}</Typography>
      </Box>
    );
  };

  const renderDescriptionField = (label, field) => {
    if (isEditing) {
      return (
        <Field name={field}>
          {({ field: fieldProps, meta, form }) => (
            <Box>
              <Typography variant="body2" color="textSecondary" gutterBottom>
                {label}
              </Typography>
              <CKEditor
                editor={ClassicEditor}
                data={fieldProps.value || ''}
                onChange={(_, editor) => form.setFieldValue(field, editor.getData())}
              />
              {meta.touched && meta.error && (
                <Typography variant="caption" color="error" sx={{ mt: 1, display: 'block' }}>
                  {meta.error}
                </Typography>
              )}
            </Box>
          )}
        </Field>
      );
    }

    return (
      <Box>
        <Typography variant="body2" color="textSecondary" gutterBottom>
          {label}
        </Typography>
        <Box
          sx={{
            border: '1px solid #e0e0e0',
            borderRadius: 1,
            p: 2,
            minHeight: 100,
          }}
          dangerouslySetInnerHTML={{ __html: detailBrand[field] || t('brand.detail.empty') }}
        />
      </Box>
    );
  };

  if (loading && !detailBrand.id) {
    return (
      <Box display="flex" justifyContent="center" alignItems="center" minHeight="400px">
        <Typography>{t('common.status.loading')}</Typography>
      </Box>
    );
  }

  return (
    <Box sx={{ p: 3 }}>
      <Box display="flex" justifyContent="space-between" alignItems="center" mb={3}>
        <Typography variant="h4" component="h1">
          {t('brand.detail.title')}
        </Typography>
        {!isEditing ? (
          <ButtonCustom variant="default" onClick={handleEdit}>
            {t('common.actions.edit')}
          </ButtonCustom>
        ) : (
          <Box className="flex gap-2">
            <ButtonCustom
              variant="default"
              type="submit"
              form="brand-detail-form"
              disabled={loading || uploadLoading}
            >
              {uploadLoading ? t('brand.detail.status.uploading') : t('common.actions.save')}
            </ButtonCustom>
            <ButtonCustom variant="outline" onClick={() => handleCancel()} disabled={loading}>
              {t('common.actions.cancel')}
            </ButtonCustom>
          </Box>
        )}
      </Box>

      <Formik
        initialValues={{
          name: detailBrand.name || '',
          phone_number: detailBrand.phone_number || '',
          email: detailBrand.email || '',
          website: detailBrand.website || '',
          address: detailBrand.address || '',
          description: detailBrand.description || '',
          logo: detailBrand.logo || '',
          currency: detailBrand.currency || '',
        }}
        validationSchema={brandValidationSchema}
        onSubmit={handleSave}
        enableReinitialize={true}
        innerRef={formikRef}
      >
        {({
          handleSubmit,
          isSubmitting,
          resetForm,
          values,
          errors,
          touched,
          handleChange,
          handleBlur,
        }) => {
          return (
            <Form id="brand-detail-form">
              <Card>
                <CardContent>
                  <Grid container spacing={3}>
                    {/* Logo và thông tin cơ bản */}
                    <Grid item xs={12} md={4} className="flex items-center justify-center">
                      <Box display="flex" flexDirection="column" alignItems="center">
                        <Box position="relative">
                          <Avatar
                            src={
                              isEditing
                                ? uploadedImages.length > 0
                                  ? uploadedImages[0].url
                                  : detailBrand.logo
                                : detailBrand.logo
                            }
                            alt={detailBrand.name}
                            sx={{ width: 120, height: 120, border: '1px solid black' }}
                          />
                          {isEditing && (
                            <Box
                              position="absolute"
                              bottom={8}
                              right={8}
                              sx={{
                                width: 32,
                                height: 32,
                                borderRadius: '50%',
                                backgroundColor: '#f36f40',
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                cursor: 'pointer',
                                boxShadow: '0 2px 8px rgba(0,0,0,0.3)',
                                boxShadow: 1,
                              }}
                              onClick={() => document.getElementById('logo-upload').click()}
                            >
                              <CameraIcon sx={{ color: 'white', fontSize: 18, bgcolor: '' }} />
                            </Box>
                          )}
                        </Box>
                        <input
                          id="logo-upload"
                          type="file"
                          accept="image/*"
                          style={{ display: 'none' }}
                          onChange={handleImageUpload}
                        />
                      </Box>
                    </Grid>

                    <Grid item xs={12} md={8}>
                      <Grid container spacing={2}>
                        <Grid item xs={12} sm={6}>
                          {renderField(
                            t('brand.detail.fields.name'),
                            'name',
                            'text',
                            values,
                            errors,
                            touched,
                            handleChange,
                            handleBlur
                          )}
                        </Grid>
                        <Grid item xs={12} sm={6}>
                          {renderField(
                            t('brand.detail.fields.phone'),
                            'phone_number',
                            'text',
                            values,
                            errors,
                            touched,
                            handleChange,
                            handleBlur
                          )}
                        </Grid>
                        <Grid item xs={12} sm={6}>
                          {renderField(
                            t('brand.detail.fields.email'),
                            'email',
                            'email',
                            values,
                            errors,
                            touched,
                            handleChange,
                            handleBlur
                          )}
                        </Grid>
                        <Grid item xs={12} sm={6}>
                          {renderField(
                            t('brand.detail.fields.website'),
                            'website',
                            'text',
                            values,
                            errors,
                            touched,
                            handleChange,
                            handleBlur
                          )}
                        </Grid>
                        <Grid item xs={12} sm={6}>
                          {renderField(
                            t('brand.detail.fields.currency'),
                            'currency',
                            'select',
                            values,
                            errors,
                            touched,
                            handleChange,
                            handleBlur
                          )}
                        </Grid>
                        <Grid item xs={12} sm={6}>
                          {renderField(
                            t('brand.detail.fields.address'),
                            'address',
                            'text',
                            values,
                            errors,
                            touched,
                            handleChange,
                            handleBlur
                          )}
                        </Grid>
                      </Grid>
                    </Grid>
                  </Grid>

                  <Divider sx={{ my: 3 }} />

                  {/* Thông tin bổ sung */}
                  <Grid container spacing={2}>
                    <Grid item xs={12}>
                      {renderDescriptionField(t('brand.detail.fields.description'), 'description')}
                    </Grid>
                  </Grid>
                </CardContent>
              </Card>
            </Form>
          );
        }}
      </Formik>
    </Box>
  );
};

export default DetailBrand;
