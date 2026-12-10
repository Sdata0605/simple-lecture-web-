import { useEffect, useRef } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { clearPendingTrial, readPendingTrial, registerTrialLead } from "@/lib/trialLeads";

/**
 * Mounted once in App. When a user has just signed up through a free-trial entry point (the signup page left a
 * pending marker), this turns the new account into a trial lead. Renders nothing.
 */
export const TrialLeadRegistrar = () => {
  const { user } = useAuth();
  const doneFor = useRef<string | null>(null);

  useEffect(() => {
    if (!user || doneFor.current === user.id) return;
    const pending = readPendingTrial();
    if (!pending) return;
    doneFor.current = user.id;
    // The marker is removed whether or not the account counted as new (old accounts are never re-labelled).
    registerTrialLead(pending).finally(clearPendingTrial);
  }, [user]);

  return null;
};
