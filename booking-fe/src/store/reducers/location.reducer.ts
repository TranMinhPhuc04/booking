import { createSlice, PayloadAction } from '@reduxjs/toolkit'
import { reject, get, findIndex, uniqBy } from 'lodash'
import { InitialStateLocationType } from '../types'
import { Location } from '../../types/pages/location'
import { loadFromLocalStorage, saveToLocalStorage, removeFromLocalStorage } from '../../helpers/storage'

const initialState: InitialStateLocationType = {
  locationSelected: loadFromLocalStorage<Location | null>('locationSelected', null),
  currentLocation: loadFromLocalStorage<Location[]>('currentLocation', [])
}

const locationReducer = createSlice({
  name: 'location',
  initialState,
  reducers: {
    setLocationSelected: (state, action: PayloadAction<Location>) => {
      state.locationSelected = action.payload
      saveToLocalStorage('locationSelected', state.locationSelected)

      const isExist = findIndex(state.currentLocation, { id: action.payload.id }) !== -1

      if (!isExist) {
        state.currentLocation.push(action.payload)
        state.currentLocation = uniqBy(state.currentLocation, 'id')
        saveToLocalStorage('currentLocation', state.currentLocation)
      }
    },

    clearLocationSelected: (state, action: PayloadAction<Location>) => {
      state.locationSelected = null
      state.currentLocation = reject(state.currentLocation, { id: get(action, 'payload.id', '') })

      saveToLocalStorage('locationSelected', state.locationSelected)
      saveToLocalStorage('currentLocation', state.currentLocation)
    },

    resetLocationState: (state) => {
      state.locationSelected = null
      state.currentLocation = []

      removeFromLocalStorage('locationSelected')
      removeFromLocalStorage('currentLocation')
    },
    clearAll: () => initialState // Reset to initial state
  }
})

export const { setLocationSelected, clearLocationSelected, resetLocationState, clearAll } = locationReducer.actions

export default locationReducer.reducer
