import { useEffect, useState } from "react";
import { AppLayout } from "@/components/AppLayout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import { DollarSign, ShoppingCart, Flame, Armchair } from "lucide-react";
import { formatCurrency } from "@/lib/utils";
import { useToast } from "@/hooks/use-toast";

interface Order {
  id: string;
  table_id: string;
  status: string;
  total: number;
  payment_method: string | null;
  created_at: string;
}

interface TableRow {
  id: string;
  number: number;
  seats: number;
  status: string;
}

interface OrderItem {
  id: string;
  order_id: string;
  name: string;
  quantity: number;
  price: number;
}

const Dashboard = () => {
  const [orders, setOrders] = useState<Order[]>([]);
  const [tables, setTables] = useState<TableRow[]>([]);
  const [orderItems, setOrderItems] = useState<Record<string, OrderItem[]>>({});
  const { toast } = useToast();

  const fetchData = async () => {
    const [ordersRes, tablesRes] = await Promise.all([
      supabase.from("orders").select("*").order("created_at", { ascending: false }),
      supabase.from("tables").select("*").order("number"),
    ]);
    const fetchedOrders = (ordersRes.data || []) as Order[];
    setOrders(fetchedOrders);
    setTables((tablesRes.data || []) as TableRow[]);

    if (fetchedOrders.length > 0) {
      const recentIds = fetchedOrders.slice(0, 5).map(o => o.id);
      const { data: items } = await supabase.from("order_items").select("*").in("order_id", recentIds);
      const grouped: Record<string, OrderItem[]> = {};
      (items || []).forEach((item: OrderItem) => {
        if (!grouped[item.order_id]) grouped[item.order_id] = [];
        grouped[item.order_id].push(item);
      });
      setOrderItems(grouped);
    }
  };

  const updateTableStatus = async (tableId: string, status: string) => {
    const { error } = await supabase.from("tables").update({ status }).eq("id", tableId);
    if (error) {
      toast({ title: "Unable to update table status", variant: "destructive" });
      return;
    }
    toast({ title: `Table status updated to ${status}` });
    await fetchData();
  };

  useEffect(() => {
    fetchData();
  }, []);

  const today = new Date().toDateString();
  const todayOrders = orders.filter(o => new Date(o.created_at).toDateString() === today);
  const totalRevenue = todayOrders.filter(o => o.status !== "pending").reduce((s, o) => s + Number(o.total), 0);
  const activeOrders = orders.filter(o => ["paid", "preparing", "ready"].includes(o.status)).length;
  const activeTables = tables.filter(t => t.status === "occupied").length;

  const stats = [
    { title: "Orders Today", value: todayOrders.length, icon: ShoppingCart, color: "text-primary" },
    { title: "Revenue Today", value: formatCurrency(totalRevenue), icon: DollarSign, color: "text-success" },
    { title: "Active Orders", value: activeOrders, icon: Flame, color: "text-warning" },
    { title: "Active Tables", value: `${activeTables}/${tables.length}`, icon: Armchair, color: "text-info" },
  ];

  const recentOrders = todayOrders.slice(0, 5);

  return (
    <AppLayout>
      <div className="space-y-6">
        <div>
          <h1 className="text-3xl font-display font-bold text-foreground">Dashboard</h1>
          <p className="text-muted-foreground mt-1">Welcome back! Here's your restaurant overview.</p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {stats.map((stat) => (
            <Card key={stat.title} className="animate-fade-in shadow-sm hover:shadow-md transition-shadow">
              <CardHeader className="flex flex-row items-center justify-between pb-2">
                <CardTitle className="text-sm font-medium text-muted-foreground">{stat.title}</CardTitle>
                <stat.icon className={`h-5 w-5 ${stat.color}`} />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold text-foreground">{stat.value}</div>
              </CardContent>
            </Card>
          ))}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <Card className="shadow-sm">
            <CardHeader>
              <CardTitle className="text-lg">Recent Orders</CardTitle>
            </CardHeader>
            <CardContent>
              {recentOrders.length === 0 ? (
                <p className="text-muted-foreground text-sm">No orders today yet. Create one from the Orders page!</p>
              ) : (
                <div className="space-y-3">
                  {recentOrders.map(order => {
                    const table = tables.find(t => t.id === order.table_id);
                    const items = orderItems[order.id] || [];
                    return (
                      <div key={order.id} className="flex items-center justify-between p-3 rounded-lg bg-muted/50">
                        <div>
                          <p className="text-sm font-medium">Table {table?.number || "?"}</p>
                          <p className="text-xs text-muted-foreground">{items.length} items</p>
                        </div>
                        <div className="text-right">
                          <p className="text-sm font-semibold">{formatCurrency(Number(order.total))}</p>
                          <span className={`text-xs px-2 py-0.5 rounded-full ${
                            order.status === "served" ? "bg-success/10 text-success" :
                            order.status === "ready" ? "bg-info/10 text-info" :
                            order.status === "preparing" ? "bg-warning/10 text-warning" :
                            "bg-muted text-muted-foreground"
                          }`}>
                            {order.status}
                          </span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </CardContent>
          </Card>

          <Card className="shadow-sm">
            <CardHeader>
              <CardTitle className="text-lg">Table Status</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-4 gap-2">
                {tables.map(table => (
                  <div
                    key={table.id}
                    className={`p-3 rounded-lg text-center text-sm font-medium transition-colors ${
                      table.status === "occupied"
                        ? "bg-primary/10 text-primary border border-primary/20"
                        : table.status === "reserved"
                        ? "bg-warning/10 text-warning border border-warning/20"
                        : "bg-muted text-muted-foreground"
                    }`}
                  >
                    <div className="font-bold">{table.number}</div>
                    <div className="text-xs">{table.seats} seats</div>
                    <div className="mt-2 text-xs">
                      {table.status === "occupied" && "Occupied"}
                      {table.status === "reserved" && "Reserved"}
                      {table.status === "available" && "Available"}
                    </div>
                    <div className="mt-3 flex flex-col gap-2">
                      {table.status === "available" && (
                        <>
                          <Button size="sm" onClick={() => updateTableStatus(table.id, "reserved")}>Reserve</Button>
                          <Button variant="outline" size="sm" onClick={() => updateTableStatus(table.id, "occupied")}>Mark Occupied</Button>
                        </>
                      )}
                      {table.status === "reserved" && (
                        <>
                          <Button size="sm" onClick={() => updateTableStatus(table.id, "available")}>Cancel Reservation</Button>
                          <Button variant="outline" size="sm" onClick={() => updateTableStatus(table.id, "occupied")}>Mark Occupied</Button>
                        </>
                      )}
                      {table.status === "occupied" && (
                        <Button size="sm" onClick={() => updateTableStatus(table.id, "available")}>Release Table</Button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </AppLayout>
  );
};

export default Dashboard;
