import { configureStore } from '@reduxjs/toolkit'
import { persistStore, persistReducer } from 'redux-persist'
import storage from 'redux-persist/lib/storage' // localStorage
import { combineReducers } from '@reduxjs/toolkit'
import servicesReducer from './slice/servicesSlice'
import bookingReducer from './slice/bookingSlice'
import type { TypedUseSelectorHook } from 'react-redux'
import { useDispatch, useSelector } from 'react-redux'

// Cấu hình persist cho booking slice
const bookingPersistConfig = {
  key: 'booking',
  storage,
  // Chỉ lưu những field cần thiết
  whitelist: ['listServiceBooking', 'selectedLocation']
}

// Cấu hình persist cho services slice
const servicesPersistConfig = {
  key: 'services',
  storage,
  // Chỉ lưu selectedServices và selectedGroupIds
  whitelist: ['selectedServices', 'selectedGroupIds', 'summary']
}

// Cấu hình persist cho root
const persistConfig = {
  key: 'root',
  storage,
  // Persist cả booking và services slice
  whitelist: ['booking', 'services']
}

const rootReducer = combineReducers({
  services: persistReducer(servicesPersistConfig, servicesReducer),
  booking: persistReducer(bookingPersistConfig, bookingReducer)
})

const persistedReducer = persistReducer(persistConfig, rootReducer)

export const store = configureStore({
  reducer: persistedReducer,
  middleware: (getDefaultMiddleware) =>
    getDefaultMiddleware({
      serializableCheck: {
        ignoredActions: ['persist/PERSIST', 'persist/REHYDRATE', 'persist/PAUSE', 'persist/PURGE', 'persist/REGISTER']
      }
    })
})

export const persistor = persistStore(store)

export type RootState = ReturnType<typeof store.getState>
export type AppDispatch = typeof store.dispatch
export const useAppDispatch: () => AppDispatch = useDispatch
export const useAppSelector: TypedUseSelectorHook<RootState> = useSelector
