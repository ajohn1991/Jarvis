import Stripe from "stripe";
import { createServiceClient } from "@/lib/supabase/server";

function getStripe() {
  const key = process.env.STRIPE_SECRET_KEY;
  if (!key) throw new Error("Stripe not configured");
  return new Stripe(key, { apiVersion: "2026-06-24.dahlia" });
}

const APP_URL = process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000";

export async function createQuoteCheckout(
  organisationId: string,
  quoteId: string,
  amount: number,
  customerEmail: string,
  description: string
) {
  const stripe = getStripe();
  const supabase = await createServiceClient();

  const session = await stripe.checkout.sessions.create({
    mode: "payment",
    payment_method_types: ["card"],
    customer_email: customerEmail,
    line_items: [
      {
        price_data: {
          currency: "gbp",
          product_data: { name: description },
          unit_amount: Math.round(amount * 100),
        },
        quantity: 1,
      },
    ],
    success_url: `${APP_URL}/dashboard/quotes?payment=success&quote=${quoteId}`,
    cancel_url: `${APP_URL}/dashboard/quotes?payment=cancelled`,
    metadata: { organisation_id: organisationId, quote_id: quoteId, type: "quote" },
  });

  await supabase.from("payments").insert({
    organisation_id: organisationId,
    quote_id: quoteId,
    stripe_checkout_session_id: session.id,
    amount,
    currency: "gbp",
    status: "pending",
    payment_type: "one_off",
    metadata: { description },
  });

  return session;
}

export async function createSubscriptionCheckout(
  organisationId: string,
  customerId: string,
  planName: string,
  amountMonthly: number,
  serviceType: string,
  customerEmail: string
) {
  const stripe = getStripe();
  const supabase = await createServiceClient();

  const session = await stripe.checkout.sessions.create({
    mode: "subscription",
    payment_method_types: ["card"],
    customer_email: customerEmail,
    line_items: [
      {
        price_data: {
          currency: "gbp",
          product_data: { name: planName },
          unit_amount: Math.round(amountMonthly * 100),
          recurring: { interval: "month" },
        },
        quantity: 1,
      },
    ],
    success_url: `${APP_URL}/dashboard/customers?subscription=success`,
    cancel_url: `${APP_URL}/dashboard/customers?subscription=cancelled`,
    metadata: {
      organisation_id: organisationId,
      customer_id: customerId,
      service_type: serviceType,
      type: "subscription",
    },
  });

  return session;
}

export async function handleCheckoutCompleted(session: Stripe.Checkout.Session) {
  const supabase = await createServiceClient();
  const meta = session.metadata ?? {};

  if (meta.type === "quote" && meta.quote_id) {
    await supabase
      .from("payments")
      .update({ status: "paid", paid_at: new Date().toISOString() })
      .eq("stripe_checkout_session_id", session.id);

    await supabase
      .from("quotes")
      .update({ status: "accepted", accepted_at: new Date().toISOString() })
      .eq("id", meta.quote_id);
  }

  if (meta.type === "subscription" && meta.customer_id) {
    await supabase.from("subscriptions").insert({
      organisation_id: meta.organisation_id,
      customer_id: meta.customer_id,
      stripe_subscription_id: session.subscription as string,
      stripe_customer_id: session.customer as string,
      plan_name: "Residential Monthly",
      service_type: meta.service_type,
      amount_monthly: (session.amount_total ?? 0) / 100,
      status: "active",
      current_period_start: new Date().toISOString(),
    });
  }
}

export function isStripeConfigured(): boolean {
  return !!process.env.STRIPE_SECRET_KEY;
}

export function getStripeWebhookSecret() {
  return process.env.STRIPE_WEBHOOK_SECRET;
}
