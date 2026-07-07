import type { QuoteInput } from "@/lib/validations/schemas";

export interface QuoteCalculationResult {
  lineItems: Array<{
    description: string;
    quantity: number;
    unit_price: number;
    total: number;
  }>;
  subtotal: number;
  vat_rate: number;
  vat_amount: number;
  total: number;
  breakdown: Record<string, unknown>;
}

const VAT_RATE = 20;

// Default UK pricing rules for Shine Bright Window Cleaning
const PRICING = {
  window_cleaning: {
    house_base: 45,
    flat_base: 35,
    bungalow_base: 40,
    commercial_base: 120,
    per_bedroom: 8,
    access_multipliers: { easy: 1, standard: 1, difficult: 1.25, ladder_required: 1.4 },
    frequency_discounts: { one_off: 0, monthly: 0.1, quarterly: 0.05, biannual: 0.03, annual: 0 },
  },
  gutter_cleaning: {
    house_base: 85,
    flat_base: 70,
    bungalow_base: 70,
    commercial_base: 200,
    access_multipliers: { easy: 1, standard: 1, difficult: 1.3, ladder_required: 1.5 },
    frequency_discounts: { one_off: 0, monthly: 0.08, quarterly: 0, biannual: 0, annual: 0 },
  },
  pressure_washing: {
    per_sqm: 3.5,
    min_charge: 120,
    access_multipliers: { easy: 1, standard: 1.1, difficult: 1.3, ladder_required: 1.3 },
    frequency_discounts: { one_off: 0, monthly: 0, quarterly: 0, biannual: 0, annual: 0 },
  },
  roof_cleaning: {
    house_base: 350,
    flat_base: 280,
    bungalow_base: 280,
    commercial_base: 800,
    access_multipliers: { easy: 1, standard: 1.15, difficult: 1.4, ladder_required: 1.5 },
    frequency_discounts: { one_off: 0, monthly: 0, quarterly: 0, biannual: 0.05, annual: 0 },
  },
  commercial: {
    hourly_rate: 55,
    min_hours: 2,
    access_multipliers: { easy: 1, standard: 1, difficult: 1.2, ladder_required: 1.3 },
    frequency_discounts: { one_off: 0, monthly: 0.12, quarterly: 0.08, biannual: 0, annual: 0 },
  },
  residential_subscription: {
    house_base: 38,
    flat_base: 30,
    bungalow_base: 35,
    monthly_discount: 0.15,
    access_multipliers: { easy: 1, standard: 1, difficult: 1.2, ladder_required: 1.3 },
    frequency_discounts: { one_off: 0, monthly: 0.15, quarterly: 0, biannual: 0, annual: 0 },
  },
} as const;

function getBasePrice(
  service: QuoteInput["service_type"],
  propertyType: QuoteInput["property_type"]
): number {
  const rules = PRICING[service];
  const key = `${propertyType}_base` as keyof typeof rules;
  if (key in rules && typeof rules[key] === "number") {
    return rules[key] as number;
  }
  if ("house_base" in rules) return rules.house_base as number;
  return 0;
}

export function calculateQuote(input: QuoteInput): QuoteCalculationResult {
  const rules = PRICING[input.service_type];
  const accessMultiplier =
    rules.access_multipliers[input.access_difficulty] ?? 1;
  const freqDiscount =
    rules.frequency_discounts[
      input.frequency as keyof typeof rules.frequency_discounts
    ] ?? 0;

  const lineItems: QuoteCalculationResult["lineItems"] = [];
  let subtotal = 0;

  switch (input.service_type) {
    case "window_cleaning":
    case "gutter_cleaning":
    case "roof_cleaning":
    case "residential_subscription": {
      const base = getBasePrice(input.service_type, input.property_type);
      const bedrooms = input.bedrooms ?? 3;
      const bedroomCharge =
        input.service_type === "window_cleaning" ||
        input.service_type === "residential_subscription"
          ? (bedrooms - 2) * (PRICING.window_cleaning.per_bedroom ?? 0)
          : 0;
      const raw = (base + Math.max(0, bedroomCharge)) * accessMultiplier;
      const discounted = raw * (1 - freqDiscount);
      lineItems.push({
        description: `${input.service_type.replace(/_/g, " ")} — ${input.property_type} (${input.frequency.replace(/_/g, " ")})`,
        quantity: 1,
        unit_price: Math.round(discounted * 100) / 100,
        total: Math.round(discounted * 100) / 100,
      });
      subtotal = discounted;
      break;
    }
    case "pressure_washing": {
      const sqm = input.sqm ?? 40;
      const raw = Math.max(
        sqm * PRICING.pressure_washing.per_sqm,
        PRICING.pressure_washing.min_charge
      );
      const discounted = raw * accessMultiplier * (1 - freqDiscount);
      lineItems.push({
        description: `Pressure washing — ${sqm} sqm`,
        quantity: sqm,
        unit_price: PRICING.pressure_washing.per_sqm,
        total: Math.round(discounted * 100) / 100,
      });
      subtotal = discounted;
      break;
    }
    case "commercial": {
      const hours = input.commercial_hours ?? PRICING.commercial.min_hours;
      const raw = hours * PRICING.commercial.hourly_rate * accessMultiplier;
      const discounted = raw * (1 - freqDiscount);
      lineItems.push({
        description: `Commercial cleaning — ${hours} hours @ £${PRICING.commercial.hourly_rate}/hr`,
        quantity: hours,
        unit_price: PRICING.commercial.hourly_rate,
        total: Math.round(discounted * 100) / 100,
      });
      subtotal = discounted;
      break;
    }
  }

  // Postcode area premium (central London)
  const premiumPostcodes = ["SW", "W1", "WC", "EC", "SE1"];
  const areaPrefix = input.postcode?.slice(0, 2).toUpperCase() ?? "";
  if (premiumPostcodes.some((p) => areaPrefix.startsWith(p))) {
    const premium = subtotal * 0.1;
    lineItems.push({
      description: "Central London area premium (10%)",
      quantity: 1,
      unit_price: Math.round(premium * 100) / 100,
      total: Math.round(premium * 100) / 100,
    });
    subtotal += premium;
  }

  subtotal = Math.round(subtotal * 100) / 100;
  const vat_amount = Math.round(subtotal * (VAT_RATE / 100) * 100) / 100;
  const total = Math.round((subtotal + vat_amount) * 100) / 100;

  return {
    lineItems,
    subtotal,
    vat_rate: VAT_RATE,
    vat_amount,
    total,
    breakdown: {
      service: input.service_type,
      property_type: input.property_type,
      frequency: input.frequency,
      access_difficulty: input.access_difficulty,
      access_multiplier: accessMultiplier,
      frequency_discount: freqDiscount,
      bedrooms: input.bedrooms,
      sqm: input.sqm,
      commercial_hours: input.commercial_hours,
      postcode: input.postcode,
    },
  };
}

export function estimateLeadValue(
  serviceType: QuoteInput["service_type"],
  propertyType: QuoteInput["property_type"] = "house"
): number {
  const result = calculateQuote({
    service_type: serviceType,
    property_type: propertyType,
    frequency: "one_off",
    access_difficulty: "standard",
    bedrooms: 3,
  });
  return result.total;
}
