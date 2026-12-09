import { createSlice } from '@reduxjs/toolkit';

const initialState = {
  therapist: {
    id: null,
    firstName: '',
    lastName: '',
    dateOfBirth: '',
    gender: '',
    avatar: null,
    paymentMethod: '',
    accountNumber: '',
    bankName: '',
    swiftCode: '',
    isVerified: false,
    specialty: '',
    contact: {
      email: '',
      phoneNumber: '',
    },
    skills: null,
    yearsOfExperience: 0,
    certificationDetails: '',
    status: '',
    availability: {},
    ratePerHour: 0,
    workingType: '',
    color: '',
    username: '',
    email: '',
    name: '',
    locations: [],
    services: [],
  },
};

export const therapistReducer = createSlice({
  name: 'therapist',
  initialState,
  reducers: {
    setTherapist: (state, action) => {
      state.therapist = action.payload;
    },
  },
});

export const {
  setTherapist
} = therapistReducer.actions;

export default therapistReducer.reducer;
