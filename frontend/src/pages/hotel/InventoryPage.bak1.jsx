import { useState, useEffect, useMemo } from 'react';
import { getMyHotel } from '../../api/hotels';
import { getRoomTypes } from '../../api/roomTypes';
import { setInventory, getInventoryCalendar } from '../../api/inventory';
import Button from '../../components/Button';
import Select from '../../components/Select';
import Input from '../../components/Input';
import Modal from '../../components/Modal';
import LoadingSpinner from '../../components/LoadingSpinner';
import { ChevronLeft, ChevronRight, Calendar, Minus, Plus, Info } from 'lucide-react';
import toast from 'react-hot-toast';

const DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

function getDaysInMonth(year, month) {
  return new Date(year, month + 1, 0).getDate();
}

function getFirstDayOfMonth(year, month) {
  const day = new Date(year, month, 1).getDay();
  return day === 0 ? 6 : day - 1; // Monday = 0
}

function formatDate(year, month, day) {
  return `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
}

function isToday(year, month, day) {
  const t = new Date();
  return t.getFullYear() === year && t.getMonth() === month && t.getDate() === day;
}

function isPast(year, month, day) {
  const t = new Date();
  t.setHours(0, 0, 0, 0);
  const d = new Date(year, month, day);
  return d < t;
}

export default function InventoryPage() {
  const [roomTypes, setRoomTypes] = useState([]);
  const [selectedRT, setSelectedRT] = useState('');
  const [loading, setLoading] = useState(true);
  const [calendarLoading, setCalendarLoading] = useState(false);
  const [saving, setSaving] = useState(false);

  // Calendar state
  const today = new Date();
  const [viewYear, setViewYear] = useState(today.getFullYear());
  const [viewMonth, setViewMonth] = useState(today.getMonth());

  // Inventory data: { 'YYYY-MM-DD': { available_rooms, total_rooms } }
  const [inventoryData, setInventoryData] = useState({});

  // Selection
  const [selectedDates, setSelectedDates] = useState(new Set());
  const [isSelecting, setIsSelecting] = useState(false);
  const [selectionStart, setSelectionStart] = useState(null);

  // Bulk set modal
  const [showBulkModal, setShowBulkModal] = useState(false);
  const [bulkRooms, setBulkRooms] = useState('');

  // Quick set panel (right sidebar)
  const [quickRooms, setQuickRooms] = useState('');

  useEffect(() => { loadData(); }, []);

  useEffect(() => {
    if (selectedRT) loadCalendarData();
  }, [selectedRT, viewYear, viewMonth]);

  const loadData = async () => {
    try {
      const h = await getMyHotel();
      const rt = await getRoomTypes(h.data.id);
      setRoomTypes(rt.data);
      if (rt.data.length > 0) setSelectedRT(rt.data[0].id);
    } catch (err) {
      toast.error('Failed to load room types');
    } finally {
      setLoading(false);
    }
  };

  const loadCalendarData = async () => {
    setCalendarLoading(true);
    try {
      const startDate = formatDate(viewYear, viewMonth, 1);
      const endDate = formatDate(viewYear, viewMonth, getDaysInMonth(viewYear, viewMonth));
      const res = await getInventoryCalendar({ room_type_id: selectedRT, start_date: startDate, end_date: endDate });

      const dataMap = {};
      if (Array.isArray(res.data)) {
        res.data.forEach(item => {
          dataMap[item.date] = {
            available_rooms: item.available_rooms,
            total_rooms: item.total_rooms ?? item.available_rooms,
          };
        });
      }
      setInventoryData(dataMap);
    } catch (err) {
      // If endpoint doesn't exist yet, silently fail — calendar still works for setting
      setInventoryData({});
    } finally {
      setCalendarLoading(false);
    }
  };

  const selectedRoomType = useMemo(() => roomTypes.find(rt => rt.id === selectedRT), [roomTypes, selectedRT]);

  // Navigation
  const goToPrevMonth = () => {
    if (viewMonth === 0) { setViewMonth(11); setViewYear(y => y - 1); }
    else setViewMonth(m => m - 1);
  };
  const goToNextMonth = () => {
    if (viewMonth === 11) { setViewMonth(0); setViewYear(y => y + 1); }
    else setViewMonth(m => m + 1);
  };
  const goToToday = () => {
    setViewYear(today.getFullYear());
    setViewMonth(today.getMonth());
  };

  // Date selection handlers
  const handleDateClick = (dateStr, dayNum) => {
    if (isPast(viewYear, viewMonth, dayNum)) return;

    const newSet = new Set(selectedDates);
    if (newSet.has(dateStr)) {
      newSet.delete(dateStr);
    } else {
      newSet.add(dateStr);
    }
    setSelectedDates(newSet);
    setSelectionStart(dateStr);
  };

  const handleDateMouseDown = (dateStr, dayNum) => {
    if (isPast(viewYear, viewMonth, dayNum)) return;
    setIsSelecting(true);
    setSelectionStart(dateStr);
    setSelectedDates(new Set([dateStr]));
  };

  const handleDateMouseEnter = (dateStr, dayNum) => {
    if (!isSelecting || isPast(viewYear, viewMonth, dayNum)) return;
    if (!selectionStart) return;

    // Build range from selectionStart to current
    const startD = new Date(selectionStart);
    const endD = new Date(dateStr);
    const [from, to] = startD <= endD ? [startD, endD] : [endD, startD];

    const range = new Set();
    const cursor = new Date(from);
    while (cursor <= to) {
      const y = cursor.getFullYear();
      const m = cursor.getMonth();
      const d = cursor.getDate();
      if (!isPast(y, m, d)) {
        range.add(formatDate(y, m, d));
      }
      cursor.setDate(cursor.getDate() + 1);
    }
    setSelectedDates(range);
  };

  const handleMouseUp = () => {
    setIsSelecting(false);
  };

  useEffect(() => {
    window.addEventListener('mouseup', handleMouseUp);
    return () => window.removeEventListener('mouseup', handleMouseUp);
  }, []);

  const clearSelection = () => {
    setSelectedDates(new Set());
    setSelectionStart(null);
  };

  // Save inventory
  const handleSetInventory = async (rooms) => {
    if (selectedDates.size === 0) {
      toast.error('Select dates on the calendar first');
      return;
    }
    if (!rooms || isNaN(Number(rooms)) || Number(rooms) < 0) {
      toast.error('Enter a valid room count');
      return;
    }

    const sortedDates = [...selectedDates].sort();
    const startDate = sortedDates[0];
    const endDate = sortedDates[sortedDates.length - 1];

    setSaving(true);
    try {
      const res = await setInventory({
        room_type_id: selectedRT,
        start_date: startDate,
        end_date: endDate,
        available_rooms: Number(rooms),
      });
      toast.success(`Inventory set for ${res.data.count || sortedDates.length} dates`);
      setShowBulkModal(false);
      setBulkRooms('');
      setQuickRooms('');
      clearSelection();
      loadCalendarData();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to set inventory');
    } finally {
      setSaving(false);
    }
  };

  // Get availability color for a day cell
  const getAvailabilityStyle = (dateStr) => {
    const inv = inventoryData[dateStr];
    if (!inv) return { bg: '', text: '', label: '—' };

    const rooms = inv.available_rooms;
    const total = selectedRoomType?.total_rooms || rooms;

    if (rooms <= 0) return { bg: 'bg-red-50 border-red-200', text: 'text-red-700 font-semibold', label: 'Sold out' };
    if (rooms <= Math.ceil(total * 0.25)) return { bg: 'bg-amber-50 border-amber-200', text: 'text-amber-700 font-semibold', label: `${rooms} left` };
    if (rooms <= Math.ceil(total * 0.5)) return { bg: 'bg-yellow-50 border-yellow-200', text: 'text-yellow-700', label: `${rooms} rooms` };
    return { bg: 'bg-emerald-50 border-emerald-200', text: 'text-emerald-700', label: `${rooms} rooms` };
  };

  // Build calendar grid
  const daysInMonth = getDaysInMonth(viewYear, viewMonth);
  const firstDay = getFirstDayOfMonth(viewYear, viewMonth);

  const calendarCells = useMemo(() => {
    const cells = [];
    // Empty leading cells
    for (let i = 0; i < firstDay; i++) cells.push(null);
    // Day cells
    for (let d = 1; d <= daysInMonth; d++) cells.push(d);
    return cells;
  }, [viewYear, viewMonth, daysInMonth, firstDay]);

  if (loading) return <LoadingSpinner size="lg" />;

  const sortedSelected = [...selectedDates].sort();
  const selectionSummary = sortedSelected.length > 0
    ? sortedSelected.length === 1
      ? sortedSelected[0]
      : `${sortedSelected[0]} to ${sortedSelected[sortedSelected.length - 1]} (${sortedSelected.length} days)`
    : null;

  return (
    <div className="select-none" onMouseUp={handleMouseUp}>
      {/* Header */}
      <div className="flex items-start justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-[var(--text)]">Inventory Management</h1>
          <p className="text-sm text-[var(--text-secondary)]">
            Click or drag to select dates, then set available rooms
          </p>
        </div>
      </div>

      {/* Room Type Selector */}
      <div className="mb-5">
        <Select
          value={selectedRT}
          onChange={(e) => { setSelectedRT(e.target.value); clearSelection(); }}
        >
          {roomTypes.map(rt => (
            <option key={rt.id} value={rt.id}>
              {rt.name} — {rt.total_rooms} total rooms
            </option>
          ))}
        </Select>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-[1fr_320px] gap-5">
        {/* Calendar */}
        <div className="bg-white rounded-xl border border-[var(--border)] shadow-sm overflow-hidden">
          {/* Calendar header */}
          <div className="flex items-center justify-between px-5 py-4 border-b border-[var(--border)]">
            <div className="flex items-center gap-3">
              <h2 className="text-lg font-bold text-[var(--text)]">
                {MONTHS[viewMonth]} {viewYear}
              </h2>
              {calendarLoading && (
                <div className="h-4 w-4 animate-spin rounded-full border-2 border-[var(--border)] border-t-[var(--primary)]" />
              )}
            </div>
            <div className="flex items-center gap-1.5">
              <button
                onClick={goToToday}
                className="px-3 py-1.5 text-xs font-medium text-[var(--primary)] bg-[var(--primary)]/5 hover:bg-[var(--primary)]/10 rounded-lg transition-colors"
              >
                Today
              </button>
              <button onClick={goToPrevMonth} className="p-1.5 rounded-lg hover:bg-[var(--surface-alt)] transition-colors">
                <ChevronLeft size={18} />
              </button>
              <button onClick={goToNextMonth} className="p-1.5 rounded-lg hover:bg-[var(--surface-alt)] transition-colors">
                <ChevronRight size={18} />
              </button>
            </div>
          </div>

          {/* Day headers */}
          <div className="grid grid-cols-7 border-b border-[var(--border)]">
            {DAYS.map(day => (
              <div key={day} className="px-2 py-2.5 text-center text-xs font-semibold text-[var(--text-secondary)] uppercase tracking-wider">
                {day}
              </div>
            ))}
          </div>

          {/* Calendar grid */}
          <div className="grid grid-cols-7">
            {calendarCells.map((day, idx) => {
              if (day === null) {
                return <div key={`empty-${idx}`} className="min-h-[85px] bg-[var(--surface-alt)]/50 border-b border-r border-[var(--border)]/50" />;
              }

              const dateStr = formatDate(viewYear, viewMonth, day);
              const past = isPast(viewYear, viewMonth, day);
              const todayCell = isToday(viewYear, viewMonth, day);
              const isSelected = selectedDates.has(dateStr);
              const avail = getAvailabilityStyle(dateStr);
              const inv = inventoryData[dateStr];

              return (
                <div
                  key={dateStr}
                  onMouseDown={() => handleDateMouseDown(dateStr, day)}
                  onMouseEnter={() => handleDateMouseEnter(dateStr, day)}
                  className={`
                    min-h-[85px] p-2 border-b border-r border-[var(--border)]/50 transition-all duration-100
                    ${past
                      ? 'bg-gray-50 opacity-50 cursor-not-allowed'
                      : `cursor-pointer hover:bg-[var(--primary)]/5 ${avail.bg}`
                    }
                    ${isSelected ? '!bg-[var(--primary)]/10 ring-2 ring-inset ring-[var(--primary)] z-10' : ''}
                    ${todayCell ? 'ring-2 ring-inset ring-[var(--accent)]/60' : ''}
                  `}
                >
                  {/* Day number */}
                  <div className="flex items-center justify-between mb-1">
                    <span className={`
                      text-sm font-medium
                      ${todayCell ? 'bg-[var(--accent)] text-white h-6 w-6 rounded-full flex items-center justify-center text-xs' : ''}
                      ${past ? 'text-gray-400' : 'text-[var(--text)]'}
                    `}>
                      {day}
                    </span>
                    {isSelected && !past && (
                      <div className="h-2 w-2 rounded-full bg-[var(--primary)]" />
                    )}
                  </div>

                  {/* Inventory label */}
                  {!past && inv && (
                    <div className={`text-xs leading-tight mt-1 ${avail.text}`}>
                      {avail.label}
                    </div>
                  )}
                  {!past && !inv && (
                    <div className="text-xs text-gray-300 mt-1">
                      Not set
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          {/* Legend */}
          <div className="flex items-center gap-4 px-5 py-3 border-t border-[var(--border)] bg-[var(--surface-alt)]/50">
            <span className="text-xs text-[var(--text-secondary)] font-medium">Legend:</span>
            <div className="flex items-center gap-1.5">
              <div className="h-3 w-3 rounded-sm bg-emerald-100 border border-emerald-300" />
              <span className="text-xs text-[var(--text-secondary)]">Available</span>
            </div>
            <div className="flex items-center gap-1.5">
              <div className="h-3 w-3 rounded-sm bg-yellow-100 border border-yellow-300" />
              <span className="text-xs text-[var(--text-secondary)]">Moderate</span>
            </div>
            <div className="flex items-center gap-1.5">
              <div className="h-3 w-3 rounded-sm bg-amber-100 border border-amber-300" />
              <span className="text-xs text-[var(--text-secondary)]">Low</span>
            </div>
            <div className="flex items-center gap-1.5">
              <div className="h-3 w-3 rounded-sm bg-red-100 border border-red-300" />
              <span className="text-xs text-[var(--text-secondary)]">Sold out</span>
            </div>
            <div className="flex items-center gap-1.5">
              <div className="h-3 w-3 rounded-sm bg-gray-100 border border-gray-300" />
              <span className="text-xs text-[var(--text-secondary)]">Not set</span>
            </div>
          </div>
        </div>

        {/* Right sidebar — Set inventory panel */}
        <div className="space-y-4">
          {/* Selection info */}
          <div className="bg-white rounded-xl border border-[var(--border)] shadow-sm p-5">
            <h3 className="text-sm font-semibold text-[var(--text)] mb-3 flex items-center gap-2">
              <Calendar size={16} className="text-[var(--primary)]" />
              Set Inventory
            </h3>

            {selectedDates.size === 0 ? (
              <div className="text-center py-6">
                <div className="h-12 w-12 rounded-xl bg-[var(--surface-alt)] flex items-center justify-center mx-auto mb-3">
                  <Info size={20} className="text-[var(--text-secondary)]" />
                </div>
                <p className="text-sm text-[var(--text-secondary)]">
                  Click or drag on the calendar to select dates
                </p>
              </div>
            ) : (
              <div className="space-y-4">
                {/* Selection summary */}
                <div className="bg-[var(--primary)]/5 rounded-lg p-3">
                  <p className="text-xs font-medium text-[var(--primary)] mb-1">Selected</p>
                  <p className="text-sm text-[var(--text)]">{selectionSummary}</p>
                </div>

                {/* Room count input */}
                <div>
                  <label className="block text-sm font-medium text-[var(--text)] mb-1.5">
                    Available Rooms
                  </label>
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => setQuickRooms(r => String(Math.max(0, (Number(r) || 0) - 1)))}
                      className="h-10 w-10 rounded-lg border border-[var(--border)] flex items-center justify-center hover:bg-[var(--surface-alt)] transition-colors"
                    >
                      <Minus size={16} />
                    </button>
                    <input
                      type="number"
                      min="0"
                      value={quickRooms}
                      onChange={(e) => setQuickRooms(e.target.value)}
                      placeholder={String(selectedRoomType?.total_rooms || 10)}
                      className="flex-1 h-10 px-3 text-center text-lg font-semibold rounded-lg border border-[var(--border)] focus:outline-none focus:ring-2 focus:ring-[var(--primary)] focus:border-transparent"
                    />
                    <button
                      onClick={() => setQuickRooms(r => String((Number(r) || 0) + 1))}
                      className="h-10 w-10 rounded-lg border border-[var(--border)] flex items-center justify-center hover:bg-[var(--surface-alt)] transition-colors"
                    >
                      <Plus size={16} />
                    </button>
                  </div>
                </div>

                {/* Quick presets */}
                {selectedRoomType && (
                  <div>
                    <p className="text-xs text-[var(--text-secondary)] mb-2">Quick set:</p>
                    <div className="flex flex-wrap gap-1.5">
                      {[0, Math.ceil(selectedRoomType.total_rooms * 0.25), Math.ceil(selectedRoomType.total_rooms * 0.5), Math.ceil(selectedRoomType.total_rooms * 0.75), selectedRoomType.total_rooms].map(n => (
                        <button
                          key={n}
                          onClick={() => setQuickRooms(String(n))}
                          className={`px-3 py-1.5 text-xs font-medium rounded-lg border transition-colors ${
                            quickRooms === String(n)
                              ? 'bg-[var(--primary)] text-white border-[var(--primary)]'
                              : 'border-[var(--border)] text-[var(--text-secondary)] hover:bg-[var(--surface-alt)]'
                          }`}
                        >
                          {n === 0 ? 'Close' : n === selectedRoomType.total_rooms ? `All (${n})` : n}
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {/* Action buttons */}
                <div className="space-y-2 pt-2">
                  <Button
                    onClick={() => handleSetInventory(quickRooms)}
                    loading={saving}
                    className="w-full"
                  >
                    <Calendar size={16} className="mr-1.5" />
                    Set {selectedDates.size} {selectedDates.size === 1 ? 'Date' : 'Dates'}
                  </Button>
                  <button
                    onClick={clearSelection}
                    className="w-full py-2 text-sm text-[var(--text-secondary)] hover:text-[var(--text)] transition-colors"
                  >
                    Clear Selection
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* Room type info card */}
          {selectedRoomType && (
            <div className="bg-white rounded-xl border border-[var(--border)] shadow-sm p-5">
              <h3 className="text-sm font-semibold text-[var(--text)] mb-3">Room Info</h3>
              <div className="space-y-2.5">
                <div className="flex justify-between text-sm">
                  <span className="text-[var(--text-secondary)]">Room Type</span>
                  <span className="font-medium text-[var(--text)]">{selectedRoomType.name}</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-[var(--text-secondary)]">Total Rooms</span>
                  <span className="font-medium text-[var(--text)]">{selectedRoomType.total_rooms}</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-[var(--text-secondary)]">Base Price</span>
                  <span className="font-medium text-[var(--text)]">₹{Number(selectedRoomType.base_price).toLocaleString()}</span>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
