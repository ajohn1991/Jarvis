"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Input, Label, Select, Textarea } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { calculateQuote } from "@/lib/quotes/calculator";
import { formatCurrency } from "@/lib/utils";
import type { QuoteInput } from "@/lib/validations/schemas";

export function QuoteBuilder({ leadId }: { leadId?: string }) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [preview, setPreview] = useState<ReturnType<typeof calculateQuote> | null>(null);
  const [error, setError] = useState<string | null>(null);

  function handlePreview(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    const input: QuoteInput = {
      lead_id: leadId,
      service_type: form.get("service_type") as QuoteInput["service_type"],
      property_type: form.get("property_type") as QuoteInput["property_type"],
      frequency: form.get("frequency") as QuoteInput["frequency"],
      access_difficulty: form.get("access_difficulty") as QuoteInput["access_difficulty"],
      bedrooms: Number(form.get("bedrooms")) || 3,
      sqm: Number(form.get("sqm")) || undefined,
      commercial_hours: Number(form.get("commercial_hours")) || undefined,
      postcode: (form.get("postcode") as string) || undefined,
      notes: (form.get("notes") as string) || undefined,
    };
    setPreview(calculateQuote(input));
  }

  function getFormData(form: HTMLFormElement) {
    const formData = new FormData(form);
    return {
      lead_id: leadId,
      service_type: formData.get("service_type"),
      property_type: formData.get("property_type"),
      frequency: formData.get("frequency"),
      access_difficulty: formData.get("access_difficulty"),
      bedrooms: Number(formData.get("bedrooms")) || 3,
      sqm: Number(formData.get("sqm")) || undefined,
      commercial_hours: Number(formData.get("commercial_hours")) || undefined,
      postcode: formData.get("postcode"),
      notes: formData.get("notes"),
    };
  }

  async function handleSave(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setLoading(true);
    setError(null);

    const form = e.currentTarget;
    const input = getFormData(form) as QuoteInput;
    const calculation = calculateQuote(input);
    setPreview(calculation);

    const data = getFormData(form);

    try {
      const res = await fetch("/api/quotes", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });

      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.error ?? "Failed to create quote");
      }

      router.push("/dashboard/quotes");
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to create quote");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <Card>
        <CardHeader>
          <CardTitle>Quote Details</CardTitle>
        </CardHeader>
        <CardContent>
          <form id="quote-form" onSubmit={handleSave} className="grid gap-4">
            <div>
              <Label htmlFor="service_type">Service</Label>
              <Select id="service_type" name="service_type" defaultValue="window_cleaning" className="mt-1">
                <option value="window_cleaning">Window Cleaning</option>
                <option value="gutter_cleaning">Gutter Cleaning</option>
                <option value="pressure_washing">Pressure Washing</option>
                <option value="roof_cleaning">Roof Cleaning</option>
                <option value="commercial">Commercial</option>
                <option value="residential_subscription">Residential Subscription</option>
              </Select>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label htmlFor="property_type">Property</Label>
                <Select id="property_type" name="property_type" defaultValue="house" className="mt-1">
                  <option value="house">House</option>
                  <option value="flat">Flat</option>
                  <option value="bungalow">Bungalow</option>
                  <option value="commercial">Commercial</option>
                </Select>
              </div>
              <div>
                <Label htmlFor="frequency">Frequency</Label>
                <Select id="frequency" name="frequency" defaultValue="one_off" className="mt-1">
                  <option value="one_off">One-off</option>
                  <option value="monthly">Monthly</option>
                  <option value="quarterly">Quarterly</option>
                  <option value="biannual">Bi-annual</option>
                  <option value="annual">Annual</option>
                </Select>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label htmlFor="access_difficulty">Access</Label>
                <Select id="access_difficulty" name="access_difficulty" defaultValue="standard" className="mt-1">
                  <option value="easy">Easy</option>
                  <option value="standard">Standard</option>
                  <option value="difficult">Difficult</option>
                  <option value="ladder_required">Ladder Required</option>
                </Select>
              </div>
              <div>
                <Label htmlFor="bedrooms">Bedrooms</Label>
                <Input id="bedrooms" name="bedrooms" type="number" defaultValue={3} min={0} className="mt-1" />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label htmlFor="sqm">Area (sqm) — pressure washing</Label>
                <Input id="sqm" name="sqm" type="number" className="mt-1" />
              </div>
              <div>
                <Label htmlFor="commercial_hours">Commercial hours</Label>
                <Input id="commercial_hours" name="commercial_hours" type="number" className="mt-1" />
              </div>
            </div>

            <div>
              <Label htmlFor="postcode">Postcode</Label>
              <Input id="postcode" name="postcode" placeholder="SW1A 1AA" className="mt-1" />
            </div>

            <div>
              <Label htmlFor="notes">Customer-facing notes</Label>
              <Textarea id="notes" name="notes" className="mt-1" rows={2} />
            </div>

            <div className="flex gap-2">
              <Button
                type="button"
                variant="secondary"
                onClick={() => {
                  const form = document.getElementById("quote-form") as HTMLFormElement;
                  const input = getFormData(form) as QuoteInput;
                  setPreview(calculateQuote(input));
                }}
              >
                Preview Price
              </Button>
              <Button type="submit" disabled={loading}>
                {loading ? "Saving..." : "Save Quote (Draft)"}
              </Button>
            </div>

            {error && <p className="text-sm text-red-400">{error}</p>}
          </form>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Quote Preview</CardTitle>
        </CardHeader>
        <CardContent>
          {!preview ? (
            <p className="text-sm text-slate-500">
              Click &quot;Preview Price&quot; to see the calculated quote.
            </p>
          ) : (
            <div className="space-y-4">
              {preview.lineItems.map((item, i) => (
                <div key={i} className="flex justify-between text-sm">
                  <span className="text-slate-300">{item.description}</span>
                  <span className="text-slate-200">{formatCurrency(item.total)}</span>
                </div>
              ))}
              <div className="border-t border-slate-700 pt-4 space-y-2">
                <div className="flex justify-between text-sm text-slate-400">
                  <span>Subtotal</span>
                  <span>{formatCurrency(preview.subtotal)}</span>
                </div>
                <div className="flex justify-between text-sm text-slate-400">
                  <span>VAT ({preview.vat_rate}%)</span>
                  <span>{formatCurrency(preview.vat_amount)}</span>
                </div>
                <div className="flex justify-between text-lg font-bold text-emerald-400">
                  <span>Total</span>
                  <span>{formatCurrency(preview.total)}</span>
                </div>
              </div>
              <p className="text-xs text-slate-500">
                Quote saved as draft — requires manual approval before sending to customer.
              </p>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
