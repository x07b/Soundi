import { z } from "zod";

export type Currency = "TND" | "EUR";

const minorUnits = z.string().regex(/^[1-9]\d{0,9}$/).transform(Number).pipe(
  z.number().int().positive().max(2_147_483_647),
);

export function getPrices() {
  return {
    TND: getPrice("TND", process.env.SOUNDI_PRICE_TND),
    EUR: getPrice("EUR", process.env.SOUNDI_PRICE_EUR),
  };
}

function getPrice(currency: Currency, value?: string) {
  const result = minorUnits.safeParse(value);
  if (!result.success) return null;
  const amount = result.data;
  const label = new Intl.NumberFormat("en", { style: "currency", currency, currencyDisplay: "code" })
    .format(amount / (currency === "TND" ? 1000 : 100));
  return { amount, label };
}
