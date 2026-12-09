import { createSlice } from '@reduxjs/toolkit';
import { commonSettings, USER } from '../../utils/settings';

const getProfileUserLocal = () => {
  return commonSettings.getStorageJson(USER);
};

const initialState = {
  userProfile: getProfileUserLocal(),
};

const UserReducer = createSlice({
  name: 'user',
  initialState,
  reducers: {
    login: (state, action) => {
      state.userProfile = action.payload;
    },
    logout: state => {
      state.userProfile = null;
    },
    loadUserProfile: state => {
      state.userProfile = getProfileUserLocal();
    },
  },
});

export const { login, logout, loadUserProfile } = UserReducer.actions;

export default UserReducer.reducer;
