import type { DbTable, SupabaseProject } from "@/types";

export const supabaseProjects: SupabaseProject[] = [
  { ref: "glow-salon", name: "glow-salon-prod", region: "ap-south-1 (Mumbai)" },
  { ref: "sandbox-42", name: "sandbox", region: "ap-southeast-1 (Singapore)" },
];

export const mockTables: DbTable[] = [
  {
    name: "bookings",
    rls: true,
    columns: [
      { name: "id", type: "uuid", key: "primary" },
      { name: "customer_id", type: "uuid", key: "foreign" },
      { name: "service", type: "text" },
      { name: "slot", type: "text" },
      { name: "status", type: "text" },
    ],
    rows: [
      { id: "b1f2", customer_id: "c11a", service: "Haircut", slot: "10:00", status: "confirmed" },
      { id: "b7c9", customer_id: "c42d", service: "Facial", slot: "11:30", status: "confirmed" },
      { id: "b3e1", customer_id: "c11a", service: "Manicure", slot: "14:00", status: "cancelled" },
      { id: "b9a0", customer_id: "c77f", service: "Haircut", slot: "16:30", status: "pending" },
    ],
    policies: [{ name: "Customers read their own bookings", command: "select", using: "auth.uid() = customer_id" }],
  },
  {
    name: "customers",
    rls: true,
    columns: [
      { name: "id", type: "uuid", key: "primary" },
      { name: "name", type: "text" },
      { name: "phone", type: "text", nullable: true },
      { name: "created_at", type: "timestamptz" },
    ],
    rows: [
      { id: "c11a", name: "Priya S.", phone: "98xxxxxx12", created_at: "2026-11-02" },
      { id: "c42d", name: "Rahul K.", phone: "97xxxxxx40", created_at: "2026-11-09" },
      { id: "c77f", name: "Anita M.", phone: null, created_at: "2026-11-21" },
    ],
    policies: [{ name: "Users read their own profile", command: "select", using: "auth.uid() = id" }],
  },
  {
    name: "services",
    rls: true,
    columns: [
      { name: "id", type: "int8", key: "primary" },
      { name: "name", type: "text" },
      { name: "price_inr", type: "int4" },
      { name: "minutes", type: "int4" },
    ],
    rows: [
      { id: 1, name: "Haircut", price_inr: 400, minutes: 30 },
      { id: 2, name: "Facial", price_inr: 900, minutes: 60 },
      { id: 3, name: "Manicure", price_inr: 500, minutes: 45 },
    ],
    policies: [{ name: "Anyone can read services", command: "select", using: "true" }],
  },
  {
    name: "orders",
    rls: false,
    columns: [
      { name: "id", type: "uuid", key: "primary" },
      { name: "customer_id", type: "uuid", key: "foreign" },
      { name: "total_paise", type: "int4" },
      { name: "paid", type: "bool" },
    ],
    rows: [
      { id: "o51b", customer_id: "c11a", total_paise: 40000, paid: true },
      { id: "o88e", customer_id: "c42d", total_paise: 90000, paid: false },
    ],
    policies: [],
  },
];
