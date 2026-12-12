import { useEffect, useState } from "react";
import { AppLayout } from "@/components/AppLayout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import { ChefHat, ArrowRight } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

interface Order { id: string; table_id: string; status: string; total: number; created_at: string; }
interface OrderItemRow { id: string; order_id: string; name: string; quantity: number; price: number; }
interface TableRow { id: string; number: number; }

const KitchenPage = () => {
  const [orders, setOrders] = useState<Order[]>([]);
  const [orderItems, setOrderItems] = useState<Record<string, OrderItemRow[]>>({});
  const [tables, setTables] = useState<TableRow[]>([]);
  const { toast } = useToast();

  const fetchData = async () => {
    const [ordersRes, tablesRes] = await Promise.all([
      supabase.from("orders").select("*").in("status", ["paid", "preparing"]).order("created_at"),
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

  const updateStatus = async (orderId: string, status: "preparing" | "ready") => {
    await supabase.from("orders").update({ status }).eq("id", orderId);
    await fetchData();
    toast({ title: status === "preparing" ? "Started preparing order" : "Order is ready for serving!" });
  };

  const getTableNum = (tableId: string) => tables.find(t => t.id === tableId)?.number || "?";

  return (
    <AppLayout>
      <div className="space-y-6">
        <div className="flex items-center gap-3">
          <ChefHat className="h-8 w-8 text-primary" />
          <div>
            <h1 className="text-3xl font-display font-bold">Kitchen</h1>
            <p className="text-muted-foreground mt-1">Manage incoming orders</p>
          </div>
        </div>

        {orders.length === 0 ? (
          <Card className="shadow-sm">
            <CardContent className="py-12 text-center text-muted-foreground">
              <ChefHat className="h-12 w-12 mx-auto mb-3 opacity-30" />
              <p>No orders in the kitchen right now</p>
            </CardContent>
          </Card>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {orders.map(order => (
              <Card key={order.id} className={`shadow-sm animate-fade-in ${order.status === "preparing" ? "border-warning/30" : "border-primary/20"}`}>
                <CardHeader className="pb-2">
                  <div className="flex items-center justify-between">
                    <CardTitle className="text-base">Table {getTableNum(order.table_id)}</CardTitle>
                    <span className={`text-xs px-2 py-1 rounded-full font-medium ${
                      order.status === "preparing" ? "bg-warning/10 text-warning" : "bg-primary/10 text-primary"
                    }`}>{order.status}</span>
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
                  {order.status === "paid" ? (
                    <Button className="w-full" variant="outline" onClick={() => updateStatus(order.id, "preparing")}>
                      Start Preparing <ArrowRight className="h-4 w-4 ml-1" />
                    </Button>
                  ) : (
                    <Button className="w-full" onClick={() => updateStatus(order.id, "ready")}>
                      Mark Ready <ArrowRight className="h-4 w-4 ml-1" />
                    </Button>
                  )}
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </div>
    </AppLayout>
  );
};

export default KitchenPage;
