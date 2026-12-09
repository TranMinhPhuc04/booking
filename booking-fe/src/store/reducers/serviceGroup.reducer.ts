import { createSlice, PayloadAction } from '@reduxjs/toolkit'
import { ServiceGroupState } from '../types'
import { ServiceGroup } from '../../types/pages/service'
import { loadFromLocalStorage, saveToLocalStorage, removeFromLocalStorage } from '../../helpers/storage'
import { findIndex, get, reject, uniqBy } from 'lodash'

const initialState: ServiceGroupState = {
  servicesSelected: loadFromLocalStorage<ServiceGroup | null>('servicesSelected', null),
  currentServices: loadFromLocalStorage<ServiceGroup[]>('currentServices', [])
}

const serviceGroup = createSlice({
  name: 'serviceGroup',
  initialState,
  reducers: {
    setServicesSelected: (state, action: PayloadAction<ServiceGroup>) => {
      state.servicesSelected = action.payload
      saveToLocalStorage('servicesSelected', state.servicesSelected)
      const isExist = findIndex(state.currentServices, { id: action.payload.id }) !== -1
      if (!isExist) {
        state.currentServices.push(action.payload)
        state.currentServices = uniqBy(state.currentServices, 'id')
        saveToLocalStorage('currentServices', state.currentServices)
      }
    },

    clearServicesSelected: (state, action: PayloadAction<ServiceGroup>) => {
      state.servicesSelected = null
      state.currentServices = reject(state.currentServices, { id: get(action, 'payload.id', '') })

      saveToLocalStorage('servicesSelected', state.servicesSelected)
      saveToLocalStorage('currentServices', state.currentServices)
    },

    resetServicesState: (state) => {
      state.servicesSelected = null
      state.currentServices = []

      removeFromLocalStorage('servicesSelected')
      removeFromLocalStorage('currentServices')
    },
    clearAll: () => initialState // Reset to initial state
  }
})

export const { setServicesSelected, clearServicesSelected, resetServicesState } = serviceGroup.actions

export default serviceGroup.reducer
