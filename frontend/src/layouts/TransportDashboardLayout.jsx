import platform from '../config/platform';
import PortalShell from './PortalShell';
import { SquaresFour, Car, MapPin, ClipboardText } from '@phosphor-icons/react';

const navItems = [
  { path: '/transport/dashboard', label: 'Dashboard', icon: SquaresFour },
  { path: '/transport/vehicles', label: 'Vehicles', icon: Car },
  { path: '/transport/routes', label: 'Routes', icon: MapPin },
  { path: '/transport/jobs', label: 'Jobs', icon: ClipboardText },
];

export default function TransportDashboardLayout({ children }) {
  return (
    <PortalShell
      navItems={navItems}
      menuItems={navItems.map((n) => ({ label: n.label, icon: n.icon, path: n.path }))}
      brandHome="/transport/dashboard"
      profilePath="/transport/dashboard"
      portalName={platform.transporter.portalName}
      sectionLabel="Fleet"
      fallbackInitial="T"
    >
      {children}
    </PortalShell>
  );
}
