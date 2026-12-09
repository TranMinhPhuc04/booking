import { createSlice } from '@reduxjs/toolkit';

const initialState = {
  serviceBookingId: null,
  bookingId: null,
  reset: false,
};

const serviceBookingReducer = createSlice({
  name: 'serviceBooking',
  initialState,
  reducers: {
    getServiceBookingId: (state, action) => {
      state.serviceBookingId = action.payload;
    },
    getBookingId: (state, action) => {
      state.bookingId = action.payload;
    },
    setReset: (state, action) => {
      state.reset = action.payload;
    },
  },
});

export const { getServiceBookingId, getBookingId, setReset } = serviceBookingReducer.actions;

export default serviceBookingReducer.reducer;
