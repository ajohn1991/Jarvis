"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Input, Label, Select, Textarea } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import type { LeadInput } from "@/lib/validations/schemas";

export function LeadForm() {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setLoading(true);
    setError(null);

    const form = new FormData(e.currentTarget);
    const data: LeadInput = {
      full_name: form.get("full_name") as string,
      email: (form.get("email") as string) || undefined,
      phone: (form.get("phone") as string) || undefined,
      source: form.get("source") as LeadInput["source"],
      service_type: form.get("service_type") as LeadInput["service_type"],
      urgency: form.get("urgency") as LeadInput["urgency"],
      property_type: (form.get("property_type") as LeadInput["property_type"]) || undefined,
      address_line1: (form.get("address_line1") as string) || undefined,
      city: (form.get("city") as string) || undefined,
      postcode: (form.get("postcode") as string) || undefined,
      message: (form.get("message") as string) || undefined,
    };

    try {
      const res = await fetch("/api/leads", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });

      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.error ?? "Failed to create lead");
      }

      router.push("/dashboard/leads");
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to create lead");
    } finally {
      setLoading(false);
    }
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>New Lead</CardTitle>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit} className="grid gap-4 sm:grid-cols-2">
          <div className="sm:col-span-2">
            <Label htmlFor="full_name">Full Name *</Label>
            <Input id="full_name" name="full_name" required className="mt-1" />
          </div>

          <div>
            <Label htmlFor="email">Email</Label>
            <Input id="email" name="email" type="email" className="mt-1" />
          </div>
          <div>
            <Label htmlFor="phone">Phone</Label>
            <Input id="phone" name="phone" className="mt-1" />
          </div>

          <div>
            <Label htmlFor="source">Source</Label>
            <Select id="source" name="source" defaultValue="manual" className="mt-1">
              <option value="manual">Manual Entry</option>
              <option value="website">Website</option>
              <option value="email">Email</option>
              <option value="phone">Phone</option>
              <option value="whatsapp">WhatsApp</option>
              <option value="facebook">Facebook</option>
              <option value="google_ads">Google Ads</option>
              <option value="referral">Referral</option>
            </Select>
          </div>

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

          <div>
            <Label htmlFor="urgency">Urgency</Label>
            <Select id="urgency" name="urgency" defaultValue="medium" className="mt-1">
              <option value="low">Low</option>
              <option value="medium">Medium</option>
              <option value="high">High</option>
              <option value="urgent">Urgent</option>
            </Select>
          </div>

          <div>
            <Label htmlFor="property_type">Property Type</Label>
            <Select id="property_type" name="property_type" defaultValue="house" className="mt-1">
              <option value="house">House</option>
              <option value="flat">Flat</option>
              <option value="bungalow">Bungalow</option>
              <option value="commercial">Commercial</option>
              <option value="industrial">Industrial</option>
              <option value="other">Other</option>
            </Select>
          </div>

          <div>
            <Label htmlFor="address_line1">Address</Label>
            <Input id="address_line1" name="address_line1" className="mt-1" />
          </div>
          <div>
            <Label htmlFor="city">City</Label>
            <Input id="city" name="city" defaultValue="London" className="mt-1" />
          </div>
          <div>
            <Label htmlFor="postcode">Postcode</Label>
            <Input id="postcode" name="postcode" className="mt-1" />
          </div>

          <div className="sm:col-span-2">
            <Label htmlFor="message">Message / Notes</Label>
            <Textarea id="message" name="message" className="mt-1" rows={3} />
          </div>

          {error && (
            <p className="sm:col-span-2 text-sm text-red-400">{error}</p>
          )}

          <div className="sm:col-span-2 flex gap-2">
            <Button type="submit" disabled={loading}>
              {loading ? "Creating..." : "Create Lead"}
            </Button>
            <Button
              type="button"
              variant="outline"
              onClick={() => router.back()}
            >
              Cancel
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
  );
}
