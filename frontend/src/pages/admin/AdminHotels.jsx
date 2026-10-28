import { useState, useEffect } from 'react';
import PageHeader from '../../components/PageHeader';
import {
  listHotels, toggleHotelStatus, listHotelUsers, approveHotelUser,
  togglePortalChoice, toggleAgentsChoice,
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
  const [hotelPage, setHotelPage] = useState(1);
  const [totalHotelPages, setTotalHotelPages] = useState(1);
  const limit = 20;

  // Lock category state
  const [lockingHotelId, setLockingHotelId] = useState(null);
  const [lockCategory, setLockCategory] = useState('');

  // Upgrade reject modal
  const [showUpgradeRejectModal, setShowUpgradeRejectModal] = useState(false);
  const [selectedUpgradeId, setSelectedUpgradeId] = useState(null);
  const [upgradeRejectNotes, setUpgradeRejectNotes] = useState('');

  useEffect(() => {
    setHotelPage(1);
  }, [statusFilter]);

  useEffect(() => {
    loadData();
  }, [statusFilter, hotelPage]);

  const loadData = async () => {
    setLoading(true);
    try {
      const [hotelsRes, usersRes, upgradeRes] = await Promise.all([
        listHotels({
          status: statusFilter || undefined,
          search: search || undefined,
          page: hotelPage,
          limit,
        }),
        listHotelUsers({}),
        listUpgradeRequests({}).catch(() => ({ data: { count: 0, requests: [] } })),
      ]);
      setHotels(hotelsRes.data.hotels || []);
      setCount(hotelsRes.data.count ?? hotelsRes.data.total ?? 0);
      setTotalHotelPages(hotelsRes.data.total_pages || 1);
      setHotelUsers(usersRes.data.users || []);
      setHotelUserCount(usersRes.data.count || 0);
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
    setHotelPage(1);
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
      active: { bg: '#edf7f2', color: '#2d6a4f', label: 'Active' },
      inactive: { bg: '#fdf2f3', color: '#b3263a', label: 'Inactive' },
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
      approved: { bg: '#edf7f2', color: '#2d6a4f', label: 'Approved' },
      pending: { bg: '#fef9ec', color: '#9a5b07', label: 'Pending' },
      rejected: { bg: '#fdf2f3', color: '#b3263a', label: 'Rejected' },
      not_submitted: { bg: '#f5f1e8', color: '#6e675f', label: 'Not Submitted' },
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
        <Star key={i} size={14} fill={i <= rating ? '#d9a22c' : 'none'} color={i <= rating ? '#d9a22c' : '#e2d8c8'} />
      ))}
    </div>
  );

  return (
    <div>
      <PageHeader
        className="mb-6"
        eyebrow="Platform"
        title="Hotel Management"
        description={<>{count} properties · {hotelUserCount} hotel accounts</>}
      />

      {/* Tabs */}
      <div style={{ display: 'flex', gap: '4px', marginBottom: '16px', background: '#f5f1e8', padding: '4px', borderRadius: '10px' }}>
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
              color: activeTab === tab.id ? '#0a1d37' : '#6e675f',
              boxShadow: activeTab === tab.id ? '0 1px 3px rgba(0,0,0,0.1)' : 'none',
            }}
          >
            {tab.label}
            {tab.badge > 0 && (
              <span style={{
                marginLeft: '8px', background: '#fef9ec', color: '#9a5b07',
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
            <div style={{ padding: '40px', textAlign: 'center', color: '#9e9488', background: '#fff', borderRadius: '12px', border: '1px solid #e8e1d5' }}>Loading...</div>
          ) : hotelUsers.length === 0 ? (
            <div style={{ padding: '40px', textAlign: 'center', color: '#9e9488', background: '#fff', borderRadius: '12px', border: '1px solid #e8e1d5' }}>No hotel signups yet</div>
          ) : (
            hotelUsers.map((u) => (
              <div key={u.id} style={{ background: '#fff', borderRadius: '12px', border: '1px solid #e8e1d5', padding: '20px', display: 'flex', flexDirection: 'column', gap: '12px' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                  <div style={{ display: 'flex', gap: '12px', alignItems: 'center' }}>
                    <div style={{ width: '44px', height: '44px', borderRadius: '10px', background: '#f1f5fa', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                      <Building2 size={22} color="#466897" />
                    </div>
                    <div>
                      <div style={{ fontWeight: 700, color: '#0a1d37', fontSize: '15px' }}>{u.company_name || u.name}</div>
                      <div style={{ fontSize: '13px', color: '#6e675f' }}>{u.name} · {u.city || '—'}{u.state ? `, ${u.state}` : ''}</div>
                    </div>
                  </div>
                  <UserStatusBadge status={u.verification_status} />
                </div>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '16px' }}>
                  <span style={{ fontSize: '13px', color: '#4a443e', display: 'flex', alignItems: 'center', gap: '5px' }}><Mail size={13} color="#9e9488" /> {u.email}</span>
                  <span style={{ fontSize: '13px', color: '#4a443e', display: 'flex', alignItems: 'center', gap: '5px' }}><Phone size={13} color="#9e9488" /> {u.phone || '—'}</span>
                </div>
                <div style={{ fontSize: '12px', color: '#9e9488', display: 'flex', alignItems: 'center', gap: '4px' }}>
                  <Clock size={12} /> Joined {u.created_at ? new Date(u.created_at).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' }) : '—'}
                </div>
                {(u.verification_status === 'pending' || u.verification_status === 'not_submitted') && (
                  <div style={{ display: 'flex', gap: '8px', borderTop: '1px solid #f5f1e8', paddingTop: '12px' }}>
                    <button onClick={() => handleApproveUser(u.id)} disabled={actionLoading}
                      style={{ background: '#3a8563', color: '#fff', border: 'none', borderRadius: '8px', padding: '8px 20px', fontSize: '13px', fontWeight: 600, cursor: 'pointer' }}>
                      Approve
                    </button>
                    <button onClick={() => { setSelectedUser(u.id); setShowRejectModal(true); }}
                      style={{ background: '#c93a4e', color: '#fff', border: 'none', borderRadius: '8px', padding: '8px 20px', fontSize: '13px', fontWeight: 600, cursor: 'pointer' }}>
                      Reject
                    </button>
                  </div>
                )}
                {u.verification_status === 'approved' && (
                  <div style={{ fontSize: '12px', color: '#3a8563', display: 'flex', alignItems: 'center', gap: '4px' }}>
                    <CheckCircle2 size={12} /> Approved
                  </div>
                )}
                {u.verification_status === 'rejected' && (
                  <div style={{ fontSize: '12px', color: '#c93a4e', display: 'flex', alignItems: 'center', gap: '4px' }}>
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
          <div style={{ background: '#fff', borderRadius: '12px', border: '1px solid #e8e1d5', padding: '16px', marginBottom: '16px', display: 'flex', gap: '12px', flexWrap: 'wrap', alignItems: 'center' }}>
            <form onSubmit={handleSearch} style={{ display: 'flex', gap: '8px', flex: 1, minWidth: '200px' }}>
              <div style={{ position: 'relative', flex: 1 }}>
                <Search size={16} color="#9e9488" style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)' }} />
                <input type="text" placeholder="Search by hotel name or city..."
                  value={search} onChange={(e) => setSearch(e.target.value)}
                  style={{ width: '100%', padding: '10px 10px 10px 36px', border: '1px solid #e2d8c8', borderRadius: '8px', fontSize: '14px', outline: 'none' }} />
              </div>
              <button type="submit" style={{ background: '#16365c', color: '#fff', border: 'none', borderRadius: '8px', padding: '10px 20px', fontWeight: 600, cursor: 'pointer', fontSize: '14px' }}>
                Search
              </button>
            </form>
            <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}
              style={{ padding: '10px 12px', border: '1px solid #e2d8c8', borderRadius: '8px', fontSize: '14px', outline: 'none', cursor: 'pointer', background: '#fff' }}>
              <option value="">All Status</option>
              <option value="active">Active</option>
              <option value="inactive">Inactive</option>
            </select>
          </div>

          <div style={{ display: 'grid', gap: '16px' }}>
            {loading ? (
              <div style={{ padding: '40px', textAlign: 'center', color: '#9e9488', background: '#fff', borderRadius: '12px', border: '1px solid #e8e1d5' }}>Loading...</div>
            ) : hotels.length === 0 ? (
              <div style={{ padding: '40px', textAlign: 'center', color: '#9e9488', background: '#fff', borderRadius: '12px', border: '1px solid #e8e1d5' }}>No hotels found</div>
            ) : (
              hotels.map((hotel) => (
                <div key={hotel.id} style={{ background: '#fff', borderRadius: '12px', border: '1px solid #e8e1d5', padding: '20px' }}>
                  {/* Hotel info row */}
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '12px' }}>
                    <div style={{ flex: 1, minWidth: '200px' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '6px' }}>
                        <div style={{ width: '42px', height: '42px', borderRadius: '10px', background: '#f1f5fa', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                          <Building2 size={20} color="#466897" />
                        </div>
                        <div>
                          <div style={{ fontWeight: 700, color: '#0a1d37', fontSize: '16px' }}>{hotel.hotel_name}</div>
                          <StarDisplay rating={hotel.star_rating} />
                        </div>
                      </div>
                      <div style={{ display: 'flex', gap: '16px', marginTop: '10px', flexWrap: 'wrap' }}>
                        <span style={{ fontSize: '13px', color: '#6e675f', display: 'flex', alignItems: 'center', gap: '4px' }}>
                          <MapPin size={13} /> {hotel.city}{hotel.area ? `, ${hotel.area}` : ''}
                        </span>
                        {hotel.contact_phone && (
                          <span style={{ fontSize: '13px', color: '#6e675f', display: 'flex', alignItems: 'center', gap: '4px' }}>
                            <Phone size={13} /> {hotel.contact_phone}
                          </span>
                        )}
                        {hotel.platform_score && (
                          <span style={{ fontSize: '13px', color: '#6e675f', display: 'flex', alignItems: 'center', gap: '4px' }}>
                            <Gauge size={13} /> Score: {hotel.platform_score}/5
                          </span>
                        )}
                      </div>
                    </div>

                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                      <StatusBadge status={hotel.status} />
                      <button onClick={() => handleToggleStatus(hotel.id)}
                        style={{
                          background: hotel.status === 'active' ? '#fdf2f3' : '#edf7f2',
                          color: hotel.status === 'active' ? '#b3263a' : '#2d6a4f',
                          border: 'none', borderRadius: '8px', padding: '8px 16px', fontSize: '13px', fontWeight: 600, cursor: 'pointer',
                        }}>
                        {hotel.status === 'active' ? 'Deactivate' : 'Activate'}
                      </button>
                      <button onClick={() => togglePortalChoice(hotel.id).then(loadData).catch(() => alert('Failed'))}
                        style={{ border: '1px solid #e2d8c8', background: hotel.is_featured ? '#0a1d37' : '#fff', color: hotel.is_featured ? '#fff' : '#111', borderRadius: '8px', padding: '8px 12px', fontSize: '12px', fontWeight: 600, cursor: 'pointer' }}>
                        {hotel.is_featured ? 'Portal Choice on' : 'Portal Choice'}
                      </button>
                      <button onClick={() => toggleAgentsChoice(hotel.id).then(loadData).catch(() => alert('Failed'))}
                        style={{ border: '1px solid #e2d8c8', background: hotel.agents_choice ? '#1d3e66' : '#fff', color: hotel.agents_choice ? '#fff' : '#111', borderRadius: '8px', padding: '8px 12px', fontSize: '12px', fontWeight: 600, cursor: 'pointer' }}>
                        {hotel.agents_choice ? 'Agents Choice on' : 'Agents Choice'}
                      </button>
                    </div>
                  </div>

                  {/* Category section */}
                  <div style={{ marginTop: '12px', paddingTop: '12px', borderTop: '1px solid #f5f1e8', display: 'flex', alignItems: 'center', gap: '12px', flexWrap: 'wrap' }}>
                    {hotel.category_locked ? (
                      <>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                          <Lock size={14} color="#9a5b07" />
                          <span style={{ fontSize: '13px', fontWeight: 600, color: '#0a1d37' }}>
                            {getCategoryLabel(hotel.approved_category || hotel.hotel_category)}
                          </span>
                          <span style={{ fontSize: '11px', color: '#9a5b07', background: '#fef9ec', padding: '2px 8px', borderRadius: '10px', fontWeight: 600 }}>
                            Locked
                          </span>
                        </div>
                      </>
                    ) : (
                      <>
                        <span style={{ fontSize: '13px', color: '#6e675f' }}>
                          Category: {hotel.hotel_category ? getCategoryLabel(hotel.hotel_category) : 'Not set'}
                        </span>

                        {/* Lock category controls */}
                        {lockingHotelId === hotel.id ? (
                          <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
                            <select value={lockCategory} onChange={e => setLockCategory(e.target.value)}
                              style={{ padding: '6px 10px', border: '1px solid #e2d8c8', borderRadius: '6px', fontSize: '12px', background: '#fff' }}>
                              <option value="">Select category</option>
                              {HOTEL_CATEGORIES.map(c => (
                                <option key={c.value} value={c.value}>{c.label}</option>
                              ))}
                            </select>
                            <button onClick={() => handleLockCategory(hotel.id)} disabled={actionLoading}
                              style={{ background: '#16365c', color: '#fff', border: 'none', borderRadius: '6px', padding: '6px 14px', fontSize: '12px', fontWeight: 600, cursor: 'pointer' }}>
                              Confirm Lock
                            </button>
                            <button onClick={() => { setLockingHotelId(null); setLockCategory(''); }}
                              style={{ background: '#f5f1e8', color: '#4a443e', border: 'none', borderRadius: '6px', padding: '6px 14px', fontSize: '12px', fontWeight: 600, cursor: 'pointer' }}>
                              Cancel
                            </button>
                          </div>
                        ) : (
                          <button onClick={() => { setLockingHotelId(hotel.id); setLockCategory(hotel.hotel_category || ''); }}
                            style={{
                              background: '#fef9ec', color: '#9a5b07', border: 'none', borderRadius: '6px',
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

          {/* Properties Pagination Controls */}
          {totalHotelPages > 1 && (
            <div style={{
              display: 'flex', justifyContent: 'space-between', alignItems: 'center',
              background: '#fff', padding: '12px 20px', borderRadius: '12px',
              border: '1px solid #e8e1d5', marginTop: '16px',
            }}>
              <span style={{ fontSize: '13px', color: '#6e675f' }}>
                Showing page <strong style={{ color: '#0a1d37' }}>{hotelPage}</strong> of <strong style={{ color: '#0a1d37' }}>{totalHotelPages}</strong> ({count} total properties)
              </span>
              <div style={{ display: 'flex', gap: '8px' }}>
                <button
                  onClick={() => setHotelPage((p) => Math.max(1, p - 1))}
                  disabled={hotelPage <= 1}
                  style={{
                    padding: '6px 14px', borderRadius: '6px', fontSize: '13px', fontWeight: 600,
                    border: '1px solid #e2d8c8', background: hotelPage <= 1 ? '#f5f1e8' : '#fff',
                    color: hotelPage <= 1 ? '#9e9488' : '#4a443e', cursor: hotelPage <= 1 ? 'not-allowed' : 'pointer',
                  }}
                >
                  Previous
                </button>
                <button
                  onClick={() => setHotelPage((p) => Math.min(totalHotelPages, p + 1))}
                  disabled={hotelPage >= totalHotelPages}
                  style={{
                    padding: '6px 14px', borderRadius: '6px', fontSize: '13px', fontWeight: 600,
                    border: '1px solid #e2d8c8', background: hotelPage >= totalHotelPages ? '#f5f1e8' : '#fff',
                    color: hotelPage >= totalHotelPages ? '#9e9488' : '#4a443e', cursor: hotelPage >= totalHotelPages ? 'not-allowed' : 'pointer',
                  }}
                >
                  Next
                </button>
              </div>
            </div>
          )}
        </>
      )}

      {/* ═══ Upgrade Requests Tab ═══ */}
      {activeTab === 'upgrades' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
          {loading ? (
            <div style={{ padding: '40px', textAlign: 'center', color: '#9e9488', background: '#fff', borderRadius: '12px', border: '1px solid #e8e1d5' }}>Loading...</div>
          ) : upgradeReqs.length === 0 ? (
            <div style={{ padding: '40px', textAlign: 'center', color: '#9e9488', background: '#fff', borderRadius: '12px', border: '1px solid #e8e1d5' }}>
              <ArrowUpDown size={28} color="#e2d8c8" style={{ margin: '0 auto 8px' }} />
              <p>No upgrade requests yet</p>
            </div>
          ) : (
            upgradeReqs.map((req) => (
              <div key={req.id} style={{
                background: '#fff', borderRadius: '12px', border: '1px solid #e8e1d5',
                padding: '20px', display: 'flex', flexDirection: 'column', gap: '12px',
              }}>
                {/* Header */}
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                  <div style={{ display: 'flex', gap: '12px', alignItems: 'center' }}>
                    <div style={{ width: '44px', height: '44px', borderRadius: '10px', background: '#e2eaf4', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                      <ArrowUpDown size={22} color="#1d3e66" />
                    </div>
                    <div>
                      <div style={{ fontWeight: 700, color: '#0a1d37', fontSize: '15px' }}>{req.hotel?.hotel_name || 'Hotel'}</div>
                      <div style={{ fontSize: '13px', color: '#6e675f' }}>{req.hotel?.city || '—'}</div>
                    </div>
                  </div>
                  <span style={{
                    padding: '4px 10px', borderRadius: '20px', fontSize: '12px', fontWeight: 600,
                    background: req.status === 'pending' ? '#fef9ec' : req.status === 'approved' ? '#edf7f2' : '#fdf2f3',
                    color: req.status === 'pending' ? '#9a5b07' : req.status === 'approved' ? '#2d6a4f' : '#b3263a',
                  }}>
                    {req.status.charAt(0).toUpperCase() + req.status.slice(1)}
                  </span>
                </div>

                {/* Category change */}
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <span style={{ fontSize: '14px', fontWeight: 600, color: '#6e675f', background: '#f5f1e8', padding: '4px 12px', borderRadius: '8px' }}>
                    {getCategoryLabel(req.current_category)}
                  </span>
                  <span style={{ color: '#9e9488' }}>→</span>
                  <span style={{ fontSize: '14px', fontWeight: 700, color: '#1d3e66', background: '#e2eaf4', padding: '4px 12px', borderRadius: '8px' }}>
                    {getCategoryLabel(req.requested_category)}
                  </span>
                </div>

                {/* Details */}
                <div style={{ display: 'flex', gap: '16px', flexWrap: 'wrap', fontSize: '13px', color: '#6e675f' }}>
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
                  <div style={{ background: '#fcfbf8', borderRadius: '8px', padding: '12px', fontSize: '13px', color: '#4a443e' }}>
                    <span style={{ fontWeight: 600, color: '#6e675f', fontSize: '11px', textTransform: 'uppercase', letterSpacing: '0.5px' }}>Reason:</span>
                    <p style={{ margin: '4px 0 0' }}>{req.reason}</p>
                  </div>
                )}

                {req.admin_notes && (
                  <div style={{ background: req.status === 'approved' ? '#f0fdf4' : '#fef2f2', borderRadius: '8px', padding: '12px', fontSize: '13px' }}>
                    <span style={{ fontWeight: 600, fontSize: '11px', textTransform: 'uppercase', letterSpacing: '0.5px', color: req.status === 'approved' ? '#2d6a4f' : '#b3263a' }}>Admin Notes:</span>
                    <p style={{ margin: '4px 0 0', color: '#4a443e' }}>{req.admin_notes}</p>
                  </div>
                )}

                {/* Actions */}
                {req.status === 'pending' && (
                  <div style={{ display: 'flex', gap: '8px', borderTop: '1px solid #f5f1e8', paddingTop: '12px' }}>
                    <button onClick={() => handleApproveUpgrade(req.id)} disabled={actionLoading}
                      style={{ background: '#3a8563', color: '#fff', border: 'none', borderRadius: '8px', padding: '8px 20px', fontSize: '13px', fontWeight: 600, cursor: 'pointer' }}>
                      <CheckCircle2 size={14} style={{ display: 'inline', verticalAlign: '-2px', marginRight: '4px' }} />
                      Approve Upgrade
                    </button>
                    <button onClick={() => { setSelectedUpgradeId(req.id); setShowUpgradeRejectModal(true); }}
                      style={{ background: '#c93a4e', color: '#fff', border: 'none', borderRadius: '8px', padding: '8px 20px', fontSize: '13px', fontWeight: 600, cursor: 'pointer' }}>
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
            <h3 style={{ margin: '0 0 8px 0', fontSize: '18px', fontWeight: 700, color: '#0a1d37' }}>Reject Hotel Signup</h3>
            <p style={{ color: '#6e675f', fontSize: '14px', marginBottom: '16px' }}>Please provide a reason for rejection.</p>
            <textarea value={rejectReason} onChange={(e) => setRejectReason(e.target.value)} placeholder="Reason for rejection..." rows={4}
              style={{ width: '100%', padding: '12px', border: '1px solid #e2d8c8', borderRadius: '8px', fontSize: '14px', outline: 'none', resize: 'vertical', marginBottom: '16px', boxSizing: 'border-box' }} />
            <div style={{ display: 'flex', gap: '10px', justifyContent: 'flex-end' }}>
              <button onClick={() => { setShowRejectModal(false); setRejectReason(''); setSelectedUser(null); }}
                style={{ background: '#f5f1e8', color: '#4a443e', border: 'none', borderRadius: '8px', padding: '10px 20px', fontWeight: 600, cursor: 'pointer', fontSize: '14px' }}>Cancel</button>
              <button onClick={handleRejectUser} disabled={actionLoading}
                style={{ background: '#c93a4e', color: '#fff', border: 'none', borderRadius: '8px', padding: '10px 20px', fontWeight: 600, cursor: 'pointer', fontSize: '14px' }}>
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
            <h3 style={{ margin: '0 0 8px 0', fontSize: '18px', fontWeight: 700, color: '#0a1d37' }}>Reject Upgrade Request</h3>
            <p style={{ color: '#6e675f', fontSize: '14px', marginBottom: '16px' }}>Please explain why this upgrade is being rejected.</p>
            <textarea value={upgradeRejectNotes} onChange={(e) => setUpgradeRejectNotes(e.target.value)} placeholder="Reason for rejection..." rows={4}
              style={{ width: '100%', padding: '12px', border: '1px solid #e2d8c8', borderRadius: '8px', fontSize: '14px', outline: 'none', resize: 'vertical', marginBottom: '16px', boxSizing: 'border-box' }} />
            <div style={{ display: 'flex', gap: '10px', justifyContent: 'flex-end' }}>
              <button onClick={() => { setShowUpgradeRejectModal(false); setUpgradeRejectNotes(''); setSelectedUpgradeId(null); }}
                style={{ background: '#f5f1e8', color: '#4a443e', border: 'none', borderRadius: '8px', padding: '10px 20px', fontWeight: 600, cursor: 'pointer', fontSize: '14px' }}>Cancel</button>
              <button onClick={handleRejectUpgrade} disabled={actionLoading}
                style={{ background: '#c93a4e', color: '#fff', border: 'none', borderRadius: '8px', padding: '10px 20px', fontWeight: 600, cursor: 'pointer', fontSize: '14px' }}>
                {actionLoading ? 'Rejecting...' : 'Reject Upgrade'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}