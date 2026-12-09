import { createSlice } from '@reduxjs/toolkit';

const initialState = {
  serviceBooking: null,
  selectNewServiceBooking: null,
  listServiceBookingEdit: [],
  selectServiceBookingEdit: null,
  selectServiceBookingUpdate: null,
};

const editServiceBookingReducer = createSlice({
  name: 'edit-service-booking',
  initialState,
  reducers: {
    setServiceBookingEdit: (state, action) => {
      state.serviceBooking = action.payload;
    },
    setSelectNewServiceBooking: (state, action) => {
      state.selectNewServiceBooking = action.payload;
    },
    resetEditService: state => {
      state.serviceBooking = null;
      state.selectNewServiceBooking = null;
    },
    setListServiceBookingEdit: (state, action) => {
      state.listServiceBookingEdit = action.payload;
    },
    updateItemListServiceBookingEdit: (state, action) => {
      state.listServiceBookingEdit = state.listServiceBookingEdit.map(item =>
        item.id === action.payload.id ? action.payload : item
      );
    },
    setSelectServiceBookingEdit: (state, action) => {
      state.selectServiceBookingEdit = action.payload;
    },
    setSelectServiceBookingUpdate: (state, action) => {
      state.selectServiceBookingUpdate = action.payload;
    },
    resetDataEdit: state => {
      state.selectServiceBookingEdit = null;
      state.selectServiceBookingUpdate = null;
    },
    resetAllEdit: state => {
      state.selectServiceBookingEdit = null;
      state.selectServiceBookingUpdate = null;
      state.listServiceBookingEdit = [];
      state.serviceBooking = null;
      state.selectNewServiceBooking = null;
    },
  },
});

export const {
  setServiceBookingEdit,
  setSelectNewServiceBooking,
  resetEditService,
  setListServiceBookingEdit,
  updateItemListServiceBookingEdit,
  setSelectServiceBookingEdit,
  setSelectServiceBookingUpdate,
  resetDataEdit,
  resetAllEdit,
} = editServiceBookingReducer.actions;

export default editServiceBookingReducer.reducer;
