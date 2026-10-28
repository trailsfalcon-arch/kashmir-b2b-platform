import { useEffect, useState } from 'react';
import { listBookings } from '../../api/admin';
import StatusBadge from '../../components/StatusBadge';
import platform from '../../config/platform';
import toast from 'react-hot-toast';
import PageHeader from '../../components/PageHeader';

export default function AdminBookings() {
  const [bookings, setBookings] = useState([]);
  const [status, setStatus] = useState('');

  useEffect(() => {
    listBookings(status ? { status } : {})
      .then((res) => setBookings(res.data.bookings || res.data || []))
      .catch(() => toast.error('Failed to load bookings'));
  }, [status]);

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Platform"
        title="All bookings"
        actions={<>
        <select className="input-base w-40" value={status} onChange={(e) => setStatus(e.target.value)}>
          <option value="">All</option>
          {['held','pending','confirmed','completed','cancelled','expired','no_show'].map((s) => (
            <option key={s} value={s}>{s}</option>
          ))}
        </select>
        </>}
      />
      <div className="card card-static overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="text-left text-[var(--text-secondary)]">
              <th className="p-3">Ref</th><th>Hotel</th><th>Agent</th><th>Dates</th><th>Total</th><th>Status</th>
            </tr>
          </thead>
          <tbody>
            {bookings.map((b) => (
              <tr key={b.id} className="border-t border-[var(--border)]">
                <td className="p-3 font-mono text-xs">{b.booking_ref}</td>
                <td>{b.hotel?.hotel_name}</td>
                <td>{b.agent?.company_name || b.agent?.name}</td>
                <td>{platform.formatDateShort(b.check_in)} → {platform.formatDateShort(b.check_out)}</td>
                <td>{platform.formatCurrency(b.final_total)}</td>
                <td><StatusBadge status={b.status} /></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
