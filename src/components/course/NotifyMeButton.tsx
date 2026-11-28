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
  const [profilePhone, setProfilePhone] = useState<string | null>(null);
  const [phoneInput, setPhoneInput] = useState("");
  const [phoneError, setPhoneError] = useState<string | null>(null);

  // Is this user already on the list?
  useEffect(() => {
    if (authLoading) return;
    if (!user) {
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
      .then(({ data }) => {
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
    if (status !== "idle") return;

    if (!user) {
      const redirect = `${location.pathname}${location.search}`;
      navigate(`/auth?tab=login&redirect=${encodeURIComponent(redirect)}`);
      return;
    }

    const { data: profile } = await supabase
      .from("profiles")
      .select("email, phone_number")
      .eq("id", user.id)
      .maybeSingle();
    setProfileEmail(profile?.email ?? null);
    setProfilePhone(profile?.phone_number ?? null);
    setPhoneInput("");
    setPhoneError(null);
    setOpen(true);
  };

  const handleConfirm = async () => {
    if (!user) return;

    let phone = profilePhone;
    if (!phone) {
      const digits = phoneInput.replace(/\D/g, "");
      if (digits.length !== 10) {
        setPhoneError("Enter a 10-digit mobile number.");
        return;
      }
      phone = digits;
    }

    setStatus("saving");

    // Save a newly entered phone to the profile once. profiles.phone_number is
    // unique, so this can fail if another account uses it; the waitlist row
    // still carries the phone, so don't block the user.
    if (!profilePhone && phone) {
      const { error: profErr } = await supabase
        .from("profiles")
        .update({ phone_number: phone })
        .eq("id", user.id);
      if (!profErr) setProfilePhone(phone);
      else console.warn("NotifyMe: could not save phone to profile", profErr.message);
    }

    const { error } = await waitlist().insert({
      user_id: user.id,
      course_id: courseId,
      email,
      phone,
    });

    if (!error) {
      setStatus("saved");
      setOpen(false);
      toast.success("You're on the list", {
        description: `We'll email and text you when ${label} launches.`,
      });
      return;
    }
    if (error.code === "23505") {
      setStatus("saved");
      setOpen(false);
      toast.success("You're already on the list");
      return;
    }
    console.error("NotifyMe insert failed", error.message);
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
              We'll send one email and one SMS when this course opens for enrollment. No spam.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-3 text-sm">
            <div className="flex justify-between gap-3">
              <span className="text-muted-foreground">Email</span>
              <span className="font-medium break-all text-right">{email || "not available"}</span>
            </div>
            {profilePhone ? (
              <div className="flex justify-between gap-3">
                <span className="text-muted-foreground">Phone</span>
                <span className="font-medium">+91 {profilePhone}</span>
              </div>
            ) : (
              <div className="space-y-1.5">
                <Label htmlFor={`notify-phone-${courseId}`}>Mobile number for SMS</Label>
                <Input
                  id={`notify-phone-${courseId}`}
                  type="tel"
                  inputMode="numeric"
                  maxLength={10}
                  placeholder="10-digit mobile number"
                  value={phoneInput}
                  aria-invalid={!!phoneError}
                  onChange={(e) => {
                    setPhoneInput(e.target.value.replace(/\D/g, "").slice(0, 10));
                    setPhoneError(null);
                  }}
                />
                {phoneError ? (
                  <p className="text-xs text-destructive">{phoneError}</p>
                ) : (
                  <p className="text-xs text-muted-foreground">
                    10-digit Indian mobile number. We'll save it to your profile.
                  </p>
                )}
              </div>
            )}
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
