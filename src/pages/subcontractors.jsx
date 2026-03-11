import { useState, useEffect } from 'react';
import { useApp } from '../context';
import { scApi } from '../api';
import { Modal, Spinner, Empty, fmt, fmtDate } from '../components';

export default function SubContractorsPage() {
    const { hasPermission, toast } = useApp();
    const [scs, setScs] = useState([]);
    const [loading, setLoading] = useState(true);
    const [modal, setModal] = useState(null);
    const [advModal, setAdvModal] = useState(null); // sc object
    const [advances, setAdvances] = useState([]);
    const [advLoading, setAdvLoading] = useState(false);

    useEffect(() => { load(); }, []);

    async function load() {
        setLoading(true);
        try { const r = await scApi.getAll(); setScs(r.data || []); }
        catch (e) { toast(e.message, 'error'); }
        finally { setLoading(false); }
    }

    async function deleteSc(id) {
        if (!confirm('Delete this sub-contractor?')) return;
        try { await scApi.remove(id); toast('Deleted', 'success'); load(); }
        catch (e) { toast(e.message, 'error'); }
    }

    async function openAdvances(sc) {
        setAdvModal(sc); setAdvLoading(true); setAdvances([]);
        try { const r = await scApi.getAdvances(sc.id); setAdvances(r.data || []); }
        catch (e) { toast(e.message, 'error'); }
        finally { setAdvLoading(false); }
    }

    return (
        <div>
            <div className="section-head">
                <h2>Sub Contractors</h2>
                {hasPermission('SUB_CONTRACTORS', 'add') && (
                    <button className="btn btn-primary btn-sm" onClick={() => setModal('create')}>
                        <span className="material-icons-outlined" style={{ fontSize: 17 }}>person_add</span> Add Sub Contractor
                    </button>
                )}
            </div>

            {loading ? <Spinner /> : scs.length === 0 ? (
                <Empty title="No sub contractors" icon="engineering" desc="Add your first sub-contractor." />
            ) : (
                <div className="table-wrap">
                    <table>
                        <thead><tr>
                            <th>Name</th><th>ID</th><th>Bank</th>
                            <th>Branch</th><th>Account No</th><th>Joined</th><th>Actions</th>
                        </tr></thead>
                        <tbody>
                            {scs.map(sc => (
                                <tr key={sc.id}>
                                    <td>
                                        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                                            <div style={{
                                                width: 30, height: 30, borderRadius: 8,
                                                background: 'linear-gradient(135deg, var(--primary), var(--secondary))',
                                                display: 'flex', alignItems: 'center', justifyContent: 'center',
                                                fontWeight: 700, fontSize: '0.8rem', color: 'white', flexShrink: 0
                                            }}>
                                                {sc.name.substring(0, 2).toUpperCase()}
                                            </div>
                                            <strong>{sc.name}</strong>
                                        </div>
                                    </td>
                                    <td>{sc.subContractorId || '-'}</td>
                                    <td>{sc.bankName || '-'}</td>
                                    <td>{sc.bankBranch || '-'}</td>
                                    <td>{sc.accountNumber || '-'}</td>
                                    <td>{fmtDate(sc.joinedDate)}</td>
                                    <td>
                                        <div className="td-actions">
                                            <button className="btn-icon" title="Advances" onClick={() => openAdvances(sc)}>
                                                <span className="material-icons-outlined" style={{ fontSize: 17 }}>payments</span>
                                            </button>
                                            {hasPermission('SUB_CONTRACTORS', 'edit') && (
                                                <button className="btn-icon" title="Edit" onClick={() => setModal(sc)}>
                                                    <span className="material-icons-outlined" style={{ fontSize: 17 }}>edit</span>
                                                </button>
                                            )}
                                            {hasPermission('SUB_CONTRACTORS', 'delete') && (
                                                <button className="btn-icon danger" title="Delete" onClick={() => deleteSc(sc.id)}>
                                                    <span className="material-icons-outlined" style={{ fontSize: 17 }}>delete</span>
                                                </button>
                                            )}
                                        </div>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            )}

            {/* Create/Edit Modal */}
            {modal && (
                <ScModal
                    sc={modal === 'create' ? null : modal}
                    onClose={() => setModal(null)}
                    onSave={() => { setModal(null); load(); }}
                />
            )}

            {/* Advances Modal */}
            {advModal && (
                <AdvancesModal
                    sc={advModal}
                    advances={advances}
                    loading={advLoading}
                    onClose={() => setAdvModal(null)}
                    onAdd={() => openAdvances(advModal)}
                />
            )}
        </div>
    );
}

function ScModal({ sc, onClose, onSave }) {
    const { toast } = useApp();
    const isEdit = !!sc;
    const [form, setForm] = useState({
        name: sc?.name || '',
        subContractorId: sc?.subContractorId || '',
        bankName: sc?.bankName || '',
        bankBranch: sc?.bankBranch || '',
        accountNumber: sc?.accountNumber || '',
        joinedDate: sc?.joinedDate || '',
    });

    async function save() {
        if (!form.name) return toast('Name required', 'error');
        try {
            if (isEdit) { await scApi.update(sc.id, form); toast('Updated', 'success'); }
            else { await scApi.create(form); toast('Sub-contractor added', 'success'); }
            onSave();
        } catch (e) { toast(e.message, 'error'); }
    }

    return (
        <Modal title={isEdit ? 'Edit Sub Contractor' : 'Add Sub Contractor'} onClose={onClose}>
            <div className="form-row">
                <div className="form-group">
                    <label>Full Name *</label>
                    <input value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} placeholder="Name" />
                </div>
                <div className="form-group">
                    <label>ID / NIC</label>
                    <input value={form.subContractorId} onChange={e => setForm({ ...form, subContractorId: e.target.value })} placeholder="e.g. 99012345678V" />
                </div>
            </div>
            <div className="form-section-title" style={{ marginTop: 12 }}>Bank Details</div>
            <div className="form-row">
                <div className="form-group">
                    <label>Bank</label>
                    <input value={form.bankName} onChange={e => setForm({ ...form, bankName: e.target.value })} placeholder="e.g. Bank of Ceylon" />
                </div>
                <div className="form-group">
                    <label>Branch</label>
                    <input value={form.bankBranch} onChange={e => setForm({ ...form, bankBranch: e.target.value })} placeholder="e.g. Colombo" />
                </div>
            </div>
            <div className="form-row">
                <div className="form-group">
                    <label>Account Number</label>
                    <input value={form.accountNumber} onChange={e => setForm({ ...form, accountNumber: e.target.value })} placeholder="Account number" />
                </div>
                <div className="form-group">
                    <label>Joined Date</label>
                    <input type="date" value={form.joinedDate} onChange={e => setForm({ ...form, joinedDate: e.target.value })} />
                </div>
            </div>
            <div className="modal-footer">
                <button className="btn btn-secondary" onClick={onClose}>Cancel</button>
                <button className="btn btn-primary" onClick={save}>{isEdit ? 'Save' : 'Add'}</button>
            </div>
        </Modal>
    );
}

function AdvancesModal({ sc, advances, loading, onClose, onAdd }) {
    const { toast, hasPermission } = useApp();
    const [amount, setAmount] = useState('');
    const [date, setDate] = useState(new Date().toISOString().split('T')[0]);
    const [saving, setSaving] = useState(false);

    async function addAdvance() {
        if (!amount || parseFloat(amount) <= 0) return toast('Enter valid amount', 'error');
        setSaving(true);
        try {
            await scApi.addAdvance({ subContractorId: sc.id, amount: parseFloat(amount), paymentDate: date });
            toast('Advance recorded', 'success');
            setAmount(''); onAdd();
        } catch (e) { toast(e.message, 'error'); }
        finally { setSaving(false); }
    }

    return (
        <Modal title={`Advances — ${sc.name}`} onClose={onClose}>
            {hasPermission('SUB_CONTRACTORS', 'add') && (
                <div style={{ display: 'flex', gap: 10, alignItems: 'flex-end', marginBottom: 20 }}>
                    <div className="form-group" style={{ marginBottom: 0, flex: 1 }}>
                        <label>Amount (Rs.) *</label>
                        <input type="number" value={amount} onChange={e => setAmount(e.target.value)} placeholder="e.g. 10000" min="1" step="0.01" />
                    </div>
                    <div className="form-group" style={{ marginBottom: 0, flex: 1 }}>
                        <label>Payment Date</label>
                        <input type="date" value={date} onChange={e => setDate(e.target.value)} />
                    </div>
                    <button className="btn btn-primary" onClick={addAdvance} disabled={saving} style={{ height: 38 }}>
                        {saving ? '...' : 'Record'}
                    </button>
                </div>
            )}

            {loading ? <Spinner /> : advances.length === 0 ? (
                <Empty title="No advances recorded" icon="payments" />
            ) : (
                <div className="table-wrap">
                    <table>
                        <thead><tr><th>Date</th><th>Amount (Rs.)</th></tr></thead>
                        <tbody>
                            {advances.map((a, i) => (
                                <tr key={i}>
                                    <td>{fmtDate(a.paymentDate)}</td>
                                    <td className="am text-success">{fmt(a.amount)}</td>
                                </tr>
                            ))}
                            <tr style={{ background: 'var(--bg-tertiary)' }}>
                                <td><strong>Total</strong></td>
                                <td className="am fw-700">{fmt(advances.reduce((s, a) => s + (a.amount || 0), 0))}</td>
                            </tr>
                        </tbody>
                    </table>
                </div>
            )}
        </Modal>
    );
}
