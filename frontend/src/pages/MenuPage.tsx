import { useEffect, useState } from "react";
import { AppLayout } from "@/components/AppLayout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Plus, Pencil, Trash2 } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { formatCurrency } from "@/lib/utils";
import { generateId, getMenu, saveMenu, type MenuItem } from "@/lib/store";

const categories = ["Pizza", "Pasta", "Mains", "Salads", "Starters", "Desserts", "Beverages"];

const MenuPage = () => {
  const [items, setItems] = useState<MenuItem[]>([]);
  const [editItem, setEditItem] = useState<MenuItem | null>(null);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [name, setName] = useState("");
  const [price, setPrice] = useState("");
  const [category, setCategory] = useState("");
  const [filter, setFilter] = useState("All");
  const { toast } = useToast();

  useEffect(() => {
    setItems(getMenu().sort((a, b) => a.category.localeCompare(b.category)));
  }, []);

  const resetForm = () => { setName(""); setPrice(""); setCategory(""); setEditItem(null); };
  const openAdd = () => { resetForm(); setDialogOpen(true); };
  const openEdit = (item: MenuItem) => {
    setEditItem(item); setName(item.name); setPrice(item.price.toString()); setCategory(item.category); setDialogOpen(true);
  };

  const handleSave = async () => {
    const parsedPrice = Number(price);
    if (!name.trim() || !price || !Number.isFinite(parsedPrice) || parsedPrice <= 0 || !category) {
      toast({ title: "All fields required", variant: "destructive" }); return;
    }
    const updatedItems = editItem
      ? items.map(item => item.id === editItem.id
        ? { ...item, name: name.trim(), price: parsedPrice, category }
        : item)
      : [...items, { id: generateId(), name: name.trim(), price: parsedPrice, category, available: true }];

    try {
      saveMenu(updatedItems);
      setItems(updatedItems.sort((a, b) => a.category.localeCompare(b.category)));
      setDialogOpen(false);
      resetForm();
      toast({ title: editItem ? "Item updated" : "Item added" });
    } catch {
      toast({ title: "Unable to save menu item", description: "Please check browser storage and try again.", variant: "destructive" });
    }
  };

  const handleDelete = async (id: string) => {
    const updatedItems = items.filter(item => item.id !== id);
    try {
      saveMenu(updatedItems);
      setItems(updatedItems);
      toast({ title: "Item deleted" });
    } catch {
      toast({ title: "Unable to delete menu item", description: "Please check browser storage and try again.", variant: "destructive" });
    }
  };

  const filtered = filter === "All" ? items : items.filter(i => i.category === filter);
  const uniqueCategories = ["All", ...new Set(items.map(i => i.category))];

  return (
    <AppLayout>
      <div className="space-y-6">
        <div className="flex items-center justify-between flex-wrap gap-4">
          <div>
            <h1 className="text-3xl font-display font-bold">Menu</h1>
            <p className="text-muted-foreground mt-1">Manage your restaurant menu items</p>
          </div>
          <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
            <DialogTrigger asChild>
              <Button onClick={openAdd}><Plus className="h-4 w-4 mr-1" />Add Item</Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader><DialogTitle>{editItem ? "Edit Item" : "Add New Item"}</DialogTitle></DialogHeader>
              <div className="space-y-4 mt-2">
                <div className="space-y-2">
                  <Label>Name</Label>
                  <Input value={name} onChange={e => setName(e.target.value)} placeholder="Dish name" />
                </div>
                <div className="space-y-2">
                  <Label>Price (₹)</Label>
                  <Input type="number" step="0.01" value={price} onChange={e => setPrice(e.target.value)} placeholder="9.99" />
                </div>
                <div className="space-y-2">
                  <Label>Category</Label>
                  <Select value={category} onValueChange={setCategory}>
                    <SelectTrigger><SelectValue placeholder="Select category" /></SelectTrigger>
                    <SelectContent>{categories.map(c => <SelectItem key={c} value={c}>{c}</SelectItem>)}</SelectContent>
                  </Select>
                </div>
                <Button onClick={handleSave} className="w-full">{editItem ? "Update" : "Add Item"}</Button>
              </div>
            </DialogContent>
          </Dialog>
        </div>

        <div className="flex gap-2 flex-wrap">
          {uniqueCategories.map(c => (
            <Button key={c} variant={filter === c ? "default" : "secondary"} size="sm" onClick={() => setFilter(c)}>{c}</Button>
          ))}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
          {filtered.map(item => (
            <Card key={item.id} className="shadow-sm hover:shadow-md transition-shadow animate-fade-in">
              <CardHeader className="pb-2">
                <div className="flex items-start justify-between">
                  <div>
                    <CardTitle className="text-base">{item.name}</CardTitle>
                    <p className="text-xs text-muted-foreground mt-1">{item.category}</p>
                  </div>
                  <span className="text-lg font-bold text-primary">{formatCurrency(item.price)}</span>
                </div>
              </CardHeader>
              <CardContent className="flex gap-2">
                <Button variant="outline" size="sm" onClick={() => openEdit(item)}><Pencil className="h-3 w-3 mr-1" />Edit</Button>
                <Button variant="outline" size="sm" onClick={() => handleDelete(item.id)} className="text-destructive hover:text-destructive"><Trash2 className="h-3 w-3 mr-1" />Delete</Button>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
    </AppLayout>
  );
};

export default MenuPage;
