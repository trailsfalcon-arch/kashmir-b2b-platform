import platform from '../config/platform';
import PortalShell from './PortalShell';
import {
  SquaresFour, MagnifyingGlass, ClipboardText, User, Car,
} from '@phosphor-icons/react';

const navItems = [
  { path: '/agent/dashboard', label: 'Dashboard',     icon: SquaresFour },
  { path: '/agent/search',    label: 'Search Hotels', icon: MagnifyingGlass },
  { path: '/agent/transport', label: 'Transport',     icon: Car },
  { path: '/agent/bookings',  label: 'My Bookings',   icon: ClipboardText },
  { path: '/agent/profile',   label: 'Profile',       icon: User },
];

const menuItems = [
  { label: 'My Profile',  icon: User,          path: '/agent/profile' },
  { label: 'My Bookings', icon: ClipboardText, path: '/agent/bookings' },
  { label: 'Search',      icon: MagnifyingGlass, path: '/agent/search' },
];

export default function AgentDashboardLayout({ children }) {
  return (
    <PortalShell
      navItems={navItems}
      menuItems={menuItems}
      brandHome="/agent/dashboard"
      profilePath="/agent/profile"
      portalName={platform.agent.portalName}
      sectionLabel="Agency"
      fallbackInitial="A"
    >
      {children}
    </PortalShell>
  );
}
