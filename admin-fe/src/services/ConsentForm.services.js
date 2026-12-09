import { httpClient } from '../utils/settings';

export const ConsentFormServices = {
  getListConsentForm: async () => {
    return httpClient.get('/api/consent-forms');
  },
  createConsentForm: async data => {
    return httpClient.post('/api/consent-forms', data);
  },
  createConsentFormQuestion: async data => {
    return httpClient.post('/api/quiz-questions/import', data);
  },
  getConsentFormQuestions: async consentFormId => {
    return httpClient.get(`/api/consent-forms/${consentFormId}/questions`);
  },
  deleteConsentForm: async consentFormId => {
    return httpClient.delete(`/api/consent-forms/${consentFormId}`);
  },
};
