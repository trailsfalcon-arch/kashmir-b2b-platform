import platform from '../config/platform';
import PortalShell from './PortalShell';
import {
  Buildings, Bed, CreditCard, CalendarBlank, ClipboardText,
  Users, ChartBar, Gear,
} from '@phosphor-icons/react';

const navItems = [
  { path: '/hotel/dashboard',  label: 'Dashboard',        icon: Buildings },
  { path: '/hotel/room-types', label: 'Room Types',       icon: Bed },
  { path: '/hotel/rate-cards', label: 'Rate Cards',       icon: CreditCard },
  { path: '/hotel/inventory',  label: 'Inventory',        icon: CalendarBlank },
  { path: '/hotel/bookings',   label: 'Bookings',         icon: ClipboardText },
  { path: '/hotel/rate-plans', label: 'Agent Rate Plans', icon: Users },
  { path: '/hotel/reports',    label: 'Reports',          icon: ChartBar },
];

const menuItems = [
  { label: 'Hotel Profile',    icon: Buildings, path: '/hotel/profile' },
  { label: 'Account Settings', icon: Gear,      path: '/hotel/profile' },
  { label: 'Reports',          icon: ChartBar,  path: '/hotel/reports' },
];

export default function DashboardLayout({ children }) {
  return (
    <PortalShell
      navItems={navItems}
      menuItems={menuItems}
      brandHome="/hotel/dashboard"
      profilePath="/hotel/profile"
      portalName={platform.hotel.portalName}
      sectionLabel="Property"
      fallbackInitial="H"
    >
      {children}
    </PortalShell>
  );
}
