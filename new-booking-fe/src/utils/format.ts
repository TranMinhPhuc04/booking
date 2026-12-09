export const formatDuration = (duration: string) => `${duration} mins`
export const formatPrice = (price: string | number) => `$${Number(price).toFixed(2)}`

export const formatCurrency = (amount: any) => {
  if (Number.isNaN(amount) || amount === null || amount === undefined || amount === '') return '$0'

  // Convert to number and ensure it's valid
  const numAmount = Number(amount)
  if (Number.isNaN(numAmount)) return '$0'

  // Handle zero case explicitly
  if (numAmount === 0) return '$0'

  return numAmount.toLocaleString('en-US', {
    style: 'currency',
    currency: 'USD',
    minimumFractionDigits: 0,
    maximumFractionDigits: 2
  })
}

export default formatCurrency

// Function để format số điện thoại - thêm + nếu không bắt đầu bằng 0 hoặc +
export const formatPhoneNumber = (phone: string) => {
  if (!phone) return ''

  // Nếu đã có dấu + thì không thêm nữa
  if (phone.startsWith('+')) {
    return phone
  }

  // Nếu không bắt đầu bằng 0 thì thêm + vào đầu
  if (!phone.startsWith('0')) {
    return `+${phone}`
  }

  return phone
}
