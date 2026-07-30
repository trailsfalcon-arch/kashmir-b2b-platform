import { useState, useEffect } from 'react';
import {
  listHotels, toggleHotelStatus, listHotelUsers, approveHotelUser,
  rejectHotelUser, lockHotelCategory, listUpgradeRequests,
  approveUpgradeRequest, rejectUpgradeRequest,
} from '../../api/admin';
import {
  HOTEL_CATEGORIES, getCategoryLabel, getSimplifiedFromCategory, SIMPLIFIED_CATEGORIES,
} from '../../config/hotelConfig';
import {
  Building2, Search, CheckCircle2, XCircle, MapPin, Star, Phone, Mail,
  User, Clock, Shield, AlertTriangle, Lock, ArrowUpDown, Gauge,
} from 'lucide-react';

export default function AdminHotels() {
  const [hotels, setHotels] = useState([]);
  const [count, setCount] = useState(0);
  const [hotelUsers, setHotelUsers] = useState([]);
  const [hotelUserCount, setHotelUserCount] = useState(0);
  const [upgradeReqs, setUpgradeReqs] = useState([]);
  const [upgradeCount, setUpgradeCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [actionLoading, setActionLoading] = useState(false);
  const [showRejectModal, setShowRejectModal] = useState(false);
  const [selectedUser, setSelectedUser] = useState(null);
  const [rejectReason, setRejectReason] = useState('');
  const [activeTab, setActiveTab] = useState('signups');

  // Lock category state
  const [lockingHotelId, setLockingHotelId] = useState(null);
  const [lockCategory, setLockCategory] = useState('');

  // Upgrade reject modal
  const [showUpgradeRejectModal, setShowUpgradeRejectModal] = useState(false);
  const [selectedUpgradeId, setSelectedUpgradeId] = useState(null);
  const [upgradeRejectNotes, setUpgradeRejectNotes] = useState('');

  useEffect(() => {
    loadData();
  }, [statusFilter]);

  const loadData = async () => {
    setLoading(true);
    try {
      const [hotelsRes, usersRes, upgradeRes] = await Promise.all([
        listHotels({ status: statusFilter || undefined, search: search || undefined }),
        listHotelUsers({}),
        listUpgradeRequests({}).catch(() => ({ data: { count: 0, requests: [] } })),
      ]);
      setHotels(hotelsRes.data.hotels);
      setCount(hotelsRes.data.count);
      setHotelUsers(usersRes.data.users);
      setHotelUserCount(usersRes.data.count);
      setUpgradeReqs(upgradeRes.data.requests || []);
      setUpgradeCount(upgradeRes.data.count || 0);
    } catch (err) {
      console.error('Failed to load data', err);
    } finally {
      setLoading(false);
    }
  };

  const handleSearch = (e) => {
    e.preventDefault();
    loadData();
  };

  const handleToggleStatus = async (hotelId) => {
    try {
      await toggleHotelStatus(hotelId);
      loadData();
    } catch (err) {
      alert('Failed to update hotel status');
    }
  };

  const handleApproveUser = async (userId) => {
    setActionLoading(true);
    try {
      await approveHotelUser(userId);
      loadData();
    } catch (err) {
      alert('Failed to approve hotel user');
    } finally {
      setActionLoading(false);
    }
  };

  const handleRejectUser = async () => {
    if (!rejectReason.trim()) { alert('Please provide a reason'); return; }
    setActionLoading(true);
    try {
      await rejectHotelUser(selectedUser, rejectReason);
      setShowRejectModal(false);
      setRejectReason('');
      setSelectedUser(null);
      loadData();
    } catch (err) {
      alert('Failed to reject hotel user');
    } finally {
      setActionLoading(false);
    }
  };

  const handleLockCategory = async (hotelId) => {
    if (!lockCategory) { alert('Select a category first'); return; }
    setActionLoading(true);
    try {
      await lockHotelCategory(hotelId, lockCategory);
      setLockingHotelId(null);
      setLockCategory('');
      loadData();
    } catch (err) {
      alert('Failed to lock category');
    } finally {
      setActionLoading(false);
    }
  };

  const handleApproveUpgrade = async (requestId) => {
    setActionLoading(true);
    try {
      await approveUpgradeRequest(requestId);
      loadData();
    } catch (err) {
      alert('Failed to approve upgrade');
    } finally {
      setActionLoading(false);
    }
  };

  const handleRejectUpgrade = async () => {
    if (!upgradeRejectNotes.trim()) { alert('Provide a reason'); return; }
    setActionLoading(true);
    try {
      await rejectUpgradeRequest(selectedUpgradeId, upgradeRejectNotes);
      setShowUpgradeRejectModal(false);
      setUpgradeRejectNotes('');
      setSelectedUpgradeId(null);
      loadData();
    } catch (err) {
      alert('Failed to reject upgrade');
    } finally {
      setActionLoading(false);
    }
  };

  const pendingUsers = hotelUsers.filter(u => u.verification_status === 'pending' || u.verification_status === 'not_submitted');
  const pendingUpgrades = upgradeReqs.filter(r => r.status === 'pending');

  const StatusBadge = ({ status }) => {
    const styles = {
      active: { bg: '#d1fae5', color: '#065f46', label: 'Active' },
      inactive: { bg: '#fee2e2', color: '#991b1b', label: 'Inactive' },
    };
    const s = styles[status] || styles.inactive;
    return (
      <span style={{ background: s.bg, color: s.color, padding: '4px 10px', borderRadius: '20px', fontSize: '12px', fontWeight: 600 }}>
        {s.label}
      </span>
    );
  };

  const UserStatusBadge = ({ status }) => {
    const styles = {
      approved: { bg: '#d1fae5', color: '#065f46', label: 'Approved' },
      pending: { bg: '#fef3c7', color: '#92400e', label: 'Pending' },
      rejected: { bg: '#fee2e2', color: '#991b1b', label: 'Rejected' },
      not_submitted: { bg: '#f3f4f6', color: '#6b7280', label: 'Not Submitted' },
    };
    const s = styles[status] || styles.not_submitted;
    return (
      <span style={{ background: s.bg, color: s.color, padding: '4px 10px', borderRadius: '20px', fontSize: '12px', fontWeight: 600, whiteSpace: 'nowrap' }}>
        {s.label}
      </span>
    );
  };

  const StarDisplay = ({ rating }) => (
    <div style={{ display: 'flex', gap: '2px' }}>
      {[1, 2, 3, 4, 5].map((i) => (
        <Star key={i} size={14} fill={i <= rating ? '#f59e0b' : 'none'} color={i <= rating ? '#f59e0b' : '#d1d5db'} />
      ))}
    </div>
  );

  return (
    <div>
      <div style={{ marginBottom: '20px' }}>
        <h1 style={{ fontSize: '24px', fontWeight: 700, color: '#111827', margin: 0 }}>Hotel Management</h1>
        <p style={{ color: '#6b7280', marginTop: '4px' }}>
          {count} properties · {hotelUserCount} hotel accounts
        </p>
      </div>

      {/* Tabs */}
      <div style={{ display: 'flex', gap: '4px', marginBottom: '16px', background: '#f3f4f6', padding: '4px', borderRadius: '10px' }}>
        {[
          { id: 'signups', label: 'Hotel Signups', badge: pendingUsers.length },
          { id: 'properties', label: `Properties (${count})`, badge: 0 },
          { id: 'upgrades', label: 'Upgrade Requests', badge: pendingUpgrades.length },
        ].map(tab => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id)}
            style={{
              flex: 1, padding: '10px', borderRadius: '8px', border: 'none', cursor: 'pointer',
              fontSize: '13px', fontWeight: 600, transition: 'all 0.15s',
              background: activeTab === tab.id ? '#fff' : 'transparent',
              color: activeTab === tab.id ? '#111827' : '#6b7280',
              boxShadow: activeTab === tab.id ? '0 1px 3px rgba(0,0,0,0.1)' : 'none',
            }}
          >
            {tab.label}
            {tab.badge > 0 && (
              <span style={{
                marginLeft: '8px', background: '#fef3c7', color: '#92400e',
                padding: '2px 8px', borderRadius: '10px', fontSize: '11px',
              }}>
                {tab.badge}
              </span>
            )}
          </button>
        ))}
      </div>

      {/* ═══ Hotel Signups Tab ═══ */}
      {activeTab === 'signups' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
          {loading ? (
            <div style={{ padding: '40px', textAlign: 'center', color: '#9ca3af', background: '#fff', borderRadius: '12px', border: '1px solid #e5e7eb' }}>Loading...</div>
          ) : hotelUsers.length === 0 ? (
            <div style={{ padding: '40px', textAlign: 'center', color: '#9ca3af', background: '#fff', borderRadius: '12px', border: '1px solid #e5e7eb' }}>No hotel signups yet</div>
          ) : (
            hotelUsers.map((u) => (
              <div key={u.id} style={{ background: '#fff', borderRadius: '12px', border: '1px solid #e5e7eb', padding: '20px', display: 'flex', flexDirection: 'column', gap: '12px' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                  <div style={{ display: 'flex', gap: '12px', alignItems: 'center' }}>
                    <div style={{ width: '44px', height: '44px', borderRadius: '10px', background: '#eff6ff', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                      <Building2 size={22} color="#3b82f6" />
                    </div>
                    <div>
                      <div style={{ fontWeight: 700, color: '#111827', fontSize: '15px' }}>{u.company_name || u.name}</div>
                      <div style={{ fontSize: '13px', color: '#6b7280' }}>{u.name} · {u.city || '—'}{u.state ? `, ${u.state}` : ''}</div>
                    </div>
                  </div>
                  <UserStatusBadge status={u.verification_status} />
                </div>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '16px' }}>
                  <span style={{ fontSize: '13px', color: '#374151', display: 'flex', alignItems: 'center', gap: '5px' }}><Mail size={13} color="#9ca3af" /> {u.email}</span>
                  <span style={{ fontSize: '13px', color: '#374151', display: 'flex', alignItems: 'center', gap: '5px' }}><Phone size={13} color="#9ca3af" /> {u.phone || '—'}</span>
                </div>
                <div style={{ fontSize: '12px', color: '#9ca3af', display: 'flex', alignItems: 'center', gap: '4px' }}>
                  <Clock size={12} /> Joined {u.created_at ? new Date(u.created_at).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' }) : '—'}
                </div>
                {(u.verification_status === 'pending' || u.verification_status === 'not_submitted') && (
                  <div style={{ display: 'flex', gap: '8px', borderTop: '1px solid #f3f4f6', paddingTop: '12px' }}>
                    <button onClick={() => handleApproveUser(u.id)} disabled={actionLoading}
                      style={{ background: '#10b981', color: '#fff', border: 'none', borderRadius: '8px', padding: '8px 20px', fontSize: '13px', fontWeight: 600, cursor: 'pointer' }}>
                      Approve
                    </button>
                    <button onClick={() => { setSelectedUser(u.id); setShowRejectModal(true); }}
                      style={{ background: '#ef4444', color: '#fff', border: 'none', borderRadius: '8px', padding: '8px 20px', fontSize: '13px', fontWeight: 600, cursor: 'pointer' }}>
                      Reject
                    </button>
                  </div>
                )}
                {u.verification_status === 'approved' && (
                  <div style={{ fontSize: '12px', color: '#10b981', display: 'flex', alignItems: 'center', gap: '4px' }}>
                    <CheckCircle2 size={12} /> Approved
                  </div>
                )}
                {u.verification_status === 'rejected' && (
                  <div style={{ fontSize: '12px', color: '#ef4444', display: 'flex', alignItems: 'center', gap: '4px' }}>
                    <XCircle size={12} /> Rejected{u.verification_notes ? `: ${u.verification_notes}` : ''}
                  </div>
                )}
              </div>
            ))
          )}
        </div>
      )}

      {/* ═══ Properties Tab ═══ */}
      {activeTab === 'properties' && (
        <>
          <div style={{ background: '#fff', borderRadius: '12px', border: '1px solid #e5e7eb', padding: '16px', marginBottom: '16px', display: 'flex', gap: '12px', flexWrap: 'wrap', alignItems: 'center' }}>
            <form onSubmit={handleSearch} style={{ display: 'flex', gap: '8px', flex: 1, minWidth: '200px' }}>
              <div style={{ position: 'relative', flex: 1 }}>
                <Search size={16} color="#9ca3af" style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)' }} />
                <input type="text" placeholder="Search by hotel name or city..."
                  value={search} onChange={(e) => setSearch(e.target.value)}
                  style={{ width: '100%', padding: '10px 10px 10px 36px', border: '1px solid #d1d5db', borderRadius: '8px', fontSize: '14px', outline: 'none' }} />
              </div>
              <button type="submit" style={{ background: '#1e3a5f', color: '#fff', border: 'none', borderRadius: '8px', padding: '10px 20px', fontWeight: 600, cursor: 'pointer', fontSize: '14px' }}>
                Search
              </button>
            </form>
            <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}
              style={{ padding: '10px 12px', border: '1px solid #d1d5db', borderRadius: '8px', fontSize: '14px', outline: 'none', cursor: 'pointer', background: '#fff' }}>
              <option value="">All Status</option>
              <option value="active">Active</option>
              <option value="inactive">Inactive</option>
            </select>
          </div>

          <div style={{ display: 'grid', gap: '16px' }}>
            {loading ? (
              <div style={{ padding: '40px', textAlign: 'center', color: '#9ca3af', background: '#fff', borderRadius: '12px', border: '1px solid #e5e7eb' }}>Loading...</div>
            ) : hotels.length === 0 ? (
              <div style={{ padding: '40px', textAlign: 'center', color: '#9ca3af', background: '#fff', borderRadius: '12px', border: '1px solid #e5e7eb' }}>No hotels found</div>
            ) : (
              hotels.map((hotel) => (
                <div key={hotel.id} style={{ background: '#fff', borderRadius: '12px', border: '1px solid #e5e7eb', padding: '20px' }}>
                  {/* Hotel info row */}
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '12px' }}>
                    <div style={{ flex: 1, minWidth: '200px' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '6px' }}>
                        <div style={{ width: '42px', height: '42px', borderRadius: '10px', background: '#eff6ff', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                          <Building2 size={20} color="#3b82f6" />
                        </div>
                        <div>
                          <div style={{ fontWeight: 700, color: '#111827', fontSize: '16px' }}>{hotel.hotel_name}</div>
                          <StarDisplay rating={hotel.star_rating} />
                        </div>
                      </div>
                      <div style={{ display: 'flex', gap: '16px', marginTop: '10px', flexWrap: 'wrap' }}>
                        <span style={{ fontSize: '13px', color: '#6b7280', display: 'flex', alignItems: 'center', gap: '4px' }}>
                          <MapPin size={13} /> {hotel.city}{hotel.area ? `, ${hotel.area}` : ''}
                        </span>
                        {hotel.contact_phone && (
                          <span style={{ fontSize: '13px', color: '#6b7280', display: 'flex', alignItems: 'center', gap: '4px' }}>
                            <Phone size={13} /> {hotel.contact_phone}
                          </span>
                        )}
                        {hotel.platform_score && (
                          <span style={{ fontSize: '13px', color: '#6b7280', display: 'flex', alignItems: 'center', gap: '4px' }}>
                            <Gauge size={13} /> Score: {hotel.platform_score}/5
                          </span>
                        )}
                      </div>
                    </div>

                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                      <StatusBadge status={hotel.status} />
                      <button onClick={() => handleToggleStatus(hotel.id)}
                        style={{
                          background: hotel.status === 'active' ? '#fee2e2' : '#d1fae5',
                          color: hotel.status === 'active' ? '#991b1b' : '#065f46',
                          border: 'none', borderRadius: '8px', padding: '8px 16px', fontSize: '13px', fontWeight: 600, cursor: 'pointer',
                        }}>
                        {hotel.status === 'active' ? 'Deactivate' : 'Activate'}
                      </button>
                    </div>
                  </div>

                  {/* Category section */}
                  <div style={{ marginTop: '12px', paddingTop: '12px', borderTop: '1px solid #f3f4f6', display: 'flex', alignItems: 'center', gap: '12px', flexWrap: 'wrap' }}>
                    {hotel.category_locked ? (
                      <>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                          <Lock size={14} color="#92400e" />
                          <span style={{ fontSize: '13px', fontWeight: 600, color: '#111827' }}>
                            {getCategoryLabel(hotel.approved_category || hotel.hotel_category)}
                          </span>
                          <span style={{ fontSize: '11px', color: '#92400e', background: '#fef3c7', padding: '2px 8px', borderRadius: '10px', fontWeight: 600 }}>
                            Locked
                          </span>
                        </div>
                      </>
                    ) : (
                      <>
                        <span style={{ fontSize: '13px', color: '#6b7280' }}>
                          Category: {hotel.hotel_category ? getCategoryLabel(hotel.hotel_category) : 'Not set'}
                        </span>

                        {/* Lock category controls */}
                        {lockingHotelId === hotel.id ? (
                          <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
                            <select value={lockCategory} onChange={e => setLockCategory(e.target.value)}
                              style={{ padding: '6px 10px', border: '1px solid #d1d5db', borderRadius: '6px', fontSize: '12px', background: '#fff' }}>
                              <option value="">Select category</option>
                              {HOTEL_CATEGORIES.map(c => (
                                <option key={c.value} value={c.value}>{c.label}</option>
                              ))}
                            </select>
                            <button onClick={() => handleLockCategory(hotel.id)} disabled={actionLoading}
                              style={{ background: '#1e3a5f', color: '#fff', border: 'none', borderRadius: '6px', padding: '6px 14px', fontSize: '12px', fontWeight: 600, cursor: 'pointer' }}>
                              Confirm Lock
                            </button>
                            <button onClick={() => { setLockingHotelId(null); setLockCategory(''); }}
                              style={{ background: '#f3f4f6', color: '#374151', border: 'none', borderRadius: '6px', padding: '6px 14px', fontSize: '12px', fontWeight: 600, cursor: 'pointer' }}>
                              Cancel
                            </button>
                          </div>
                        ) : (
                          <button onClick={() => { setLockingHotelId(hotel.id); setLockCategory(hotel.hotel_category || ''); }}
                            style={{
                              background: '#fef3c7', color: '#92400e', border: 'none', borderRadius: '6px',
                              padding: '6px 14px', fontSize: '12px', fontWeight: 600, cursor: 'pointer',
                              display: 'flex', alignItems: 'center', gap: '4px',
                            }}>
                            <Lock size={12} /> Approve & Lock Category
                          </button>
                        )}
                      </>
                    )}
                  </div>
                </div>
              ))
            )}
          </div>
        </>
      )}

      {/* ═══ Upgrade Requests Tab ═══ */}
      {activeTab === 'upgrades' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
          {loading ? (
            <div style={{ padding: '40px', textAlign: 'center', color: '#9ca3af', background: '#fff', borderRadius: '12px', border: '1px solid #e5e7eb' }}>Loading...</div>
          ) : upgradeReqs.length === 0 ? (
            <div style={{ padding: '40px', textAlign: 'center', color: '#9ca3af', background: '#fff', borderRadius: '12px', border: '1px solid #e5e7eb' }}>
              <ArrowUpDown size={28} color="#d1d5db" style={{ margin: '0 auto 8px' }} />
              <p>No upgrade requests yet</p>
            </div>
          ) : (
            upgradeReqs.map((req) => (
              <div key={req.id} style={{
                background: '#fff', borderRadius: '12px', border: '1px solid #e5e7eb',
                padding: '20px', display: 'flex', flexDirection: 'column', gap: '12px',
              }}>
                {/* Header */}
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                  <div style={{ display: 'flex', gap: '12px', alignItems: 'center' }}>
                    <div style={{ width: '44px', height: '44px', borderRadius: '10px', background: '#ede9fe', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                      <ArrowUpDown size={22} color="#7c3aed" />
                    </div>
                    <div>
                      <div style={{ fontWeight: 700, color: '#111827', fontSize: '15px' }}>{req.hotel?.hotel_name || 'Hotel'}</div>
                      <div style={{ fontSize: '13px', color: '#6b7280' }}>{req.hotel?.city || '—'}</div>
                    </div>
                  </div>
                  <span style={{
                    padding: '4px 10px', borderRadius: '20px', fontSize: '12px', fontWeight: 600,
                    background: req.status === 'pending' ? '#fef3c7' : req.status === 'approved' ? '#d1fae5' : '#fee2e2',
                    color: req.status === 'pending' ? '#92400e' : req.status === 'approved' ? '#065f46' : '#991b1b',
                  }}>
                    {req.status.charAt(0).toUpperCase() + req.status.slice(1)}
                  </span>
                </div>

                {/* Category change */}
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <span style={{ fontSize: '14px', fontWeight: 600, color: '#6b7280', background: '#f3f4f6', padding: '4px 12px', borderRadius: '8px' }}>
                    {getCategoryLabel(req.current_category)}
                  </span>
                  <span style={{ color: '#9ca3af' }}>→</span>
                  <span style={{ fontSize: '14px', fontWeight: 700, color: '#7c3aed', background: '#ede9fe', padding: '4px 12px', borderRadius: '8px' }}>
                    {getCategoryLabel(req.requested_category)}
                  </span>
                </div>

                {/* Details */}
                <div style={{ display: 'flex', gap: '16px', flexWrap: 'wrap', fontSize: '13px', color: '#6b7280' }}>
                  {req.platform_score_at_request && (
                    <span style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                      <Gauge size={13} /> Platform score: {req.platform_score_at_request}/5
                    </span>
                  )}
                  <span style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                    <Clock size={13} /> {new Date(req.created_at).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })}
                  </span>
                </div>

                {req.reason && (
                  <div style={{ background: '#f9fafb', borderRadius: '8px', padding: '12px', fontSize: '13px', color: '#374151' }}>
                    <span style={{ fontWeight: 600, color: '#6b7280', fontSize: '11px', textTransform: 'uppercase', letterSpacing: '0.5px' }}>Reason:</span>
                    <p style={{ margin: '4px 0 0' }}>{req.reason}</p>
                  </div>
                )}

                {req.admin_notes && (
                  <div style={{ background: req.status === 'approved' ? '#f0fdf4' : '#fef2f2', borderRadius: '8px', padding: '12px', fontSize: '13px' }}>
                    <span style={{ fontWeight: 600, fontSize: '11px', textTransform: 'uppercase', letterSpacing: '0.5px', color: req.status === 'approved' ? '#065f46' : '#991b1b' }}>Admin Notes:</span>
                    <p style={{ margin: '4px 0 0', color: '#374151' }}>{req.admin_notes}</p>
                  </div>
                )}

                {/* Actions */}
                {req.status === 'pending' && (
                  <div style={{ display: 'flex', gap: '8px', borderTop: '1px solid #f3f4f6', paddingTop: '12px' }}>
                    <button onClick={() => handleApproveUpgrade(req.id)} disabled={actionLoading}
                      style={{ background: '#10b981', color: '#fff', border: 'none', borderRadius: '8px', padding: '8px 20px', fontSize: '13px', fontWeight: 600, cursor: 'pointer' }}>
                      <CheckCircle2 size={14} style={{ display: 'inline', verticalAlign: '-2px', marginRight: '4px' }} />
                      Approve Upgrade
                    </button>
                    <button onClick={() => { setSelectedUpgradeId(req.id); setShowUpgradeRejectModal(true); }}
                      style={{ background: '#ef4444', color: '#fff', border: 'none', borderRadius: '8px', padding: '8px 20px', fontSize: '13px', fontWeight: 600, cursor: 'pointer' }}>
                      Reject
                    </button>
                  </div>
                )}
              </div>
            ))
          )}
        </div>
      )}

      {/* ═══ Reject Signup Modal ═══ */}
      {showRejectModal && (
        <div style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, background: 'rgba(0,0,0,0.5)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000, padding: '16px' }}>
          <div style={{ background: '#fff', borderRadius: '16px', padding: '24px', width: '440px', maxWidth: '100%' }}>
            <h3 style={{ margin: '0 0 8px 0', fontSize: '18px', fontWeight: 700, color: '#111827' }}>Reject Hotel Signup</h3>
            <p style={{ color: '#6b7280', fontSize: '14px', marginBottom: '16px' }}>Please provide a reason for rejection.</p>
            <textarea value={rejectReason} onChange={(e) => setRejectReason(e.target.value)} placeholder="Reason for rejection..." rows={4}
              style={{ width: '100%', padding: '12px', border: '1px solid #d1d5db', borderRadius: '8px', fontSize: '14px', outline: 'none', resize: 'vertical', marginBottom: '16px', boxSizing: 'border-box' }} />
            <div style={{ display: 'flex', gap: '10px', justifyContent: 'flex-end' }}>
              <button onClick={() => { setShowRejectModal(false); setRejectReason(''); setSelectedUser(null); }}
                style={{ background: '#f3f4f6', color: '#374151', border: 'none', borderRadius: '8px', padding: '10px 20px', fontWeight: 600, cursor: 'pointer', fontSize: '14px' }}>Cancel</button>
              <button onClick={handleRejectUser} disabled={actionLoading}
                style={{ background: '#ef4444', color: '#fff', border: 'none', borderRadius: '8px', padding: '10px 20px', fontWeight: 600, cursor: 'pointer', fontSize: '14px' }}>
                {actionLoading ? 'Rejecting...' : 'Reject'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ═══ Reject Upgrade Modal ═══ */}
      {showUpgradeRejectModal && (
        <div style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, background: 'rgba(0,0,0,0.5)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000, padding: '16px' }}>
          <div style={{ background: '#fff', borderRadius: '16px', padding: '24px', width: '440px', maxWidth: '100%' }}>
            <h3 style={{ margin: '0 0 8px 0', fontSize: '18px', fontWeight: 700, color: '#111827' }}>Reject Upgrade Request</h3>
            <p style={{ color: '#6b7280', fontSize: '14px', marginBottom: '16px' }}>Please explain why this upgrade is being rejected.</p>
            <textarea value={upgradeRejectNotes} onChange={(e) => setUpgradeRejectNotes(e.target.value)} placeholder="Reason for rejection..." rows={4}
              style={{ width: '100%', padding: '12px', border: '1px solid #d1d5db', borderRadius: '8px', fontSize: '14px', outline: 'none', resize: 'vertical', marginBottom: '16px', boxSizing: 'border-box' }} />
            <div style={{ display: 'flex', gap: '10px', justifyContent: 'flex-end' }}>
              <button onClick={() => { setShowUpgradeRejectModal(false); setUpgradeRejectNotes(''); setSelectedUpgradeId(null); }}
                style={{ background: '#f3f4f6', color: '#374151', border: 'none', borderRadius: '8px', padding: '10px 20px', fontWeight: 600, cursor: 'pointer', fontSize: '14px' }}>Cancel</button>
              <button onClick={handleRejectUpgrade} disabled={actionLoading}
                style={{ background: '#ef4444', color: '#fff', border: 'none', borderRadius: '8px', padding: '10px 20px', fontWeight: 600, cursor: 'pointer', fontSize: '14px' }}>
                {actionLoading ? 'Rejecting...' : 'Reject Upgrade'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}