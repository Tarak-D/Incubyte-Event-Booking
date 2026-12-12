const inrFormatter = new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
})

export function formatCurrency(value: number | string): string {
  return inrFormatter.format(typeof value === 'number' ? value : Number(value))
}
