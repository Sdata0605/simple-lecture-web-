import { useState } from "react";
import { NavLink } from "react-router-dom";
import { BarChart3, BookMarked, ChevronRight, Eye, Flame, FolderTree, LogOut, Star, Users } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import { cn } from "@/lib/utils";

const itemClass = ({ isActive }: { isActive: boolean }) =>
  cn(
    "flex items-center gap-3 px-3 py-2.5 rounded-md transition-all text-sm font-medium",
    isActive
      ? "bg-sidebar-accent text-sidebar-accent-foreground"
      : "text-sidebar-foreground hover:bg-sidebar-accent/50"
  );

const subItemClass = ({ isActive }: { isActive: boolean }) =>
  cn(
    "flex items-center gap-2 px-3 py-2 rounded-md transition-all text-sm",
    isActive
      ? "bg-sidebar-accent text-sidebar-accent-foreground font-medium"
      : "text-sidebar-foreground hover:bg-sidebar-accent/50"
  );

const groupTriggerClass =
  "flex items-center justify-between w-full px-3 py-2.5 rounded-md hover:bg-sidebar-accent/50 text-sm font-medium text-sidebar-foreground transition-all";

const subListClass = "space-y-0.5 mt-1 ml-7 pl-3 border-l border-sidebar-border";

/** Sidebar shown to limited admin accounts (see lib/limitedAdmin.ts). Only the allowed pages appear. */
export const LimitedAdminSidebar = ({ onLogout }: { onLogout: () => void }) => {
  const [openCategories, setOpenCategories] = useState(true);
  const [openPrograms, setOpenPrograms] = useState(true);
  const [openUsers, setOpenUsers] = useState(true);

  return (
    <aside className="w-64 bg-sidebar border-r border-sidebar-border min-h-screen flex flex-col">
      <div className="p-6 border-b border-sidebar-border bg-background">
        <h1 className="text-xl font-bold tracking-tight text-foreground">SIMPLE LECTURE</h1>
      </div>

      <nav className="flex-1 p-3 space-y-1 overflow-y-auto">
        <NavLink to="/admin/analytics" className={itemClass}>
          <BarChart3 className="h-4 w-4" />
          <span>Analytics</span>
        </NavLink>

        <NavLink to="/admin" end className={itemClass}>
          <Flame className="h-4 w-4" />
          <span>Dashboard</span>
        </NavLink>

        <Collapsible open={openCategories} onOpenChange={setOpenCategories}>
          <CollapsibleTrigger className={groupTriggerClass}>
            <div className="flex items-center gap-3">
              <FolderTree className="h-4 w-4" />
              <span>Manage Category</span>
            </div>
            <ChevronRight className={cn("h-4 w-4 transition-transform", openCategories && "rotate-90")} />
          </CollapsibleTrigger>
          <CollapsibleContent className={subListClass}>
            <NavLink to="/admin/categories" className={subItemClass}>Categories</NavLink>
            <NavLink to="/admin/explore-by-goal" className={subItemClass}>Explore by Goal</NavLink>
            <NavLink to="/admin/settings/featured-courses" className={subItemClass}>
              <Star className="h-4 w-4" />
              Featured Courses
            </NavLink>
          </CollapsibleContent>
        </Collapsible>

        <Collapsible open={openPrograms} onOpenChange={setOpenPrograms}>
          <CollapsibleTrigger className={groupTriggerClass}>
            <div className="flex items-center gap-3">
              <BookMarked className="h-4 w-4" />
              <span>Manage Programs</span>
            </div>
            <ChevronRight className={cn("h-4 w-4 transition-transform", openPrograms && "rotate-90")} />
          </CollapsibleTrigger>
          <CollapsibleContent className={subListClass}>
            <NavLink to="/admin/courses" className={subItemClass}>Courses</NavLink>
            <NavLink to="/admin/popular-subjects" className={subItemClass}>Subjects</NavLink>
            <NavLink to="/admin/question-bank" className={subItemClass}>Question Bank</NavLink>
            <NavLink to="/admin/assignments" className={subItemClass}>Assignments</NavLink>
          </CollapsibleContent>
        </Collapsible>

        <Collapsible open={openUsers} onOpenChange={setOpenUsers}>
          <CollapsibleTrigger className={groupTriggerClass}>
            <div className="flex items-center gap-3">
              <Users className="h-4 w-4" />
              <span>Enrollments</span>
            </div>
            <ChevronRight className={cn("h-4 w-4 transition-transform", openUsers && "rotate-90")} />
          </CollapsibleTrigger>
          <CollapsibleContent className={subListClass}>
            <NavLink to="/admin/users" className={subItemClass}>Students</NavLink>
            <NavLink to="/admin/batches" className={subItemClass}>Batches</NavLink>
            <NavLink to="/admin/orders" className={subItemClass}>Orders</NavLink>
            <NavLink to="/admin/promo-codes" className={subItemClass}>Promo Codes</NavLink>
            <NavLink to="/admin/parents" className={subItemClass}>Parents</NavLink>
            <NavLink to="/admin/instructors" className={subItemClass}>Instructors</NavLink>
            <NavLink to="/admin/staff" className={subItemClass}>Staff</NavLink>
          </CollapsibleContent>
        </Collapsible>

        <NavLink to="/admin/sales-leads" className={itemClass}>
          <Users className="h-4 w-4" />
          <span>Sales Leads</span>
        </NavLink>

        <NavLink to="/admin/visitor-analytics" className={itemClass}>
          <Eye className="h-4 w-4" />
          <span>Visitor Analytics</span>
        </NavLink>
      </nav>

      <div className="p-3 border-t border-sidebar-border">
        <Button variant="ghost" className="w-full justify-start gap-3" onClick={onLogout}>
          <LogOut className="h-4 w-4" />
          Logout
        </Button>
      </div>
    </aside>
  );
};
