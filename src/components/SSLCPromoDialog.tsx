import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { GraduationCap, Sparkles, BookOpen, Clock } from "lucide-react";
import { safeSessionStorage } from "@/lib/safeStorage";
import { useAuth } from "@/contexts/AuthContext";
import { buildTrialSignupUrl } from "@/lib/trialLeads";
import { useFreeAccessCourse } from "@/hooks/useFreeAccess";
import { freeAccessHref } from "@/lib/freeAccess";

/** Home-page pop-up: invites visitors who are not signed in to start the free trial. */
export const SSLCPromoDialog = () => {
  const [open, setOpen] = useState(false);
  const navigate = useNavigate();
  const { user, isLoading } = useAuth();
  const { data: freeCourse } = useFreeAccessCourse();

  const sessionKey = "free-trial-popup-dismissed";

  useEffect(() => {
    if (isLoading || user) return;
    if (safeSessionStorage.getItem(sessionKey)) return;
    const timer = setTimeout(() => setOpen(true), 800);
    return () => clearTimeout(timer);
  }, [isLoading, user]);

  const handleDismiss = () => {
    setOpen(false);
    safeSessionStorage.setItem(sessionKey, "1");
  };

  const handleJoin = () => {
    handleDismiss();
    navigate(freeCourse ? freeAccessHref(false) : buildTrialSignupUrl());
  };

  return (
    <Dialog open={open} onOpenChange={(v) => !v && handleDismiss()}>
      <DialogContent className="max-w-[320px] border-0 bg-gradient-to-br from-primary/5 via-background to-accent/10 shadow-2xl p-3" data-testid="free-trial-popup">
        <DialogHeader className="text-center space-y-1.5">
          <div className="mx-auto flex h-9 w-9 items-center justify-center rounded-full bg-primary/10">
            <GraduationCap className="h-4 w-4 text-primary" />
          </div>
          <DialogTitle className="text-base font-bold tracking-tight">
            {freeCourse ? "SSLC course is FREE 🎓" : "Start your FREE trial 🎓"}
          </DialogTitle>
          <DialogDescription className="text-xs text-muted-foreground leading-relaxed">
            {freeCourse ? "Get " : "Try "}
            <span className="font-semibold text-foreground">
              {freeCourse ? "every chapter and the AI teacher" : "free lessons and the AI teacher"}
            </span>{" "}
            — no payment needed.
          </DialogDescription>
        </DialogHeader>

        <div className="grid gap-1.5 py-1.5">
          {[
            { icon: BookOpen, text: freeCourse ? "All chapters unlocked" : "Free video lessons" },
            { icon: Sparkles, text: "Ask the AI teacher your doubts" },
            { icon: Clock, text: "Sign up in under a minute" },
          ].map(({ icon: Icon, text }) => (
            <div key={text} className="flex items-center gap-2 rounded-md bg-muted/50 px-2 py-1.5 text-xs">
              <Icon className="h-3.5 w-3.5 shrink-0 text-primary" />
              <span>{text}</span>
            </div>
          ))}
        </div>

        <Button
          onClick={handleJoin}
          className="w-full mt-1 bg-primary hover:bg-primary/90 text-primary-foreground font-semibold text-xs h-9 rounded-xl shadow-lg"
        >
          {freeCourse ? "Sign up free →" : "Sign up for Free Trial →"}
        </Button>
      </DialogContent>
    </Dialog>
  );
};
