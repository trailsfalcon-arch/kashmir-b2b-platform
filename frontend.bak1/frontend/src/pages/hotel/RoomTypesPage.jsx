import { useState, useEffect } from 'react';
import { getMyHotel } from '../../api/hotels';
import { getRoomTypes, createRoomType, deleteRoomType } from '../../api/roomTypes';
import Card from '../../components/Card';
import Button from '../../components/Button';
import Input from '../../components/Input';
import Modal from '../../components/Modal';
import EmptyState from '../../components/EmptyState';
import LoadingSpinner from '../../components/LoadingSpinner';
import { BedDouble, Plus, Trash2 } from 'lucide-react';
import toast from 'react-hot-toast';

export default function RoomTypesPage() {
  const [hotel, setHotel] = useState(null);
  const [roomTypes, setRoomTypes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [form, setForm] = useState({ name: '', description: '', base_price: '', max_adults: 2, max_children: 1, total_rooms: 1, amenities: '' });
  const [saving, setSaving] = useState(false);

  useEffect(() => { loadData(); }, []);

  const loadData = async () => {
    try {
      const h = await getMyHotel();
      setHotel(h.data);
      const rt = await getRoomTypes(h.data.id);
      setRoomTypes(rt.data);
    } catch (err) {
      toast.error('Failed to load room types');
    } finally {
      setLoading(false);
    }
  };

  const handleCreate = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await createRoomType({
        ...form,
        base_price: Number(form.base_price),
        max_adults: Number(form.max_adults),
        max_children: Number(form.max_children),
        total_rooms: Number(form.total_rooms),
        amenities: form.amenities.split(',').map(a => a.trim()).filter(Boolean),
      });
      toast.success('Room type created!');
      setShowModal(false);
      setForm({ name: '', description: '', base_price: '', max_adults: 2, max_children: 1, total_rooms: 1, amenities: '' });
      loadData();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to create');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id, name) => {
    if (!confirm(`Delete "${name}"? This cannot be undone.`)) return;
    try {
      await deleteRoomType(id);
      toast.success('Deleted');
      loadData();
    } catch (err) {
      toast.error('Failed to delete');
    }
  };

  if (loading) return <LoadingSpinner size="lg" />;

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold">Room Types</h1>
          <p className="text-sm text-[var(--text-secondary)]">Manage your room categories</p>
        </div>
        <Button onClick={() => setShowModal(true)}><Plus size={16} className="mr-1.5" /> Add Room Type</Button>
      </div>

      {roomTypes.length === 0 ? (
        <EmptyState
          icon={BedDouble}
          title="No room types yet"
          description="Create your first room type to start setting rates and inventory."
          action={<Button onClick={() => setShowModal(true)}>Create Room Type</Button>}
        />
      ) : (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {roomTypes.map((rt) => (
            <div key={rt.id} className="bg-white rounded-xl border border-[var(--border)] p-5 hover:shadow-md transition-shadow">
              <div className="flex items-start justify-between mb-3">
                <div className="h-10 w-10 bg-[var(--primary)]/10 rounded-lg flex items-center justify-center">
                  <BedDouble size={20} className="text-[var(--primary)]" />
                </div>
                <button onClick={() => handleDelete(rt.id, rt.name)} className="p-1.5 rounded-lg text-red-400 hover:text-red-600 hover:bg-red-50 transition-colors">
                  <Trash2 size={16} />
                </button>
              </div>
              <h3 className="font-semibold text-[var(--text)] mb-1">{rt.name}</h3>
              <p className="text-xs text-[var(--text-secondary)] mb-3 line-clamp-2">{rt.description}</p>
              <div className="flex flex-wrap gap-2 mb-3">
                <span className="text-xs bg-[var(--surface-alt)] px-2 py-1 rounded">Base: ₹{Number(rt.base_price).toLocaleString()}</span>
                <span className="text-xs bg-[var(--surface-alt)] px-2 py-1 rounded">{rt.total_rooms} rooms</span>
                <span className="text-xs bg-[var(--surface-alt)] px-2 py-1 rounded">{rt.max_adults} adults</span>
              </div>
              {rt.amenities?.length > 0 && (
                <div className="flex flex-wrap gap-1">
                  {rt.amenities.slice(0, 4).map((a) => (
                    <span key={a} className="text-xs text-[var(--text-secondary)] bg-[var(--surface)] px-2 py-0.5 rounded-full border border-[var(--border)]">{a}</span>
                  ))}
                  {rt.amenities.length > 4 && <span className="text-xs text-[var(--text-secondary)]">+{rt.amenities.length - 4}</span>}
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      {/* Create Modal */}
      <Modal isOpen={showModal} onClose={() => setShowModal(false)} title="Add Room Type" size="md">
        <form onSubmit={handleCreate} className="space-y-4">
          <Input label="Room Name" placeholder="e.g. Deluxe Room" value={form.name} onChange={(e) => setForm({...form, name: e.target.value})} required />
          <Input label="Description" placeholder="Lake view with balcony..." value={form.description} onChange={(e) => setForm({...form, description: e.target.value})} />
          <div className="grid grid-cols-2 gap-3">
            <Input label="Base Price (₹)" type="number" placeholder="5000" value={form.base_price} onChange={(e) => setForm({...form, base_price: e.target.value})} required />
            <Input label="Total Rooms" type="number" placeholder="10" value={form.total_rooms} onChange={(e) => setForm({...form, total_rooms: e.target.value})} required />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <Input label="Max Adults" type="number" value={form.max_adults} onChange={(e) => setForm({...form, max_adults: e.target.value})} />
            <Input label="Max Children" type="number" value={form.max_children} onChange={(e) => setForm({...form, max_children: e.target.value})} />
          </div>
          <Input label="Amenities (comma separated)" placeholder="AC, TV, WiFi, Lake View" value={form.amenities} onChange={(e) => setForm({...form, amenities: e.target.value})} />
          <div className="flex gap-3 pt-2">
            <Button type="button" variant="secondary" onClick={() => setShowModal(false)} className="flex-1">Cancel</Button>
            <Button type="submit" loading={saving} className="flex-1">Create</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
