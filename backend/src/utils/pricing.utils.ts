/**
 * Calculate commission amount
 */
export function calculateCommission(
  totalPrice: number,
  commissionPercent: number,
): number {
  return Math.round((totalPrice * commissionPercent) / 100 * 100) / 100;
}
