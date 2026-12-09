import { createAsyncThunk, createSlice, type PayloadAction } from '@reduxjs/toolkit'
import { servicesService } from '@/services'
import { type ServicesState, type ServiceEntity, type GroupEntity } from '@/types'
import { dayjsWithTz } from '@/utils'
import _ from 'lodash'

const initialState: ServicesState = {
  servicesByGroupId: [],
  selectedServices: [],
  selectedGroupIds: [],
  summary: {
    totalPrice: 0,
    totalMinutes: 0,
    serviceCount: 0
  },
  loading: 'idle',
  servicesLoading: 'idle',
  error: null
}

export const fetchServiceGroupsByLocationId = createAsyncThunk(
  'services-group/fetchByLocation',
  async ({ locationId, query }: { locationId: string; query?: any }) => {
    const response = await servicesService.getServiceGroupByLocationId(locationId, query)
    return response
  }
)

export const fetchServicesByGroupId = createAsyncThunk(
  'services/fetchByGroupId',
  async ({ groupId = '', locationId = '' }: { groupId?: string; locationId?: string }) => {
    const response = await servicesService.getServicesByServiceGroupId(groupId, locationId)
    return response
  }
)

const servicesSlice = createSlice({
  name: 'services',
  initialState,
  reducers: {
    toggleService: (state, action: PayloadAction<ServiceEntity>) => {
      const service = action.payload
      const index = state.selectedServices.findIndex((s) => s.id === service.id)

      if (index > -1) {
        // Remove service if already selected
        state.selectedServices.splice(index, 1)

        // Check if any other services from the same group are still selected
        const hasOtherServicesFromGroup = _.some(
          state.selectedServices,
          (s) => s.service_group_id === service.service_group_id
        )

        // If no other services from this group are selected, remove group ID
        if (!hasOtherServicesFromGroup) {
          state.selectedGroupIds = _.without(state.selectedGroupIds, service.service_group_id)
        }
      } else {
        // Add service if not selected với selectedDate = today
        const serviceWithDate: ServiceEntity = {
          ...service,
          selectedDate: dayjsWithTz().format('YYYY-MM-DD')
        }
        state.selectedServices.push(serviceWithDate)

        // Add group ID to selectedGroupIds if not already present
        if (!_.includes(state.selectedGroupIds, service.service_group_id)) {
          state.selectedGroupIds.push(service.service_group_id)
        }
      }

      // Recalculate summary
      state.summary = {
        totalPrice: _.sumBy(state.selectedServices, (item) => Number(item.price || 0)),
        totalMinutes: _.sumBy(state.selectedServices, (item) => parseInt(item.duration || '0', 10)),
        serviceCount: state.selectedServices.length
      }
    },

    clearSelectedServices: (state) => {
      state.selectedServices = []
      state.selectedGroupIds = []
      state.summary = {
        totalPrice: 0,
        totalMinutes: 0,
        serviceCount: 0
      }
    },

    updateServiceDate: (state, action: PayloadAction<{ serviceId: string; selectedDate: string }>) => {
      const { serviceId, selectedDate } = action.payload
      const service = state.selectedServices.find((s) => s.id === serviceId)
      if (service) {
        service.selectedDate = selectedDate
      }
    }
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchServiceGroupsByLocationId.pending, (state) => {
        state.loading = 'pending'
        state.error = null
      })
      .addCase(fetchServiceGroupsByLocationId.fulfilled, (state, action: PayloadAction<GroupEntity[]>) => {
        state.loading = 'succeeded'
        state.servicesByGroupId = action.payload
      })
      .addCase(fetchServiceGroupsByLocationId.rejected, (state, action) => {
        state.loading = 'failed'
        state.error = action.error.message || 'Unknown error'
      })
      .addCase(fetchServicesByGroupId.pending, (state) => {
        state.servicesLoading = 'pending'
        state.error = null
      })
      .addCase(fetchServicesByGroupId.fulfilled, (state) => {
        state.servicesLoading = 'succeeded'
      })
      .addCase(fetchServicesByGroupId.rejected, (state, action) => {
        state.servicesLoading = 'failed'
        state.error = action.error.message || 'Unknown error'
      })
  }
})

export const { toggleService, clearSelectedServices, updateServiceDate } = servicesSlice.actions
export default servicesSlice.reducer
