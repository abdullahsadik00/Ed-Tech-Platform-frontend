import { BookOpen, Building2, ClipboardCheck, LayoutDashboard } from 'lucide-react';
import { NavLink } from 'react-router-dom';
import { SidebarMenuItem, SidebarMenuButton } from '@/components/ui/sidebar';

const menuItems = [
  { to: '/admin', end: true, icon: ClipboardCheck, label: 'Instructor applications' },
  { to: '/admin/organizations', end: false, icon: Building2, label: 'Organizations' },
  { to: '/teacher', end: true, icon: LayoutDashboard, label: 'Teaching dashboard' },
  { to: '/courses', end: false, icon: BookOpen, label: 'Course catalog' },
];

export function AdminMenu() {
  return (
    <>
      {menuItems.map(({ to, end, icon: Icon, label }) => (
        <SidebarMenuItem key={to}>
          <NavLink to={to} end={end}>
            {({ isActive }) => (
              <SidebarMenuButton tooltip={label} isActive={isActive}>
                <Icon className="h-4 w-4" />
                <span>{label}</span>
              </SidebarMenuButton>
            )}
          </NavLink>
        </SidebarMenuItem>
      ))}
    </>
  );
}
