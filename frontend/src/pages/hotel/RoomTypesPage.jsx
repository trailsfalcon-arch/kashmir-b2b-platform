import { useState, useEffect } from 'react';
import { getMyHotel } from '../../api/hotels';
import { getRoomTypes, createRoomType, updateRoomType, deleteRoomType } from '../../api/roomTypes';
import Button from '../../components/Button';
import Input from '../../components/Input';
import Modal from '../../components/Modal';
import EmptyState from '../../components/EmptyState';
import LoadingSpinner from '../../components/LoadingSpinner';
import { BedDouble, Plus, Trash2, Pencil, ToggleLeft, ToggleRight } from 'lucide-react';
import toast from 'react-hot-toast';

const EMPTY_FORM = { name: '', description: '', base_price: '', max_adults: 2, max_children: 1, total_rooms: 1, amenities: '' };

export default function RoomTypesPage() {
  const [hotel, setHotel] = useState(null);
  const [roomTypes, setRoomTypes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [editingRT, setEditingRT] = useState(null); // null = create mode, object = edit mode
  const [form, setForm] = useState(EMPTY_FORM);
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

  const openCreate = () => {
    setEditingRT(null);
    setForm(EMPTY_FORM);
    setShowModal(true);
  };

  const openEdit = (rt) => {
    setEditingRT(rt);
    setForm({
      name: rt.name || '',
      description: rt.description || '',
      base_price: rt.base_price || '',
      max_adults: rt.max_adults || 2,
      max_children: rt.max_children || 1,
      total_rooms: rt.total_rooms || 1,
      amenities: (rt.amenities || []).join(', '),
    });
    setShowModal(true);
  };

  const closeModal = () => {
    setShowModal(false);
    setEditingRT(null);
    setForm(EMPTY_FORM);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);

    const payload = {
      name: form.name,
      description: form.description,
      base_price: Number(form.base_price),
      max_adults: Number(form.max_adults),
      max_children: Number(form.max_children),
      total_rooms: Number(form.total_rooms),
      amenities: form.amenities.split(',').map(a => a.trim()).filter(Boolean),
    };

    try {
      if (editingRT) {
        await updateRoomType(editingRT.id, payload);
        toast.success('Room type updated!');
      } else {
        await createRoomType(payload);
        toast.success('Room type created!');
      }
      closeModal();
      loadData();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to save');
    } finally {
      setSaving(false);
    }
  };

  const handleToggleActive = async (rt) => {
    try {
      await updateRoomType(rt.id, { is_active: !rt.is_active });
      toast.success(rt.is_active ? 'Room type deactivated' : 'Room type activated');
      loadData();
    } catch (err) {
      toast.error('Failed to update');
    }
  };

  const handleDelete = async (id, name) => {
    if (!confirm(`Delete "${name}"? This cannot be undone. Consider deactivating instead.`)) return;
    try {
      await deleteRoomType(id);
      toast.success('Deleted');
      loadData();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to delete');
    }
  };

  if (loading) return <LoadingSpinner size="lg" />;

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-[var(--text)]">Room Types</h1>
          <p className="text-sm text-[var(--text-secondary)]">Manage your room categories, pricing and capacity</p>
        </div>
        <Button onClick={openCreate}><Plus size={16} className="mr-1.5" /> Add Room Type</Button>
      </div>

      {roomTypes.length === 0 ? (
        <EmptyState
          icon={BedDouble}
          title="No room types yet"
          description="Create your first room type to start setting rates and inventory."
          action={<Button onClick={openCreate}>Create Room Type</Button>}
        />
      ) : (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {roomTypes.map((rt) => (
            <div
              key={rt.id}
              className={`bg-white rounded-xl border border-[var(--border)] p-5 hover:shadow-md transition-shadow relative ${
                rt.is_active === false ? 'opacity-60' : ''
              }`}
            >
              {/* Active/Inactive badge */}
              {rt.is_active === false && (
                <div className="absolute top-3 right-3 bg-gray-100 text-gray-500 text-[10px] font-semibold px-2 py-0.5 rounded-full uppercase tracking-wider">
                  Inactive
                </div>
              )}

              <div className="flex items-start justify-between mb-3">
                <div className="h-10 w-10 bg-[var(--primary)]/10 rounded-lg flex items-center justify-center">
                  <BedDouble size={20} className="text-[var(--primary)]" />
                </div>
                <div className="flex items-center gap-1">
                  <button
                    onClick={() => openEdit(rt)}
                    className="p-1.5 rounded-lg text-[var(--text-secondary)] hover:text-[var(--primary)] hover:bg-[var(--primary)]/5 transition-colors"
                    title="Edit"
                  >
                    <Pencil size={15} />
                  </button>
                  <button
                    onClick={() => handleToggleActive(rt)}
                    className={`p-1.5 rounded-lg transition-colors ${
                      rt.is_active !== false
                        ? 'text-emerald-500 hover:text-amber-600 hover:bg-amber-50'
                        : 'text-gray-400 hover:text-emerald-600 hover:bg-emerald-50'
                    }`}
                    title={rt.is_active !== false ? 'Deactivate' : 'Activate'}
                  >
                    {rt.is_active !== false ? <ToggleRight size={18} /> : <ToggleLeft size={18} />}
                  </button>
                  <button
                    onClick={() => handleDelete(rt.id, rt.name)}
                    className="p-1.5 rounded-lg text-red-300 hover:text-red-600 hover:bg-red-50 transition-colors"
                    title="Delete"
                  >
                    <Trash2 size={15} />
                  </button>
                </div>
              </div>

              <h3 className="font-semibold text-[var(--text)] mb-1">{rt.name}</h3>
              {rt.description && (
                <p className="text-xs text-[var(--text-secondary)] mb-3 line-clamp-2">{rt.description}</p>
              )}

              <div className="flex flex-wrap gap-2 mb-3">
                <span className="text-xs font-medium bg-[var(--primary)]/5 text-[var(--primary)] px-2.5 py-1 rounded-lg">
                  ₹{Number(rt.base_price).toLocaleString('en-IN')}/night
                </span>
                <span className="text-xs bg-[var(--surface-alt)] text-[var(--text-secondary)] px-2.5 py-1 rounded-lg">
                  {rt.total_rooms} rooms
                </span>
                <span className="text-xs bg-[var(--surface-alt)] text-[var(--text-secondary)] px-2.5 py-1 rounded-lg">
                  {rt.max_adults} adults · {rt.max_children || 0} children
                </span>
              </div>

              {rt.amenities?.length > 0 && (
                <div className="flex flex-wrap gap-1.5">
                  {rt.amenities.slice(0, 4).map((a) => (
                    <span key={a} className="text-[11px] text-[var(--text-secondary)] bg-[var(--surface)] px-2 py-0.5 rounded-full border border-[var(--border)]">
                      {a}
                    </span>
                  ))}
                  {rt.amenities.length > 4 && (
                    <span className="text-[11px] text-[var(--text-secondary)] px-1">+{rt.amenities.length - 4}</span>
                  )}
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      {/* Create / Edit Modal */}
      <Modal
        isOpen={showModal}
        onClose={closeModal}
        title={editingRT ? `Edit: ${editingRT.name}` : 'Add Room Type'}
        size="md"
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <Input
            label="Room Name"
            placeholder="e.g. Deluxe Lake View"
            value={form.name}
            onChange={(e) => setForm({ ...form, name: e.target.value })}
            required
          />
          <div>
            <label className="block text-sm font-medium text-[var(--text)] mb-1.5">Description</label>
            <textarea
              className="w-full px-3 py-2 rounded-lg border border-[var(--border)] text-sm focus:outline-none focus:ring-2 focus:ring-[var(--primary)] focus:border-transparent resize-none"
              rows={3}
              placeholder="Lake view room with private balcony, modern bathroom..."
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <Input
              label="Base Price (₹/night)"
              type="number"
              placeholder="5000"
              value={form.base_price}
              onChange={(e) => setForm({ ...form, base_price: e.target.value })}
              required
            />
            <Input
              label="Total Rooms"
              type="number"
              placeholder="10"
              value={form.total_rooms}
              onChange={(e) => setForm({ ...form, total_rooms: e.target.value })}
              required
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <Input
              label="Max Adults"
              type="number"
              min="1"
              value={form.max_adults}
              onChange={(e) => setForm({ ...form, max_adults: e.target.value })}
            />
            <Input
              label="Max Children"
              type="number"
              min="0"
              value={form.max_children}
              onChange={(e) => setForm({ ...form, max_children: e.target.value })}
            />
          </div>
          <Input
            label="Amenities (comma separated)"
            placeholder="AC, TV, WiFi, Lake View, Mini Bar, Room Service"
            value={form.amenities}
            onChange={(e) => setForm({ ...form, amenities: e.target.value })}
          />
          <div className="flex gap-3 pt-2">
            <Button type="button" variant="secondary" onClick={closeModal} className="flex-1">
              Cancel
            </Button>
            <Button type="submit" loading={saving} className="flex-1">
              {editingRT ? 'Save Changes' : 'Create'}
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
