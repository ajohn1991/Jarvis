import { z } from "zod";

export const leadSchema = z.object({
  full_name: z.string().min(2, "Name is required"),
  email: z.string().email().optional().or(z.literal("")),
  phone: z.string().optional(),
  source: z.enum([
    "website",
    "email",
    "phone",
    "whatsapp",
    "facebook",
    "google_ads",
    "manual",
    "referral",
  ]),
  service_type: z.enum([
    "window_cleaning",
    "gutter_cleaning",
    "pressure_washing",
    "roof_cleaning",
    "commercial",
    "residential_subscription",
  ]),
  urgency: z.enum(["low", "medium", "high", "urgent"]),
  property_type: z
    .enum(["house", "flat", "bungalow", "commercial", "industrial", "other"])
    .optional(),
  address_line1: z.string().optional(),
  city: z.string().optional(),
  postcode: z.string().optional(),
  message: z.string().optional(),
  estimated_value: z.coerce.number().optional(),
});

export const customerSchema = z.object({
  full_name: z.string().min(2),
  email: z.string().email().optional().or(z.literal("")),
  phone: z.string().optional(),
  address_line1: z.string().optional(),
  address_line2: z.string().optional(),
  city: z.string().optional(),
  postcode: z.string().optional(),
  property_type: z
    .enum(["house", "flat", "bungalow", "commercial", "industrial", "other"])
    .optional(),
  customer_type: z.enum(["residential", "commercial"]).default("residential"),
  notes: z.string().optional(),
});

export const quoteInputSchema = z.object({
  lead_id: z.string().uuid().optional(),
  customer_id: z.string().uuid().optional(),
  service_type: z.enum([
    "window_cleaning",
    "gutter_cleaning",
    "pressure_washing",
    "roof_cleaning",
    "commercial",
    "residential_subscription",
  ]),
  property_type: z.enum([
    "house",
    "flat",
    "bungalow",
    "commercial",
    "industrial",
    "other",
  ]),
  frequency: z.enum([
    "one_off",
    "monthly",
    "quarterly",
    "biannual",
    "annual",
  ]),
  access_difficulty: z.enum(["easy", "standard", "difficult", "ladder_required"]),
  bedrooms: z.coerce.number().min(0).max(20).optional(),
  sqm: z.coerce.number().min(0).optional(),
  commercial_hours: z.coerce.number().min(1).optional(),
  postcode: z.string().optional(),
  notes: z.string().optional(),
});

export const jobSchema = z.object({
  customer_id: z.string().uuid(),
  quote_id: z.string().uuid().optional(),
  lead_id: z.string().uuid().optional(),
  subcontractor_id: z.string().uuid().optional(),
  service_type: z.enum([
    "window_cleaning",
    "gutter_cleaning",
    "pressure_washing",
    "roof_cleaning",
    "commercial",
    "residential_subscription",
  ]),
  title: z.string().min(3),
  description: z.string().optional(),
  address_line1: z.string().optional(),
  city: z.string().optional(),
  postcode: z.string().optional(),
  scheduled_start: z.string(),
  scheduled_end: z.string(),
  revenue: z.coerce.number().min(0),
  customer_notes: z.string().optional(),
  internal_notes: z.string().optional(),
});

export type LeadInput = z.infer<typeof leadSchema>;
export type CustomerInput = z.infer<typeof customerSchema>;
export type QuoteInput = z.infer<typeof quoteInputSchema>;
export type JobInput = z.infer<typeof jobSchema>;
