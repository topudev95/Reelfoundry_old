export const STRIPE_TIERS = {
  Starter: {
    price_id: "price_1TbiXtLVxMrKdbzMat4uQvdp",
    product_id: "prod_UauMEORmTVuEUF",
  },
  Studio: {
    price_id: "price_1TbiX4LVxMrKdbzMfSWBnGfY",
    product_id: "prod_UauLvhuyl320uc",
  },
  Agency: {
    price_id: "price_1TbiYYLVxMrKdbzMNitaD3pH",
    product_id: "prod_UauNeNgL3WGFyG",
  },
} as const;

export type TierName = keyof typeof STRIPE_TIERS;

export function tierFromPriceId(priceId: string | null | undefined): TierName | null {
  if (!priceId) return null;
  for (const [name, t] of Object.entries(STRIPE_TIERS)) {
    if (t.price_id === priceId) return name as TierName;
  }
  return null;
}