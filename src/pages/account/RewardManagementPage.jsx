import React, { useCallback, useEffect, useState } from 'react';
import { CheckCircle2, Gift, Plus, X } from 'lucide-react';
import PageHero from '../../components/PageHero.jsx';
import Seo from '../../components/common/Seo.jsx';
import { useAuth } from '../../context/AuthContext.tsx';
import { apiRequest } from '../../services/auth/authApi.ts';

const REWARD_TYPES = [
  { value: 'cash', label: 'Cash Reward' },
  { value: 'voucher', label: 'Gift Voucher' },
  { value: 'physical_gift', label: 'Physical Gift' },
  { value: 'points', label: 'Points' },
  { value: 'custom', label: 'Other / Custom' },
];

export default function RewardManagementPage() {
  const { user } = useAuth();
  const canManage = Boolean(
    user?.roles?.some((r) => ['reward_admin', 'super_admin'].includes(r))
  );

  const [tab, setTab] = useState('transactions');
  const [summary, setSummary] = useState(null);
  const [catalog, setCatalog] = useState([]);
  const [eligible, setEligible] = useState([]);
  const [rewards, setRewards] = useState([]);
  const [filters, setFilters] = useState({ status: 'all', rewardType: 'all', rewardName: '', referrer: '' });
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  // Catalog form
  const [catForm, setCatForm] = useState({
    name: '',
    description: '',
    rewardType: 'cash',
    monetaryValue: '',
    currency: 'INR',
    pointsValue: '',
    termsAndConditions: '',
    availableQuantity: '',
  });

  // Action modal states
  const [assignTarget, setAssignTarget] = useState(null);
  const [selectedCatalogId, setSelectedCatalogId] = useState('');
  const [approveTarget, setApproveTarget] = useState(null);
  const [reasonModal, setReasonModal] = useState(null); // { mode: 'decline'|'cancel', record }
  const [reasonInput, setReasonInput] = useState('');
  const [redeemTarget, setRedeemTarget] = useState(null);
  const [redeemForm, setRedeemForm] = useState({
    redemptionDate: new Date().toISOString().slice(0, 10),
    deliveryMethod: '',
    deliveryReference: '',
    adminNotes: '',
  });

  const loadData = useCallback(async () => {
    const qs = new URLSearchParams();
    if (filters.status !== 'all') qs.set('status', filters.status);
    if (filters.rewardType !== 'all') qs.set('rewardType', filters.rewardType);
    if (filters.rewardName.trim()) qs.set('rewardName', filters.rewardName.trim());
    if (filters.referrer.trim()) qs.set('referrer', filters.referrer.trim());

    const requests = [
      apiRequest(`/api/admin/rewards?${qs.toString()}`, { auth: true }),
      apiRequest('/api/admin/rewards/eligible', { auth: true }),
    ];
    if (canManage) {
      requests.push(apiRequest('/api/admin/rewards/catalog', { auth: true }));
    }

    const [rwRes, elRes, catRes] = await Promise.all(requests);
    if (rwRes.ok) {
      setSummary(rwRes.data.summary);
      setRewards(rwRes.data.rewards || []);
    }
    if (elRes.ok) setEligible(elRes.data.rewards || []);
    if (catRes?.ok) setCatalog(catRes.data.items || []);
  }, [filters, canManage]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleCreateCatalog = async (e) => {
    e.preventDefault();
    setMessage('');
    setError('');
    const res = await apiRequest('/api/admin/rewards/catalog', {
      method: 'POST',
      auth: true,
      body: {
        name: catForm.name,
        description: catForm.description,
        rewardType: catForm.rewardType,
        monetaryValue: catForm.monetaryValue === '' ? null : Number(catForm.monetaryValue),
        currency: catForm.currency || 'INR',
        pointsValue: catForm.pointsValue === '' ? null : Number(catForm.pointsValue),
        termsAndConditions: catForm.termsAndConditions,
        availableQuantity: catForm.availableQuantity === '' ? null : Number(catForm.availableQuantity),
      },
    });
    if (!res.ok) {
      setError(res.message || 'Could not create reward catalog item.');
      return;
    }
    setMessage('Reward catalog item created.');
    setCatForm({
      name: '',
      description: '',
      rewardType: 'cash',
      monetaryValue: '',
      currency: 'INR',
      pointsValue: '',
      termsAndConditions: '',
      availableQuantity: '',
    });
    await loadData();
  };

  const toggleCatalogActive = async (item) => {
    const res = await apiRequest(`/api/admin/rewards/catalog/${item._id}/status`, {
      method: 'PATCH',
      auth: true,
      body: { isActive: !item.isActive },
    });
    if (!res.ok) setError(res.message || 'Status update failed.');
    else setMessage(`${item.name} ${item.isActive ? 'deactivated' : 'activated'}.`);
    await loadData();
  };

  const handleAssign = async (e) => {
    e.preventDefault();
    if (!assignTarget || !selectedCatalogId) return;
    setError('');
    const res = await apiRequest(`/api/admin/rewards/${assignTarget._id}/assign`, {
      method: 'POST',
      auth: true,
      body: { rewardCatalogId: selectedCatalogId },
    });
    setAssignTarget(null);
    setSelectedCatalogId('');
    if (!res.ok) setError(res.message || 'Assignment failed.');
    else setMessage('Reward manually assigned and moved to Pending Approval.');
    await loadData();
  };

  const handleApprove = async () => {
    if (!approveTarget) return;
    const res = await apiRequest(`/api/admin/rewards/${approveTarget._id}/approve`, {
      method: 'POST',
      auth: true,
      body: {},
    });
    setApproveTarget(null);
    if (!res.ok) setError(res.message || 'Approval failed.');
    else setMessage('Reward approved.');
    await loadData();
  };

  const handleReasonSubmit = async (e) => {
    e.preventDefault();
    if (!reasonModal) return;
    const res = await apiRequest(
      `/api/admin/rewards/${reasonModal.record._id}/${reasonModal.mode}`,
      {
        method: 'POST',
        auth: true,
        body: { reason: reasonInput },
      }
    );
    setReasonModal(null);
    setReasonInput('');
    if (!res.ok) setError(res.message || 'Action failed.');
    else setMessage(`Reward ${reasonModal.mode === 'decline' ? 'declined' : 'cancelled'}.`);
    await loadData();
  };

  const handleRedeem = async (e) => {
    e.preventDefault();
    if (!redeemTarget) return;
    const res = await apiRequest(`/api/admin/rewards/${redeemTarget._id}/redeem`, {
      method: 'POST',
      auth: true,
      body: redeemForm,
    });
    setRedeemTarget(null);
    if (!res.ok) setError(res.message || 'Redemption failed.');
    else setMessage('Reward marked as Redeemed.');
    await loadData();
  };

  const fmtDate = (d) => (d ? new Date(d).toISOString().slice(0, 10) : '—');
  const activeCatalogOptions = catalog.filter((c) => c.isActive);

  return (
    <>
      <Seo title="Reward Management" canonicalPath="/admin/rewards" noIndex />
      <PageHero
        eyebrow={`REWARD MANAGEMENT · ${canManage ? 'REWARD ADMIN / SUPER ADMIN' : 'READ-ONLY VIEW'}`}
        title="Catalog, Approval & Redemption"
        description="Manage referral rewards strictly derived from HR-confirmed probation completion records. No automatic payouts or catalog assignments."
        breadcrumbs={[
          { label: 'Admin', to: '/admin' },
          { label: 'Rewards' },
        ]}
      />

      <section className="section soft-bg">
        <div className="container" style={{ display: 'grid', gap: 22 }}>
          {error && <p className="form-error" role="alert">{error}</p>}
          {message && <p className="form-notice"><CheckCircle2 size={16} /> {message}</p>}

          {/* Real Summary Cards */}
          <div className="dashboard-grid" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(145px, 1fr))' }}>
            {[
              { label: 'Total Eligible', val: summary?.totalEligibleReferrals ?? 0 },
              { label: 'Pending Assign', val: summary?.pendingAssignment ?? 0 },
              { label: 'Pending Approval', val: summary?.pendingApproval ?? 0 },
              { label: 'Approved', val: summary?.approved ?? 0 },
              { label: 'Redeemed', val: summary?.redeemed ?? 0 },
              { label: 'Declined', val: summary?.declined ?? 0 },
              { label: 'Cancelled', val: summary?.cancelled ?? 0 },
            ].map((s) => (
              <div key={s.label} className="dashboard-card" style={{ padding: 18 }}>
                <span className="eyebrow" style={{ fontSize: 9 }}>{s.label}</span>
                <p style={{ fontSize: 25, fontWeight: 800, color: 'var(--navy)' }}>{s.val}</p>
              </div>
            ))}
          </div>

          <div className="category-pills" role="tablist">
            <button type="button" className={`category-pill ${tab === 'transactions' ? 'pill-active' : ''}`} onClick={() => setTab('transactions')}>
              Reward Transactions ({rewards.length})
            </button>
            <button type="button" className={`category-pill ${tab === 'eligible' ? 'pill-active' : ''}`} onClick={() => setTab('eligible')}>
              Eligible for Assignment ({eligible.length})
            </button>
            {canManage && (
              <button type="button" className={`category-pill ${tab === 'catalog' ? 'pill-active' : ''}`} onClick={() => setTab('catalog')}>
                Reward Catalog ({catalog.length})
              </button>
            )}
          </div>

          {/* Transactions Tab */}
          {tab === 'transactions' && (
            <div className="dashboard-card">
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginBottom: 14 }}>
                <select value={filters.status} onChange={(e) => setFilters((p) => ({ ...p, status: e.target.value }))} style={{ padding: 8, border: '1px solid var(--line)', borderRadius: 6, fontSize: 12 }}>
                  <option value="all">All statuses</option>
                  <option value="eligible">Eligible</option>
                  <option value="pending_approval">Pending Approval</option>
                  <option value="approved">Approved</option>
                  <option value="redeemed">Redeemed</option>
                  <option value="declined">Declined</option>
                  <option value="cancelled">Cancelled</option>
                </select>
                <select value={filters.rewardType} onChange={(e) => setFilters((p) => ({ ...p, rewardType: e.target.value }))} style={{ padding: 8, border: '1px solid var(--line)', borderRadius: 6, fontSize: 12 }}>
                  <option value="all">All types</option>
                  {REWARD_TYPES.map((t) => <option key={t.value} value={t.value}>{t.label}</option>)}
                </select>
                <input placeholder="Search reward name..." value={filters.rewardName} onChange={(e) => setFilters((p) => ({ ...p, rewardName: e.target.value }))} style={{ padding: 8, border: '1px solid var(--line)', borderRadius: 6, fontSize: 12 }} />
                <input placeholder="Search referrer..." value={filters.referrer} onChange={(e) => setFilters((p) => ({ ...p, referrer: e.target.value }))} style={{ padding: 8, border: '1px solid var(--line)', borderRadius: 6, fontSize: 12 }} />
              </div>

              <div className="salary-table-wrap">
                <table className="salary-table">
                  <thead>
                    <tr>
                      <th>Referrer</th>
                      <th>Reward Snapshot</th>
                      <th>Value / Points</th>
                      <th>Status</th>
                      <th>Updated</th>
                      {canManage && <th>Actions</th>}
                    </tr>
                  </thead>
                  <tbody>
                    {rewards.map((r) => (
                      <tr key={r._id}>
                        <td><b>{r.referrerUserId?.fullName || '—'}</b><br /><small>{r.referrerUserId?.referralCode}</small></td>
                        <td>{r.rewardNameSnapshot || 'Unassigned'}<br /><small>{r.rewardTypeSnapshot || '—'}</small></td>
                        <td>
                          {r.monetaryValueSnapshot !== undefined ? `${r.currency} ${r.monetaryValueSnapshot}` : ''}
                          {r.pointsValueSnapshot ? ` ${r.pointsValueSnapshot} pts` : ''}
                          {r.monetaryValueSnapshot === undefined && !r.pointsValueSnapshot ? '—' : ''}
                        </td>
                        <td>{r.eligibilityStatus}</td>
                        <td>{fmtDate(r.updatedAt)}</td>
                        {canManage && (
                          <td>
                            <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                              {r.eligibilityStatus === 'eligible' && (
                                <button type="button" className="button button-orange" style={{ padding: '6px 10px', fontSize: 11 }} onClick={() => setAssignTarget(r)}>Assign</button>
                              )}
                              {r.eligibilityStatus === 'pending_approval' && (
                                <>
                                  <button type="button" className="button button-orange" style={{ padding: '6px 10px', fontSize: 11 }} onClick={() => setApproveTarget(r)}>Approve</button>
                                  <button type="button" className="outline-button" style={{ padding: '6px 9px', fontSize: 11 }} onClick={() => setReasonModal({ mode: 'decline', record: r })}>Decline</button>
                                  <button type="button" className="outline-button" style={{ padding: '6px 9px', fontSize: 11 }} onClick={() => setReasonModal({ mode: 'cancel', record: r })}>Cancel</button>
                                </>
                              )}
                              {r.eligibilityStatus === 'approved' && (
                                <>
                                  <button type="button" className="button button-orange" style={{ padding: '6px 10px', fontSize: 11 }} onClick={() => setRedeemTarget(r)}>Mark Redeemed</button>
                                  <button type="button" className="outline-button" style={{ padding: '6px 9px', fontSize: 11 }} onClick={() => setReasonModal({ mode: 'cancel', record: r })}>Cancel</button>
                                </>
                              )}
                            </div>
                          </td>
                        )}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* Eligible Tab */}
          {tab === 'eligible' && (
            <div className="dashboard-card">
              <h3>Referrals Eligible for Manual Reward Selection</h3>
              <div className="salary-table-wrap" style={{ marginTop: 10 }}>
                <table className="salary-table">
                  <thead>
                    <tr>
                      <th>Referrer</th>
                      <th>Referral Code</th>
                      <th>Employer / Role</th>
                      <th>Probation Confirmed</th>
                      {canManage && <th>Action</th>}
                    </tr>
                  </thead>
                  <tbody>
                    {eligible.map((r) => (
                      <tr key={r._id}>
                        <td><b>{r.referrerUserId?.fullName || '—'}</b></td>
                        <td>{r.referralId?.referralCode || '—'}</td>
                        <td>{r.employmentRecordId?.employerName} — {r.employmentRecordId?.jobTitle}</td>
                        <td>{fmtDate(r.probationRecordId?.actualCompletionDate)}</td>
                        {canManage && (
                          <td>
                            <button type="button" className="button button-orange" style={{ padding: '6px 10px', fontSize: 11 }} onClick={() => setAssignTarget(r)}>
                              Select Reward
                            </button>
                          </td>
                        )}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* Catalog Tab (Reward Admin / Super Admin ONLY) */}
          {tab === 'catalog' && canManage && (
            <div style={{ display: 'grid', gap: 22 }}>
              <div className="employer-form-card">
                <div className="form-card-heading">
                  <div>
                    <span className="eyebrow">ADD CATALOG ITEM</span>
                    <h3>Create Reward Option</h3>
                  </div>
                  <Plus size={20} style={{ color: 'var(--orange)' }} />
                </div>
                <form className="form-grid" onSubmit={handleCreateCatalog}>
                  <label>Reward Name *<input required value={catForm.name} onChange={(e) => setCatForm((p) => ({ ...p, name: e.target.value }))} /></label>
                  <label>Type *
                    <select value={catForm.rewardType} onChange={(e) => setCatForm((p) => ({ ...p, rewardType: e.target.value }))}>
                      {REWARD_TYPES.map((t) => <option key={t.value} value={t.value}>{t.label}</option>)}
                    </select>
                  </label>
                  <label>Monetary Value (INR)<input type="number" min="0" value={catForm.monetaryValue} onChange={(e) => setCatForm((p) => ({ ...p, monetaryValue: e.target.value }))} /></label>
                  <label>Points Value<input type="number" min="0" value={catForm.pointsValue} onChange={(e) => setCatForm((p) => ({ ...p, pointsValue: e.target.value }))} /></label>
                  <label>Available Quantity (blank = unlimited)<input type="number" min="0" value={catForm.availableQuantity} onChange={(e) => setCatForm((p) => ({ ...p, availableQuantity: e.target.value }))} /></label>
                  <label>Currency<input value={catForm.currency} onChange={(e) => setCatForm((p) => ({ ...p, currency: e.target.value }))} /></label>
                  <label className="full-field">Description<textarea rows="2" value={catForm.description} onChange={(e) => setCatForm((p) => ({ ...p, description: e.target.value }))} /></label>
                  <label className="full-field">Terms &amp; Conditions<textarea rows="2" value={catForm.termsAndConditions} onChange={(e) => setCatForm((p) => ({ ...p, termsAndConditions: e.target.value }))} /></label>
                  <button type="submit" className="button button-orange full-field">Save Reward to Catalog</button>
                </form>
              </div>

              <div className="dashboard-card">
                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <Gift size={18} style={{ color: 'var(--orange)' }} />
                  <h3 style={{ margin: 0 }}>Reward Catalog Items</h3>
                </div>
                <div className="salary-table-wrap" style={{ marginTop: 12 }}>
                  <table className="salary-table">
                    <thead>
                      <tr>
                        <th>Code / Name</th>
                        <th>Type</th>
                        <th>Value</th>
                        <th>Stock Left</th>
                        <th>Assigned / Approved / Redeemed</th>
                        <th>Status</th>
                        <th>Toggle</th>
                      </tr>
                    </thead>
                    <tbody>
                      {catalog.map((item) => (
                        <tr key={item._id}>
                          <td><b>{item.name}</b><br /><small>{item.rewardCode}</small></td>
                          <td>{item.rewardType}</td>
                          <td>
                            {item.monetaryValue !== undefined ? `${item.currency} ${item.monetaryValue}` : ''}
                            {item.pointsValue ? ` ${item.pointsValue} pts` : ''}
                          </td>
                          <td>{item.availableQuantity === null ? 'Unlimited' : item.availableQuantity}</td>
                          <td>{item.counts?.assigned ?? 0} / {item.counts?.approved ?? 0} / {item.counts?.redeemed ?? 0}</td>
                          <td>{item.isActive ? <span className="badge-verified">Active</span> : <span className="badge-unverified">Inactive</span>}</td>
                          <td>
                            <button type="button" className="outline-button" onClick={() => toggleCatalogActive(item)}>
                              {item.isActive ? 'Deactivate' : 'Activate'}
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}
        </div>
      </section>

      {/* Assign Modal */}
      {assignTarget && (
        <div className="modal-backdrop">
          <div className="modal" role="dialog" aria-modal="true">
            <button type="button" className="modal-close" onClick={() => setAssignTarget(null)}><X /></button>
            <h2>Manually Assign Reward</h2>
            <p className="modal-intro">
              Snapshots the selected reward&apos;s name, value, and terms immediately. Future catalog edits will not alter this assignment.
            </p>
            <form className="form-grid" onSubmit={handleAssign}>
              <label className="full-field">
                Select Active Reward *
                <select required value={selectedCatalogId} onChange={(e) => setSelectedCatalogId(e.target.value)}>
                  <option value="">Choose a reward...</option>
                  {activeCatalogOptions.map((c) => (
                    <option key={c._id} value={c._id}>
                      {c.name} ({c.rewardType}) {c.monetaryValue ? `— ${c.currency} ${c.monetaryValue}` : ''} {c.availableQuantity !== null ? `[Stock: ${c.availableQuantity}]` : ''}
                    </option>
                  ))}
                </select>
              </label>
              <button type="submit" className="button button-orange full-field">Confirm Assignment</button>
            </form>
          </div>
        </div>
      )}

      {/* Approve Modal */}
      {approveTarget && (
        <div className="modal-backdrop">
          <div className="modal" role="dialog" aria-modal="true">
            <button type="button" className="modal-close" onClick={() => setApproveTarget(null)}><X /></button>
            <h2>Approve Referral Reward</h2>
            <p className="modal-intro">
              Confirm approval of <b>{approveTarget.rewardNameSnapshot}</b> for <b>{approveTarget.referrerUserId?.fullName}</b>.
            </p>
            <div style={{ display: 'flex', gap: 10 }}>
              <button type="button" className="button button-orange" onClick={handleApprove}>Confirm Approval</button>
              <button type="button" className="outline-button" onClick={() => setApproveTarget(null)}>Cancel</button>
            </div>
          </div>
        </div>
      )}

      {/* Decline / Cancel Modal */}
      {reasonModal && (
        <div className="modal-backdrop">
          <div className="modal" role="dialog" aria-modal="true">
            <button type="button" className="modal-close" onClick={() => setReasonModal(null)}><X /></button>
            <h2>{reasonModal.mode === 'decline' ? 'Decline Reward' : 'Cancel Reward'}</h2>
            <form className="form-grid" onSubmit={handleReasonSubmit}>
              <label className="full-field">
                Reason (Mandatory) *
                <textarea required minLength={5} rows="3" value={reasonInput} onChange={(e) => setReasonInput(e.target.value)} />
              </label>
              <button type="submit" className="button button-orange full-field">
                Confirm {reasonModal.mode === 'decline' ? 'Decline' : 'Cancellation'}
              </button>
            </form>
          </div>
        </div>
      )}

      {/* Redeem Modal */}
      {redeemTarget && (
        <div className="modal-backdrop">
          <div className="modal" role="dialog" aria-modal="true">
            <button type="button" className="modal-close" onClick={() => setRedeemTarget(null)}><X /></button>
            <h2>Mark Reward as Redeemed</h2>
            <form className="form-grid" onSubmit={handleRedeem}>
              <label>Redemption Date *<input type="date" required value={redeemForm.redemptionDate} onChange={(e) => setRedeemForm((p) => ({ ...p, redemptionDate: e.target.value }))} /></label>
              <label>Delivery Method<input value={redeemForm.deliveryMethod} onChange={(e) => setRedeemForm((p) => ({ ...p, deliveryMethod: e.target.value }))} placeholder="e.g. Bank transfer / Voucher email / Courier" /></label>
              <label className="full-field">Reference Number (Optional)<input value={redeemForm.deliveryReference} onChange={(e) => setRedeemForm((p) => ({ ...p, deliveryReference: e.target.value }))} /></label>
              <label className="full-field">Remarks<textarea rows="2" value={redeemForm.adminNotes} onChange={(e) => setRedeemForm((p) => ({ ...p, adminNotes: e.target.value }))} /></label>
              <button type="submit" className="button button-orange full-field">Confirm Redeemed</button>
            </form>
          </div>
        </div>
      )}
    </>
  );
}
