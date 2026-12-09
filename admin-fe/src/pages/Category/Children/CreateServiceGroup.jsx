import { useState, useEffect } from 'react';
import { useNavigate, useParams, useLocation } from 'react-router-dom';
import {
  Box,
  FormControl,
  RadioGroup,
  FormControlLabel,
  Radio,
  Typography,
  Stack,
  Card,
  CardContent,
} from '@mui/material';
import { CategoryServices } from '../../../services';
import { ConsentFormServices } from '../../../services/ConsentForm.services';
import InstructionsServices from '../../../services/Instructions.services';
import { useNotification } from '../../../context/NotificationContext';
import { get, map } from 'lodash';
import { NOTIFICATION_CREATE_CATEGORY, NOTIFICATION_UPDATE_CATEGORY } from '../../../helpers';
import { InputWithLabelV2, SelectSingle, ButtonCustom } from '../../../components';
import { useTranslation } from 'react-i18next';
import { useTitle } from '../../../hooks';
import { useTenant } from '../../../context/TenantContext';

export default function CreateServiceGroup() {
  const { t } = useTranslation('global');
  const { tenant } = useTenant();
  const isVnd = tenant?.currency === 'VND';
  const navigate = useNavigate();
  const { id } = useParams();
  const { state } = useLocation();
  const mode = id ? 'edit' : 'create';
  useTitle(mode === 'create' ? t('serviceGroup.create.title') : t('serviceGroup.update.title'));
  const { notification } = useNotification();
  const [formData, setFormData] = useState({
    name: '',
    tag: '',
    consent_form_id: '',
    after_care: '',
    precare: '',
    visibility: 'public',
  });
  const [listConsentForm, setListConsentForm] = useState([]);
  const [afterCareOptions, setAfterCareOptions] = useState([]);
  const [preCareOptions, setPreCareOptions] = useState([]);

  useEffect(() => {
    fetchListConsentForm();
    fetchListAfterCareForm();
    if (mode === 'edit' && state) {
      setFormData({
        name: get(state, 'name', ''),
        tag: get(state, 'tag')?.[0] || '',
        consent_form_id: get(state, 'consent_form_id', ''),
        after_care: get(state, 'after_care', ''),
        precare: get(state, 'precare', ''),
        visibility: get(state, 'visibility', 'public'),
      });
    }
  }, [mode, state]);

  const fetchListConsentForm = async () => {
    const response = await ConsentFormServices.getListConsentForm();
    setListConsentForm(response.data);
  };

  const fetchListAfterCareForm = async () => {
    try {
      const response = await InstructionsServices.getListAfterCareForm();
      const list = response?.data?.data?.after_cares || [];
      const pre = [];
      const after = [];
      list.forEach(item => {
        const option = { value: item?.slug || '', label: item?.name || '' };
        if (item?.type === 'pre_care') pre.push(option);
        if (item?.type === 'after_care') after.push(option);
      });
      setPreCareOptions(pre);
      setAfterCareOptions(after);
    } catch (e) {
      // ignore
    }
  };

  const handleSubmit = async () => {
    try {
      if (!formData.name || !formData.tag || !formData.visibility) {
        notification({
          message:
            mode === 'create'
              ? t('serviceGroup.create.notifications.fillAllFields')
              : t('serviceGroup.update.notifications.fillAllFields'),
          severity: 'error',
        });
        return;
      }

      if (mode === 'create') {
        const response = await CategoryServices.createCategory({
          name: formData.name,
          tag: [formData.tag],
          consent_form_id: formData.consent_form_id,
          precare: formData.precare || null,
          after_care: formData.after_care || null,
          visibility: formData.visibility,
        });

        if (response === NOTIFICATION_CREATE_CATEGORY.SUCCESS) {
          notification({
            message: t('serviceGroup.create.notifications.success'),
            severity: 'success',
          });
          navigate('/tools/services-group');
          return;
        }
        notification({
          message: t('serviceGroup.create.notifications.failed'),
          severity: 'error',
        });
      } else {
        const response = await CategoryServices.updateCategory(id, {
          name: formData.name,
          tag: [formData.tag],
          consent_form_id: formData.consent_form_id,
          precare: formData.precare || null,
          after_care: formData.after_care || null,
          visibility: formData.visibility,
        });

        if (response === NOTIFICATION_UPDATE_CATEGORY.SUCCESS) {
          notification({
            message: t('serviceGroup.update.notifications.success'),
            severity: 'success',
          });
          navigate('/tools/services-group');
          return;
        }
        notification({
          message: t('serviceGroup.update.notifications.failed'),
          severity: 'error',
        });
      }
    } catch (error) {
      console.error('Error:', error);
      notification({ message: 'An unexpected error occurred!', severity: 'error' });
    }
  };

  const tagOptions = [
    { value: 'Others', label: t('serviceGroup.create.fields.tag.others') },
    { value: 'Popular', label: t('serviceGroup.create.fields.tag.popular') },
  ];

  // options lấy từ API qua state afterCareOptions

  const consentFormOptions = map(listConsentForm, consentForm => ({
    value: consentForm.id,
    label: consentForm.name,
  }));

  return (
    <Box sx={{ p: 3 }}>
      <Typography variant="h4" sx={{ marginBottom: 3, fontWeight: 'bold' }}>
        {mode === 'create' ? t('serviceGroup.create.heading') : t('serviceGroup.update.heading')}
      </Typography>

      <Box sx={{ maxWidth: 600, mx: 'auto' }}>
        <Card>
          <CardContent>
            <Box sx={{ display: 'flex', flexDirection: 'column', gap: 3 }}>
              {/* Service Group Name */}
              <InputWithLabelV2
                label={
                  mode === 'create'
                    ? t('serviceGroup.create.fields.name.label')
                    : t('serviceGroup.update.fields.name.label')
                }
                name="name"
                placeholder={
                  mode === 'create'
                    ? t('serviceGroup.create.fields.name.placeholder')
                    : t('serviceGroup.update.fields.name.placeholder')
                }
                value={formData.name}
                onChange={e => setFormData(prev => ({ ...prev, name: e.target.value }))}
                onBlur={() => {}}
                errorMessage=""
                touch={false}
                fullWidth
                autoFocus
              />

              {/* Consent Form */}
              {!isVnd && (
                <Box>
                  <Typography sx={{ mb: 2, fontWeight: 500, fontSize: '14px', color: '#414651' }}>
                    {mode === 'create'
                      ? t('serviceGroup.create.fields.consentForm.label')
                      : t('serviceGroup.update.fields.consentForm.label')}
                  </Typography>
                  <FormControl fullWidth>
                    <RadioGroup
                      aria-labelledby="consent-form-label"
                      name="consent-form-radio-group"
                      value={formData.consent_form_id}
                      onChange={e =>
                        setFormData(prev => ({ ...prev, consent_form_id: e.target.value }))
                      }
                    >
                      {listConsentForm.map(consentForm => (
                        <FormControlLabel
                          key={consentForm.id}
                          value={consentForm.id}
                          control={
                            <Radio
                              sx={{
                                '&.Mui-checked': {
                                  color: '#f57d54',
                                },
                              }}
                            />
                          }
                          label={consentForm.name}
                        />
                      ))}
                    </RadioGroup>
                  </FormControl>
                </Box>
              )}

              {/* Visibility */}
              <Box>
                <Typography sx={{ mb: 2, fontWeight: 500, fontSize: '14px', color: '#414651' }}>
                  {mode === 'create'
                    ? t('serviceGroup.create.fields.visibility.label')
                    : t('serviceGroup.update.fields.visibility.label')}
                </Typography>
                <FormControl fullWidth>
                  <RadioGroup
                    row
                    aria-labelledby="visibility-label"
                    name="visibility-radio-group"
                    value={formData.visibility}
                    onChange={e => setFormData(prev => ({ ...prev, visibility: e.target.value }))}
                  >
                    <FormControlLabel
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
                      label={
                        mode === 'create'
                          ? t('serviceGroup.create.fields.visibility.public')
                          : t('serviceGroup.update.fields.visibility.public')
                      }
                    />
                    <FormControlLabel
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
                      label={
                        mode === 'create'
                          ? t('serviceGroup.create.fields.visibility.private')
                          : t('serviceGroup.update.fields.visibility.private')
                      }
                    />
                  </RadioGroup>
                </FormControl>
              </Box>

              {/* Pre-care */}
              <SelectSingle
                label={'Pre-care Form'}
                name="precare"
                placeholder={'Select pre-care form'}
                value={formData.precare}
                onChange={e => setFormData(prev => ({ ...prev, precare: e.target.value }))}
                onBlur={() => {}}
                options={preCareOptions}
                errorMessage=""
                touch={false}
                fullWidth
              />

              {/* After care */}
              <SelectSingle
                label={
                  mode === 'create'
                    ? t('serviceGroup.create.fields.afterCare.label')
                    : t('serviceGroup.update.fields.afterCare.label')
                }
                name="after_care"
                placeholder={
                  mode === 'create'
                    ? t('serviceGroup.create.fields.afterCare.placeholder')
                    : t('serviceGroup.update.fields.afterCare.placeholder')
                }
                value={formData.after_care}
                onChange={e => setFormData(prev => ({ ...prev, after_care: e.target.value }))}
                onBlur={() => {}}
                options={afterCareOptions}
                errorMessage=""
                touch={false}
                fullWidth
              />

              {/* Tag */}
              <SelectSingle
                label={
                  mode === 'create'
                    ? t('serviceGroup.create.fields.tag.label')
                    : t('serviceGroup.update.fields.tag.label')
                }
                name="tag"
                placeholder={
                  mode === 'create'
                    ? t('serviceGroup.create.fields.tag.placeholder')
                    : t('serviceGroup.update.fields.tag.placeholder')
                }
                value={formData.tag}
                onChange={e => setFormData(prev => ({ ...prev, tag: e.target.value }))}
                onBlur={() => {}}
                options={tagOptions}
                errorMessage=""
                touch={false}
                fullWidth
              />
            </Box>
          </CardContent>
        </Card>

        {/* Action Buttons */}
        <Stack direction="row" spacing={2} sx={{ mt: 4 }}>
          <ButtonCustom
            fullWidth
            variant="outline"
            size="lg"
            onClick={() => navigate('/tools/services-group')}
          >
            {mode === 'create'
              ? t('serviceGroup.create.actions.cancel')
              : t('serviceGroup.update.actions.cancel')}
          </ButtonCustom>
          <ButtonCustom fullWidth variant="default" size="lg" onClick={handleSubmit}>
            {mode === 'create'
              ? t('serviceGroup.create.actions.create')
              : t('serviceGroup.update.actions.update')}
          </ButtonCustom>
        </Stack>
      </Box>
    </Box>
  );
}
