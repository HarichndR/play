export function getMinCourtPrice(venue: { courts?: { pricePerHour?: number }[]; pricePerHour?: number }): number | null {
  if (venue.courts?.length) {
    const prices = venue.courts.map((c) => c.pricePerHour).filter((p): p is number => typeof p === 'number' && p > 0);
    if (prices.length) return Math.min(...prices);
  }
  if (venue.pricePerHour) return venue.pricePerHour;
  return null;
}
