"use client";

import { useState } from "react";
import { CreditCard } from "lucide-react";
import { Button } from "@/components/ui/button";

export function PayQuoteButton({
  quoteId,
  amount,
}: {
  quoteId: string;
  amount: number;
}) {
  const [loading, setLoading] = useState(false);

  async function handlePay() {
    setLoading(true);
    try {
      const res = await fetch("/api/payments/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ type: "quote", quote_id: quoteId }),
      });
      const data = await res.json();
      if (data.url) window.location.href = data.url;
      else alert(data.error ?? "Payment setup failed");
    } catch {
      alert("Payment failed — is Stripe configured?");
    } finally {
      setLoading(false);
    }
  }

  return (
    <Button size="sm" variant="outline" onClick={handlePay} disabled={loading}>
      <CreditCard className="h-3 w-3" />
      {loading ? "..." : `Pay £${amount.toFixed(2)}`}
    </Button>
  );
}
