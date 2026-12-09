import { createSlice } from '@reduxjs/toolkit';
import { RosterServices } from '../../services';
import { createAsyncThunk } from '@reduxjs/toolkit';
import { get } from 'lodash';

// tạo async thunk để lấy dữ liệu từ server
export const fetchRosterData = createAsyncThunk(
  'roster/fetchRosterData',
  async ({ startDate, endDate, location_id }) => {
    const data = await RosterServices.getRosterWeekView(startDate, endDate, location_id);
    return { location_id, data };
  }
);

const initialState = {
  rosterData: {},
  rosterDataByLocation: {},
  therapistDetail: {},
  weekOfMonth: 0,
  startDate: null,
  endDate: null,
  startDateFormatted: null,
  endDateFormatted: null,
  dateDetail: '',
  serviceBookingDetail: {},
  listTherapist: null,
};

const rosterReducer = createSlice({
  name: 'rosterReducer',
  initialState,
  reducers: {
    setDataDetailForBookingAndTherapist: (state, action) => {
      state.bookingScheduleDetail = action.payload.bookingScheduleDetail;
      state.therapistDetail = action.payload.therapistDetail;
    },
    setWeekInfo: (state, action) => {
      state.weekOfMonth = action.payload.weekOfMonth;
      state.startDate = action.payload.startDate;
      state.endDate = action.payload.endDate;
      state.startDateFormatted = action.payload.startDateFormatted;
      state.endDateFormatted = action.payload.endDateFormatted;
    },
    setDateDetail: (state, action) => {
      state.dateDetail = action.payload;
    },
    setServiceBookingDetail: (state, action) => {
      state.serviceBookingDetail = action.payload;
    },
    setListTherapist: (state, action) => {
      state.listTherapist = action.payload;
    },
  },
  extraReducers: (builder) => {
    builder.addCase(fetchRosterData.fulfilled, (state, action) => {
      const { location_id, data } = action.payload;
      const locationData = get(data, 'locations[0]', null);
      if (location_id && locationData) {
        state.rosterDataByLocation[location_id] = locationData;
      }
    });
  },
});

export const {
  setDataDetailForBookingAndTherapist,
  setWeekInfo,
  setDateDetail,
  setServiceBookingDetail,
  setListTherapist,
} = rosterReducer.actions;

export default rosterReducer.reducer;
