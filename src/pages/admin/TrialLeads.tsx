import { useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import * as XLSX from "xlsx";
import { format } from "date-fns";
import { Download, Search, Users, ShoppingBag, Activity } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";

interface TrialLead {
  user_id: string;
  full_name: string | null;
  email: string | null;
  phone: string | null;
  source: string;
  whatsapp_consent: boolean;
  consent_at: string | null;
  signed_up_at: string;
  last_active_at: string | null;
  videos_watched: number;
  ai_questions: number;
  purchased_at: string | null;
  purchase_amount: number | null;
  purchased_courses: string | null;
}

type View = "all" | "active" | "inactive" | "purchased";

const fmt = (d: string | null, withTime = true) => (d ? format(new Date(d), withTime ? "dd MMM yyyy, h:mm a" : "dd MMM yyyy") : "—");
const isActive = (l: TrialLead) => Number(l.videos_watched) + Number(l.ai_questions) > 0;

const TrialLeads = () => {
  const [view, setView] = useState<View>("all");
  const [search, setSearch] = useState("");

  const { data: leads, isLoading, error } = useQuery({
    queryKey: ["admin-trial-leads"],
    queryFn: async (): Promise<TrialLead[]> => {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const { data, error } = await (supabase as any).rpc("get_trial_leads");
      if (error) throw error;
      return (data || []) as TrialLead[];
    },
  });

  const counts = useMemo(() => {
    const all = leads || [];
    return {
      all: all.length,
      active: all.filter(isActive).length,
      inactive: all.filter((l) => !isActive(l)).length,
      purchased: all.filter((l) => !!l.purchased_at).length,
    };
  }, [leads]);

  const rows = useMemo(() => {
    const q = search.trim().toLowerCase();
    return (leads || []).filter((l) => {
      if (view === "active" && !isActive(l)) return false;
      if (view === "inactive" && isActive(l)) return false;
      if (view === "purchased" && !l.purchased_at) return false;
      if (!q) return true;
      return [l.full_name, l.email, l.phone].some((v) => v?.toLowerCase().includes(q));
    });
  }, [leads, view, search]);

  const exportExcel = () => {
    const purchasedView = view === "purchased";
    const data = rows.map((l) => ({
      Name: l.full_name ?? "",
      "WhatsApp / Mobile": l.phone ?? "",
      Email: l.email ?? "",
      "Signed up": fmt(l.signed_up_at),
      "Message consent": l.whatsapp_consent ? "Yes" : "No",
      "Videos watched": Number(l.videos_watched),
      "AI questions": Number(l.ai_questions),
      "Last active": fmt(l.last_active_at),
      Status: l.purchased_at ? "Purchased" : isActive(l) ? "Active" : "Inactive",
      ...(purchasedView
        ? { "Purchased on": fmt(l.purchased_at), "Amount (INR)": l.purchase_amount ?? "", "Plan / course": l.purchased_courses ?? "" }
        : {}),
    }));
    const ws = XLSX.utils.json_to_sheet(data);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, purchasedView ? "Purchased after trial" : "Trial leads");
    XLSX.writeFile(wb, `${purchasedView ? "trial-purchasers" : "trial-leads"}-${format(new Date(), "yyyy-MM-dd")}.xlsx`);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Leads</h1>
          <p className="text-muted-foreground">People who signed up for the free trial, how much they use it, and who went on to buy.</p>
        </div>
        <Button onClick={exportExcel} disabled={!rows.length} data-testid="export-leads">
          <Download className="h-4 w-4 mr-2" />
          Export to Excel ({rows.length})
        </Button>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        {[
          { label: "Total leads", value: counts.all, icon: Users },
          { label: "Active (used trial)", value: counts.active, icon: Activity },
          { label: "Inactive", value: counts.inactive, icon: Users },
          { label: "Purchased a plan", value: counts.purchased, icon: ShoppingBag },
        ].map(({ label, value, icon: Icon }) => (
          <Card key={label}>
            <CardContent className="p-4 flex items-center gap-3">
              <Icon className="h-5 w-5 text-primary" />
              <div>
                <div className="text-2xl font-bold leading-none" data-testid={`count-${label}`}>{value}</div>
                <div className="text-xs text-muted-foreground mt-1">{label}</div>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <Tabs value={view} onValueChange={(v) => setView(v as View)}>
          <TabsList>
            <TabsTrigger value="all">All leads ({counts.all})</TabsTrigger>
            <TabsTrigger value="active">Active ({counts.active})</TabsTrigger>
            <TabsTrigger value="inactive">Inactive ({counts.inactive})</TabsTrigger>
            <TabsTrigger value="purchased">Purchased ({counts.purchased})</TabsTrigger>
          </TabsList>
        </Tabs>
        <div className="relative w-full sm:w-72">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input className="pl-9" placeholder="Search name, mobile or email" value={search} onChange={(e) => setSearch(e.target.value)} />
        </div>
      </div>

      <Card>
        <CardContent className="p-0 overflow-x-auto">
          {isLoading ? (
            <div className="p-6 space-y-2">{[...Array(5)].map((_, i) => <Skeleton key={i} className="h-10 w-full" />)}</div>
          ) : error ? (
            <div className="p-6 text-sm text-destructive">Could not load leads: {(error as Error).message}</div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Name</TableHead>
                  <TableHead>WhatsApp / Mobile</TableHead>
                  <TableHead>Email</TableHead>
                  <TableHead>Signed up</TableHead>
                  <TableHead>Consent</TableHead>
                  <TableHead className="text-right">Videos</TableHead>
                  <TableHead className="text-right">AI questions</TableHead>
                  <TableHead>Last active</TableHead>
                  <TableHead>Status</TableHead>
                  {view === "purchased" && <TableHead>Purchase</TableHead>}
                </TableRow>
              </TableHeader>
              <TableBody>
                {rows.length === 0 && (
                  <TableRow>
                    <TableCell colSpan={view === "purchased" ? 10 : 9} className="text-center text-muted-foreground py-10">
                      No leads here yet.
                    </TableCell>
                  </TableRow>
                )}
                {rows.map((l) => (
                  <TableRow key={l.user_id} data-testid="lead-row">
                    <TableCell className="font-medium">{l.full_name || "—"}</TableCell>
                    <TableCell>{l.phone || "—"}</TableCell>
                    <TableCell>{l.email || "—"}</TableCell>
                    <TableCell className="whitespace-nowrap">{fmt(l.signed_up_at)}</TableCell>
                    <TableCell>
                      <Badge variant={l.whatsapp_consent ? "default" : "outline"}>{l.whatsapp_consent ? "Yes" : "No"}</Badge>
                    </TableCell>
                    <TableCell className="text-right">{Number(l.videos_watched)}</TableCell>
                    <TableCell className="text-right">{Number(l.ai_questions)}</TableCell>
                    <TableCell className="whitespace-nowrap">{fmt(l.last_active_at)}</TableCell>
                    <TableCell>
                      {l.purchased_at ? (
                        <Badge className="bg-green-600 hover:bg-green-600">Purchased</Badge>
                      ) : isActive(l) ? (
                        <Badge className="bg-blue-600 hover:bg-blue-600">Active</Badge>
                      ) : (
                        <Badge variant="secondary">Inactive</Badge>
                      )}
                    </TableCell>
                    {view === "purchased" && (
                      <TableCell className="text-sm">
                        <div>{l.purchased_courses || "—"}</div>
                        <div className="text-muted-foreground">
                          {l.purchase_amount != null ? `₹${Number(l.purchase_amount).toLocaleString("en-IN")}` : ""} · {fmt(l.purchased_at, false)}
                        </div>
                      </TableCell>
                    )}
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>
    </div>
  );
};

export default TrialLeads;
