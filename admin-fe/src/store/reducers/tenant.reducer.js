import { createSlice } from '@reduxjs/toolkit';
import { initialValueTenant } from '../../constants/initialValue';
import { loadFromLocalStorage, saveToLocalStorage, removeFromLocalStorage } from '../../helpers';
import { TENANT } from '../../utils/settings';

const initialState = {
  tenant: {},
  checkIsRoleTherapist: false,
};

const tenantReducer = createSlice({
  name: 'tenantReducer',
  initialState,
  reducers: {
    setTenant: (state, action) => {
      state.tenant = action.payload;
      saveToLocalStorage(TENANT, state.tenant);
    },

    clearTenant: state => {
      state.tenant = null;
      removeFromLocalStorage(TENANT);
    },
    setCheckIsRoleTherapist: (state, action) => {
      state.checkIsRoleTherapist = action.payload;
    },
  },
});

export const { setTenant, clearTenant, setCheckIsRoleTherapist } = tenantReducer.actions;

export default tenantReducer.reducer;
