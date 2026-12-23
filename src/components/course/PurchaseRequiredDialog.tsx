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
import { Lock } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import { useFreeAccessCourse } from "@/hooks/useFreeAccess";
import { FREE_ACCESS_SLUG, freeAccessHref } from "@/lib/freeAccess";

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  courseSlug: string;
}

export function PurchaseRequiredDialog({ open, onOpenChange, courseSlug }: Props) {
  const navigate = useNavigate();
  const { user } = useAuth();
  const { data: freeCourse } = useFreeAccessCourse();
  const isFree = !!freeCourse && courseSlug === FREE_ACCESS_SLUG;
  return (
    <AlertDialog open={open} onOpenChange={onOpenChange}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <div className="mx-auto mb-2 flex h-12 w-12 items-center justify-center rounded-full bg-primary/10">
            <Lock className="h-6 w-6 text-primary" />
          </div>
          <AlertDialogTitle className="text-center">{isFree ? "Free sign-up required" : "Purchase required"}</AlertDialogTitle>
          <AlertDialogDescription className="text-center">
            {isFree
              ? "This course is free right now. Sign up to open every chapter, assignment and the AI tutor."
              : "To access this chapter, please purchase the course. You'll unlock all chapters, assignments, AI tutor and more."}
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter className="sm:justify-center gap-2">
          <AlertDialogCancel>Not now</AlertDialogCancel>
          <AlertDialogAction onClick={() => navigate(isFree ? freeAccessHref(!!user) : `/course/${courseSlug}/`)}>
            {isFree ? "Get free access" : "Purchase course"}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
