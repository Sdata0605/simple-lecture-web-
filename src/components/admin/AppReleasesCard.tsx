import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Loader2, Smartphone, Trash2 } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { supabase } from "@/integrations/supabase/client";

type Release = {
  id: number;
  platform: string;
  version_code: number;
  version_name: string;
  title: string;
  message: string;
  is_mandatory: boolean;
  store_url: string | null;
  is_active: boolean;
  published_at: string;
};

const QUERY_KEY = ["admin-app-releases"];

const emptyForm = {
  version_code: "",
  version_name: "",
  title: "Update available",
  message: "",
  is_mandatory: false,
  store_url: "",
};

async function fetchReleases(): Promise<Release[]> {
  const { data, error } = await supabase
    .from("app_releases")
    .select("*")
    .eq("platform", "android")
    .order("version_code", { ascending: false })
    .limit(20);
  if (error) throw error;
  return (data ?? []) as Release[];
}

/**
 * Publish an Android app update to the mobile app's "Update available" bottom sheet.
 * Use it after the new build is live on Google Play. Writes are limited to admins by RLS.
 */
export function AppReleasesCard() {
  const { toast } = useToast();
  const qc = useQueryClient();
  const [form, setForm] = useState(emptyForm);
  const [saving, setSaving] = useState(false);
  const [busyId, setBusyId] = useState<number | null>(null);

  const { data: releases, isLoading, error } = useQuery({
    queryKey: QUERY_KEY,
    queryFn: fetchReleases,
    staleTime: 30_000,
  });

  const latest = (releases ?? []).find((r) => r.is_active);
  const refresh = () => qc.invalidateQueries({ queryKey: QUERY_KEY });

  async function publish() {
    const versionCode = Number(form.version_code);
    if (!Number.isInteger(versionCode) || versionCode <= 0) {
      toast({ title: "Version code must be a whole number above 0", variant: "destructive" });
      return;
    }
    if (!form.version_name.trim()) {
      toast({ title: "Enter the version name shown to students (e.g. 1.0.2)", variant: "destructive" });
      return;
    }
    if (latest && versionCode <= latest.version_code) {
      toast({
        title: `Version code must be higher than the current ${latest.version_code}`,
        variant: "destructive",
      });
      return;
    }
    setSaving(true);
    const { error: insertError } = await supabase.from("app_releases").insert({
      platform: "android",
      version_code: versionCode,
      version_name: form.version_name.trim(),
      title: form.title.trim() || "Update available",
      message: form.message.trim(),
      is_mandatory: form.is_mandatory,
      store_url: form.store_url.trim() || null,
      is_active: true,
    });
    setSaving(false);
    if (insertError) {
      toast({ title: "Could not publish", description: insertError.message, variant: "destructive" });
      return;
    }
    toast({ title: "Update published", description: "Students see the sheet the next time the app opens." });
    setForm(emptyForm);
    await refresh();
  }

  async function setActive(release: Release, active: boolean) {
    setBusyId(release.id);
    const { error: updateError } = await supabase
      .from("app_releases")
      .update({ is_active: active })
      .eq("id", release.id);
    setBusyId(null);
    if (updateError) {
      toast({ title: "Could not update", description: updateError.message, variant: "destructive" });
      return;
    }
    await refresh();
  }

  async function remove(release: Release) {
    if (!window.confirm(`Delete version ${release.version_code} (${release.title})? This cannot be undone.`)) return;
    setBusyId(release.id);
    const { error: deleteError } = await supabase.from("app_releases").delete().eq("id", release.id);
    setBusyId(null);
    if (deleteError) {
      toast({ title: "Could not delete", description: deleteError.message, variant: "destructive" });
      return;
    }
    await refresh();
  }

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center gap-2">
          <Smartphone className="h-5 w-5 text-primary" />
          <div>
            <CardTitle>Mobile app update notice</CardTitle>
            <CardDescription>
              Publish here after the new Android build is live on Google Play. Students on an older
              version see a bottom sheet with your message and an "Update now" button.
              {latest
                ? ` Current: version ${latest.version_code} (${latest.version_name})${latest.is_mandatory ? ", mandatory" : ""}.`
                : " No update is currently announced."}
            </CardDescription>
          </div>
        </div>
      </CardHeader>
      <CardContent className="space-y-6">
        <div className="grid gap-4 md:grid-cols-2">
          <div className="space-y-2">
            <Label htmlFor="rel-code">Version code</Label>
            <Input
              id="rel-code"
              inputMode="numeric"
              placeholder="e.g. 22 (the versionCode in app.json)"
              value={form.version_code}
              onChange={(e) => setForm({ ...form, version_code: e.target.value.replace(/\D/g, "") })}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="rel-name">Version name</Label>
            <Input
              id="rel-name"
              placeholder="e.g. 1.0.2"
              value={form.version_name}
              onChange={(e) => setForm({ ...form, version_name: e.target.value })}
            />
          </div>
          <div className="space-y-2 md:col-span-2">
            <Label htmlFor="rel-title">Sheet title</Label>
            <Input
              id="rel-title"
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
            />
          </div>
          <div className="space-y-2 md:col-span-2">
            <Label htmlFor="rel-message">What's new</Label>
            <Textarea
              id="rel-message"
              rows={4}
              placeholder="Shown to students in the sheet. Keep it short."
              value={form.message}
              onChange={(e) => setForm({ ...form, message: e.target.value })}
            />
          </div>
          <div className="space-y-2 md:col-span-2">
            <Label htmlFor="rel-store">Play Store link (optional)</Label>
            <Input
              id="rel-store"
              placeholder="Leave empty to use the app's Play Store page"
              value={form.store_url}
              onChange={(e) => setForm({ ...form, store_url: e.target.value })}
            />
          </div>
          <div className="flex items-center justify-between rounded-md border p-3 md:col-span-2">
            <div>
              <Label htmlFor="rel-mandatory">Mandatory update</Label>
              <p className="text-xs text-muted-foreground">
                Students on older versions cannot close the sheet until they update.
              </p>
            </div>
            <Switch
              id="rel-mandatory"
              checked={form.is_mandatory}
              onCheckedChange={(checked) => setForm({ ...form, is_mandatory: checked })}
            />
          </div>
        </div>
        <div className="flex justify-end">
          <Button onClick={publish} disabled={saving}>
            {saving && <Loader2 className="h-4 w-4 mr-1 animate-spin" />}
            Publish update
          </Button>
        </div>

        <div>
          <h3 className="mb-2 text-sm font-semibold">Published releases</h3>
          {isLoading ? (
            <p className="text-sm text-muted-foreground">Loading…</p>
          ) : error ? (
            <p className="text-sm text-destructive">Could not load releases: {(error as Error).message}</p>
          ) : (releases ?? []).length === 0 ? (
            <p className="text-sm text-muted-foreground">Nothing published yet.</p>
          ) : (
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Version</TableHead>
                    <TableHead>Title</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Published</TableHead>
                    <TableHead />
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {(releases ?? []).map((r) => (
                    <TableRow key={r.id}>
                      <TableCell className="font-medium">
                        {r.version_code} <span className="text-xs text-muted-foreground">({r.version_name})</span>
                      </TableCell>
                      <TableCell className="max-w-xs truncate">{r.title}</TableCell>
                      <TableCell>
                        {r.is_active ? (
                          <Badge className="bg-emerald-100 text-emerald-800">
                            {r.is_mandatory ? "Active · mandatory" : "Active"}
                          </Badge>
                        ) : (
                          <Badge variant="secondary">Hidden</Badge>
                        )}
                      </TableCell>
                      <TableCell className="text-xs text-muted-foreground">
                        {new Date(r.published_at).toLocaleString()}
                      </TableCell>
                      <TableCell className="text-right">
                        <div className="flex justify-end gap-2">
                          <Button
                            variant="outline"
                            size="sm"
                            disabled={busyId === r.id}
                            onClick={() => setActive(r, !r.is_active)}
                          >
                            {r.is_active ? "Hide" : "Show"}
                          </Button>
                          <Button
                            variant="ghost"
                            size="sm"
                            disabled={busyId === r.id}
                            onClick={() => remove(r)}
                            aria-label={`Delete version ${r.version_code}`}
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  );
}
