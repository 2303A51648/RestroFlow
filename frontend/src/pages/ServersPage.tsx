import { useEffect, useState } from "react";
import { AppLayout } from "@/components/AppLayout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import { ConciergeBell, Check } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

interface Order { id: string; table_id: string; status: string; created_at: string; }
interface OrderItemRow { id: string; order_id: string; name: string; quantity: number; }
interface TableRow { id: string; number: number; }

const ServersPage = () => {
  const [orders, setOrders] = useState<Order[]>([]);
  const [orderItems, setOrderItems] = useState<Record<string, OrderItemRow[]>>({});
  const [tables, setTables] = useState<TableRow[]>([]);
  const { toast } = useToast();

  const fetchData = async () => {
    const [ordersRes, tablesRes] = await Promise.all([
      supabase.from("orders").select("*").eq("status", "ready").order("created_at"),
      supabase.from("tables").select("id, number"),
    ]);
    const fetchedOrders = (ordersRes.data || []) as Order[];
    setOrders(fetchedOrders);
    setTables((tablesRes.data || []) as TableRow[]);

    if (fetchedOrders.length > 0) {
      const ids = fetchedOrders.map(o => o.id);
      const { data: items } = await supabase.from("order_items").select("*").in("order_id", ids);
      const grouped: Record<string, OrderItemRow[]> = {};
      (items || []).forEach((item: OrderItemRow) => {
        if (!grouped[item.order_id]) grouped[item.order_id] = [];
        grouped[item.order_id].push(item);
      });
      setOrderItems(grouped);
    }
  };

  useEffect(() => { fetchData(); }, []);

  const markServed = async (orderId: string) => {
    const order = orders.find(o => o.id === orderId);
    await supabase.from("orders").update({ status: "served" }).eq("id", orderId);
    if (order) {
      await supabase.from("tables").update({ status: "available" }).eq("id", order.table_id);
    }
    await fetchData();
    toast({ title: "Order served! Table is now available." });
  };

  const getTableNum = (tableId: string) => tables.find(t => t.id === tableId)?.number || "?";

  return (
    <AppLayout>
      <div className="space-y-6">
        <div className="flex items-center gap-3">
          <ConciergeBell className="h-8 w-8 text-primary" />
          <div>
            <h1 className="text-3xl font-display font-bold">Server Dashboard</h1>
            <p className="text-muted-foreground mt-1">Orders ready for serving</p>
          </div>
        </div>

        {orders.length === 0 ? (
          <Card className="shadow-sm">
            <CardContent className="py-12 text-center text-muted-foreground">
              <ConciergeBell className="h-12 w-12 mx-auto mb-3 opacity-30" />
              <p>No orders ready for serving</p>
            </CardContent>
          </Card>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {orders.map(order => (
              <Card key={order.id} className="shadow-sm animate-fade-in border-info/20">
                <CardHeader className="pb-2">
                  <div className="flex items-center justify-between">
                    <CardTitle className="text-base">Table {getTableNum(order.table_id)}</CardTitle>
                    <span className="text-xs px-2 py-1 rounded-full font-medium bg-info/10 text-info">Ready</span>
                  </div>
                </CardHeader>
                <CardContent className="space-y-3">
                  <div className="space-y-1">
                    {(orderItems[order.id] || []).map(item => (
                      <div key={item.id} className="flex justify-between text-sm">
                        <span>{item.name}</span><span className="text-muted-foreground">× {item.quantity}</span>
                      </div>
                    ))}
                  </div>
                  <Button className="w-full" onClick={() => markServed(order.id)}>
                    <Check className="h-4 w-4 mr-1" />Mark Served
                  </Button>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </div>
    </AppLayout>
  );
};

export default ServersPage;
