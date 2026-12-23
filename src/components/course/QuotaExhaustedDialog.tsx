import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Sparkles } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import { useFreeAccessCourse } from "@/hooks/useFreeAccess";
import { FREE_ACCESS_SLUG, freeAccessHref } from "@/lib/freeAccess";

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  courseSlug: string;
  tab: "AI" | "Doubts";
}

export function QuotaExhaustedDialog({ open, onOpenChange, courseSlug, tab }: Props) {
  const navigate = useNavigate();
  const { user } = useAuth();
  const { data: freeCourse } = useFreeAccessCourse();
  const isFree = !!freeCourse && courseSlug === FREE_ACCESS_SLUG;
  return (
    <AlertDialog open={open} onOpenChange={onOpenChange}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <div className="mx-auto mb-2 flex h-12 w-12 items-center justify-center rounded-full bg-primary/10">
            <Sparkles className="h-6 w-6 text-primary" />
          </div>
          <AlertDialogTitle className="text-center">
            You've used all your free {tab} questions
          </AlertDialogTitle>
          <AlertDialogDescription className="text-center">
            {isFree
              ? "This course is free right now. Get free access to keep asking."
              : "To ask more questions and clear your doubts, please purchase the course."}
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter className="sm:justify-center gap-2">
          <AlertDialogCancel>Close</AlertDialogCancel>
          <AlertDialogAction onClick={() => navigate(isFree ? freeAccessHref(!!user) : `/course/${courseSlug}/`)}>
            {isFree ? "Get free access" : "Buy course"}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
