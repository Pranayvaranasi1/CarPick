const dollars = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
  maximumFractionDigits: 0,
});
const wholeNumber = new Intl.NumberFormat("en-US");

export function formatPrice(price: number): string {
  return dollars.format(price);
}

export function formatMileage(mileage: number): string {
  return `${wholeNumber.format(mileage)} miles`;
}
