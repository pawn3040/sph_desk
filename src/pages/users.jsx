import { useState, useEffect } from 'react';
import { useApp } from '../context';
import { usersApi } from '../api';
import { Modal, Spinner, Empty } from '../components';

const RESOURCES = ['USERS', 'JOBS', 'SUB_CONTRACTORS', 'ITEMS', 'SUB_BILL'];

export default function UsersPage() {
    const { hasPermission, toast } = useApp();
    const [users, setUsers] = useState([]);
    const [loading, setLoading] = useState(true);
    const [modal, setModal] = useState(null); // null | 'create' | user_obj

    useEffect(() => { load(); }, []);

    async function load() {
        setLoading(true);
        try { const r = await usersApi.getAll(); setUsers(r.data || []); }
        catch (e) { toast(e.message, 'error'); }
        finally { setLoading(false); }
    }

    async function deleteUser(id) {
        if (!confirm('Delete this user?')) return;
        try { await usersApi.remove(id); toast('User deleted', 'success'); load(); }
        catch (e) { toast(e.message, 'error'); }
    }

    return (
        <div>
            <div className="section-head">
                <h2>Team Members</h2>
                {hasPermission('USERS', 'add') && (
                    <button className="btn btn-primary btn-sm" onClick={() => setModal('create')}>
                        <span className="material-icons-outlined" style={{ fontSize: 17 }}>person_add</span> Add User
                    </button>
                )}
            </div>

            {loading ? <Spinner /> : users.length === 0 ? <Empty title="No users" icon="group" /> : (
                <div className="table-wrap">
                    <table>
                        <thead><tr>
                            <th>Name</th><th>Email</th><th>Employee ID</th><th>Designation</th>
                            <th>Role</th><th>Created By</th><th>Actions</th>
                        </tr></thead>
                        <tbody>
                            {users.map(u => (
                                <tr key={u.id}>
                                    <td><strong>{u.name}</strong></td>
                                    <td>{u.email}</td>
                                    <td>{u.employeeId || '-'}</td>
                                    <td>{u.designation || '-'}</td>
                                    <td>{u.admin ? <span className="badge badge-blue">Admin</span> : <span className="badge badge-gray">User</span>}</td>
                                    <td>{u.createdByName || '-'}</td>
                                    <td>
                                        <div className="td-actions">
                                            {hasPermission('USERS', 'edit') && !u.admin && (
                                                <button className="btn-icon" title="Edit" onClick={() => setModal(u)}>
                                                    <span className="material-icons-outlined" style={{ fontSize: 17 }}>edit</span>
                                                </button>
                                            )}
                                            {hasPermission('USERS', 'delete') && !u.admin && (
                                                <button className="btn-icon danger" title="Delete" onClick={() => deleteUser(u.id)}>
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

            {modal && (
                <UserModal
                    user={modal === 'create' ? null : modal}
                    onClose={() => setModal(null)}
                    onSave={() => { setModal(null); load(); }}
                />
            )}
        </div>
    );
}

function UserModal({ user, onClose, onSave }) {
    const { toast, user: currentUser } = useApp();
    const isEdit = !!user;

    const [form, setForm] = useState({
        name: user?.name || '',
        email: user?.email || '',
        password: '',
        designation: user?.designation || '',
        employeeId: user?.employeeId || '',
    });

    // Build perm map from user's existing perms
    const existingPerms = {};
    (user?.permissions || []).forEach(p => { existingPerms[p.resource] = p; });

    const [perms, setPerms] = useState(
        RESOURCES.reduce((acc, r) => {
            acc[r] = {
                canShow: existingPerms[r]?.canShow || false,
                canAdd: existingPerms[r]?.canAdd || false,
                canEdit: existingPerms[r]?.canEdit || false,
                canDelete: existingPerms[r]?.canDelete || false,
            };
            return acc;
        }, {})
    );

    // Creator's own perms (can only grant what you have)
    function creatorHas(r, a) {
        if (currentUser?.admin) return true;
        const p = (currentUser?.permissions || []).find(x => x.resource === r);
        if (!p) return false;
        if (a === 'show') return p.canShow;
        if (a === 'add') return p.canAdd;
        if (a === 'edit') return p.canEdit;
        if (a === 'delete') return p.canDelete;
        return false;
    }

    function togglePerm(r, a, val) {
        setPerms(prev => {
            const updated = { ...prev, [r]: { ...prev[r], [a]: val } };
            // If unchecking show, clear all
            if (a === 'canShow' && !val) {
                updated[r] = { canShow: false, canAdd: false, canEdit: false, canDelete: false };
            }
            // If checking non-show action, ensure show is checked
            if (a !== 'canShow' && val) {
                updated[r].canShow = true;
            }
            return updated;
        });
    }

    async function save() {
        if (!form.name || !form.email) return toast('Name and email required', 'error');
        if (!isEdit && !form.password) return toast('Password required', 'error');

        const permissions = RESOURCES.map(r => ({ resource: r, ...perms[r] }));
        const body = { ...form, permissions };
        if (!body.password) delete body.password;

        try {
            if (isEdit) {
                await usersApi.update(user.id, body);
                toast('User updated', 'success');
            } else {
                await usersApi.create(body);
                toast('User created', 'success');
            }
            onSave();
        } catch (e) { toast(e.message, 'error'); }
    }

    return (
        <Modal title={isEdit ? 'Edit User' : 'Create User'} onClose={onClose} size="lg">
            <div className="form-row">
                <div className="form-group">
                    <label>Full Name *</label>
                    <input value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} placeholder="Full name" />
                </div>
                <div className="form-group">
                    <label>Email *</label>
                    <input type="email" value={form.email} onChange={e => setForm({ ...form, email: e.target.value })} placeholder="Email" />
                </div>
            </div>
            <div className="form-row">
                <div className="form-group">
                    <label>Password {isEdit ? '(leave blank to keep)' : '*'}</label>
                    <input type="password" value={form.password} onChange={e => setForm({ ...form, password: e.target.value })} placeholder="Password" />
                </div>
                <div className="form-group">
                    <label>Designation</label>
                    <input value={form.designation} onChange={e => setForm({ ...form, designation: e.target.value })} placeholder="e.g. Site Engineer" />
                </div>
            </div>
            <div className="form-group">
                <label>Employee ID (optional)</label>
                <input value={form.employeeId} onChange={e => setForm({ ...form, employeeId: e.target.value })} placeholder="EMP-001" />
            </div>

            <div className="form-section-title" style={{ marginTop: 16 }}>Permissions</div>
            <div className="perm-header">
                <span>Resource</span><span>Show</span><span>Add</span><span>Edit</span><span>Delete</span>
            </div>
            <div className="perm-grid mt-2">
                {RESOURCES.map(r => (
                    <div className="perm-row" key={r}>
                        <span className="perm-label">{r.replace('_', ' ')}</span>
                        {['canShow', 'canAdd', 'canEdit', 'canDelete'].map(a => {
                            const actionKey = a.replace('can', '').toLowerCase();
                            const canGrant = creatorHas(r, actionKey);
                            const locked = a !== 'canShow' && !perms[r].canShow;
                            return (
                                <label className="perm-check" key={a}>
                                    <input type="checkbox"
                                        checked={perms[r][a]}
                                        disabled={!canGrant || locked}
                                        onChange={e => togglePerm(r, a, e.target.checked)}
                                    />
                                    <span style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
                                        {a.replace('can', '')}
                                    </span>
                                </label>
                            );
                        })}
                    </div>
                ))}
            </div>

            <div className="modal-footer">
                <button className="btn btn-secondary" onClick={onClose}>Cancel</button>
                <button className="btn btn-primary" onClick={save}>{isEdit ? 'Save Changes' : 'Create User'}</button>
            </div>
        </Modal>
    );
}
