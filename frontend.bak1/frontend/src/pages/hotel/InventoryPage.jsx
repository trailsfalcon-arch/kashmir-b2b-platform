import { useState, useEffect } from 'react';
import { getMyHotel } from '../../api/hotels';
import { getRoomTypes } from '../../api/roomTypes';
import { setInventory } from '../../api/inventory';
import Card from '../../components/Card';
import Button from '../../components/Button';
import Input from '../../components/Input';
import Select from '../../components/Select';
import LoadingSpinner from '../../components/LoadingSpinner';
import { Calendar, Check } from 'lucide-react';
import toast from 'react-hot-toast';

export default function InventoryPage() {
  const [roomTypes, setRoomTypes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({ room_type_id: '', start_date: '', end_date: '', available_rooms: '' });

  useEffect(() => { loadData(); }, []);

  const loadData = async () => {
    try {
      const h = await getMyHotel();
      const rt = await getRoomTypes(h.data.id);
      setRoomTypes(rt.data);
      if (rt.data.length > 0) setForm(f => ({ ...f, room_type_id: rt.data[0].id }));
    } catch (err) {
      toast.error('Failed to load');
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await setInventory({
        room_type_id: form.room_type_id,
        start_date: form.start_date,
        end_date: form.end_date,
        available_rooms: Number(form.available_rooms),
      });
      toast.success(`Inventory set for ${res.data.count} dates!`);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to set inventory');
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <LoadingSpinner size="lg" />;

  return (
    <div>
      <div className="mb-6">
        <h1 className="text-2xl font-bold">Inventory Management</h1>
        <p className="text-sm text-[var(--text-secondary)]">Set room availability by date range</p>
      </div>

      <Card title="Set Availability" subtitle="Choose a room type and date range">
        <form onSubmit={handleSubmit} className="space-y-4">
          <Select label="Room Type" value={form.room_type_id} onChange={(e) => setForm({...form, room_type_id: e.target.value})} required>
            {roomTypes.map(rt => <option key={rt.id} value={rt.id}>{rt.name} ({rt.total_rooms} total rooms)</option>)}
          </Select>

          <div className="grid grid-cols-2 gap-4">
            <Input label="Start Date" type="date" value={form.start_date} onChange={(e) => setForm({...form, start_date: e.target.value})} required />
            <Input label="End Date" type="date" value={form.end_date} onChange={(e) => setForm({...form, end_date: e.target.value})} required />
          </div>

          <Input label="Available Rooms" type="number" placeholder="10" value={form.available_rooms}
            onChange={(e) => setForm({...form, available_rooms: e.target.value})} required />

          <Button type="submit" loading={saving} size="lg" className="w-full">
            <Calendar size={18} className="mr-2" /> Set Inventory
          </Button>
        </form>
      </Card>
    </div>
  );
}
