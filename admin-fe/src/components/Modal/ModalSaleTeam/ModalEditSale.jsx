import React, { useState } from 'react'
import {
  Dialog,
  DialogContent,
  Typography,
  Switch,
  Chip,
  Select,
  MenuItem,
  IconButton,
  Paper,
  Box,
  InputBase
} from '@mui/material'
import DeleteIcon from '@mui/icons-material/Delete'

const orange = '#FF7A00'

const allLocations = ["Liverpool", "Parramatta", "New Zealand"]

const CustomInput = ({ label, value, type = 'text', className = '', onChange, ...props }) => (
  <div className={`${className} w-full`}>
    <Typography className="mb-1 text-gray-600 font-medium" variant="body2">{label}</Typography>
    <InputBase
      value={value}
      type={type}
      onChange={onChange}
      inputProps={{ tabIndex: 0, 'aria-label': label, ...props.inputProps }}
      className="w-full bg-gray-50 rounded-xl px-4 py-3 text-base text-gray-700 focus:outline-none focus:ring-2 focus:ring-orange-300 transition"
      {...props}
    />
  </div>
)

const ModalEditSale = ({ open = true, onClose }) => {
  const [account, setAccount] = useState({
    fullname: 'Ly',
    password: '********',
    email: 'lycysham@gmail.com',
    active: true,
    assignedLocations: ['Liverpool', 'Parramatta']
  })

  const [kpis, setKpis] = useState([
    {
      id: 1,
      location: 'Liverpool',
      month: '07',
      year: '2025',
      target: '500,000,000',
      achieved: '20,000,000',
      saleTarget: '20,00',
      saleTargetValue: '100,000,000',
      reminder: '25'
    },
    {
      id: 2,
      location: 'New Zealand',
      month: '05',
      year: '2025',
      target: '600,000,000',
      achieved: '130,000,000',
      saleTarget: '30,00',
      saleTargetValue: '200,000,000',
      reminder: '15'
    }
  ])

  // Handlers
  const handleAccountChange = (field) => (e) => {
    setAccount((prev) => ({ ...prev, [field]: e.target.value }))
  }
  const handleActiveChange = (e) => {
    setAccount((prev) => ({ ...prev, active: e.target.checked }))
  }
  const handleLocationChange = (e) => {
    setAccount((prev) => ({ ...prev, assignedLocations: e.target.value }))
  }
  const handleKpiChange = (id, field) => (e) => {
    setKpis((prev) => prev.map(kpi => kpi.id === id ? { ...kpi, [field]: e.target.value } : kpi))
  }
  const handleDeleteKpi = (id) => {
    setKpis((prev) => prev.filter(kpi => kpi.id !== id))
  }

  return (
    <Dialog open={open} onClose={onClose} maxWidth="md" fullWidth>
      <DialogContent className="bg-white p-6">
        {/* Account Information */}
        <Typography variant="h6" className="font-bold mb-4">Account Information</Typography>
        <div className="grid grid-cols-2 gap-4 mb-2">
          <CustomInput label="Fullname" value={account.fullname} onChange={handleAccountChange('fullname')} />
          <CustomInput label="Password" value={account.password} type="password" onChange={handleAccountChange('password')} />
        </div>
        <div className="grid grid-cols-2 gap-4 mb-2">
          <CustomInput label="Email" value={account.email} onChange={handleAccountChange('email')} />
          <div className="flex items-center gap-2 mt-7">
            <Typography className="text-gray-700">Active:</Typography>
            <Switch
              checked={account.active}
              onChange={handleActiveChange}
              inputProps={{ 'aria-label': 'Active', tabIndex: 0 }}
              sx={{
                '& .MuiSwitch-switchBase.Mui-checked': {
                  color: orange,
                },
                '& .MuiSwitch-switchBase.Mui-checked + .MuiSwitch-track': {
                  backgroundColor: orange,
                },
              }}
            />
          </div>
        </div>
        <div className="mb-6">
          <Typography className="mb-1 text-gray-700">Assigned Location</Typography>
          <Select
            multiple
            value={account.assignedLocations}
            onChange={handleLocationChange}
            renderValue={(selected) => (
              <Box className="flex gap-2 flex-wrap">
                {selected.map((value) => (
                  <Chip
                    key={value}
                    label={value}
                    sx={{ backgroundColor: orange, color: 'white', borderRadius: '8px' }}
                    size="small"
                  />
                ))}
              </Box>
            )}
            inputProps={{ tabIndex: 0, 'aria-label': 'Assigned Location' }}
            className="w-full bg-gray-50 rounded-xl px-2 py-1 focus:outline-none"
            MenuProps={{
              PaperProps: {
                sx: { borderRadius: '12px' }
              }
            }}
          >
            {allLocations.map((loc) => (
              <MenuItem key={loc} value={loc}>{loc}</MenuItem>
            ))}
          </Select>
        </div>

        {/* Setting up KPIs */}
        {kpis.length > 0 && (
          <>
            <Typography variant="h6" className="font-bold mb-4">Setting up KPIs</Typography>
            <div className="flex justify-end gap-2 mb-2">
              <Select value="all" size="small" className="w-32" disabled>
                <MenuItem value="all">All Months</MenuItem>
              </Select>
              <Select value="all" size="small" className="w-32" disabled>
                <MenuItem value="all">All Years</MenuItem>
              </Select>
            </div>
            {kpis.map((kpi) => (
              <Paper elevation={1} className="rounded-lg p-4 mb-4" key={kpi.id}>
                <div className="flex items-center justify-between mb-2">
                  <Typography variant="subtitle1" className="font-bold" sx={{ color: orange }}>{kpi.location}</Typography>
                  <Typography variant="subtitle2" sx={{ color: orange }}>{kpi.month}/{kpi.year}</Typography>
                  <IconButton aria-label="delete" tabIndex={0} onClick={() => handleDeleteKpi(kpi.id)}>
                    <DeleteIcon sx={{ color: orange }} />
                  </IconButton>
                </div>
                <div className="grid grid-cols-2 gap-4 mb-2">
                  <CustomInput label="KPI Target by Location" value={kpi.target} onChange={handleKpiChange(kpi.id, 'target')} />
                  <CustomInput label="KPI achieved" value={kpi.achieved} onChange={handleKpiChange(kpi.id, 'achieved')} />
                </div>
                <div className="grid grid-cols-3 gap-4 mb-2">
                  <Box className="flex items-center gap-1">
                    <CustomInput label="KPI Target by Sale" value={kpi.saleTarget} onChange={handleKpiChange(kpi.id, 'saleTarget')} />
                    <Typography className="ml-1">%</Typography>
                  </Box>
                  <Box className="flex items-center gap-1">
                    <CustomInput label="" value={kpi.saleTargetValue} onChange={handleKpiChange(kpi.id, 'saleTargetValue')} />
                    <Typography className="ml-1">$</Typography>
                  </Box>
                  <CustomInput label="Reminder in (days)" value={kpi.reminder} onChange={handleKpiChange(kpi.id, 'reminder')} />
                </div>
              </Paper>
            ))}
          </>
        )}
      </DialogContent>
    </Dialog>
  )
}

export default ModalEditSale