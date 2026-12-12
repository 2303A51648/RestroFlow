import { useEffect, useState } from "react";
import { AppLayout } from "@/components/AppLayout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import { CreditCard, Banknote, Smartphone, Check } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { formatCurrency } from "@/lib/utils";

interface Order { id: string; table_id: string; status: string; total: number; payment_method: string | null; created_at: string; }
interface OrderItemRow { id: string; order_id: string; name: string; quantity: number; price: number; }
interface TableRow { id: string; number: number; }

const PaymentsPage = () => {
  const [orders, setOrders] = useState<Order[]>([]);
  const [orderItems, setOrderItems] = useState<Record<string, OrderItemRow[]>>({});
  const [tables, setTables] = useState<TableRow[]>([]);
  const { toast } = useToast();

  const fetchData = async () => {
    const [ordersRes, tablesRes] = await Promise.all([
      supabase.from("orders").select("*").order("created_at", { ascending: false }),
      supabase.from("tables").select("id, number"),
    ]);
    const fetchedOrders = (ordersRes.data || []) as Order[];
    setOrders(fetchedOrders);
    setTables((tablesRes.data || []) as TableRow[]);

    const pendingIds = fetchedOrders.filter(o => o.status === "pending").map(o => o.id);
    if (pendingIds.length > 0) {
      const { data: items } = await supabase.from("order_items").select("*").in("order_id", pendingIds);
      const grouped: Record<string, OrderItemRow[]> = {};
      (items || []).forEach((item: OrderItemRow) => {
        if (!grouped[item.order_id]) grouped[item.order_id] = [];
        grouped[item.order_id].push(item);
      });
      setOrderItems(grouped);
    }
  };

  useEffect(() => { fetchData(); }, []);

  const handlePay = async (orderId: string, method: "cash" | "card" | "upi") => {
    await supabase.from("orders").update({ status: "paid", payment_method: method }).eq("id", orderId);
    await fetchData();
    toast({ title: `Payment confirmed via ${method}! Order sent to kitchen.` });
  };

  const pendingOrders = orders.filter(o => o.status === "pending");
  const paidOrders = orders.filter(o => o.status !== "pending");
  const getTableNum = (tableId: string) => tables.find(t => t.id === tableId)?.number || "?";

  return (
    <AppLayout>
      <div className="space-y-6">
        <div>
          <h1 className="text-3xl font-display font-bold">Payments</h1>
          <p className="text-muted-foreground mt-1">Process payments to confirm orders</p>
        </div>

        <div>
          <h2 className="text-lg font-semibold mb-3">Pending Payment ({pendingOrders.length})</h2>
          {pendingOrders.length === 0 ? (
            <Card className="shadow-sm"><CardContent className="py-8 text-center text-muted-foreground">No orders awaiting payment</CardContent></Card>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {pendingOrders.map(order => (
                <Card key={order.id} className="shadow-sm animate-fade-in border-primary/20">
                  <CardHeader className="pb-2">
                    <CardTitle className="text-base flex justify-between">
                      <span>Table {getTableNum(order.table_id)}</span>
                      <span className="text-primary">{formatCurrency(Number(order.total))}</span>
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-3">
                    <div className="space-y-1">
                      {(orderItems[order.id] || []).map(item => (
                        <div key={item.id} className="flex justify-between text-sm text-muted-foreground">
                          <span>{item.name} × {item.quantity}</span>
                          <span>{formatCurrency(Number(item.price) * item.quantity)}</span>
                        </div>
                      ))}
                    </div>
                    <div className="grid grid-cols-3 gap-2">
                      <Button variant="outline" size="sm" onClick={() => handlePay(order.id, "cash")} className="flex-col h-auto py-2">
                        <Banknote className="h-4 w-4 mb-1" /><span className="text-xs">Cash</span>
                      </Button>
                      <Button variant="outline" size="sm" onClick={() => handlePay(order.id, "card")} className="flex-col h-auto py-2">
                        <CreditCard className="h-4 w-4 mb-1" /><span className="text-xs">Card</span>
                      </Button>
                      <Button variant="outline" size="sm" onClick={() => handlePay(order.id, "upi")} className="flex-col h-auto py-2">
                        <Smartphone className="h-4 w-4 mb-1" /><span className="text-xs">UPI</span>
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </div>

        <div>
          <h2 className="text-lg font-semibold mb-3">Payment History</h2>
          {paidOrders.length === 0 ? (
            <p className="text-sm text-muted-foreground">No payments yet</p>
          ) : (
            <div className="space-y-2">
              {paidOrders.slice(0, 20).map(order => (
                <div key={order.id} className="flex items-center justify-between p-3 rounded-lg border border-border bg-card">
                  <div className="flex items-center gap-3">
                    <Check className="h-4 w-4 text-success" />
                    <div>
                      <p className="text-sm font-medium">Table {getTableNum(order.table_id)}</p>
                      <p className="text-xs text-muted-foreground">{new Date(order.created_at).toLocaleString()}</p>
                    </div>
                  </div>
                  <div className="text-right">
                    <p className="text-sm font-semibold">{formatCurrency(Number(order.total))}</p>
                    <p className="text-xs text-muted-foreground capitalize">{order.payment_method}</p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </AppLayout>
  );
};

export default PaymentsPage;
