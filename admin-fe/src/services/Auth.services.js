import { httpClient, commonSettings, ACCESS_TOKEN, USER, TENANT } from '../utils/settings';
import { get } from 'lodash';

const AuthServices = {
  login: async values => {
    try {
      const response = await httpClient.post('/api/auth/login', values);
      const { token, user } = response.data;
      commonSettings.setStorage(ACCESS_TOKEN, token);
      commonSettings.setStorageJson(USER, user);
      return get(response, 'data', '');
    } catch (error) {
      throw {
        error: get(error, 'response.data.error'),
        message: get(error, 'response.data.message'),
      };
    }
  },
  changePassword: async values => {
    try {
      const response = await httpClient.post('/api/auth/change-password', values, {
        headers: {
          Authorization: `Bearer ${commonSettings.getStorage(ACCESS_TOKEN)}`,
        },
      });
      return get(response, 'data', response);
    } catch (error) {
      console.error('Change password API error:', error);
      throw {
        code: get(error, 'response.data.code') || get(error, 'response.status'),
        message: get(error, 'response.data.message'),
      };
    }
  },
  resetPassword: async (values, authToken = null) => {
    try {
      const token = authToken || commonSettings.getStorage(ACCESS_TOKEN);

      const response = await httpClient.post('/api/employee/reset-password', values, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });
      return get(response, 'data', response);
    } catch (error) {
      console.error('Reset password API error:', error);
      throw {
        error: get(error, 'response.data.error'),
        message: get(error, 'response.data.message'),
      };
    }
  },
  sendOtp: async values => {
    try {
      const response = await httpClient.post('/api/auth/send-otp', values);
      return get(response, 'data', response);
    } catch (error) {
      console.error('Send OTP API error:', error);
      throw {
        error: get(error, 'response.data.error'),
        message: get(error, 'response.data.message'),
      };
    }
  },
  resendOtp: async values => {
    try {
      const response = await httpClient.post('/api/auth/resend-otp', values);
      return get(response, 'data', response);
    } catch (error) {
      console.error('Resend OTP API error:', error);
      throw {
        error: get(error, 'response.data.error'),
        message: get(error, 'response.data.message'),
      };
    }
  },
  verifyOtp: async values => {
    try {
      const response = await httpClient.post('/api/auth/verify-otp', values);
      return get(response, 'data', response);
    } catch (error) {
      console.error('Verify OTP API error:', error);
      throw {
        error: get(error, 'response.data.error'),
        message: get(error, 'response.data.message'),
      };
    }
  },
  getPermissionForUser: async () => {
    try {
      const response = await httpClient.get(`/api/auth/permissions`);
      return response.data.permissions;
    } catch (error) {
      console.log(error);
    }
  },
};

export default AuthServices;
