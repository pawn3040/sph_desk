import { useState, useEffect } from 'react';
import { useApp } from '../context';
import { scApi, billsApi } from '../api';
import { Modal, BillView, Spinner, Empty, fmtDate, today } from '../components';

export default function SubBillsPage({ lockedSc, clearLockedSc }) {
    const { hasPermission, toast } = useApp();
    const [scs, setScs] = useState([]);
    const [scId, setScId] = useState('');
    const [endDate, setEndDate] = useState(today());
    const [bill, setBill] = useState(null);
    const [loading, setLoading] = useState(false);
    const [partial, setPartial] = useState('');
    const [histModal, setHistModal] = useState(false);
    const [history, setHistory] = useState([]);
    const [histBill, setHistBill] = useState(null);

    useEffect(() => {
        loadScs();
    }, []);

    useEffect(() => {
        if (lockedSc && scs.length > 0) {
            setScId(String(lockedSc));
            setEndDate(today());
            clearLockedSc();
            // auto-preview
            setTimeout(() => previewBill(lockedSc, today()), 100);
        }
    }, [lockedSc, scs]);

    async function loadScs() {
        try { const r = await scApi.getAll(); setScs(r.data || []); } catch { }
    }

    async function previewBill(id, date) {
        const sid = id || scId;
        if (!sid) return toast('Select a sub-contractor', 'error');
        setLoading(true); setBill(null);
        try {
            const r = await billsApi.preview(sid, date || endDate || null);
            setBill(r.data);
        } catch (e) { toast(e.message, 'error'); }
        finally { setLoading(false); }
    }

    async function finalizeBill() {
        if (!scId) return toast('Select a sub-contractor', 'error');
        if (!confirm('Are you sure you want to finalize this bill? This cannot be undone.')) return;
        setLoading(true);
        try {
            const r = await billsApi.finalize(scId, endDate || null, partial || null);
            setBill(r.data);
            setPartial('');
            toast('Bill finalized!', 'success');
        } catch (e) { toast(e.message, 'error'); }
        finally { setLoading(false); }
    }

    async function showHistory() {
        if (!scId) return toast('Select a sub-contractor', 'error');
        try {
            const r = await billsApi.history(scId);
            setHistory(r.data || []);
            setHistModal(true);
        } catch (e) { toast(e.message, 'error'); }
    }

    async function viewHistBill(id) {
        try {
            const r = await billsApi.get(id);
            setHistBill(r.data);
        } catch (e) { toast(e.message, 'error'); }
    }

    const scName = scs.find(s => String(s.id) === String(scId))?.name || '';

    return (
        <div>
            <div className="section-head">
                <h2 className="card-title">Sub Bill Generator</h2>
            </div>

            {/* Controls */}
            <div className="card mb-3">
                <div className="form-row" style={{ gridTemplateColumns: '1fr 1fr auto auto', gap: 12, alignItems: 'flex-end' }}>
                    <div className="form-group" style={{ marginBottom: 0 }}>
                        <label>Sub Contractor *</label>
                        <select value={scId} onChange={e => setScId(e.target.value)}>
                            <option value="">-- Select --</option>
                            {scs.map(sc => <option key={sc.id} value={sc.id}>{sc.name}</option>)}
                        </select>
                    </div>
                    <div className="form-group" style={{ marginBottom: 0 }}>
                        <label>End Date</label>
                        <input type="date" value={endDate} onChange={e => setEndDate(e.target.value)} />
                    </div>
                    <button className="btn btn-primary" onClick={() => previewBill()} style={{ height: 38 }}>
                        <span className="material-icons-outlined" style={{ fontSize: 18 }}>preview</span> Preview
                    </button>
                    <button className="btn btn-secondary" onClick={showHistory} style={{ height: 38 }}>
                        <span className="material-icons-outlined" style={{ fontSize: 18 }}>history</span> History
                    </button>
                </div>
            </div>

            {/* Bill preview */}
            {loading && <Spinner />}
            {!loading && bill && (
                <div>
                    <BillView bill={bill} />

                    {!bill.finalized && hasPermission('SUB_BILL', 'add') && (
                        <div className="card mt-3 no-print">
                            <div className="card-header" style={{ marginBottom: 12 }}>
                                <span className="card-title">Finalize Bill</span>
                            </div>
                            <div className="form-row" style={{ gridTemplateColumns: '1fr auto auto', alignItems: 'flex-end', gap: 12 }}>
                                <div className="form-group" style={{ marginBottom: 0 }}>
                                    <label>Partial Payment (Rs.) — optional</label>
                                    <input type="number" value={partial} onChange={e => setPartial(e.target.value)}
                                        placeholder="e.g. 20000" min="0" step="0.01" />
                                </div>
                                <button className="btn btn-success" onClick={finalizeBill} style={{ height: 38 }}>
                                    <span className="material-icons-outlined" style={{ fontSize: 18 }}>check_circle</span> Finalize
                                </button>
                                <button className="btn btn-secondary" onClick={() => window.print()} style={{ height: 38 }}>
                                    <span className="material-icons-outlined" style={{ fontSize: 18 }}>print</span> Print
                                </button>
                            </div>
                        </div>
                    )}

                    {bill.finalized && (
                        <div className="flex gap-2 mt-3 no-print" style={{ justifyContent: 'flex-end' }}>
                            <button className="btn btn-secondary" onClick={() => window.print()}>
                                <span className="material-icons-outlined" style={{ fontSize: 18 }}>print</span> Print
                            </button>
                        </div>
                    )}
                </div>
            )}

            {/* History Modal */}
            {histModal && (
                <Modal title={`Bill History — ${scName}`} onClose={() => { setHistModal(false); setHistBill(null); }} size="lg">
                    {histBill ? (
                        <>
                            <button className="btn btn-ghost btn-sm mb-3" onClick={() => setHistBill(null)}>
                                ← Back to list
                            </button>
                            <BillView bill={histBill} />
                        </>
                    ) : (
                        <>
                            {history.length === 0 ? <Empty title="No finalized bills" icon="receipt_long" /> : (
                                <div className="table-wrap">
                                    <table>
                                        <thead><tr><th>Start</th><th>End</th><th>Total</th><th>Advance</th><th>Payable</th><th>Status</th></tr></thead>
                                        <tbody>
                                            {history.map(b => (
                                                <tr key={b.id} style={{ cursor: 'pointer' }} onClick={() => viewHistBill(b.id)}>
                                                    <td>{fmtDate(b.startDate)}</td>
                                                    <td>{fmtDate(b.endDate)}</td>
                                                    <td className="am">{formatAmt(b.totalAmount)}</td>
                                                    <td className="am">{formatAmt(b.totalAdvance)}</td>
                                                    <td className="am fw-700">{formatAmt(b.payableAmount)}</td>
                                                    <td>{b.finalized ? <span className="badge badge-green">Finalized</span> : <span className="badge badge-amber">Draft</span>}</td>
                                                </tr>
                                            ))}
                                        </tbody>
                                    </table>
                                </div>
                            )}
                        </>
                    )}
                </Modal>
            )}
        </div>
    );
}

function formatAmt(v) {
    if (v == null) return 'Rs. 0.00';
    return 'Rs. ' + parseFloat(v).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}
