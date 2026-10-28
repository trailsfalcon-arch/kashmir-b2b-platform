import { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import { listAgents, approveAgent, rejectAgent, setAgentTier, toggleAgentActive } from '../../api/admin';
import PageHeader from '../../components/PageHeader';
import {
  Users, Search, CheckCircle2, XCircle, Shield, MapPin, Clock,
  ChevronDown, MoreVertical, Filter, Mail, Phone, Building2, Eye,
} from 'lucide-react';

export default function AdminAgents() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [agents, setAgents] = useState([]);
  const [count, setCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState(searchParams.get('status') || '');
  const [tierFilter, setTierFilter] = useState('');
  const [selectedAgent, setSelectedAgent] = useState(null);
  const [showRejectModal, setShowRejectModal] = useState(false);
  const [rejectReason, setRejectReason] = useState('');
  const [actionLoading, setActionLoading] = useState(false);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const limit = 20;

  useEffect(() => {
    setPage(1);
  }, [statusFilter, tierFilter]);

  useEffect(() => {
    loadAgents();
  }, [statusFilter, tierFilter, page]);

  const loadAgents = async () => {
    setLoading(true);
    try {
      const params = { page, limit };
      if (statusFilter) params.status = statusFilter;
      if (tierFilter) params.agent_type = tierFilter;
      if (search) params.search = search;
      const { data } = await listAgents(params);
      setAgents(data.agents || []);
      setCount(data.count ?? data.total ?? 0);
      setTotalPages(data.total_pages || 1);
    } catch (err) {
      console.error('Failed to load agents', err);
    } finally {
      setLoading(false);
    }
  };

  const handleSearch = (e) => {
    e.preventDefault();
    setPage(1);
    loadAgents();
  };

  const handleApprove = async (agentId) => {
    setActionLoading(true);
    try {
      await approveAgent(agentId);
      loadAgents();
    } catch (err) {
      alert('Failed to approve agent');
    } finally {
      setActionLoading(false);
    }
  };

  const handleReject = async () => {
    if (!rejectReason.trim()) {
      alert('Please provide a reason for rejection');
      return;
    }
    setActionLoading(true);
    try {
      await rejectAgent(selectedAgent, rejectReason);
      setShowRejectModal(false);
      setRejectReason('');
      setSelectedAgent(null);
      loadAgents();
    } catch (err) {
      alert('Failed to reject agent');
    } finally {
      setActionLoading(false);
    }
  };

  const handleSetTier = async (agentId, tier) => {
    try {
      await setAgentTier(agentId, tier);
      loadAgents();
    } catch (err) {
      alert('Failed to update tier');
    }
  };

  const handleToggleActive = async (agentId) => {
    try {
      await toggleAgentActive(agentId);
      loadAgents();
    } catch (err) {
      alert('Failed to toggle status');
    }
  };

  const StatusBadge = ({ status }) => {
    const styles = {
      approved: { bg: '#edf7f2', color: '#2d6a4f', label: 'Approved' },
      pending: { bg: '#fef9ec', color: '#9a5b07', label: 'Pending' },
      rejected: { bg: '#fdf2f3', color: '#b3263a', label: 'Rejected' },
      not_submitted: { bg: '#f5f1e8', color: '#6e675f', label: 'Not Submitted' },
      under_review: { bg: '#e2eaf4', color: '#1e40af', label: 'Under Review' },
    };
    const s = styles[status] || styles.not_submitted;
    return (
      <span style={{
        background: s.bg, color: s.color, padding: '4px 10px', borderRadius: '20px',
        fontSize: '12px', fontWeight: 600, whiteSpace: 'nowrap',
      }}>
        {s.label}
      </span>
    );
  };

  const TierBadge = ({ type }) => {
    if (!type) return <span style={{ color: '#9e9488', fontSize: '12px' }}>Not Set</span>;
    const isLocal = type === 'local';
    return (
      <span style={{
        background: isLocal ? '#edf7f2' : '#e2eaf4',
        color: isLocal ? '#2d6a4f' : '#1d3e66',
        padding: '4px 10px', borderRadius: '20px', fontSize: '12px', fontWeight: 600,
      }}>
        {isLocal ? 'Local DMC' : 'Outbound'}
      </span>
    );
  };

  return (
    <div>
      <PageHeader
        className="mb-6"
        eyebrow="Platform"
        title="Agent Management"
        description={<>{count} agents total</>}
      />

      {/* Filters */}
      <div style={{
        background: '#fff', borderRadius: '12px', border: '1px solid #e8e1d5',
        padding: '12px', marginBottom: '16px',
      }}>
        <form onSubmit={handleSearch} style={{ display: 'flex', gap: '8px', marginBottom: '8px' }}>
          <div style={{ position: 'relative', flex: 1 }}>
            <Search size={16} color="#9e9488" style={{ position: 'absolute', left: '10px', top: '50%', transform: 'translateY(-50%)' }} />
            <input
              type="text" placeholder="Search..."
              value={search} onChange={(e) => setSearch(e.target.value)}
              style={{
                width: '100%', padding: '9px 9px 9px 32px', border: '1px solid #e2d8c8',
                borderRadius: '8px', fontSize: '14px', outline: 'none',
              }}
            />
          </div>
          <button type="submit" style={{
            background: '#16365c', color: '#fff', border: 'none', borderRadius: '8px',
            padding: '9px 16px', fontWeight: 600, cursor: 'pointer', fontSize: '14px',
            whiteSpace: 'nowrap',
          }}>
            Search
          </button>
        </form>
        <div style={{ display: 'flex', gap: '8px' }}>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            style={{
              flex: 1, padding: '9px 8px', border: '1px solid #e2d8c8', borderRadius: '8px',
              fontSize: '13px', outline: 'none', cursor: 'pointer', background: '#fff',
            }}
          >
            <option value="">All Status</option>
            <option value="pending">Pending</option>
            <option value="approved">Approved</option>
            <option value="rejected">Rejected</option>
            <option value="not_submitted">Not Submitted</option>
          </select>
          <select
            value={tierFilter}
            onChange={(e) => setTierFilter(e.target.value)}
            style={{
              flex: 1, padding: '9px 8px', border: '1px solid #e2d8c8', borderRadius: '8px',
              fontSize: '13px', outline: 'none', cursor: 'pointer', background: '#fff',
            }}
          >
            <option value="">All Tiers</option>
            <option value="local">Local DMC</option>
            <option value="outbound">Outbound</option>
          </select>
        </div>
      </div>

      {/* Agent List — Desktop Table */}
      <div className="hidden lg:block" style={{ background: '#fff', borderRadius: '12px', border: '1px solid #e8e1d5', overflow: 'hidden' }}>
        {loading ? (
          <div style={{ padding: '40px', textAlign: 'center', color: '#9e9488' }}>Loading agents...</div>
        ) : agents.length === 0 ? (
          <div style={{ padding: '40px', textAlign: 'center', color: '#9e9488' }}>No agents found</div>
        ) : (
          <table style={{ width: '100%', borderCollapse: 'collapse' }}>
            <thead>
              <tr style={{ borderBottom: '2px solid #e8e1d5', background: '#fcfbf8' }}>
                <th style={{ padding: '12px 16px', textAlign: 'left', fontSize: '13px', fontWeight: 600, color: '#6e675f' }}>Agent</th>
                <th style={{ padding: '12px 16px', textAlign: 'left', fontSize: '13px', fontWeight: 600, color: '#6e675f' }}>Contact</th>
                <th style={{ padding: '12px 16px', textAlign: 'left', fontSize: '13px', fontWeight: 600, color: '#6e675f' }}>Tier</th>
                <th style={{ padding: '12px 16px', textAlign: 'left', fontSize: '13px', fontWeight: 600, color: '#6e675f' }}>Status</th>
                <th style={{ padding: '12px 16px', textAlign: 'left', fontSize: '13px', fontWeight: 600, color: '#6e675f' }}>Joined</th>
                <th style={{ padding: '12px 16px', textAlign: 'right', fontSize: '13px', fontWeight: 600, color: '#6e675f' }}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {agents.map((agent) => (
                <tr key={agent.id} style={{ borderBottom: '1px solid #f5f1e8' }}
                  onMouseEnter={(e) => e.currentTarget.style.background = '#fcfbf8'}
                  onMouseLeave={(e) => e.currentTarget.style.background = 'transparent'}
                >
                  <td style={{ padding: '14px 16px' }}>
                    <div style={{ fontWeight: 600, color: '#0a1d37', fontSize: '14px' }}>{agent.name}</div>
                    <div style={{ fontSize: '13px', color: '#6e675f' }}>
                      {agent.company_name || '—'} {agent.city && `· ${agent.city}`}
                    </div>
                  </td>
                  <td style={{ padding: '14px 16px' }}>
                    <div style={{ fontSize: '13px', color: '#4a443e', display: 'flex', alignItems: 'center', gap: '4px' }}>
                      <Mail size={12} /> {agent.email}
                    </div>
                    <div style={{ fontSize: '13px', color: '#6e675f', display: 'flex', alignItems: 'center', gap: '4px', marginTop: '2px' }}>
                      <Phone size={12} /> {agent.phone || '—'}
                    </div>
                  </td>
                  <td style={{ padding: '14px 16px' }}>
                    <TierBadge type={agent.agent_type} />
                  </td>
                  <td style={{ padding: '14px 16px' }}>
                    <StatusBadge status={agent.verification_status} />
                  </td>
                  <td style={{ padding: '14px 16px', fontSize: '13px', color: '#6e675f' }}>
                    {agent.created_at ? new Date(agent.created_at).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' }) : '—'}
                  </td>
                  <td style={{ padding: '14px 16px', textAlign: 'right' }}>
                    <div style={{ display: 'flex', gap: '6px', justifyContent: 'flex-end', flexWrap: 'wrap' }}>
                      {(agent.verification_status === 'pending' || agent.verification_status === 'not_submitted') && (
                        <>
                          <button
                            onClick={() => handleApprove(agent.id)}
                            disabled={actionLoading}
                            style={{
                              background: '#3a8563', color: '#fff', border: 'none', borderRadius: '6px',
                              padding: '6px 12px', fontSize: '12px', fontWeight: 600, cursor: 'pointer',
                            }}
                          >
                            Approve
                          </button>
                          <button
                            onClick={() => { setSelectedAgent(agent.id); setShowRejectModal(true); }}
                            style={{
                              background: '#c93a4e', color: '#fff', border: 'none', borderRadius: '6px',
                              padding: '6px 12px', fontSize: '12px', fontWeight: 600, cursor: 'pointer',
                            }}
                          >
                            Reject
                          </button>
                        </>
                      )}
                      <select
                        value={agent.agent_type || ''}
                        onChange={(e) => handleSetTier(agent.id, e.target.value)}
                        style={{
                          padding: '6px 8px', border: '1px solid #e2d8c8', borderRadius: '6px',
                          fontSize: '12px', cursor: 'pointer', background: '#fff',
                        }}
                      >
                        <option value="" disabled>Set Tier</option>
                        <option value="local">Local DMC</option>
                        <option value="outbound">Outbound</option>
                      </select>
                      <button
                        onClick={() => handleToggleActive(agent.id)}
                        style={{
                          background: agent.is_active ? '#fdf2f3' : '#edf7f2',
                          color: agent.is_active ? '#b3263a' : '#2d6a4f',
                          border: 'none', borderRadius: '6px',
                          padding: '6px 12px', fontSize: '12px', fontWeight: 600, cursor: 'pointer',
                        }}
                      >
                        {agent.is_active ? 'Deactivate' : 'Activate'}
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {/* Agent List — Mobile Cards */}
      <div className="lg:hidden" style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
        {loading ? (
          <div style={{ padding: '40px', textAlign: 'center', color: '#9e9488', background: '#fff', borderRadius: '12px', border: '1px solid #e8e1d5' }}>Loading...</div>
        ) : agents.length === 0 ? (
          <div style={{ padding: '40px', textAlign: 'center', color: '#9e9488', background: '#fff', borderRadius: '12px', border: '1px solid #e8e1d5' }}>No agents found</div>
        ) : (
          agents.map((agent) => (
            <div key={agent.id} style={{
              background: '#fff', borderRadius: '12px', border: '1px solid #e8e1d5',
              padding: '16px', display: 'flex', flexDirection: 'column', gap: '12px',
            }}>
              {/* Agent header */}
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                <div>
                  <div style={{ fontWeight: 700, color: '#0a1d37', fontSize: '15px' }}>{agent.name}</div>
                  <div style={{ fontSize: '13px', color: '#6e675f', marginTop: '2px' }}>
                    {agent.company_name || '—'} {agent.city && `· ${agent.city}`}
                  </div>
                </div>
                <StatusBadge status={agent.verification_status} />
              </div>

              {/* Contact + tier */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                <div style={{ fontSize: '13px', color: '#4a443e', display: 'flex', alignItems: 'center', gap: '6px' }}>
                  <Mail size={13} color="#9e9488" /> {agent.email}
                </div>
                <div style={{ fontSize: '13px', color: '#4a443e', display: 'flex', alignItems: 'center', gap: '6px' }}>
                  <Phone size={13} color="#9e9488" /> {agent.phone || '—'}
                </div>
              </div>

              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                <TierBadge type={agent.agent_type} />
                <span style={{ fontSize: '12px', color: '#9e9488' }}>
                  Joined {agent.created_at ? new Date(agent.created_at).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' }) : '—'}
                </span>
              </div>

              {/* Actions */}
              <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', borderTop: '1px solid #f5f1e8', paddingTop: '12px' }}>
                {(agent.verification_status === 'pending' || agent.verification_status === 'not_submitted') && (
                  <>
                    <button
                      onClick={() => handleApprove(agent.id)}
                      disabled={actionLoading}
                      style={{
                        background: '#3a8563', color: '#fff', border: 'none', borderRadius: '8px',
                        padding: '8px 16px', fontSize: '13px', fontWeight: 600, cursor: 'pointer', flex: 1,
                      }}
                    >
                      Approve
                    </button>
                    <button
                      onClick={() => { setSelectedAgent(agent.id); setShowRejectModal(true); }}
                      style={{
                        background: '#c93a4e', color: '#fff', border: 'none', borderRadius: '8px',
                        padding: '8px 16px', fontSize: '13px', fontWeight: 600, cursor: 'pointer', flex: 1,
                      }}
                    >
                      Reject
                    </button>
                  </>
                )}
                <select
                  value={agent.agent_type || ''}
                  onChange={(e) => handleSetTier(agent.id, e.target.value)}
                  style={{
                    padding: '8px 10px', border: '1px solid #e2d8c8', borderRadius: '8px',
                    fontSize: '13px', cursor: 'pointer', background: '#fff', flex: 1,
                  }}
                >
                  <option value="" disabled>Set Tier</option>
                  <option value="local">Local DMC</option>
                  <option value="outbound">Outbound</option>
                </select>
                <button
                  onClick={() => handleToggleActive(agent.id)}
                  style={{
                    background: agent.is_active ? '#fdf2f3' : '#edf7f2',
                    color: agent.is_active ? '#b3263a' : '#2d6a4f',
                    border: 'none', borderRadius: '8px',
                    padding: '8px 16px', fontSize: '13px', fontWeight: 600, cursor: 'pointer', flex: 1,
                  }}
                >
                  {agent.is_active ? 'Deactivate' : 'Activate'}
                </button>
              </div>
            </div>
          ))
        )}
      </div>

      {/* Pagination Controls */}
      {totalPages > 1 && (
        <div style={{
          display: 'flex', justifyContent: 'space-between', alignItems: 'center',
          background: '#fff', padding: '12px 20px', borderRadius: '12px',
          border: '1px solid #e8e1d5', marginTop: '16px',
        }}>
          <span style={{ fontSize: '13px', color: '#6e675f' }}>
            Showing page <strong style={{ color: '#0a1d37' }}>{page}</strong> of <strong style={{ color: '#0a1d37' }}>{totalPages}</strong> ({count} total agents)
          </span>
          <div style={{ display: 'flex', gap: '8px' }}>
            <button
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              disabled={page <= 1}
              style={{
                padding: '6px 14px', borderRadius: '6px', fontSize: '13px', fontWeight: 600,
                border: '1px solid #e2d8c8', background: page <= 1 ? '#f5f1e8' : '#fff',
                color: page <= 1 ? '#9e9488' : '#4a443e', cursor: page <= 1 ? 'not-allowed' : 'pointer',
              }}
            >
              Previous
            </button>
            <button
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              disabled={page >= totalPages}
              style={{
                padding: '6px 14px', borderRadius: '6px', fontSize: '13px', fontWeight: 600,
                border: '1px solid #e2d8c8', background: page >= totalPages ? '#f5f1e8' : '#fff',
                color: page >= totalPages ? '#9e9488' : '#4a443e', cursor: page >= totalPages ? 'not-allowed' : 'pointer',
              }}
            >
              Next
            </button>
          </div>
        </div>
      )}

      {/* Reject Modal */}
      {showRejectModal && (
        <div style={{
          position: 'fixed', top: 0, left: 0, right: 0, bottom: 0,
          background: 'rgba(0,0,0,0.5)', display: 'flex', alignItems: 'center', justifyContent: 'center',
          zIndex: 1000, padding: '16px',
        }}>
          <div style={{
            background: '#fff', borderRadius: '16px', padding: '24px', width: '440px', maxWidth: '100%',
          }}>
            <h3 style={{ margin: '0 0 8px 0', fontSize: '18px', fontWeight: 700, color: '#0a1d37' }}>Reject Agent</h3>
            <p style={{ color: '#6e675f', fontSize: '14px', marginBottom: '16px' }}>
              Please provide a reason for rejecting this agent.
            </p>
            <textarea
              value={rejectReason}
              onChange={(e) => setRejectReason(e.target.value)}
              placeholder="Reason for rejection..."
              rows={4}
              style={{
                width: '100%', padding: '12px', border: '1px solid #e2d8c8', borderRadius: '8px',
                fontSize: '14px', outline: 'none', resize: 'vertical', marginBottom: '16px',
                boxSizing: 'border-box',
              }}
            />
            <div style={{ display: 'flex', gap: '10px', justifyContent: 'flex-end' }}>
              <button
                onClick={() => { setShowRejectModal(false); setRejectReason(''); setSelectedAgent(null); }}
                style={{
                  background: '#f5f1e8', color: '#4a443e', border: 'none', borderRadius: '8px',
                  padding: '10px 20px', fontWeight: 600, cursor: 'pointer', fontSize: '14px',
                }}
              >
                Cancel
              </button>
              <button
                onClick={handleReject}
                disabled={actionLoading}
                style={{
                  background: '#c93a4e', color: '#fff', border: 'none', borderRadius: '8px',
                  padding: '10px 20px', fontWeight: 600, cursor: 'pointer', fontSize: '14px',
                }}
              >
                {actionLoading ? 'Rejecting...' : 'Reject Agent'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
