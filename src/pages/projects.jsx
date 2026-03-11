import { useState, useEffect } from 'react';
import { useApp } from '../context';
import { jobsApi, scApi, itemsApi } from '../api';
import { Modal, Spinner, Empty, fmt, fmtDate } from '../components';

export default function ProjectsPage() {
    const { hasPermission, toast } = useApp();
    const [jobs, setJobs] = useState([]);
    const [loading, setLoading] = useState(true);
    const [modal, setModal] = useState(null);
    const [detail, setDetail] = useState(null); // job object for detail view

    useEffect(() => { load(); }, []);

    async function load() {
        setLoading(true);
        try { const r = await jobsApi.getAll(); setJobs(r.data || []); }
        catch (e) { toast(e.message, 'error'); }
        finally { setLoading(false); }
    }

    async function deleteJob(id) {
        if (!confirm('Delete this job?')) return;
        try { await jobsApi.remove(id); toast('Deleted', 'success'); load(); }
        catch (e) { toast(e.message, 'error'); }
    }

    if (detail) {
        return <JobDetail job={detail} onBack={() => { setDetail(null); load(); }} />;
    }

    return (
        <div>
            <div className="section-head">
                <h2>Jobs / Sub-Contracts</h2>
                {hasPermission('JOBS', 'add') && (
                    <button className="btn btn-primary btn-sm" onClick={() => setModal('create')}>
                        <span className="material-icons-outlined" style={{ fontSize: 17 }}>add</span> New Job
                    </button>
                )}
            </div>

            {loading ? <Spinner /> : jobs.length === 0 ? (
                <Empty title="No jobs yet" icon="work" desc="Create your first job / sub-contract." />
            ) : (
                <div className="job-grid">
                    {jobs.map(j => (
                        <div key={j.id} className="job-card" onClick={() => setDetail(j)}>
                            <div className="job-card-top">
                                <div>
                                    <div className="job-site">{j.siteName}</div>
                                    <div className="job-client">{j.client || ''}</div>
                                </div>
                                <span className={`badge ${j.status === 'COMPLETED' ? 'badge-green' : 'badge-blue'}`}>
                                    {j.status}
                                </span>
                            </div>
                            {j.description && <p className="job-desc">{j.description}</p>}
                            <div className="job-dates">
                                <span>📅 {fmtDate(j.startDate)}</span>
                                <span>→ {fmtDate(j.endDate)}</span>
                            </div>
                            <div className="td-actions mt-2" onClick={e => e.stopPropagation()}>
                                {hasPermission('JOBS', 'edit') && (
                                    <button className="btn-icon" title="Edit" onClick={() => setModal(j)}>
                                        <span className="material-icons-outlined" style={{ fontSize: 17 }}>edit</span>
                                    </button>
                                )}
                                {hasPermission('JOBS', 'delete') && (
                                    <button className="btn-icon danger" title="Delete" onClick={() => deleteJob(j.id)}>
                                        <span className="material-icons-outlined" style={{ fontSize: 17 }}>delete</span>
                                    </button>
                                )}
                            </div>
                        </div>
                    ))}
                </div>
            )}

            {modal && (
                <JobModal
                    job={modal === 'create' ? null : modal}
                    onClose={() => setModal(null)}
                    onSave={() => { setModal(null); load(); }}
                />
            )}
        </div>
    );
}

// ---- Job Detail ----
function JobDetail({ job, onBack }) {
    const { hasPermission, toast } = useApp();
    const [fullJob, setFullJob] = useState(null);
    const [scs, setScs] = useState([]);
    const [companyItems, setCompanyItems] = useState([]);
    const [loading, setLoading] = useState(true);
    const [addItemModal, setAddItemModal] = useState(false);

    useEffect(() => { loadAll(); }, []);

    async function loadAll() {
        setLoading(true);
        try {
            const [jr, sr, ir] = await Promise.all([
                jobsApi.getOne(job.id),
                scApi.getAll(),
                itemsApi.getCompany()
            ]);
            setFullJob(jr.data);
            setScs(sr.data || []);
            setCompanyItems(ir.data || []);
        } catch (e) { toast(e.message, 'error'); }
        finally { setLoading(false); }
    }

    async function assignItem(jobItemId, scId, qty) {
        try {
            await jobsApi.assign({ jobItemId, subContractorId: parseInt(scId), quantity: parseInt(qty) });
            toast('Assigned', 'success'); loadAll();
        } catch (e) { toast(e.message, 'error'); }
    }

    async function updateProgress(assignmentId, qty) {
        if (!qty || parseInt(qty) <= 0) return toast('Invalid quantity', 'error');
        try {
            await jobsApi.updateProgress(assignmentId, { quantityCompleted: parseInt(qty) });
            toast('Progress updated', 'success'); loadAll();
        } catch (e) { toast(e.message, 'error'); }
    }

    async function completeAssign(assignmentId) {
        if (!confirm('Mark this assignment as complete?')) return;
        try {
            await jobsApi.completeAssignment(assignmentId);
            toast('Assignment completed!', 'success'); loadAll();
        } catch (e) { toast(e.message, 'error'); }
    }

    if (loading) return <Spinner />;
    if (!fullJob) return <Empty title="Job not found" />;

    const items = fullJob.items || [];

    return (
        <div>
            {/* Back + Header */}
            <div className="flex gap-3 items-center mb-3">
                <button className="btn btn-ghost" onClick={onBack}>
                    <span className="material-icons-outlined">arrow_back</span>
                </button>
                <div style={{ flex: 1 }}>
                    <h2 style={{ fontSize: '1.2rem', fontWeight: 800 }}>{fullJob.siteName}</h2>
                    <div className="text-muted text-sm">
                        {fullJob.client && <span>{fullJob.client} · </span>}
                        {fmtDate(fullJob.startDate)} – {fmtDate(fullJob.endDate)}
                    </div>
                </div>
                <span className={`badge ${fullJob.status === 'COMPLETED' ? 'badge-green' : 'badge-blue'}`}>
                    {fullJob.status}
                </span>
                {hasPermission('JOBS', 'edit') && (
                    <button className="btn btn-secondary btn-sm" onClick={() => setAddItemModal(true)}>
                        <span className="material-icons-outlined" style={{ fontSize: 17 }}>add</span> Add Item
                    </button>
                )}
            </div>

            {fullJob.description && (
                <p className="text-muted text-sm mb-3">{fullJob.description}</p>
            )}

            {/* Items */}
            {items.length === 0 ? (
                <Empty title="No items in this job" icon="inventory_2" desc="Add items to track." />
            ) : items.map(item => {
                const assignments = item.assignments || [];
                const totalAssigned = assignments.reduce((s, a) => s + (a.assignedQuantity || 0), 0);
                const remaining = item.quantity - totalAssigned;

                return (
                    <div key={item.id} className="card mb-3">
                        <div className="flex justify-between items-center mb-2">
                            <div>
                                <span className="fw-700">{item.itemName}</span>
                                {item.sizeDescription && <span className="text-muted text-sm"> ({item.sizeDescription})</span>}
                                <div className="text-muted text-sm">
                                    Total Qty: {item.quantity} &nbsp;|&nbsp;
                                    Client: {fmt(item.clientCost)} &nbsp;|&nbsp;
                                    Sub-Con: {fmt(item.subcontractorCost)}
                                </div>
                            </div>
                            <span className={`badge ${remaining > 0 ? 'badge-amber' : 'badge-green'}`}>
                                {remaining > 0 ? `${remaining} unassigned` : 'All assigned'}
                            </span>
                        </div>

                        {/* Assignments */}
                        {assignments.map(a => {
                            const pct = Math.min(100, Math.round((a.completedQuantity / a.assignedQuantity) * 100));
                            const isComplete = a.status === 'COMPLETED' || a.completedQuantity >= a.assignedQuantity;
                            return (
                                <div key={a.id} style={{
                                    background: 'var(--bg-tertiary)', borderRadius: 8,
                                    padding: '10px 14px', marginBottom: 8
                                }}>
                                    <div className="flex justify-between items-center mb-1">
                                        <span className="fw-700 text-sm">{a.subContractorName}</span>
                                        {isComplete
                                            ? <span className="badge badge-green">✓ Completed</span>
                                            : <span className="badge badge-amber">{pct}%</span>
                                        }
                                    </div>
                                    <div className="text-muted text-sm mb-1">
                                        Assigned: {a.assignedQuantity} &nbsp;|&nbsp; Completed: {a.completedQuantity}
                                    </div>
                                    <div className="progress-wrap">
                                        <div className="progress-track">
                                            <div className="progress-fill" style={{ width: `${pct}%` }} />
                                        </div>
                                    </div>

                                    {/* Actions */}
                                    {!isComplete && hasPermission('JOBS', 'edit') && (
                                        <ProgressUpdate
                                            assignmentId={a.id}
                                            max={a.assignedQuantity}
                                            onUpdate={qty => updateProgress(a.id, qty)}
                                            onComplete={() => completeAssign(a.id)}
                                        />
                                    )}
                                </div>
                            );
                        })}

                        {/* Assign new SC */}
                        {remaining > 0 && hasPermission('JOBS', 'edit') && (
                            <AssignForm
                                jobItemId={item.id}
                                scs={scs}
                                max={remaining}
                                onAssign={(scId, qty) => assignItem(item.id, scId, qty)}
                            />
                        )}
                    </div>
                );
            })}

            {addItemModal && (
                <AddItemModal
                    jobId={fullJob.id}
                    companyItems={companyItems}
                    onClose={() => setAddItemModal(false)}
                    onSave={() => { setAddItemModal(false); loadAll(); }}
                />
            )}
        </div>
    );
}

function ProgressUpdate({ assignmentId, max, onUpdate, onComplete }) {
    const [qty, setQty] = useState('');
    return (
        <div className="flex gap-2 items-center mt-2">
            <input
                type="number" value={qty} onChange={e => setQty(e.target.value)}
                placeholder="Qty completed" min="1" max={max}
                style={{ width: 120, padding: '4px 8px', background: 'var(--bg-input)', border: '1px solid var(--border)', borderRadius: 6, color: 'var(--text-primary)', fontSize: '0.83rem' }}
            />
            <button className="btn btn-secondary btn-sm" onClick={() => { onUpdate(qty); setQty(''); }}>Update</button>
            <button className="btn btn-success btn-sm" onClick={onComplete}>Complete</button>
        </div>
    );
}

function AssignForm({ jobItemId, scs, max, onAssign }) {
    const [scId, setScId] = useState(scs[0]?.id || '');
    const [qty, setQty] = useState(max);
    return (
        <div className="flex gap-2 items-center mt-2" style={{ flexWrap: 'wrap' }}>
            <select value={scId} onChange={e => setScId(e.target.value)}
                style={{ padding: '5px 8px', background: 'var(--bg-input)', border: '1px solid var(--border)', borderRadius: 6, color: 'var(--text-primary)', fontSize: '0.83rem' }}>
                {scs.map(sc => <option key={sc.id} value={sc.id}>{sc.name}</option>)}
            </select>
            <input
                type="number" value={qty} onChange={e => setQty(e.target.value)}
                min="1" max={max}
                style={{ width: 80, padding: '5px 8px', background: 'var(--bg-input)', border: '1px solid var(--border)', borderRadius: 6, color: 'var(--text-primary)', fontSize: '0.83rem' }}
            />
            <button className="btn btn-primary btn-sm" onClick={() => onAssign(scId, qty)}>
                <span className="material-icons-outlined" style={{ fontSize: 15 }}>assignment</span> Assign
            </button>
        </div>
    );
}

function AddItemModal({ jobId, companyItems, onClose, onSave }) {
    const { toast } = useApp();
    const [itemId, setItemId] = useState(companyItems[0]?.id || '');
    const [qty, setQty] = useState(1);

    async function save() {
        if (!itemId || !qty) return toast('Fill all fields', 'error');
        try {
            await jobsApi.addItem(jobId, { companyItemId: parseInt(itemId), quantity: parseInt(qty) });
            toast('Item added to job', 'success'); onSave();
        } catch (e) { toast(e.message, 'error'); }
    }

    return (
        <Modal title="Add Item to Job" onClose={onClose}>
            <div className="form-group">
                <label>Select Item</label>
                <select value={itemId} onChange={e => setItemId(e.target.value)}>
                    {companyItems.map(i => (
                        <option key={i.id} value={i.id}>{i.itemName} {i.sizeDescription ? `(${i.sizeDescription})` : ''}</option>
                    ))}
                </select>
            </div>
            <div className="form-group">
                <label>Quantity *</label>
                <input type="number" value={qty} onChange={e => setQty(e.target.value)} min="1" />
            </div>
            <div className="modal-footer">
                <button className="btn btn-secondary" onClick={onClose}>Cancel</button>
                <button className="btn btn-primary" onClick={save}>Add Item</button>
            </div>
        </Modal>
    );
}

// ---- Job Create/Edit Modal ----
function JobModal({ job, onClose, onSave }) {
    const { toast } = useApp();
    const isEdit = !!job;
    const [form, setForm] = useState({
        siteName: job?.siteName || '',
        description: job?.description || '',
        client: job?.client || '',
        startDate: job?.startDate || '',
        endDate: job?.endDate || '',
    });

    async function save() {
        if (!form.siteName) return toast('Site name required', 'error');
        try {
            if (isEdit) { await jobsApi.update(job.id, form); toast('Updated', 'success'); }
            else { await jobsApi.create(form); toast('Job created', 'success'); }
            onSave();
        } catch (e) { toast(e.message, 'error'); }
    }

    return (
        <Modal title={isEdit ? 'Edit Job' : 'New Job'} onClose={onClose}>
            <div className="form-row">
                <div className="form-group">
                    <label>Site Name *</label>
                    <input value={form.siteName} onChange={e => setForm({ ...form, siteName: e.target.value })} placeholder="e.g. Site 1" />
                </div>
                <div className="form-group">
                    <label>Client</label>
                    <input value={form.client} onChange={e => setForm({ ...form, client: e.target.value })} placeholder="Client name" />
                </div>
            </div>
            <div className="form-group">
                <label>Description</label>
                <textarea value={form.description} onChange={e => setForm({ ...form, description: e.target.value })} placeholder="Job description..." rows={3} />
            </div>
            <div className="form-row">
                <div className="form-group">
                    <label>Start Date</label>
                    <input type="date" value={form.startDate} onChange={e => setForm({ ...form, startDate: e.target.value })} />
                </div>
                <div className="form-group">
                    <label>End Date</label>
                    <input type="date" value={form.endDate} onChange={e => setForm({ ...form, endDate: e.target.value })} />
                </div>
            </div>
            <div className="modal-footer">
                <button className="btn btn-secondary" onClick={onClose}>Cancel</button>
                <button className="btn btn-primary" onClick={save}>{isEdit ? 'Save' : 'Create Job'}</button>
            </div>
        </Modal>
    );
}
