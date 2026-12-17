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
const clean = (v: unknown) =>
  String(v ?? "").trim().toLowerCase().replace(/[^a-z0-9_-]/g, "").slice(0, 40);
const rand = () => crypto.randomUUID().replaceAll("-", "").slice(0, 10);
const DAY = 86_400_000;

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  if (req.method !== "POST") return json({ error: "Method not allowed" }, 405);

  const admin = createClient(
    Deno.env.get("SUPABASE_URL")!,
    Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,
  );

  // Only the owner may use this function
  const token = (req.headers.get("Authorization") ?? "").replace("Bearer ", "");
  const { data: auth, error: authError } = await admin.auth.getUser(token);
  const adminEmail = (Deno.env.get("ADMIN_EMAIL") ?? "").trim().toLowerCase();
  const u = auth?.user;
  if (authError || !u?.email || !adminEmail || u.email.toLowerCase() !== adminEmail || !u.email_confirmed_at) {
    return json({ error: "Not authorised." }, 403);
  }

  const body = await req.json().catch(() => ({}));
  const action = body.action;

  const affiliateFor = async (code: unknown): Promise<string | null> => {
    const c = clean(code);
    if (!c) return null;
    const a = await admin.from("affiliates").select("id").eq("is_active", true).eq("code", c).maybeSingle();
    if (a.data) return a.data.id as string;
    const b = await admin.from("affiliates").select("id").eq("is_active", true).eq("link_slug", c).maybeSingle();
    return (b.data?.id as string) ?? null;
  };
  const findUser = async (emailAddress: string) => {
    const { data } = await admin.auth.admin.listUsers({ perPage: 1000 });
    return (data?.users ?? []).find((x) => x.email?.toLowerCase() === emailAddress) ?? null;
  };

  if (action === "overview") {
    const now = Date.now();
    const [orders, products, members, affs, bal, users, plans] = await Promise.all([
      admin.from("orders").select("id,user_id,product_id,amount_kobo,status,created_at,affiliate_id,paystack_reference")
        .order("created_at", { ascending: false }).limit(300),
      admin.from("products").select("id,name,amount_kobo,is_active"),
      admin.from("memberships").select("id,user_id,plan_name,amount_kobo,status,expires_at,member_since,created_at,paystack_reference")
        .in("status", ["active", "expired"]).order("expires_at", { ascending: false }).limit(300),
      admin.from("affiliates").select("id,full_name,code,link_slug,commission_percent,is_active,bank_name,account_number")
        .order("created_at"),
      admin.from("affiliate_balances").select("affiliate_id,owed_kobo"),
      admin.auth.admin.listUsers({ perPage: 1000 }),
      admin.from("membership_plans").select("id,name,amount_kobo,duration_days").eq("is_active", true).order("amount_kobo"),
    ]);

    const email = new Map((users.data?.users ?? []).map((x) => [x.id, x.email]));
    const pname = new Map((products.data ?? []).map((p) => [p.id, p.name]));
    const owed = new Map((bal.data ?? []).map((b) => [b.affiliate_id, b.owed_kobo]));
    const acode = new Map((affs.data ?? []).map((a) => [a.id, a.code]));
    const isManual = (r: string | null) => (r ?? "").startsWith("manual_");

    const orderRows = (orders.data ?? []).map((o) => ({
      id: o.id, email: email.get(o.user_id) ?? "(deleted user)", product: pname.get(o.product_id) ?? "Product",
      amount_kobo: o.amount_kobo, status: o.status, created_at: o.created_at, ref: acode.get(o.affiliate_id) ?? "",
      manual: isManual(o.paystack_reference),
    }));
    const memberRows = (members.data ?? []).map((m) => {
      const days = Math.ceil((new Date(m.expires_at).getTime() - now) / DAY);
      return {
        id: m.id, email: email.get(m.user_id) ?? "(deleted user)", plan: m.plan_name, amount_kobo: m.amount_kobo,
        expires_at: m.expires_at, member_since: m.member_since, created_at: m.created_at,
        active: m.status === "active" && days > 0, days_left: days, manual: isManual(m.paystack_reference),
      };
    });
    const paidOrders = orderRows.filter((o) => o.status === "paid");
    const since = now - 30 * DAY;
    const sum = (rows: { amount_kobo: number }[]) => rows.reduce((s, r) => s + r.amount_kobo, 0);

    return json({
      stats: {
        revenue_kobo: sum(paidOrders) + sum(memberRows),
        last30_kobo: sum(paidOrders.filter((o) => new Date(o.created_at).getTime() >= since)) +
          sum(memberRows.filter((m) => new Date(m.created_at).getTime() >= since)),
        paid_orders: paidOrders.length,
        active_members: memberRows.filter((m) => m.active).length,
        owed_kobo: [...owed.values()].reduce((s, v) => s + v, 0),
      },
      orders: orderRows,
      members: memberRows,
      expiring: memberRows.filter((m) => m.active && m.days_left <= 7),
      affiliates: (affs.data ?? []).map((a) => ({ ...a, owed_kobo: owed.get(a.id) ?? 0 })),
      products: (products.data ?? []).filter((p) => p.is_active).map((p) => ({ id: p.id, name: p.name, amount_kobo: p.amount_kobo })),
      plans: plans.data ?? [],
    });
  }

  // Record a sale paid by bank transfer, so the customer gets access in the shop
  if (action === "record_sale") {
    const customerEmail = String(body.email ?? "").trim().toLowerCase();
    const customer = await findUser(customerEmail);
    if (!customer) {
      return json({ error: "No account with that email. Ask the customer to create one on the sign-in page first." }, 404);
    }
    const amount = Math.round(Number(body.amount_naira) * 100);
    if (!Number.isFinite(amount) || amount <= 0) return json({ error: "Enter the amount paid, in naira." }, 400);

    const note = clean(body.reference).slice(0, 24);
    const reference = `manual_${note ? note + "_" : ""}${rand()}`;
    const affiliateId = await affiliateFor(body.ref);

    if (body.kind === "product") {
      const { data: product } = await admin.from("products").select("id,currency").eq("id", body.item_id).maybeSingle();
      if (!product) return json({ error: "Product not found." }, 404);
      // Inserted as pending, then marked paid, so affiliate commission is recorded automatically
      const { data: order, error } = await admin.from("orders").insert({
        user_id: customer.id, product_id: product.id, amount_kobo: amount, currency: product.currency,
        paystack_reference: reference, status: "pending", affiliate_id: affiliateId,
      }).select("id").single();
      if (error) return json({ error: "Could not record the sale." }, 500);
      const { error: paidError } = await admin.from("orders").update({ status: "paid" }).eq("id", order.id);
      if (paidError) return json({ error: "The sale was saved but could not be marked paid. Check the Orders tab." }, 500);
      return json({ message: "Sale recorded. The customer can download it from Your purchases." });
    }

    if (body.kind === "vip") {
      const { data: plan } = await admin.from("membership_plans")
        .select("id,name,currency,duration_days").eq("id", body.item_id).maybeSingle();
      if (!plan) return json({ error: "Plan not found." }, 404);
      const now = new Date();
      await admin.from("memberships").update({ status: "expired" })
        .eq("user_id", customer.id).eq("status", "active").lte("expires_at", now.toISOString());
      const { data: m, error } = await admin.from("memberships").insert({
        user_id: customer.id, plan_name: plan.name, amount_kobo: amount, currency: plan.currency,
        duration_days: plan.duration_days, paystack_reference: reference, status: "pending", affiliate_id: affiliateId,
      }).select("id").single();
      if (error) return json({ error: "Could not record the membership." }, 500);
      const { error: activateError } = await admin.from("memberships").update({
        status: "active", starts_at: now.toISOString(),
        expires_at: new Date(now.getTime() + plan.duration_days * DAY).toISOString(),
      }).eq("id", m.id).eq("status", "pending");
      if (activateError) {
        await admin.from("memberships").update({ status: "cancelled" }).eq("id", m.id);
        return json({ error: "Could not activate the membership." }, 500);
      }
      return json({ message: "VIP membership recorded and active." });
    }
    return json({ error: "Choose product or VIP." }, 400);
  }

  // Mark a paid order refunded (the commission is reversed automatically)
  if (action === "refund_order") {
    const { data: o } = await admin.from("orders").select("id,status").eq("id", body.id).maybeSingle();
    if (!o || o.status !== "paid") return json({ error: "Only paid orders can be refunded." }, 400);
    const { error } = await admin.from("orders").update({ status: "refunded" }).eq("id", o.id);
    if (error) return json({ error: "Could not mark the order refunded." }, 500);
    return json({ message: "Marked refunded. Send the money back from Paystack or your bank." });
  }

  // End a VIP membership as refunded, and reverse any commission not yet paid out
  if (action === "refund_membership") {
    const { data: m } = await admin.from("memberships").select("id,status").eq("id", body.id).maybeSingle();
    if (!m || !["active", "expired"].includes(m.status)) return json({ error: "That membership cannot be refunded." }, 400);
    const { error } = await admin.from("memberships")
      .update({ status: "cancelled", expires_at: new Date().toISOString() }).eq("id", m.id);
    if (error) return json({ error: "Could not cancel the membership." }, 500);
    await admin.from("affiliate_commissions").update({ status: "reversed" }).eq("membership_id", m.id).eq("status", "earned");
    return json({ message: "Membership ended and marked refunded. Send the money back from Paystack or your bank." });
  }

  // Fresh download links (valid 24 hours) to send a customer on WhatsApp
  if (action === "download_links") {
    const { data: o } = await admin.from("orders").select("product_id,status").eq("id", body.id).maybeSingle();
    if (!o || o.status !== "paid") return json({ error: "Only paid orders have downloads." }, 400);
    const { data: files } = await admin.from("product_files").select("file_path").eq("product_id", o.product_id);
    if (!files?.length) return json({ error: "No files are attached to this product." }, 404);
    const links = [];
    for (const f of files) {
      const name = f.file_path.split("/").pop();
      const { data } = await admin.storage.from("product-files").createSignedUrl(f.file_path, 86_400, { download: name });
      if (data?.signedUrl) links.push({ name, url: data.signedUrl });
    }
    return json({ links });
  }

  if (action === "mark_paid") {
    const { data, error } = await admin.rpc("mark_affiliate_paid", { p_code: clean(body.code) });
    if (error) return json({ error: "Could not record the payout." }, 500);
    return json({ message: data });
  }

  if (action === "add_affiliate") {
    const code = clean(body.code);
    const slug = clean(body.link_slug) || code;
    const name = String(body.full_name ?? "").trim().slice(0, 80);
    if (!name || !code) return json({ error: "Name and code are required." }, 400);
    const rate = Math.min(100, Math.max(0, parseInt(body.commission_percent) || 15));
    const { error } = await admin.from("affiliates").insert({
      full_name: name, code, link_slug: slug, commission_percent: rate,
      bank_name: String(body.bank_name ?? "").trim().slice(0, 60) || null,
      account_number: String(body.account_number ?? "").trim().slice(0, 20) || null,
    });
    if (error) return json({ error: error.code === "23505" ? "That code or link name is already used." : "Could not add affiliate." }, 400);
    return json({ message: "Affiliate added." });
  }

  if (action === "update_affiliate") {
    const patch: Record<string, unknown> = {};
    if (body.commission_percent !== undefined) {
      patch.commission_percent = Math.min(100, Math.max(0, parseInt(body.commission_percent) || 15));
    }
    if (body.is_active !== undefined) patch.is_active = !!body.is_active;
    if (!body.id || !Object.keys(patch).length) return json({ error: "Nothing to update." }, 400);
    const { error } = await admin.from("affiliates").update(patch).eq("id", body.id);
    if (error) return json({ error: "Could not update affiliate." }, 500);
    return json({ message: "Updated." });
  }

  return json({ error: "Unknown action." }, 400);
});
