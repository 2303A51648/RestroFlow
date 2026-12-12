import { useEffect, useState } from "react";
import { AppLayout } from "@/components/AppLayout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { supabase } from "@/integrations/supabase/client";
import { Plus, Minus, ShoppingCart } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { formatCurrency } from "@/lib/utils";
import { getMenu, getTables, type MenuItem, type Table } from "@/lib/store";

interface Order { id: string; table_id: string; status: string; total: number; payment_method: string | null; created_at: string; }
interface OrderItemRow { id: string; order_id: string; name: string; quantity: number; price: number; }

const OrdersPage = () => {
  const [orders, setOrders] = useState<Order[]>([]);
  const [orderItems, setOrderItems] = useState<Record<string, OrderItemRow[]>>({});
  const [tables, setTables] = useState<Table[]>([]);
  const [menu, setMenu] = useState<MenuItem[]>([]);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [selectedTable, setSelectedTable] = useState("");
  const [cart, setCart] = useState<Record<string, number>>({});
  const { toast } = useToast();

  const fetchData = async () => {
    setMenu(getMenu().filter(item => item.available));
    setTables(getTables());
    const ordersRes = await supabase.from("orders").select("*").order("created_at", { ascending: false });
    const fetchedOrders = (ordersRes.data || []) as Order[];
    setOrders(fetchedOrders);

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

  const addToCart = (id: string) => setCart(prev => ({ ...prev, [id]: (prev[id] || 0) + 1 }));
  const removeFromCart = (id: string) => setCart(prev => {
    const next = { ...prev };
    if (next[id] > 1) next[id]--; else delete next[id];
    return next;
  });

  const cartTotal = Object.entries(cart).reduce((sum, [id, qty]) => {
    const item = menu.find(m => m.id === id);
    return sum + (item ? Number(item.price) * qty : 0);
  }, 0);

  const handleCreateOrder = async () => {
    if (!selectedTable) { toast({ title: "Select a table", variant: "destructive" }); return; }
    if (Object.keys(cart).length === 0) { toast({ title: "Add items to the order", variant: "destructive" }); return; }

    const { data: orderData, error: orderError } = await supabase.from("orders").insert({
      table_id: selectedTable,
      status: "pending",
      total: cartTotal,
    }).select().single();

    if (orderError || !orderData) {
      toast({ title: "Failed to create order", variant: "destructive" }); return;
    }

    const orderItemsToInsert = Object.entries(cart).map(([id, qty]) => {
      const item = menu.find(m => m.id === id)!;
      return { order_id: orderData.id, menu_item_id: id, name: item.name, quantity: qty, price: Number(item.price) };
    });

    await supabase.from("order_items").insert(orderItemsToInsert);
    await supabase.from("tables").update({ status: "occupied" }).eq("id", selectedTable);

    setDialogOpen(false); setCart({}); setSelectedTable("");
    await fetchData();
    toast({ title: "Order created! Proceed to payment to confirm." });
  };

  const statusColors: Record<string, string> = {
    pending: "bg-muted text-muted-foreground",
    paid: "bg-primary/10 text-primary",
    preparing: "bg-warning/10 text-warning",
    ready: "bg-info/10 text-info",
    served: "bg-success/10 text-success",
  };

  return (
    <AppLayout>
      <div className="space-y-6">
        <div className="flex items-center justify-between flex-wrap gap-4">
          <div>
            <h1 className="text-3xl font-display font-bold">Orders</h1>
            <p className="text-muted-foreground mt-1">Create and manage customer orders</p>
          </div>
          <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
            <DialogTrigger asChild>
              <Button><Plus className="h-4 w-4 mr-1" />New Order</Button>
            </DialogTrigger>
            <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
              <DialogHeader><DialogTitle>Create Order</DialogTitle></DialogHeader>
              <div className="space-y-4 mt-2">
                <div className="space-y-2">
                  <label className="text-sm font-medium">Select Table</label>
                  <Select value={selectedTable} onValueChange={setSelectedTable}>
                    <SelectTrigger><SelectValue placeholder="Choose table" /></SelectTrigger>
                    <SelectContent>
                      {tables.filter(t => t.status === "available").map(t => (
                        <SelectItem key={t.id} value={t.id}>Table {t.number} ({t.seats} seats)</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-medium">Menu Items</label>
                  <div className="space-y-2 max-h-60 overflow-y-auto">
                    {menu.map(item => (
                      <div key={item.id} className="flex items-center justify-between p-2 rounded-lg border border-border">
                        <div>
                          <p className="text-sm font-medium">{item.name}</p>
                          <p className="text-xs text-muted-foreground">{formatCurrency(item.price)}</p>
                        </div>
                        <div className="flex items-center gap-2">
                          {cart[item.id] && (
                            <Button variant="outline" size="icon" className="h-7 w-7" onClick={() => removeFromCart(item.id)}>
                              <Minus className="h-3 w-3" />
                            </Button>
                          )}
                          <span className="text-sm font-medium w-4 text-center">{cart[item.id] || 0}</span>
                          <Button variant="outline" size="icon" className="h-7 w-7" onClick={() => addToCart(item.id)}>
                            <Plus className="h-3 w-3" />
                          </Button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
                {Object.keys(cart).length > 0 && (
                  <div className="p-3 rounded-lg bg-muted">
                    <div className="flex justify-between text-sm font-semibold">
                      <span>Total</span><span>{formatCurrency(cartTotal)}</span>
                    </div>
                  </div>
                )}
                <Button onClick={handleCreateOrder} className="w-full">
                  <ShoppingCart className="h-4 w-4 mr-1" />Create Order
                </Button>
              </div>
            </DialogContent>
          </Dialog>
        </div>

        {orders.length === 0 ? (
          <Card className="shadow-sm">
            <CardContent className="py-12 text-center text-muted-foreground">No orders yet. Create your first order!</CardContent>
          </Card>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {orders.map(order => {
              const table = tables.find(t => t.id === order.table_id);
              const items = orderItems[order.id] || [];
              return (
                <Card key={order.id} className="shadow-sm animate-fade-in">
                  <CardHeader className="pb-2">
                    <div className="flex items-center justify-between">
                      <CardTitle className="text-base">Table {table?.number || "?"}</CardTitle>
                      <span className={`text-xs px-2 py-1 rounded-full font-medium ${statusColors[order.status] || ""}`}>{order.status}</span>
                    </div>
                    <p className="text-xs text-muted-foreground">{new Date(order.created_at).toLocaleString()}</p>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-1 mb-3">
                      {items.map((item) => (
                        <div key={item.id} className="flex justify-between text-sm">
                          <span>{item.name} × {item.quantity}</span>
                          <span className="text-muted-foreground">{formatCurrency(Number(item.price) * item.quantity)}</span>
                        </div>
                      ))}
                    </div>
                    <div className="flex justify-between font-semibold text-sm border-t border-border pt-2">
                      <span>Total</span><span>{formatCurrency(Number(order.total))}</span>
                    </div>
                    {order.payment_method && <p className="text-xs text-muted-foreground mt-1">Paid via {order.payment_method}</p>}
                  </CardContent>
                </Card>
              );
            })}
          </div>
        )}
      </div>
    </AppLayout>
  );
};

export default OrdersPage;
