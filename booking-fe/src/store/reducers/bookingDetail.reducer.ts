import { createSlice } from '@reduxjs/toolkit'
import { IBookingDetailState } from '../types'

const initialState: IBookingDetailState = {
  details: [],
  roster: []
}

const bookingDetailReducer = createSlice({
  name: 'bookingDetail',
  initialState,
  reducers: {
    setBookingDetails: (state, action) => {
      state.details = action.payload
    },
    setRoster: (state, action) => {
      state.roster = action.payload
    },
    clearAll: () => initialState // Reset to initial state
  }
})

export const { setBookingDetails, clearAll, setRoster } = bookingDetailReducer.actions

export default bookingDetailReducer.reducer
