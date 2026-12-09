import { useState, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useTitle } from '../../../hooks';
import { useTranslation } from 'react-i18next';
import {
  Box,
  Typography,
  Stack,
  Grid2 as Grid,
  FormControl,
  FormControlLabel,
  RadioGroup,
  Radio,
  Checkbox,
  Card,
  CardContent,
} from '@mui/material';
import { get, isEmpty, map } from 'lodash';
import Markdown from 'markdown-to-jsx';
import { Services } from '../../../services';
import { pathRoutes } from '../../../constants/breadcrumbPaths';
import {
  InputWithLabelV2,
  SelectSingle,
  SelectMultiple,
  InputNumberWithLabel,
  ButtonCustom,
} from '../../../components';

export default function DetailServices() {
  const { t } = useTranslation('global');
  useTitle(t('service.detail.title'));
  const navigate = useNavigate();
  const { id } = useParams();

  const [detailService, setDetailService] = useState({});

  useEffect(() => {
    getDetailSevice();
  }, []);

  const getDetailSevice = async () => {
    try {
      const response = await Services.getDetailServices(id);

      if (isEmpty(response)) {
        setDetailService({});
        return;
      }

      setDetailService(response);
    } catch (error) {
      console.log(error);
    }
  };

  return (
    <Box sx={{ p: 3 }}>
      {/* Header */}
      <Box display="flex" justifyContent="space-between" alignItems="center" mb={3}>
        <Typography variant="h4" sx={{ fontWeight: 'bold' }}>
          {t('service.detail.heading')}
        </Typography>
        <Stack direction="row" spacing={2}>
          <ButtonCustom variant="outline" onClick={() => navigate(-1)}>
            {t('service.detail.actions.back')}
          </ButtonCustom>
          <ButtonCustom
            variant="default"
            onClick={() =>
              navigate(
                pathRoutes.dynamicRoutes['services/edit/:id'].getPath(get(detailService, 'id')),
                {
                  state: detailService,
                }
              )
            }
          >
            {t('service.detail.actions.edit')}
          </ButtonCustom>
        </Stack>
      </Box>

      <Box sx={{ display: 'flex', flexDirection: 'column', gap: 3 }}>
        {/* Basic Information Card */}
        <Card>
          <CardContent>
            <Typography variant="h6" sx={{ mb: 2, fontWeight: 600 }}>
              {t('service.detail.sections.basic')}
            </Typography>
            <Grid container spacing={3}>
              {/* Service Name */}
              <Grid size={{ xs: 12, sm: 6 }}>
                <InputWithLabelV2
                  label={t('service.detail.fields.name')}
                  name="name"
                  value={get(detailService, 'name', '')}
                  readOnly
                  fullWidth
                />
              </Grid>

              {/* Service Group */}
              <Grid size={{ xs: 12, sm: 6 }}>
                <InputWithLabelV2
                  label={t('service.detail.fields.group')}
                  name="service_group"
                  value={get(
                    detailService,
                    'service_group.name',
                    get(detailService, 'service_group.id', '')
                  )}
                  readOnly
                  fullWidth
                />
              </Grid>

              {/* Service Type */}
              <Grid size={{ xs: 12, sm: 6 }}>
                <SelectSingle
                  label={t('service.detail.fields.type')}
                  name="service_type"
                  value={get(detailService, 'service_type', '')}
                  disabled
                  options={[
                    { value: 'treatment', label: t('service.detail.serviceType.treatment') },
                    { value: 'touch-up', label: t('service.detail.serviceType.touchUp') },
                  ]}
                  fullWidth
                />
              </Grid>

              {/* Complementary Service */}
              <Grid size={{ xs: 12, sm: 6 }}>
                <Typography sx={{ mb: 2, fontWeight: 500, fontSize: '14px', color: '#414651' }}>
                  {t('service.detail.fields.complementary')}
                </Typography>
                <Box sx={{ display: 'flex', alignItems: 'center' }}>
                  <FormControlLabel
                    control={
                      <Checkbox
                        checked={Boolean(get(detailService, 'is_complementary', false))}
                        disabled
                        sx={{
                          color: '#D5D7DA',
                          '&.Mui-checked': {
                            color: '#F36F40',
                          },
                        }}
                      />
                    }
                    label={t('service.detail.fields.enableComplementary')}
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
              {t('service.detail.sections.description')}
            </Typography>
            <Typography variant="body1" sx={{ color: 'text.secondary' }}>
              {get(detailService, 'description') ? (
                <Markdown>{get(detailService, 'description', '')}</Markdown>
              ) : (
                ''
              )}
            </Typography>
          </CardContent>
        </Card>

        {/* Pricing & Duration Card */}
        <Card>
          <CardContent>
            <Typography variant="h6" sx={{ mb: 2, fontWeight: 600 }}>
              {t('service.detail.sections.pricing')}
            </Typography>
            <Grid container spacing={3}>
              {/* Price */}
              <Grid size={{ xs: 12, sm: 4 }}>
                <InputNumberWithLabel
                  label={t('service.detail.fields.price')}
                  name="price"
                  value={get(detailService, 'price', 0)}
                  disabled
                  fullWidth
                />
              </Grid>

              {/* Deposit */}
              <Grid size={{ xs: 12, sm: 4 }}>
                <InputNumberWithLabel
                  label={t('service.detail.fields.deposit')}
                  name="deposit"
                  value={get(detailService, 'deposit', 0)}
                  disabled
                  fullWidth
                />
              </Grid>

              {/* Duration */}
              <Grid size={{ xs: 12, sm: 4 }}>
                <InputNumberWithLabel
                  label={t('service.detail.fields.duration')}
                  name="duration"
                  value={get(detailService, 'duration', 0)}
                  disabled
                  fullWidth
                />
                <Typography
                  variant="caption"
                  sx={{ color: '#717680', fontSize: '12px', mt: 1, display: 'block' }}
                >
                  {t('service.detail.fields.durationHint')}
                </Typography>
              </Grid>
            </Grid>
          </CardContent>
        </Card>

        {/* Service Settings Card */}
        <Card>
          <CardContent>
            <Typography variant="h6" sx={{ mb: 2, fontWeight: 600 }}>
              {t('service.detail.sections.settings')}
            </Typography>
            <Grid container spacing={3}>
              {/* Visibility */}
              <Grid size={{ xs: 12, sm: 4 }}>
                <Typography
                  id="visibility-field-label"
                  sx={{
                    mb: 2,
                    fontWeight: 500,
                    fontSize: '14px',
                    color: '#414651',
                    height: '20px',
                    display: 'flex',
                    alignItems: 'center',
                  }}
                >
                  {t('service.detail.fields.visibility')}
                </Typography>
                <FormControl fullWidth>
                  <RadioGroup
                    row
                    aria-labelledby="visibility-field-label"
                    name="visibility"
                    value={get(detailService, 'visibility', 'public')}
                    sx={{ minHeight: '40px', display: 'flex', alignItems: 'center' }}
                  >
                    <FormControlLabel
                      sx={{ flex: 1 }}
                      value="public"
                      control={
                        <Radio
                          disabled
                          sx={{
                            '&.Mui-checked': {
                              color: '#f57d54',
                            },
                          }}
                        />
                      }
                      label={t('service.detail.fields.public')}
                    />
                    <FormControlLabel
                      sx={{ flex: 1 }}
                      value="private"
                      control={
                        <Radio
                          disabled
                          sx={{
                            '&.Mui-checked': {
                              color: '#f57d54',
                            },
                          }}
                        />
                      }
                      label={t('service.detail.fields.private')}
                    />
                  </RadioGroup>
                </FormControl>
              </Grid>

              {/* Touch-up Settings */}
              <Grid size={{ xs: 12, sm: 4 }}>
                <Typography
                  sx={{
                    mb: 2,
                    fontWeight: 500,
                    fontSize: '14px',
                    color: '#414651',
                    height: '20px',
                    display: 'flex',
                    alignItems: 'center',
                  }}
                >
                  {t('service.detail.fields.touchUp')}
                </Typography>
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, minHeight: '40px' }}>
                  <FormControlLabel
                    sx={{ flex: 1 }}
                    control={
                      <Checkbox
                        checked={
                          Boolean(get(detailService, 'activeTouchUp', false)) ||
                          Number(get(detailService, 'beforeTouchUpDate') ?? 0) > 0
                        }
                        disabled
                      />
                    }
                    label={t('service.detail.fields.touchUpAfter')}
                  />
                  <Box sx={{ width: '100px' }}>
                    <InputNumberWithLabel
                      name="beforeTouchUpDate"
                      value={Number(get(detailService, 'beforeTouchUpDate') ?? 0)}
                      disabled
                      fullWidth
                    />
                  </Box>
                </Box>
              </Grid>

              {/* Status */}
              <Grid size={{ xs: 12, sm: 4 }}>
                <Typography
                  sx={{
                    mb: 2,
                    fontWeight: 500,
                    fontSize: '14px',
                    color: '#414651',
                    height: '20px',
                    display: 'flex',
                    alignItems: 'center',
                  }}
                >
                  {t('service.detail.fields.status')}
                </Typography>
                <Box sx={{ minHeight: '40px', display: 'flex', alignItems: 'center' }}>
                  <SelectSingle
                    label=""
                    name="status"
                    value={get(detailService, 'status', 'ACTIVE')}
                    options={[
                      { value: 'ACTIVE', label: t('service.detail.status.active') },
                      { value: 'INACTIVE', label: t('service.detail.status.inactive') },
                    ]}
                    disabled
                    fullWidth
                  />
                </Box>
              </Grid>

              {/* Tags */}
              <Grid size={{ xs: 12 }}>
                <SelectMultiple
                  label={t('service.detail.fields.tags')}
                  name="tag"
                  value={get(detailService, 'tag', [])}
                  options={map(get(detailService, 'tag', []), tag => ({ value: tag, label: tag }))}
                  disabled
                  fullWidth
                />
              </Grid>
            </Grid>
          </CardContent>
        </Card>
      </Box>
    </Box>
  );
}
