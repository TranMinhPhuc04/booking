export const formatServiceName = (name, maxLength = 15) => {
  if (!name) return '';
  return name.length > maxLength ? `${name.substring(0, maxLength)}...` : name;
};

export const formatPrice = price => {
  if (!price) return '0.00';
  return Number.parseFloat(price).toFixed(2);
};

/**
 * Pads a number with leading zeros to ensure it has at least 2 digits
 * @param {number|string} n - The number to pad
 * @returns {string} - The padded number as a string
 */
export const pad = n => {
  return n.toString().padStart(2, '0');
};
