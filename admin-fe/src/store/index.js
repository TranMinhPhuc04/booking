import { configureStore } from '@reduxjs/toolkit';
import {
  BookingReducer,
  RosterReducer,
  ServiceBookingReducer,
  TenantReducer,
  TherapistBookingReducer,
  TherapistReducer,
  MediaReducer,
  EditServiceBookingReducer,
  UserReducer,
} from './reducers';

const store = configureStore({
  reducer: {
    TenantReducer,
    RosterReducer,
    BookingReducer,
    TherapistBookingReducer,
    ServiceBookingReducer,
    TherapistReducer,
    MediaReducer,
    EditServiceBookingReducer,
    UserReducer,
  },
  devTools: {
    trace: true,
    traceLimit: 30,
  },
});

export default store;
