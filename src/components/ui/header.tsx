import { useNavigate, Link } from "react-router-dom";
import { useQueryClient } from "@tanstack/react-query";
import { Bell, LogOut, Settings, Search } from "lucide-react";
import { SidebarTrigger } from "@/components/ui/sidebar";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useAuth } from "@/hooks/use-auth";
import { Input } from "./input";
import { OrgSwitcher } from "@/components/org/OrgSwitcher";
import { Button } from "./button";

function initials(name: string | undefined) {
  const parts = (name ?? "").trim().split(/\s+/).filter(Boolean);
  return (parts[0]?.[0] ?? "?").toUpperCase() + (parts[1]?.[0] ?? "").toUpperCase();
}

export function Header() {
  const { user, logout } = useAuth();
  const queryClient = useQueryClient();
  const navigate = useNavigate();

  // Signs out on this device and drops cached data so the next user of a shared
  // device can't see it (BUG-03).
  async function handleLogout() {
    await logout();
    queryClient.clear();
    navigate("/login", { replace: true });
  }

  return (
    <header className=" backdrop-blur supports-[backdrop-filter]:bg-background/60">
      <div className="flex py-2 items-center px-4 gap-4">
        <SidebarTrigger />

        <div className="flex flex-1 items-center justify-between">
          <div className="flex items-center gap-4">
            <OrgSwitcher />
            <form className="relative hidden md:flex bg-[#f3f4fa] focus:outline-none" role="search">
              <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground " color="#8c8c8c" aria-hidden="true" />
              <Input
                type="search"
                placeholder="Search..."
                aria-label="Search"
                className="w-64 rounded-lg bg-background pl-8 md:w-80 focus:outline-8
                focus-visible:border-ring focus-visible:ring-ring/10 focus-visible:ring-[0px]
                "
              />
            </form>
          </div>

          <div className="flex items-center gap-4">
            <Button variant="outline" size="icon" className="relative">
              <Bell className="h-5 w-5" />
              <span className="absolute right-1.5 top-1.5 flex h-2 w-2 rounded-full bg-primary" />
              <span className="sr-only">Notifications</span>
            </Button>

          <DropdownMenu>
            <DropdownMenuTrigger
              className="rounded-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              aria-label="Account menu"
            >
              <Avatar>
                <AvatarFallback>{initials(user?.name)}</AvatarFallback>
              </Avatar>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-56">
              <DropdownMenuLabel className="font-normal">
                <p className="text-sm font-medium truncate">{user?.name}</p>
                <p className="text-xs text-muted-foreground truncate">{user?.email}</p>
              </DropdownMenuLabel>
              <DropdownMenuSeparator />
              {user?.role === "student" && (
                <DropdownMenuItem asChild>
                  <Link to="/student/settings">
                    <Settings className="h-4 w-4" aria-hidden="true" />
                    Settings
                  </Link>
                </DropdownMenuItem>
              )}
              <DropdownMenuItem onSelect={handleLogout}>
                <LogOut className="h-4 w-4" aria-hidden="true" />
                Log out
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
          </div>
        </div>
      </div>
    </header>
  );
}
