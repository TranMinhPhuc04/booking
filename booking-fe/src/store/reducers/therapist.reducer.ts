import { createSlice, PayloadAction } from '@reduxjs/toolkit'
import { TherapistState } from '../types'
import { loadFromLocalStorage, saveToLocalStorage, removeFromLocalStorage } from '../../helpers/storage'
import moment from 'moment'
import { SelectedServiceItem, Service } from '../../types/pages/therapist'

const initialState: TherapistState = {
  selectedServices: loadFromLocalStorage<SelectedServiceItem[]>('therapistSelected', []),
  rosterTherapist: [],
  therapistTimeSlots: {}
}

interface IToggleServiceItemPayload extends SelectedServiceItem {
  label: string
  status: string
  type: 'any' | 'named'
}

const therapistSlice = createSlice({
  name: 'therapist',
  initialState,
  reducers: {
    toggleServiceItem: (state, action: PayloadAction<IToggleServiceItemPayload>) => {
      const { therapistId, serviceId, label, type } = action.payload
      const newFromTime = moment(label, 'hh:mm A D MMM YYYY')

      // Nếu là Any Professional, check service đã tồn tại chưa (cùng ngày)
      if (type === 'any') {
        const existingIndex = state.selectedServices.findIndex(
          (item) =>
            item.serviceId === serviceId && item.type === 'any' && moment(item.fromTime).isSame(newFromTime, 'day')
        )

        if (existingIndex !== -1) {
          const existingFromTime = moment(state.selectedServices[existingIndex].fromTime)

          // Nếu cùng exact time slot thì xóa đi (unselect)
          if (existingFromTime.isSame(newFromTime, 'minute')) {
            state.selectedServices.splice(existingIndex, 1)
            saveToLocalStorage('therapistSelected', state.selectedServices)
            return
          } else {
            // Nếu khác time slot thì replace (chỉ cho phép 1 slot per service)
            const toTime = newFromTime
              .clone()
              .add(action.payload.serviceDuration || 60, 'minutes')
              .format('YYYY-MM-DD HH:mm:ss')

            state.selectedServices[existingIndex] = {
              ...action.payload,
              fromTime: newFromTime.format('YYYY-MM-DD HH:mm:ss'),
              toTime
            }
            saveToLocalStorage('therapistSelected', state.selectedServices)
            return
          }
        }
      } else {
        // Logic cho named therapist
        // Trước tiên check xem có Any Professional booking của cùng therapist + cùng service + cùng ngày không
        const anyProfessionalIndex = state.selectedServices.findIndex(
          (item) =>
            item.therapistId === therapistId &&
            item.serviceId === serviceId &&
            item.type === 'any' &&
            moment(item.fromTime).isSame(newFromTime, 'day')
        )

        // Nếu có Any Professional booking của cùng therapist + cùng service + cùng ngày, xóa nó đi (replacement)
        if (anyProfessionalIndex !== -1) {
          state.selectedServices.splice(anyProfessionalIndex, 1)
        }

        // Sau đó check named booking cũ
        const existingIndex = state.selectedServices.findIndex(
          (item) =>
            item.therapistId === therapistId &&
            item.serviceId === serviceId &&
            moment(item.fromTime).isSame(newFromTime, 'day')
        )

        if (existingIndex !== -1) {
          const existingFromTime = moment(state.selectedServices[existingIndex].fromTime)

          if (existingFromTime.isSame(newFromTime, 'minute')) {
            state.selectedServices.splice(existingIndex, 1)
            saveToLocalStorage('therapistSelected', state.selectedServices)
            return
          } else {
            const toTime = newFromTime
              .clone()
              .add(action.payload.serviceDuration || 60, 'minutes')
              .format('YYYY-MM-DD HH:mm:ss')

            state.selectedServices[existingIndex] = {
              ...action.payload,
              fromTime: newFromTime.format('YYYY-MM-DD HH:mm:ss'),
              toTime
            }
            saveToLocalStorage('therapistSelected', state.selectedServices)
            return
          }
        }
      }

      // Đã loại bỏ kiểm tra giới hạn 3 services

      // Thêm service mới
      const toTime = newFromTime
        .clone()
        .add(action.payload.serviceDuration || 60, 'minutes')
        .format('YYYY-MM-DD HH:mm:ss')

      state.selectedServices.push({
        ...action.payload,
        fromTime: newFromTime.format('YYYY-MM-DD HH:mm:ss'),
        toTime
      })

      saveToLocalStorage('therapistSelected', state.selectedServices)
    },

    setServiceTime: (state, action: PayloadAction<{ therapistId: string; serviceId: string; fromTime: string }>) => {
      const { therapistId, serviceId, fromTime } = action.payload
      const service = state.selectedServices.find(
        (item) => item.therapistId === therapistId && item.serviceId === serviceId
      )

      if (service) {
        service.fromTime = fromTime
        const toTime = moment(fromTime)
          .add(service.serviceDuration || 60, 'minutes')
          .format('YYYY-MM-DD HH:mm:ss')

        service.toTime = toTime

        saveToLocalStorage('therapistSelected', state.selectedServices)
      }
    },

    setSelectedServices: (state, action: PayloadAction<SelectedServiceItem[]>) => {
      state.selectedServices = action.payload
      saveToLocalStorage('therapistSelected', state.selectedServices)
    },

    setRosterTherapist: (state, action) => {
      state.rosterTherapist = action.payload
    },

    cleartherapistSelected: (state) => {
      state.selectedServices = []
      removeFromLocalStorage('therapistSelected')
    },

    clearAll: () => initialState,

    setTherapistTimeSlots: (
      state,
      action: PayloadAction<{
        therapistId: string
        date: string
        serviceId: string
        timeSlots: Array<{ time: string; isAvailable: boolean }>
        service: Service
      }>
    ) => {
      const { therapistId, date, serviceId, timeSlots, service } = action.payload

      if (!state.therapistTimeSlots[therapistId]) {
        state.therapistTimeSlots[therapistId] = {}
      }
      if (!state.therapistTimeSlots[therapistId][date]) {
        state.therapistTimeSlots[therapistId][date] = {}
      }

      state.therapistTimeSlots[therapistId][date][serviceId] = { timeSlots, service }
    }
  }
})

export const {
  toggleServiceItem,
  setServiceTime,
  setSelectedServices,
  setRosterTherapist,
  cleartherapistSelected,
  clearAll,
  setTherapistTimeSlots
} = therapistSlice.actions

export default therapistSlice.reducer
