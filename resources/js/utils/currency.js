export const getCurrencySymbol = () => {
  // If stored in localStorage, retrieve it synchronously
  return localStorage.getItem('dansolam_currency_symbol') || '£';
};

export const formatPrice = (amount) => {
  const sym = getCurrencySymbol();
  return sym + parseFloat(amount || 0).toLocaleString(undefined, {
    minimumFractionDigits: 0,
    maximumFractionDigits: 2
  });
};

export const checkoutAmount = new Intl.NumberFormat(undefined, {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
}).format;
