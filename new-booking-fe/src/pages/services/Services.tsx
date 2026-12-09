// src/pages/services/Services.tsx
import { useMemo, useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { Tabs, Tab, Checkbox, CircularProgress } from '@mui/material'
import { Search, Clock } from 'feather-icons-react'
import { HeaderBack, Input, Button } from '@/components'
import { useAppSelector, useAppDispatch } from '@/store'
import { toggleService, fetchServicesByGroupId } from '@/store/slice'
import { type ServiceEntity } from '@/types'
import { formatCurrency, formatDuration } from '@/utils'
import useMobile from '@/hooks/useMobile'
import feature from '@/assets/imgs/featured.png'
import { Mouse } from '@mui/icons-material'

const ServiceRow = ({
  item,
  isSelected,
  onToggle
}: {
  item: ServiceEntity
  isSelected: boolean
  onToggle: () => void
}) => (
  <div
    className='flex items-center py-4 px-8 gap-4 cursor-pointer'
    role='button'
    tabIndex={0}
    onClick={onToggle}
    onKeyDown={(e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault()
        onToggle()
      }
    }}
  >
    <div className='flex flex-col flex-1 gap-2 items-start'>
      <div className='text-[18px] text-left'>{item.name}</div>
      <div className='flex items-center gap-2 mt-1 text-gray-600 text-sm'>
        <Clock size={18} />
        <span className='text-gray-600'>{formatDuration(item.duration)}</span>
        <span>•</span>
        <span className='text-black'>{formatCurrency(item.price)}</span>
      </div>
    </div>
    <Checkbox
      checked={isSelected}
      sx={{
        color: '#d1d5db',
        width: '20px',
        height: '20px',
        borderRadius: '6px',
        '&.Mui-checked': {
          color: '#f97316'
        }
      }}
    />
  </div>
)

const Services = () => {
  const navigate = useNavigate()
  const [tab, setTab] = useState<string>('all')
  const [search, setSearch] = useState('')
  const [servicesByTab, setServicesByTab] = useState<Record<string, ServiceEntity[]>>({})
  const dispatch = useAppDispatch()
  const isMobile = useMobile()
  const { servicesByGroupId, selectedServices, summary, servicesLoading } = useAppSelector((s) => s.services)
  const { selectedLocation } = useAppSelector((s) => s.booking)
  // Fetch services based on selected tab
  const fetchServicesByTab = async (selectedTab: string) => {
    // Kiểm tra xem tab này đã có services chưa
    if (servicesByTab[selectedTab]) {
      return // Đã có data, không cần fetch lại
    }

    if (selectedTab === 'all') {
      // Tab "All services" - gọi API một lần để lấy tất cả services
      if (servicesByGroupId.length === 0) return

      try {
        // Gọi API một lần để lấy tất cả services
        const result = await dispatch(
          fetchServicesByGroupId({
            locationId: selectedLocation?.id || ''
          })
        )
        // Lưu vào state local theo tab
        setServicesByTab((prev) => ({
          ...prev,
          [selectedTab]: result.payload || []
        }))
      } catch (error) {
        console.error('Error fetching all services:', error)
      }
    } else {
      // Tab service group cụ thể - chỉ fetch services của group đó
      const tabIndex = parseInt(selectedTab.replace('tab-', ''))
      const selectedGroup = servicesByGroupId[tabIndex]

      if (!selectedGroup) return

      try {
        const result = await dispatch(
          fetchServicesByGroupId({
            groupId: selectedGroup.id,
            locationId: selectedLocation?.id || ''
          })
        )

        // Lưu vào state local theo tab
        setServicesByTab((prev) => ({
          ...prev,
          [selectedTab]: result.payload || []
        }))
      } catch (error) {
        console.error('Error fetching services for group:', error)
      }
    }
  }

  // Fetch services khi component mount hoặc khi servicesByGroupId thay đổi
  useEffect(() => {
    if (selectedLocation?.id) {
      fetchServicesByTab('all')
    }
  }, [selectedLocation?.id])

  // Fetch services khi chọn tab
  const handleTabChange = (_e: any, newTab: string) => {
    setTab(newTab)

    // Chỉ fetch nếu chưa có data cho tab này và có location
    if (servicesByGroupId.length > 0 && !servicesByTab[newTab] && selectedLocation?.id) {
      fetchServicesByTab(newTab)
    }
  }

  // Build tabs from servicesByGroupId array
  const dynamicCategories = useMemo(() => {
    const totalSelected = selectedServices.length

    return [
      { id: 'all', label: 'All services', selectedCount: totalSelected },
      ...servicesByGroupId.map((group, index) => ({
        id: `tab-${index}`,
        label: group.name,
        selectedCount: selectedServices.filter((s) => s.service_group_id === group.id).length
      }))
    ]
  }, [servicesByGroupId, selectedServices])

  // Get services based on selected tab and search
  const filteredServices = useMemo(() => {
    const currentTabServices = servicesByTab[tab] || []
    let services: ServiceEntity[] = currentTabServices

    const searchLower = search.toLowerCase().trim()
    if (searchLower) {
      services = services.filter((s) => s.name.toLowerCase().includes(searchLower))
    }

    return services
  }, [tab, servicesByTab, search])

  // Group services by service group for "All services" tab
  const groupedServices = useMemo(() => {
    if (tab !== 'all') return null

    const groups: Record<string, { group: any; services: ServiceEntity[] }> = {}

    filteredServices.forEach((service) => {
      const groupId = service.service_group_id
      if (!groups[groupId]) {
        const group = servicesByGroupId.find((g) => g.id === groupId)
        groups[groupId] = {
          group: group || { id: groupId, name: 'Unknown Group' },
          services: []
        }
      }
      groups[groupId].services.push(service)
    })

    return Object.values(groups)
  }, [tab, filteredServices, servicesByGroupId])

  const handleServiceToggle = (service: ServiceEntity) => {
    // Lưu service được chọn lên Redux
    dispatch(toggleService(service))
  }

  const handleContinue = async () => {
    navigate('/therapists')
  }

  return (
    <div className='flex flex-col w-full h-full px-4 pt-4 items-center'>
      <div className='flex-1 overflow-hidden space-y-6 mt-6  w-full max-w-[1074px]'>
        {/* Header */}
        <HeaderBack title={'Select services'} closeTo='/' />
        <div className='flex flex-col md:flex-row items-center justify-between gap-2'>
          {/* Tabs */}
          <Tabs
            value={tab}
            onChange={handleTabChange}
            variant='scrollable'
            scrollButtons='auto'
            sx={{
              borderRadius: '10px',
              backgroundColor: { md: '#FAFAFA' },
              width: {
                md: '70%'
              },
              '& .MuiTabs-root': {
                justifyContent: 'center',
                alignItems: 'center'
              },
              '& .MuiTabs-scrollableX': {
                display: 'flex',
                alignItems: 'center'
              },
              '& .MuiTab-root': {
                textTransform: 'none',
                fontWeight: 600,
                display: 'flex',
                height: '36px',
                padding: '8px 12px',
                justifyContent: 'center',
                alignItems: 'center',
                borderRadius: '6px',
                marginRight: '8px',
                minHeight: 'unset',
                '&.Mui-selected': {
                  backgroundColor: '#FEF3EC',
                  color: '#f97316', // orange-500
                  '&:hover': {
                    backgroundColor: '#FEF3EC'
                  }
                },
                '&:not(.Mui-selected)': {
                  color: '#6b7280', // gray-500
                  '&:hover': {
                    backgroundColor: '#f3f4f6' // gray-100
                  }
                }
              },
              '& .MuiTabs-indicator': {
                display: 'none' // Hide the bottom indicator
              }
            }}
          >
            {dynamicCategories.map((c) => (
              <Tab
                key={c.id}
                value={c.id}
                label={
                  <div className='flex items-center gap-2'>
                    <span className='font-semibold'>{c.label}</span>
                    {c.selectedCount > 0 && (
                      <div className='flex items-center justify-center w-5 h-5 text-xs font-medium rounded-full border'>
                        {c.selectedCount}
                      </div>
                    )}
                  </div>
                }
              />
            ))}
          </Tabs>

          {/* Search input */}
          <div className='w-full md:w-1/5'>
            <Input
              placeholder='Search service'
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              icon={<Search size={18} />}
              iconPosition='start'
              fullWidth
            />
          </div>
        </div>

        <div className='overflow-y-auto max-h-[640px] h-full pb-28 hide-scrollbar md:max-w-[40%] relative'>
          {servicesLoading === 'pending' ? (
            <div className='py-10 flex flex-col items-center justify-center gap-3'>
              <CircularProgress size={40} sx={{ color: '#f97316' }} />
              <span className='text-gray-500 text-sm'>Loading services...</span>
            </div>
          ) : filteredServices.length === 0 ? (
            <div className='py-10 text-center text-gray-500'>No services found</div>
          ) : tab === 'all' && groupedServices ? (
            // Render grouped services for "All services" tab
            groupedServices.map(({ group, services }) => (
              <div key={group.id} className='mb-8'>
                <div className='flex items-center gap-3 py-1 mb-3'>
                  <img src={feature} alt={group.name} className='w-8 h-8' />
                  <h3 className='text-lg font-semibold text-gray-900'>{group.name}</h3>
                </div>
                {services.map((service) => (
                  <ServiceRow
                    key={service.id}
                    item={service}
                    isSelected={selectedServices.some((s) => s.id === service.id)}
                    onToggle={() => handleServiceToggle(service)}
                  />
                ))}
              </div>
            ))
          ) : (
            // Render regular services for specific group tabs
            filteredServices.map((service) => (
              <ServiceRow
                key={service.id}
                item={service}
                isSelected={selectedServices.some((s) => s.id === service.id)}
                onToggle={() => handleServiceToggle(service)}
              />
            ))
          )}
        </div>
      </div>

      {/* Sticky Footer - chỉ hiển thị trên mobile */}
      {isMobile && (
        <div className='fixed z-99 bottom-0 mx-auto left-0 right-0 border-t border-gray-200 bg-white p-4'>
          <div className='flex items-center justify-between'>
            <div className='flex-1 text-left'>
              <div className='text-lg font-bold text-gray-900'>{formatCurrency(summary.totalPrice)}</div>
              <div className='text-sm text-gray-600'>
                {summary.serviceCount} services · {summary.totalMinutes} mins
              </div>
            </div>
            <Button
              variant='primary'
              disabled={summary.serviceCount === 0}
              onClick={handleContinue}
              className={summary.serviceCount === 0 ? 'bg-gray-400 text-white hover:bg-gray-400' : ''}
            >
              Continue
            </Button>
          </div>
        </div>
      )}
    </div>
  )
}

export default Services
