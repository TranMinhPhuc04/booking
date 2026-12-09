import { configureStore } from '@reduxjs/toolkit'
import { LocationReducer, ServiceGroupReducer, TherapistReducer, BookingDetailReducer } from './reducers'

const store = configureStore({
  reducer: {
    LocationReducer,
    ServiceGroupReducer,
    TherapistReducer,
    BookingDetailReducer
  }
})

export const clearAllStore = () => {
  store.dispatch({ type: 'bookingDetail/clearAll' })
  store.dispatch({ type: 'location/clearAll' })
  store.dispatch({ type: 'serviceGroup/clearAll' })
  store.dispatch({ type: 'therapist/clearAll' })
}
export default store
