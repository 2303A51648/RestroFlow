import { useEffect, useState } from "react";
import { AppLayout } from "@/components/AppLayout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { supabase } from "@/integrations/supabase/client";
import { Plus, Users, Trash2, Phone } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

interface StaffMember { id: string; name: string; role: string; contact: string; status: string; }

const roles = ["Chef", "Server", "Host", "Manager", "Bartender"];

const StaffPage = () => {
  const [staff, setStaff] = useState<StaffMember[]>([]);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [name, setName] = useState("");
  const [role, setRole] = useState("");
  const [contact, setContact] = useState("");
  const { toast } = useToast();

  const fetchStaff = async () => {
    const { data } = await supabase.from("staff").select("*").order("name");
    setStaff((data || []) as StaffMember[]);
  };

  useEffect(() => { fetchStaff(); }, []);

  const handleAdd = async () => {
    if (!name.trim() || !role || !contact.trim()) {
      toast({ title: "All fields required", variant: "destructive" }); return;
    }
    await supabase.from("staff").insert({ name, role, contact, status: "active" });
    await fetchStaff();
    setDialogOpen(false); setName(""); setRole(""); setContact("");
    toast({ title: "Staff member added" });
  };

  const handleRemove = async (id: string) => {
    await supabase.from("staff").delete().eq("id", id);
    await fetchStaff();
    toast({ title: "Staff member removed" });
  };

  const toggleStatus = async (id: string, current: string) => {
    const newStatus = current === "active" ? "inactive" : "active";
    await supabase.from("staff").update({ status: newStatus }).eq("id", id);
    await fetchStaff();
  };

  return (
    <AppLayout>
      <div className="space-y-6">
        <div className="flex items-center justify-between flex-wrap gap-4">
          <div className="flex items-center gap-3">
            <Users className="h-8 w-8 text-primary" />
            <div>
              <h1 className="text-3xl font-display font-bold">Staff</h1>
              <p className="text-muted-foreground mt-1">Manage your team</p>
            </div>
          </div>
          <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
            <DialogTrigger asChild>
              <Button><Plus className="h-4 w-4 mr-1" />Add Staff</Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader><DialogTitle>Add Staff Member</DialogTitle></DialogHeader>
              <div className="space-y-4 mt-2">
                <div className="space-y-2">
                  <Label>Name</Label>
                  <Input value={name} onChange={e => setName(e.target.value)} placeholder="Full name" />
                </div>
                <div className="space-y-2">
                  <Label>Role</Label>
                  <Select value={role} onValueChange={setRole}>
                    <SelectTrigger><SelectValue placeholder="Select role" /></SelectTrigger>
                    <SelectContent>{roles.map(r => <SelectItem key={r} value={r}>{r}</SelectItem>)}</SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label>Contact</Label>
                  <Input value={contact} onChange={e => setContact(e.target.value)} placeholder="Phone number" />
                </div>
                <Button onClick={handleAdd} className="w-full">Add Member</Button>
              </div>
            </DialogContent>
          </Dialog>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {staff.map(member => (
            <Card key={member.id} className="shadow-sm animate-fade-in">
              <CardHeader className="pb-2">
                <div className="flex items-start justify-between">
                  <div>
                    <CardTitle className="text-base">{member.name}</CardTitle>
                    <p className="text-xs text-muted-foreground mt-1">{member.role}</p>
                  </div>
                  <span
                    className={`text-xs px-2 py-1 rounded-full font-medium cursor-pointer ${
                      member.status === "active" ? "bg-success/10 text-success" : "bg-muted text-muted-foreground"
                    }`}
                    onClick={() => toggleStatus(member.id, member.status)}
                  >
                    {member.status}
                  </span>
                </div>
              </CardHeader>
              <CardContent className="flex items-center justify-between">
                <div className="flex items-center gap-1 text-sm text-muted-foreground">
                  <Phone className="h-3 w-3" />{member.contact}
                </div>
                <Button variant="ghost" size="icon" className="h-8 w-8 text-destructive" onClick={() => handleRemove(member.id)}>
                  <Trash2 className="h-4 w-4" />
                </Button>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
    </AppLayout>
  );
};

export default StaffPage;
