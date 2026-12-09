import { createSlice } from '@reduxjs/toolkit';

const initialState = {
  bookingState: {
    isOpen: false,
    modalType: '',
  },
  bookingLater: {
    isOpen: false,
    tabIndexLayout: 'add-new-booking',
    selectDateService: '',
  },
  bookingDetail: {},
};

const therapistBookingReducer = createSlice({
  name: 'therapistBooking',
  initialState,
  reducers: {
    setTabIndexLayoutBookingLater: (state, action) => {
      state.bookingLater.isOpen = true;
      state.bookingLater.tabIndexLayout = action.payload;
    },
    setSelectDateService: (state, action) => {
      state.bookingLater.selectDateService = action.payload;
    },
    setBookingDetail: (state, action) => {
      state.bookingDetail = action.payload;
    },
    setBookingState: (state, action) => {
      state.bookingState.isOpen = true;
      state.bookingState.modalType = action.payload;
    },
    closeModalBooking: (state, action) => {
      if (action.payload === 'booking-status') {
        state.bookingState.isOpen = false;
        state.bookingState.modalType = '';
      } else if (action.payload === 'booking-later') {
        state.bookingLater.isOpen = false;
        state.bookingLater.tabIndexLayout = '';
      } else {
        state.bookingLater.isOpen = false;
        state.bookingLater.tabIndexLayout = '';
      }
    },
  },
});

export const {
  setTabIndexLayoutBookingLater,
  setSelectDateService,
  setBookingDetail,
  setBookingState,
  closeModalBooking,
} = therapistBookingReducer.actions;

export default therapistBookingReducer.reducer;
