import { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useQueryClient } from '@tanstack/react-query';
import { Building2, Check, ChevronDown, Store } from 'lucide-react';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { useAuth } from '@/hooks/use-auth';
import { useOrg, type ActiveOrg } from '@/hooks/use-org';
import { useMyOrganizations } from '@/hooks/queries/use-organizations';
import { effectiveRole } from '@/lib/effective-role';
import { homeFor } from '@/lib/redirect';

const ROLE_LABEL = { ORG_OWNER: 'Owner', ORG_ADMIN: 'Admin', TEACHER: 'Teacher', LEARNER: 'Learner' } as const;

/**
 * Switches between the public marketplace and the user's organisations. Switching
 * cancels in-flight requests and drops all cached data, so nothing from one
 * organisation is ever shown in another.
 */
export function OrgSwitcher() {
  const { user, status } = useAuth();
  const { active, select } = useOrg();
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const { data } = useMyOrganizations(user?.id, status === 'authenticated');
  const memberships = data?.data;

  // Keep the stored selection in line with the server: drop an org the user was
  // removed from, and pick up role changes.
  useEffect(() => {
    if (!memberships || !active || !user) return;
    const current = memberships.find((m) => m.organization.id === active.id);
    if (!current) {
      queryClient.clear();
      select(null, user.id);
    } else if (current.role !== active.role || current.organization.name !== active.name) {
      select({ id: active.id, name: current.organization.name, role: current.role }, user.id);
    }
  }, [memberships, active, user, select, queryClient]);

  if (!user || !memberships || memberships.length === 0) return null;

  async function switchTo(org: ActiveOrg | null) {
    if (!user || (org?.id ?? null) === (active?.id ?? null)) return;
    await queryClient.cancelQueries();
    queryClient.clear();
    select(org, user.id);
    navigate(homeFor(effectiveRole(user.role, org)), { replace: true });
  }

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        className="flex items-center gap-2 rounded-md border px-3 py-1.5 text-sm hover:bg-gray-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        aria-label="Switch organization"
      >
        {active ? <Building2 className="h-4 w-4" aria-hidden="true" /> : <Store className="h-4 w-4" aria-hidden="true" />}
        <span className="max-w-[10rem] truncate">{active ? active.name : 'Marketplace'}</span>
        <ChevronDown className="h-3.5 w-3.5 opacity-60" aria-hidden="true" />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="start" className="w-64">
        <DropdownMenuLabel className="text-xs text-muted-foreground">Work in</DropdownMenuLabel>
        <DropdownMenuItem onSelect={() => switchTo(null)}>
          <Store className="h-4 w-4" aria-hidden="true" />
          <span className="flex-1">Marketplace</span>
          {!active && <Check className="h-4 w-4" aria-label="current" />}
        </DropdownMenuItem>
        <DropdownMenuSeparator />
        {memberships.map(({ organization, role }) => (
          <DropdownMenuItem key={organization.id} onSelect={() => switchTo({ id: organization.id, name: organization.name, role })}>
            <Building2 className="h-4 w-4" aria-hidden="true" />
            <span className="flex-1 truncate">{organization.name}</span>
            <span className="text-xs text-muted-foreground">{ROLE_LABEL[role]}</span>
            {active?.id === organization.id && <Check className="h-4 w-4" aria-label="current" />}
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
