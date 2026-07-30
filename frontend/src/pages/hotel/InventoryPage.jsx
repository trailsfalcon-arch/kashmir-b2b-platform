import { useState, useEffect, useMemo, useCallback } from 'react';
import { getMyHotel } from '../../api/hotels';
import { getRoomTypes } from '../../api/roomTypes';
import { setInventory, getInventoryCalendar } from '../../api/inventory';
import Button from '../../components/Button';
import Select from '../../components/Select';
import LoadingSpinner from '../../components/LoadingSpinner';
import { ChevronLeft, ChevronRight, Calendar, Minus, Plus, Info, Check } from 'lucide-react';
import toast from 'react-hot-toast';

const DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

function getDaysInMonth(year, month) {
  return new Date(year, month + 1, 0).getDate();
}

function getFirstDayOfMonth(year, month) {
  const day = new Date(year, month, 1).getDay();
  return day === 0 ? 6 : day - 1;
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
  return new Date(year, month, day) < t;
}

function addDays(dateStr, n) {
  const d = new Date(dateStr);
  d.setDate(d.getDate() + n);
  return formatDate(d.getFullYear(), d.getMonth(), d.getDate());
}

export default function InventoryPage() {
  const [roomTypes, setRoomTypes] = useState([]);
  const [selectedRT, setSelectedRT] = useState('');
  const [loading, setLoading] = useState(true);
  const [calendarLoading, setCalendarLoading] = useState(false);
  const [saving, setSaving] = useState(false);

  const today = new Date();
  const [viewYear, setViewYear] = useState(today.getFullYear());
  const [viewMonth, setViewMonth] = useState(today.getMonth());

  const [inventoryData, setInventoryData] = useState({});
  const [selectedDates, setSelectedDates] = useState(new Set());
  const [isSelecting, setIsSelecting] = useState(false);
  const [selectionStart, setSelectionStart] = useState(null);
  const [quickRooms, setQuickRooms] = useState('');
  const [selectionMode, setSelectionMode] = useState('range');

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
      const res = await getInventoryCalendar({
        room_type_id: selectedRT,
        start_date: startDate,
        end_date: endDate,
      });
      const dataMap = {};
      if (Array.isArray(res.data)) {
        res.data.forEach(item => {
          const dateKey = item.date?.split('T')[0] || item.date;
          dataMap[dateKey] = { available_rooms: item.available_rooms };
        });
      }
      setInventoryData(prev => ({ ...prev, ...dataMap }));
    } catch {
      // Endpoint may not exist yet
    } finally {
      setCalendarLoading(false);
    }
  };

  const selectedRoomType = useMemo(
    () => roomTypes.find(rt => rt.id === selectedRT),
    [roomTypes, selectedRT],
  );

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

  const handleDateMouseDown = (dateStr, dayNum) => {
    if (isPast(viewYear, viewMonth, dayNum)) return;
    if (selectionMode === 'single') {
      const newSet = new Set(selectedDates);
      if (newSet.has(dateStr)) newSet.delete(dateStr);
      else newSet.add(dateStr);
      setSelectedDates(newSet);
    } else {
      setIsSelecting(true);
      setSelectionStart(dateStr);
      setSelectedDates(new Set([dateStr]));
    }
  };

  const handleDateMouseEnter = (dateStr, dayNum) => {
    if (!isSelecting || selectionMode === 'single') return;
    if (isPast(viewYear, viewMonth, dayNum) || !selectionStart) return;
    const startD = new Date(selectionStart);
    const endD = new Date(dateStr);
    const [from, to] = startD <= endD ? [startD, endD] : [endD, startD];
    const range = new Set();
    const cursor = new Date(from);
    while (cursor <= to) {
      const y = cursor.getFullYear();
      const m = cursor.getMonth();
      const d = cursor.getDate();
      if (!isPast(y, m, d)) range.add(formatDate(y, m, d));
      cursor.setDate(cursor.getDate() + 1);
    }
    setSelectedDates(range);
  };

  const handleMouseUp = useCallback(() => { setIsSelecting(false); }, []);

  useEffect(() => {
    window.addEventListener('mouseup', handleMouseUp);
    return () => window.removeEventListener('mouseup', handleMouseUp);
  }, [handleMouseUp]);

  const clearSelection = () => {
    setSelectedDates(new Set());
    setSelectionStart(null);
    setQuickRooms('');
  };

  const handleSetInventory = async (rooms) => {
    if (selectedDates.size === 0) {
      toast.error('Select dates on the calendar first');
      return;
    }
    const count = Number(rooms);
    if (rooms === '' || isNaN(count) || count < 0) {
      toast.error('Enter a valid room count');
      return;
    }

    const sortedDates = [...selectedDates].sort();
    setSaving(true);

    try {
      if (sortedDates.length === 1) {
        const singleDate = sortedDates[0];
        try {
          await setInventory({
            room_type_id: selectedRT,
            start_date: singleDate,
            end_date: singleDate,
            available_rooms: count,
          });
        } catch (err) {
          if (err.response?.data?.message?.toLowerCase().includes('before end date')) {
            await setInventory({
              room_type_id: selectedRT,
              start_date: singleDate,
              end_date: addDays(singleDate, 1),
              available_rooms: count,
            });
          } else {
            throw err;
          }
        }
      } else {
        await setInventory({
          room_type_id: selectedRT,
          start_date: sortedDates[0],
          end_date: sortedDates[sortedDates.length - 1],
          available_rooms: count,
        });
      }

      // Optimistic update
      setInventoryData(prev => {
        const updated = { ...prev };
        sortedDates.forEach(d => { updated[d] = { available_rooms: count }; });
        return updated;
      });

      toast.success(
        sortedDates.length === 1
          ? `Set ${count} rooms for ${sortedDates[0]}`
          : `Set ${count} rooms for ${sortedDates.length} dates`,
      );
      clearSelection();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to set inventory');
    } finally {
      setSaving(false);
    }
  };

  const getAvailabilityStyle = (dateStr) => {
    const inv = inventoryData[dateStr];
    if (!inv && inv !== 0) return { bg: '', text: '', label: null, rooms: null };
    const rooms = inv.available_rooms;
    const total = selectedRoomType?.total_rooms || rooms || 1;
    if (rooms <= 0)
      return { bg: 'bg-red-50 border-red-200', text: 'text-red-600 font-semibold', label: 'Sold out', rooms };
    if (rooms <= Math.ceil(total * 0.25))
      return { bg: 'bg-amber-50 border-amber-200', text: 'text-amber-600 font-semibold', label: `${rooms} left`, rooms };
    if (rooms <= Math.ceil(total * 0.5))
      return { bg: 'bg-yellow-50 border-yellow-200', text: 'text-yellow-600', label: `${rooms} avail`, rooms };
    return { bg: 'bg-emerald-50 border-emerald-200', text: 'text-emerald-600', label: `${rooms} avail`, rooms };
  };

  const daysInMonth = getDaysInMonth(viewYear, viewMonth);
  const firstDay = getFirstDayOfMonth(viewYear, viewMonth);
  const calendarCells = useMemo(() => {
    const cells = [];
    for (let i = 0; i < firstDay; i++) cells.push(null);
    for (let d = 1; d <= daysInMonth; d++) cells.push(d);
    return cells;
  }, [viewYear, viewMonth, daysInMonth, firstDay]);

  if (loading) return <LoadingSpinner size="lg" />;

  const sortedSelected = [...selectedDates].sort();
  const selectionSummary =
    sortedSelected.length === 0
      ? null
      : sortedSelected.length === 1
        ? sortedSelected[0]
        : `${sortedSelected[0]} → ${sortedSelected[sortedSelected.length - 1]} (${sortedSelected.length} days)`;

  return (
    <div className="select-none" onMouseUp={handleMouseUp}>
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-5">
        <div>
          <h1 className="text-2xl font-bold text-[var(--text)]">Inventory Management</h1>
          <p className="text-sm text-[var(--text-secondary)]">Set room availability per day or across a date range</p>
        </div>
        <div className="flex items-center bg-[var(--surface-alt)] rounded-lg p-1 text-sm">
          <button
            onClick={() => { setSelectionMode('single'); clearSelection(); }}
            className={`px-3 py-1.5 rounded-md font-medium transition-all ${
              selectionMode === 'single'
                ? 'bg-white text-[var(--text)] shadow-sm'
                : 'text-[var(--text-secondary)] hover:text-[var(--text)]'
            }`}
          >
            Per Day
          </button>
          <button
            onClick={() => { setSelectionMode('range'); clearSelection(); }}
            className={`px-3 py-1.5 rounded-md font-medium transition-all ${
              selectionMode === 'range'
                ? 'bg-white text-[var(--text)] shadow-sm'
                : 'text-[var(--text-secondary)] hover:text-[var(--text)]'
            }`}
          >
            Date Range
          </button>
        </div>
      </div>

      <div className="mb-5">
        <Select
          value={selectedRT}
          onChange={(e) => { setSelectedRT(e.target.value); clearSelection(); setInventoryData({}); }}
        >
          {roomTypes.map(rt => (
            <option key={rt.id} value={rt.id}>{rt.name} — {rt.total_rooms} total rooms</option>
          ))}
        </Select>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-[1fr_300px] gap-5">
        {/* Calendar */}
        <div className="bg-white rounded-xl border border-[var(--border)] shadow-sm overflow-hidden">
          <div className="flex items-center justify-between px-5 py-4 border-b border-[var(--border)]">
            <div className="flex items-center gap-3">
              <h2 className="text-lg font-bold text-[var(--text)]">{MONTHS[viewMonth]} {viewYear}</h2>
              {calendarLoading && (
                <div className="h-4 w-4 animate-spin rounded-full border-2 border-[var(--border)] border-t-[var(--primary)]" />
              )}
            </div>
            <div className="flex items-center gap-1.5">
              <button onClick={goToToday} className="px-3 py-1.5 text-xs font-medium text-[var(--primary)] bg-[var(--primary)]/5 hover:bg-[var(--primary)]/10 rounded-lg transition-colors">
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

          <div className="grid grid-cols-7 border-b border-[var(--border)]">
            {DAYS.map(day => (
              <div key={day} className="px-2 py-2.5 text-center text-xs font-semibold text-[var(--text-secondary)] uppercase tracking-wider">
                {day}
              </div>
            ))}
          </div>

          <div className="grid grid-cols-7">
            {calendarCells.map((day, idx) => {
              if (day === null) {
                return <div key={`e-${idx}`} className="min-h-[80px] bg-[var(--surface-alt)]/40 border-b border-r border-[var(--border)]/40" />;
              }
              const dateStr = formatDate(viewYear, viewMonth, day);
              const past = isPast(viewYear, viewMonth, day);
              const isTodayCell = isToday(viewYear, viewMonth, day);
              const isSelected = selectedDates.has(dateStr);
              const avail = getAvailabilityStyle(dateStr);

              return (
                <div
                  key={dateStr}
                  onMouseDown={() => handleDateMouseDown(dateStr, day)}
                  onMouseEnter={() => handleDateMouseEnter(dateStr, day)}
                  className={[
                    'min-h-[80px] p-2 border-b border-r border-[var(--border)]/40 transition-all duration-75 relative',
                    past ? 'bg-gray-50/70 opacity-40 cursor-not-allowed'
                      : `cursor-pointer hover:ring-2 hover:ring-inset hover:ring-[var(--primary)]/30 ${avail.bg}`,
                    isSelected && !past ? '!bg-[var(--primary)]/10 ring-2 ring-inset ring-[var(--primary)] z-10' : '',
                  ].join(' ')}
                >
                  <div className="flex items-center justify-between mb-0.5">
                    <span className={[
                      'text-sm leading-none',
                      isTodayCell ? 'bg-[var(--accent)] text-white h-6 w-6 rounded-full flex items-center justify-center text-xs font-bold'
                        : past ? 'text-gray-400' : 'text-[var(--text)] font-medium',
                    ].join(' ')}>
                      {day}
                    </span>
                    {isSelected && !past && <Check size={12} className="text-[var(--primary)]" />}
                  </div>
                  {!past && avail.label && (
                    <div className={`text-[11px] leading-tight mt-1 ${avail.text}`}>{avail.label}</div>
                  )}
                  {!past && avail.rooms !== null && (
                    <div className="mt-0.5">
                      <div className="h-1 rounded-full bg-gray-200 overflow-hidden" title={`${avail.rooms} of ${selectedRoomType?.total_rooms || '?'}`}>
                        <div
                          className={`h-full rounded-full transition-all ${
                            avail.rooms <= 0 ? 'bg-red-400'
                              : avail.rooms <= Math.ceil((selectedRoomType?.total_rooms || 1) * 0.25) ? 'bg-amber-400'
                              : avail.rooms <= Math.ceil((selectedRoomType?.total_rooms || 1) * 0.5) ? 'bg-yellow-400'
                              : 'bg-emerald-400'
                          }`}
                          style={{ width: `${Math.min(100, (avail.rooms / (selectedRoomType?.total_rooms || 1)) * 100)}%` }}
                        />
                      </div>
                    </div>
                  )}
                  {!past && avail.label === null && (
                    <div className="text-[11px] text-gray-300 mt-1">Not set</div>
                  )}
                </div>
              );
            })}
          </div>

          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 px-5 py-3 border-t border-[var(--border)] bg-[var(--surface-alt)]/30 text-xs text-[var(--text-secondary)]">
            <span className="font-medium">Legend:</span>
            {[
              ['bg-emerald-100 border-emerald-300', 'Available'],
              ['bg-yellow-100 border-yellow-300', 'Moderate'],
              ['bg-amber-100 border-amber-300', 'Low'],
              ['bg-red-100 border-red-300', 'Sold out'],
              ['bg-gray-100 border-gray-200', 'Not set'],
            ].map(([cls, label]) => (
              <div key={label} className="flex items-center gap-1.5">
                <div className={`h-3 w-3 rounded-sm border ${cls}`} />
                <span>{label}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Sidebar */}
        <div className="space-y-4">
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
                <p className="text-sm text-[var(--text-secondary)] leading-relaxed">
                  {selectionMode === 'single'
                    ? 'Click on individual dates to select them'
                    : 'Click and drag across dates to select a range'}
                </p>
              </div>
            ) : (
              <div className="space-y-4">
                <div className="bg-[var(--primary)]/5 rounded-lg p-3">
                  <div className="flex items-center justify-between mb-1">
                    <p className="text-xs font-medium text-[var(--primary)]">Selected</p>
                    <span className="text-xs text-[var(--primary)]/70">{selectedDates.size} {selectedDates.size === 1 ? 'day' : 'days'}</span>
                  </div>
                  <p className="text-sm text-[var(--text)] leading-snug">{selectionSummary}</p>
                </div>

                <div>
                  <label className="block text-sm font-medium text-[var(--text)] mb-1.5">Available Rooms</label>
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => setQuickRooms(r => String(Math.max(0, (Number(r) || 0) - 1)))}
                      className="h-10 w-10 flex-shrink-0 rounded-lg border border-[var(--border)] flex items-center justify-center hover:bg-[var(--surface-alt)] transition-colors"
                    >
                      <Minus size={16} />
                    </button>
                    <input
                      type="number" min="0" value={quickRooms}
                      onChange={(e) => setQuickRooms(e.target.value)}
                      placeholder={String(selectedRoomType?.total_rooms || 10)}
                      className="flex-1 h-10 px-3 text-center text-lg font-semibold rounded-lg border border-[var(--border)] focus:outline-none focus:ring-2 focus:ring-[var(--primary)] focus:border-transparent [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none"
                    />
                    <button
                      onClick={() => setQuickRooms(r => String((Number(r) || 0) + 1))}
                      className="h-10 w-10 flex-shrink-0 rounded-lg border border-[var(--border)] flex items-center justify-center hover:bg-[var(--surface-alt)] transition-colors"
                    >
                      <Plus size={16} />
                    </button>
                  </div>
                </div>

                {selectedRoomType && selectedRoomType.total_rooms > 1 && (
                  <div>
                    <p className="text-xs text-[var(--text-secondary)] mb-2">Quick set:</p>
                    <div className="flex flex-wrap gap-1.5">
                      {[
                        { label: 'Close', value: 0 },
                        ...[0.25, 0.5, 0.75, 1].map(pct => {
                          const val = Math.ceil(selectedRoomType.total_rooms * pct);
                          return { label: pct === 1 ? `All (${val})` : String(val), value: val };
                        }),
                      ]
                        .filter((item, i, arr) => arr.findIndex(x => x.value === item.value) === i)
                        .map(({ label, value }) => (
                          <button
                            key={label}
                            onClick={() => setQuickRooms(String(value))}
                            className={`px-3 py-1.5 text-xs font-medium rounded-lg border transition-colors ${
                              quickRooms === String(value)
                                ? 'bg-[var(--primary)] text-white border-[var(--primary)]'
                                : 'border-[var(--border)] text-[var(--text-secondary)] hover:bg-[var(--surface-alt)]'
                            }`}
                          >
                            {label}
                          </button>
                        ))}
                    </div>
                  </div>
                )}

                <div className="space-y-2 pt-1">
                  <Button onClick={() => handleSetInventory(quickRooms)} loading={saving} className="w-full">
                    <Calendar size={16} className="mr-1.5" />
                    {selectedDates.size === 1 ? 'Set 1 Date' : `Set ${selectedDates.size} Dates`}
                  </Button>
                  <button onClick={clearSelection} className="w-full py-2 text-sm text-[var(--text-secondary)] hover:text-[var(--text)] transition-colors">
                    Clear Selection
                  </button>
                </div>
              </div>
            )}
          </div>

          {selectedRoomType && (
            <div className="bg-white rounded-xl border border-[var(--border)] shadow-sm p-5">
              <h3 className="text-sm font-semibold text-[var(--text)] mb-3">Room Info</h3>
              <div className="space-y-2.5">
                {[
                  ['Room Type', selectedRoomType.name],
                  ['Total Rooms', selectedRoomType.total_rooms],
                  ['Base Price', `₹${Number(selectedRoomType.base_price).toLocaleString()}`],
                ].map(([label, value]) => (
                  <div key={label} className="flex justify-between text-sm">
                    <span className="text-[var(--text-secondary)]">{label}</span>
                    <span className="font-medium text-[var(--text)]">{value}</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          <div className="rounded-lg bg-blue-50 border border-blue-100 p-4 text-xs text-blue-700 leading-relaxed">
            <p className="font-semibold mb-1">Tips</p>
            <p>
              <strong>Per Day</strong> mode: click individual dates to toggle them.{' '}
              <strong>Date Range</strong> mode: click and drag across dates.
              After selecting, enter a room count and hit Set.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
