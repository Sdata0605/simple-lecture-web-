import { useEffect, useState, type MouseEvent } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { Bell, BellRing, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { Button, type ButtonProps } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { cn } from "@/lib/utils";

// Debug logs: open the browser console (F12) and filter by "[NotifyMe]".
const nlog = (step: string, data?: unknown) => console.log(`[NotifyMe] ${step}`, data ?? "");

/**
 * "Notify me" for Coming Soon courses. See docs/briefs/notify-me.md.
 *
 * Writes to public.course_waitlist (RLS: users insert/select their own rows).
 * That table is not in the generated Supabase types yet, so it is accessed
 * through a narrowly typed cast below.
 */

type WaitlistRow = { id: string };
type WaitlistInsert = {
  user_id: string;
  course_id: string;
  email: string | null;
  phone: string | null;
};
type PgResult<T> = Promise<{ data: T | null; error: { code?: string; message: string } | null }>;
type WaitlistTable = {
  select: (cols: string) => {
    eq: (c: string, v: string) => {
      eq: (c: string, v: string) => { maybeSingle: () => PgResult<WaitlistRow> };
    };
  };
  insert: (row: WaitlistInsert) => PgResult<null>;
};
const waitlist = () =>
  (supabase as unknown as { from: (t: "course_waitlist") => WaitlistTable }).from("course_waitlist");

type Status = "loading" | "idle" | "saving" | "saved";

interface NotifyMeButtonProps {
  courseId: string;
  courseName?: string;
  size?: ButtonProps["size"];
  variant?: ButtonProps["variant"];
  className?: string;
}

export function NotifyMeButton({
  courseId,
  courseName,
  size = "default",
  variant = "default",
  className,
}: NotifyMeButtonProps) {
  const { user, isLoading: authLoading } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const [status, setStatus] = useState<Status>("loading");
  const [open, setOpen] = useState(false);
  const [profileEmail, setProfileEmail] = useState<string | null>(null);

  // Is this user already on the list?
  useEffect(() => {
    nlog("1 effect: check waitlist", { courseId, authLoading, userId: user?.id ?? null });
    if (authLoading) return;
    if (!user) {
      nlog("1a no user: status idle");
      setStatus("idle");
      return;
    }
    let cancelled = false;
    setStatus("loading");
    waitlist()
      .select("id")
      .eq("user_id", user.id)
      .eq("course_id", courseId)
      .maybeSingle()
      .then(({ data, error }) => {
        nlog("1b waitlist check result", { alreadySaved: !!data, error: error ? { code: error.code, message: error.message } : null, cancelled });
        if (!cancelled) setStatus(data ? "saved" : "idle");
      });
    return () => {
      cancelled = true;
    };
  }, [authLoading, user, courseId]);

  const email = profileEmail || user?.email || null;
  const label = courseName || "this course";

  const handleClick = async (e: MouseEvent) => {
    // Cards wrap this in a <Link>/clickable Card: never open the course page.
    e.preventDefault();
    e.stopPropagation();
    nlog("2 click Notify me", { status, loggedIn: !!user, courseId });
    if (status !== "idle") {
      nlog("2a ignored: status is not idle", { status });
      return;
    }

    if (!user) {
      const redirect = `${location.pathname}${location.search}`;
      nlog("2b not logged in: go to login", { redirect });
      navigate(`/auth?tab=login&redirect=${encodeURIComponent(redirect)}`);
      return;
    }

    const { data: profile, error: profErr } = await supabase
      .from("profiles")
      .select("email")
      .eq("id", user.id)
      .maybeSingle();
    nlog("3 profile email lookup", { profileEmail: profile?.email ?? null, authEmail: user.email ?? null, error: profErr ? { code: profErr.code, message: profErr.message } : null });
    setProfileEmail(profile?.email ?? null);
    setOpen(true);
    nlog("4 dialog opened");
  };

  const handleConfirm = async () => {
    if (!user) return;

    setStatus("saving");

    // Email only: the alert goes to the account email.
    const payload = { user_id: user.id, course_id: courseId, email, phone: null };
    nlog("5 confirm: inserting waitlist row", payload);
    const { error } = await waitlist().insert(payload);
    nlog("6 insert result", error ? { code: error.code, message: error.message, details: (error as { details?: string }).details, hint: (error as { hint?: string }).hint } : "ok");

    if (!error) {
      nlog("7 saved: success");
      setStatus("saved");
      setOpen(false);
      toast.success("You're on the list", {
        description: `We'll email you when ${label} launches.`,
      });
      return;
    }
    if (error.code === "23505") {
      nlog("7b already on the list (duplicate)");
      setStatus("saved");
      setOpen(false);
      toast.success("You're already on the list");
      return;
    }
    console.error("[NotifyMe] 7c insert FAILED", error);
    setStatus("idle");
    toast.error("Couldn't save. Please try again.");
  };

  const saved = status === "saved";

  return (
    // Stop clicks (including those bubbling from the portalled dialog) from
    // reaching a wrapping <Link> or clickable Card.
    <span className={cn("inline-flex", className?.includes("w-full") && "w-full")} onClick={(e) => e.stopPropagation()}>
      <Button
        type="button"
        size={size}
        variant={saved ? "outline" : variant}
        className={cn(saved && "text-green-600 border-green-600/40 hover:text-green-600", className)}
        disabled={status === "loading" || status === "saving" || saved}
        onClick={handleClick}
        aria-live="polite"
      >
        {status === "loading" || status === "saving" ? (
          <Loader2 className="h-4 w-4 mr-1.5 animate-spin" />
        ) : saved ? (
          <BellRing className="h-4 w-4 mr-1.5" />
        ) : (
          <Bell className="h-4 w-4 mr-1.5" />
        )}
        {status === "saving" ? "Saving..." : saved ? "We'll notify you" : "Notify me"}
      </Button>

      <Dialog open={open} onOpenChange={(o) => status !== "saving" && setOpen(o)}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Get notified when {label} launches</DialogTitle>
            <DialogDescription>
              We'll send one email to your account address when this course opens for enrollment. No spam.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-3 text-sm">
            <div className="flex justify-between gap-3">
              <span className="text-muted-foreground">Email</span>
              <span className="font-medium break-all text-right">{email || "not available"}</span>
            </div>
          </div>

          <DialogFooter className="gap-2 sm:gap-0">
            <Button type="button" variant="ghost" onClick={() => setOpen(false)} disabled={status === "saving"}>
              Cancel
            </Button>
            <Button type="button" onClick={handleConfirm} disabled={status === "saving"}>
              {status === "saving" ? <Loader2 className="h-4 w-4 mr-1.5 animate-spin" /> : <Bell className="h-4 w-4 mr-1.5" />}
              {status === "saving" ? "Saving..." : "Notify me"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </span>
  );
}

export default NotifyMeButton;
