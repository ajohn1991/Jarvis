"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Input, Label, Select, Textarea } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import type { Customer, Subcontractor } from "@/types/database";

export function JobForm({
  customers,
  subcontractors,
}: {
  customers: Customer[];
  subcontractors: Subcontractor[];
}) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [selectedCustomer, setSelectedCustomer] = useState("");

  const customer = customers.find((c) => c.id === selectedCustomer);

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setLoading(true);
    setError(null);

    const form = new FormData(e.currentTarget);
    const data = {
      customer_id: form.get("customer_id"),
      subcontractor_id: form.get("subcontractor_id") || undefined,
      service_type: form.get("service_type"),
      title: form.get("title"),
      description: form.get("description") || undefined,
      address_line1: form.get("address_line1") || undefined,
      city: form.get("city") || undefined,
      postcode: form.get("postcode") || undefined,
      scheduled_start: form.get("scheduled_start"),
      scheduled_end: form.get("scheduled_end"),
      revenue: Number(form.get("revenue")) || 0,
      customer_notes: form.get("customer_notes") || undefined,
      internal_notes: form.get("internal_notes") || undefined,
    };

    try {
      const res = await fetch("/api/jobs", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });

      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.error ?? "Failed to book job");
      }

      router.push("/dashboard/jobs");
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to book job");
    } finally {
      setLoading(false);
    }
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Book New Job</CardTitle>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit} className="grid gap-4 sm:grid-cols-2">
          <div className="sm:col-span-2">
            <Label htmlFor="customer_id">Customer *</Label>
            <Select
              id="customer_id"
              name="customer_id"
              required
              className="mt-1"
              value={selectedCustomer}
              onChange={(e) => setSelectedCustomer(e.target.value)}
            >
              <option value="">Select customer...</option>
              {customers.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.full_name} — {c.postcode ?? "No postcode"}
                </option>
              ))}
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
            <Label htmlFor="subcontractor_id">Subcontractor</Label>
            <Select id="subcontractor_id" name="subcontractor_id" className="mt-1">
              <option value="">Unassigned</option>
              {subcontractors.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.full_name} ({s.rating}★)
                </option>
              ))}
            </Select>
          </div>

          <div className="sm:col-span-2">
            <Label htmlFor="title">Job Title *</Label>
            <Input id="title" name="title" required className="mt-1" placeholder="Quarterly window clean" />
          </div>

          <div>
            <Label htmlFor="scheduled_start">Start *</Label>
            <Input
              id="scheduled_start"
              name="scheduled_start"
              type="datetime-local"
              required
              className="mt-1"
            />
          </div>
          <div>
            <Label htmlFor="scheduled_end">End *</Label>
            <Input
              id="scheduled_end"
              name="scheduled_end"
              type="datetime-local"
              required
              className="mt-1"
            />
          </div>

          <div>
            <Label htmlFor="address_line1">Address</Label>
            <Input
              id="address_line1"
              name="address_line1"
              defaultValue={customer?.address_line1 ?? ""}
              className="mt-1"
            />
          </div>
          <div>
            <Label htmlFor="postcode">Postcode</Label>
            <Input
              id="postcode"
              name="postcode"
              defaultValue={customer?.postcode ?? ""}
              className="mt-1"
            />
          </div>

          <div>
            <Label htmlFor="city">City</Label>
            <Input
              id="city"
              name="city"
              defaultValue={customer?.city ?? "London"}
              className="mt-1"
            />
          </div>

          <div>
            <Label htmlFor="revenue">Revenue (£)</Label>
            <Input id="revenue" name="revenue" type="number" step="0.01" min={0} className="mt-1" />
          </div>

          <div className="sm:col-span-2">
            <Label htmlFor="internal_notes">Internal Notes</Label>
            <Textarea id="internal_notes" name="internal_notes" className="mt-1" rows={2} />
          </div>

          {error && <p className="sm:col-span-2 text-sm text-red-400">{error}</p>}

          <div className="sm:col-span-2 flex gap-2">
            <Button type="submit" disabled={loading}>
              {loading ? "Booking..." : "Book Job"}
            </Button>
            <Button type="button" variant="outline" onClick={() => router.back()}>
              Cancel
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
  );
}
