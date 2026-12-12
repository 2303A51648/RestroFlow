import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";
import { supabase } from "@/integrations/supabase/client";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatCurrency(value: number) {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 2,
  }).format(value);
}

export async function releaseExpiredTables() {
  const cutoff = new Date(Date.now() - 2 * 60 * 60 * 1000).toISOString();
  const { data: occupiedRows, error: occupiedError } = await supabase
    .from("tables")
    .select("id")
    .eq("status", "occupied");

  if (occupiedError || !occupiedRows?.length) {
    return { updated: false, error: occupiedError };
  }

  const occupiedTableIds = occupiedRows.map(row => row.id);
  const { data: orders, error: ordersError } = await supabase
    .from("orders")
    .select("table_id, created_at")
    .in("table_id", occupiedTableIds)
    .order("created_at", { ascending: false });

  if (ordersError || !orders?.length) {
    return { updated: false, error: ordersError };
  }

  const latestByTable = new Map<string, string>();
  for (const order of orders) {
    if (!latestByTable.has(order.table_id)) {
      latestByTable.set(order.table_id, order.created_at);
    }
  }

  const expiredTableIds = Array.from(latestByTable.entries())
    .filter(([, created_at]) => created_at < cutoff)
    .map(([table_id]) => table_id);

  if (expiredTableIds.length === 0) {
    return { updated: false, error: null };
  }

  const { error: updateError } = await supabase
    .from("tables")
    .update({ status: "available" })
    .in("id", expiredTableIds)
    .eq("status", "occupied");

  return { updated: !updateError, error: updateError };
}
