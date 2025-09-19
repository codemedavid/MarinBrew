/**
 * Format a number as Philippine Peso currency
 */
export function formatCurrency(amount: number): string {
  return new Intl.NumberFormat('en-PH', {
    style: 'currency',
    currency: 'PHP',
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  }).format(amount);
}

/**
 * Parse a currency string back to a number
 */
export function parseCurrency(currencyString: string): number {
  return parseFloat(currencyString.replace(/[₱,\s]/g, '')) || 0;
}

/**
 * Format a number with peso sign (₱) without locale formatting
 */
export function formatPeso(amount: number): string {
  return `₱${amount.toFixed(2)}`;
}
