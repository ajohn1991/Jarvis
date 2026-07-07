import { PageHeader } from "@/components/layout/sidebar";
import { DataTable, CustomerRow } from "@/components/ui/data-table";
import { getCustomers } from "@/lib/data";

export default async function CustomersPage() {
  const customers = await getCustomers();

  return (
    <>
      <PageHeader
        title="Customers"
        description="Your customer database and CRM"
      />

      {customers.length === 0 ? (
        <p className="text-sm text-slate-500">
          No customers yet. Convert leads or run the seed script.
        </p>
      ) : (
        <DataTable
          headers={["Name", "Email", "Phone", "Postcode", "Type", "Lifetime Value"]}
        >
          {customers.map((c) => (
            <CustomerRow key={c.id} customer={c} />
          ))}
        </DataTable>
      )}
    </>
  );
}
