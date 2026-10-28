import platform from '../config/platform';
import PortalShell from './PortalShell';
import { SquaresFour, Users, Buildings, Envelope, ClipboardText, Gear } from '@phosphor-icons/react';

const navItems = [
  { path: '/admin/dashboard', label: 'Dashboard', icon: SquaresFour },
  { path: '/admin/agents',    label: 'Agents',    icon: Users },
  { path: '/admin/hotels',    label: 'Hotels',    icon: Buildings },
  { path: '/admin/invites',   label: 'Invites',   icon: Envelope },
  { path: '/admin/bookings',  label: 'Bookings',  icon: ClipboardText },
  { path: '/admin/settings',  label: 'Settings',  icon: Gear },
];

const menuItems = [
  { label: 'Dashboard',     icon: SquaresFour,    path: '/admin/dashboard' },
  { label: 'Manage Agents', icon: Users,          path: '/admin/agents' },
  { label: 'Manage Hotels', icon: Buildings,      path: '/admin/hotels' },
  { label: 'Invites',       icon: Envelope,       path: '/admin/invites' },
  { label: 'Bookings',      icon: ClipboardText,  path: '/admin/bookings' },
  { label: 'Settings',      icon: Gear,           path: '/admin/settings' },
];

export default function AdminDashboardLayout({ children }) {
  return (
    <PortalShell
      navItems={navItems}
      menuItems={menuItems}
      brandHome="/admin/dashboard"
      profilePath="/admin/dashboard"
      portalName={platform.admin.portalName}
      sectionLabel="Platform"
      fallbackInitial="A"
    >
      {children}
    </PortalShell>
  );
}
