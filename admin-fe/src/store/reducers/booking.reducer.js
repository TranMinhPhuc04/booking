import { createSlice } from '@reduxjs/toolkit';

const initialState = {
  location: null,
  chooseDay: null,
  appointmentTime: null,
  tabIndexAddNewBooking: 0,
  tabIndexAddInstantBooking: 0,
  listServiceBooking: [],
  selectServiceGroup: [],
  listTherapistByServiceGroupId: {},
  therapistMapObject: {},
  bookingIdSuccess: '',
  tabIndexAddBookingSlot: 0,
  business_hours: {},
  selectedService: {},
  expandedAccordionId: null,
  therapistTimeSlots: {}, // Format: { therapistId: { date: { timeSlots: [], services: {} } } }
  selectedTimeSlots: {}, // Format: { therapistId: { date: { serviceId: { time, duration } } } }
  selectedTherapistRoster: null,
  listServiceGroup: [],
};

const bookingReducer = createSlice({
  name: 'booking',
  initialState,
  reducers: {
    setLocationBooking: (state, action) => {
      state.location = action.payload;
    },
    getAppointmentTime: (state, action) => {
      state.appointmentTime = action.payload;
    },
    setTabIndexAddNewBooking: (state, action) => {
      state.tabIndexAddNewBooking = action.payload;
    },
    setTabIndexAddInstantBooking: (state, action) => {
      state.tabIndexAddInstantBooking = action.payload;
    },
    setListServiceBooking: (state, action) => {
      state.listServiceBooking = action.payload;
    },
    setSelectServiceGroup: (state, action) => {
      state.selectServiceGroup = action.payload;
    },
    setListTherapistByServiceGroupId: (state, action) => {
      state.listTherapistByServiceGroupId = action.payload;
    },
    setChooseDay: (state, action) => {
      state.chooseDay = action.payload;
    },
    setBusinessHours: (state, action) => {
      state.business_hours = action.payload;
    },
    removeItemListServiceBooking: (state, action) => {
      const idServiceBooking = action.payload;
      // xoá phần tử có idServiceBooking trong mảng listServiceBooking
      state.listServiceBooking = state.listServiceBooking.filter(
        item => item.idServiceBooking !== idServiceBooking
      );
    },
    setTherapistMapObject: (state, action) => {
      state.therapistMapObject = action.payload;
    },
    getBookingIdSuccess: (state, action) => {
      state.bookingIdSuccess = action.payload;
    },
    setTabIndexAddBookingSlot: (state, action) => {
      state.tabIndexAddBookingSlot = action.payload;
    },
    setSelectedService: (state, action) => {
      state.selectedService = action.payload;
    },
    setExpandedAccordionId: (state, action) => {
      state.expandedAccordionId = action.payload;
    },
    setTherapistTimeSlots: (state, action) => {
      const { therapistId, date, timeSlots, services } = action.payload;
      if (!state.therapistTimeSlots[therapistId]) {
        state.therapistTimeSlots[therapistId] = {};
      }
      state.therapistTimeSlots[therapistId][date] = { timeSlots, services };
    },
    addSelectedTimeSlot: (state, action) => {
      const { therapistId, date, serviceId, time, duration } = action.payload;
      if (!state.selectedTimeSlots[therapistId]) {
        state.selectedTimeSlots[therapistId] = {};
      }
      if (!state.selectedTimeSlots[therapistId][date]) {
        state.selectedTimeSlots[therapistId][date] = {};
      }
      state.selectedTimeSlots[therapistId][date][serviceId] = { time, duration };
    },
    removeSelectedTimeSlot: (state, action) => {
      const { therapistId, date, serviceId } = action.payload;
      if (state.selectedTimeSlots[therapistId]?.[date]?.[serviceId]) {
        delete state.selectedTimeSlots[therapistId][date][serviceId];
      }
    },
    setSelectedTimeSlots: (state, action) => {
      state.selectedTimeSlots = action.payload;
    },
    handleUpdateDiscountAmountForServiceItem: (state, action) => {
      // data gửi lên bao gồm uuid và discount amount
      // idServiceBooking và discountAmount
      const indexServiceItem = state.listServiceBooking.findIndex(
        item => item.idServiceBooking === action.payload.idServiceBooking
      );
      if (indexServiceItem !== -1) {
        state.listServiceBooking[indexServiceItem].discountAmount = action.payload.discountAmount;
      }
    },
    setSelectedTherapistRoster: (state, action) => {
      state.selectedTherapistRoster = action.payload;
    },
    setDepositAmount: (state, action) => {
      const indexServiceItem = state.listServiceBooking.findIndex(
        item => item.idServiceBooking === action.payload.idServiceBooking
      );
      if (indexServiceItem !== -1) {
        state.listServiceBooking[indexServiceItem].depositAmount = action.payload.depositAmount;
      }
    },
    resetDepositAmountListService: state => {
      state.listServiceBooking = state.listServiceBooking.map(item => ({
        ...item,
        depositAmount: null,
      }));
    },
    handleAddServiceGroup: (state, action) => {
      // check serviceGroupId exist, if not add into []
      const checkExist = state.listServiceGroup.find(item => item === action.payload);
      if (!checkExist) {
        state.listServiceGroup.push(action.payload);
      }
    },
    handleRemoveServiceGroup: (state, action) => {
      state.listServiceGroup = state.listServiceGroup.filter(item => item !== action.payload);
    },
    clearServiceGroup: state => {
      state.listServiceGroup = [];
    },
  },
});

export const {
  setLocationBooking,
  getAppointmentTime,
  setTabIndexAddNewBooking,
  setListServiceBooking,
  setTabIndexAddInstantBooking,
  setSelectServiceGroup,
  setListTherapistByServiceGroupId,
  setChooseDay,
  removeItemListServiceBooking,
  setTherapistMapObject,
  getBookingIdSuccess,
  setBusinessHours,
  setTabIndexAddBookingSlot,
  setSelectedService,
  setExpandedAccordionId,
  setTherapistTimeSlots,
  addSelectedTimeSlot,
  removeSelectedTimeSlot,
  setSelectedTimeSlots,
  handleUpdateDiscountAmountForServiceItem,
  setSelectedTherapistRoster,
  setDepositAmount,
  resetDepositAmountListService,
  handleAddServiceGroup,
  handleRemoveServiceGroup,
  clearServiceGroup,
} = bookingReducer.actions;

export default bookingReducer.reducer;
