import { useState, useEffect } from 'react';
import { useApp } from '../context';
import { itemsApi } from '../api';
import { Modal, Spinner, Empty, fmt } from '../components';

export default function ItemsPage() {
    const { hasPermission, toast } = useApp();
    const [companyItems, setCompanyItems] = useState([]);
    const [globalItems, setGlobalItems] = useState([]);
    const [loading, setLoading] = useState(true);
    const [tab, setTab] = useState('company');
    const [modal, setModal] = useState(null);

    useEffect(() => { load(); }, []);

    async function load() {
        setLoading(true);
        try {
            const [ci, gi] = await Promise.all([itemsApi.getCompany(), itemsApi.getAll()]);
            setCompanyItems(ci.data || []);
            setGlobalItems(gi.data || []);
        } catch (e) { toast(e.message, 'error'); }
        finally { setLoading(false); }
    }

    async function deleteItem(id) {
        if (!confirm('Delete this item pricing?')) return;
        try { await itemsApi.deleteCompany(id); toast('Deleted', 'success'); load(); }
        catch (e) { toast(e.message, 'error'); }
    }

    return (
        <div>
            <div className="section-head">
                <h2>Items</h2>
                {hasPermission('ITEMS', 'add') && (
                    <button className="btn btn-primary btn-sm" onClick={() => setModal('create')}>
                        <span className="material-icons-outlined" style={{ fontSize: 17 }}>add</span> Add Item Pricing
                    </button>
                )}
            </div>

            {/* Tabs */}
            <div style={{ display: 'flex', gap: 8, marginBottom: 16 }}>
                {['company', 'global'].map(t => (
                    <button key={t} className={`btn btn-sm ${tab === t ? 'btn-primary' : 'btn-secondary'}`} onClick={() => setTab(t)}>
                        {t === 'company' ? '🏢 Company Pricing' : '🌐 All Items (Global)'}
                    </button>
                ))}
            </div>

            {loading ? <Spinner /> : (
                tab === 'company' ? (
                    companyItems.length === 0
                        ? <Empty title="No items added" desc="Add item pricing specific to your company." icon="inventory_2" />
                        : (
                            <div className="table-wrap">
                                <table>
                                    <thead><tr>
                                        <th>Item Name</th><th>Size</th><th>Description</th>
                                        <th>Client Cost (Rs.)</th><th>Sub-Con Cost (Rs.)</th><th>Actions</th>
                                    </tr></thead>
                                    <tbody>
                                        {companyItems.map(item => (
                                            <tr key={item.id}>
                                                <td><strong>{item.itemName}</strong></td>
                                                <td>{item.sizeDescription || '-'}</td>
                                                <td>{item.description || '-'}</td>
                                                <td className="am">{fmt(item.clientCost)}</td>
                                                <td className="am text-success">{fmt(item.subcontractorCost)}</td>
                                                <td>
                                                    <div className="td-actions">
                                                        {hasPermission('ITEMS', 'edit') && (
                                                            <button className="btn-icon" onClick={() => setModal(item)}>
                                                                <span className="material-icons-outlined" style={{ fontSize: 17 }}>edit</span>
                                                            </button>
                                                        )}
                                                        {hasPermission('ITEMS', 'delete') && (
                                                            <button className="btn-icon danger" onClick={() => deleteItem(item.id)}>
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
                        )
                ) : (
                    globalItems.length === 0
                        ? <Empty title="No global items" icon="public" />
                        : (
                            <div className="table-wrap">
                                <table>
                                    <thead><tr>
                                        <th>Item Name</th><th>Size / Description</th><th>Company</th>
                                        <th>Client Cost (Rs.)</th><th>Sub-Con Cost (Rs.)</th>
                                    </tr></thead>
                                    <tbody>
                                        {globalItems.map(item => (
                                            <tr key={item.id}>
                                                <td><strong>{item.itemName}</strong></td>
                                                <td>{item.sizeDescription || item.description || '-'}</td>
                                                <td>{item.companyName || '-'}</td>
                                                <td className="am">{fmt(item.clientCost)}</td>
                                                <td className="am text-success">{fmt(item.subcontractorCost)}</td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        )
                )
            )}

            {modal && (
                <ItemModal
                    item={modal === 'create' ? null : modal}
                    globalItems={globalItems}
                    onClose={() => setModal(null)}
                    onSave={() => { setModal(null); load(); }}
                />
            )}
        </div>
    );
}

function ItemModal({ item, globalItems, onClose, onSave }) {
    const { toast } = useApp();
    const isEdit = !!item;
    const [form, setForm] = useState({
        itemName: item?.itemName || '',
        sizeDescription: item?.sizeDescription || '',
        description: item?.description || '',
        clientCost: item?.clientCost || '',
        subcontractorCost: item?.subcontractorCost || '',
    });

    // For new items: either select existing or create new
    const [selectedGlobalId, setSelectedGlobalId] = useState('');

    async function save() {
        if (!isEdit && !selectedGlobalId && !form.itemName) return toast('Select an item or enter a name', 'error');
        if (!form.clientCost || !form.subcontractorCost) return toast('Both costs required', 'error');

        try {
            if (isEdit) {
                // Update only costs for company item
                await itemsApi.updateCompany(item.id, {
                    clientCost: parseFloat(form.clientCost),
                    subcontractorCost: parseFloat(form.subcontractorCost)
                });
                toast('Updated', 'success');
            } else {
                let finalItemId = selectedGlobalId;

                // If "Create New" (empty selectedGlobalId) or if name is entered manually
                if (!finalItemId) {
                    // Check if name matches an existing global item
                    const existing = (globalItems || []).find(gi =>
                        gi.name?.toLowerCase() === form.itemName.toLowerCase() &&
                        (gi.sizeDescription || '') === (form.sizeDescription || '')
                    );

                    if (existing) {
                        finalItemId = existing.id;
                    } else {
                        // Create new global item
                        const res = await itemsApi.createGlobal({
                            name: form.itemName,
                            sizeDescription: form.sizeDescription,
                            category: 'Default' // Category is required in some setups
                        });
                        finalItemId = res.data.id;
                    }
                }

                // Add company pricing
                await itemsApi.addCompany({
                    itemId: finalItemId,
                    clientCost: parseFloat(form.clientCost),
                    subcontractorCost: parseFloat(form.subcontractorCost)
                });
                toast('Item added', 'success');
            }
            onSave();
        } catch (e) { toast(e.message, 'error'); }
    }

    return (
        <Modal title={isEdit ? 'Edit Item' : 'Add Item Pricing'} onClose={onClose}>
            {!isEdit && (
                <div className="form-group">
                    <label>Select Existing Item (Optional)</label>
                    <select value={selectedGlobalId} onChange={e => {
                        const id = e.target.value;
                        setSelectedGlobalId(id);
                        if (id) {
                            const found = globalItems.find(gi => String(gi.id) === String(id));
                            if (found) {
                                setForm(f => ({ ...f, itemName: found.name, sizeDescription: found.sizeDescription || '' }));
                            }
                        }
                    }}>
                        <option value="">-- Create New / Type Manually --</option>
                        {(globalItems || []).map(gi => (
                            <option key={gi.id} value={gi.id}>{gi.name} {gi.sizeDescription ? `(${gi.sizeDescription})` : ''}</option>
                        ))}
                    </select>
                </div>
            )}
            <div className="form-group">
                <label>Item Name *</label>
                <input
                    value={form.itemName}
                    onChange={e => setForm({ ...form, itemName: e.target.value })}
                    placeholder="e.g. windo_aluminium"
                    readOnly={!!selectedGlobalId && !isEdit}
                />
            </div>
            <div className="form-row">
                <div className="form-group">
                    <label>Size / Description</label>
                    <input
                        value={form.sizeDescription}
                        onChange={e => setForm({ ...form, sizeDescription: e.target.value })}
                        placeholder="e.g. 0.8mX2.5m"
                        readOnly={!!selectedGlobalId && !isEdit}
                    />
                </div>
                <div className="form-group">
                    <label>Note (Local only)</label>
                    <input value={form.description} onChange={e => setForm({ ...form, description: e.target.value })} placeholder="Internal note" />
                </div>
            </div>
            <div className="form-row">
                <div className="form-group">
                    <label>Client Cost (Rs.) *</label>
                    <input type="number" value={form.clientCost} onChange={e => setForm({ ...form, clientCost: e.target.value })} placeholder="Amount charged to client" min="0" step="0.01" />
                </div>
                <div className="form-group">
                    <label>Sub-Contractor Cost (Rs.) *</label>
                    <input type="number" value={form.subcontractorCost} onChange={e => setForm({ ...form, subcontractorCost: e.target.value })} placeholder="Amount paid to sub-con" min="0" step="0.01" />
                </div>
            </div>
            <div className="modal-footer">
                <button className="btn btn-secondary" onClick={onClose}>Cancel</button>
                <button className="btn btn-primary" onClick={save}>{isEdit ? 'Save' : 'Add Item'}</button>
            </div>
        </Modal>
    );
}
