const formatDuration = (minutes: string) => `${minutes} mins`
const formatPrice = (price: number) => `$${price.toFixed(2)}`

export { formatDuration, formatPrice }
