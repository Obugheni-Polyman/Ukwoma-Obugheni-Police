// Lets a signed-in affiliate see ONLY their own link, sales and earnings. No customer details are returned.
import { createClient } from "npm:@supabase/supabase-js@2.45.4";

const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};
const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { ...cors, "Content-Type": "application/json" },
  });

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  if (req.method !== "POST") return json({ error: "Method not allowed" }, 405);

  const admin = createClient(
    Deno.env.get("SUPABASE_URL")!,
    Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,
  );

  const token = (req.headers.get("Authorization") ?? "").replace("Bearer ", "");
  const { data: auth, error: authError } = await admin.auth.getUser(token);
  const user = auth?.user;
  if (authError || !user?.email || !user.email_confirmed_at) {
    return json({ error: "Please sign in with your confirmed account." }, 401);
  }

  // The affiliate profile is matched by the account's confirmed email
  const { data: aff } = await admin
    .from("affiliates")
    .select("id,full_name,code,link_slug,commission_percent,is_active")
    .eq("email", user.email.toLowerCase())
    .maybeSingle();
  if (!aff) {
    return json({ error: "This account is not linked to an affiliate profile. Contact us to be added." }, 403);
  }

  const { data: comm } = await admin
    .from("affiliate_commissions")
    .select("order_id,membership_id,sale_kobo,rate_percent,commission_kobo,status,created_at")
    .eq("affiliate_id", aff.id)
    .order("created_at", { ascending: false })
    .limit(1000);
  const rows = comm ?? [];

  // Friendly item names (no customer information)
  const orderIds = rows.map((r) => r.order_id).filter(Boolean);
  const memberIds = rows.map((r) => r.membership_id).filter(Boolean);
  const itemName = new Map<string, string>();
  if (orderIds.length) {
    const { data: orders } = await admin.from("orders").select("id,product_id").in("id", orderIds);
    const productIds = (orders ?? []).map((o) => o.product_id).filter(Boolean);
    const { data: products } = productIds.length
      ? await admin.from("products").select("id,name").in("id", productIds)
      : { data: [] as { id: string; name: string }[] };
    const pname = new Map((products ?? []).map((p) => [p.id, p.name]));
    for (const o of orders ?? []) itemName.set(o.id, pname.get(o.product_id) ?? "Product");
  }
  if (memberIds.length) {
    const { data: mems } = await admin.from("memberships").select("id,plan_name").in("id", memberIds);
    for (const m of mems ?? []) itemName.set(m.id, m.plan_name);
  }

  const sum = (status: string) =>
    rows.filter((r) => r.status === status).reduce((s, r) => s + r.commission_kobo, 0);

  const { data: payouts } = await admin
    .from("affiliate_payouts")
    .select("amount_kobo,paid_on")
    .eq("affiliate_id", aff.id)
    .order("paid_on", { ascending: false })
    .limit(50);

  return json({
    affiliate: {
      full_name: aff.full_name, code: aff.code, link_slug: aff.link_slug,
      commission_percent: aff.commission_percent, is_active: aff.is_active,
    },
    stats: {
      sales: rows.filter((r) => r.status === "earned" || r.status === "paid").length,
      earned_kobo: sum("earned"),
      paid_kobo: sum("paid"),
    },
    recent: rows.slice(0, 50).map((r) => ({
      created_at: r.created_at,
      item: itemName.get(r.order_id ?? r.membership_id) ?? (r.membership_id ? "VIP membership" : "Product"),
      is_vip: !!r.membership_id,
      sale_kobo: r.sale_kobo,
      commission_kobo: r.commission_kobo,
      status: r.status,
    })),
    payouts: payouts ?? [],
    site_url: Deno.env.get("SITE_URL") ?? "",
  });
});
