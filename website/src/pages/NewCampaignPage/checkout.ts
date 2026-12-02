// Shared wireframe credit scenario, not a verified account balance.
export function calculateCheckout(budget: number) {
  const totalMinor = Math.round(budget * 100)
  const creditMinor = Math.min(5000, totalMinor)
  return { totalMinor, creditMinor, dueMinor: Math.max(0, totalMinor - creditMinor) }
}
