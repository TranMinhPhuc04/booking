const formatCurrency = amount => {
  // Lấy currency từ localStorage
  const currency = localStorage.getItem('currency') || 'USD';

  if (Number.isNaN(amount) || amount === null || amount === undefined || amount === '') {
    if (currency === 'VND') {
      return '0 ₫';
    }
    return currency === 'AUD' ? 'A$0' : '$0';
  }

  // Convert to number and ensure it's valid
  const numAmount = Number(amount);
  if (Number.isNaN(numAmount)) {
    if (currency === 'VND') {
      return '0 ₫';
    }
    return currency === 'AUD' ? 'A$0' : '$0';
  }

  // Handle zero case explicitly
  if (numAmount === 0) {
    if (currency === 'VND') {
      return '0 ₫';
    }
    return currency === 'AUD' ? 'A$0' : '$0';
  }

  // Nếu là VND, format đặc biệt (không dùng ký hiệu currency, chỉ số với dấu chấm)
  if (currency === 'VND') {
    return (
      numAmount.toLocaleString('vi-VN', {
        minimumFractionDigits: 0,
        maximumFractionDigits: 0,
      }) + ' ₫'
    );
  }

  // Format theo currency và locale tương ứng
  const localeMap = {
    AUD: 'en-AU',
    USD: 'en-US',
  };

  const locale = localeMap[currency] || 'en-US';
  const currencyCode = currency || 'USD';

  return numAmount.toLocaleString(locale, {
    style: 'currency',
    currency: currencyCode,
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  });
};

export default formatCurrency;
