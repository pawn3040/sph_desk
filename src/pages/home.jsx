import { useState, useEffect } from 'react';
import { useApp } from '../context';
import { scApi, billsApi } from '../api';
import { BillView, Spinner, Empty, fmtDate, today } from '../components';

export default function Home({ setPage, setLockedSc }) {
    const { user, hasPermission, toast } = useApp();
    const [scs, setScs] = useState([]);
    const [search, setSearch] = useState('');
    const [loading, setLoading] = useState(false);
    const [selectedSc, setSelectedSc] = useState(null);
    const [bill, setBill] = useState(null);
    const [billLoading, setBillLoading] = useState(false);
    const [time, setTime] = useState(new Date());

    useEffect(() => {
        loadScs();
        const t = setInterval(() => setTime(new Date()), 1000);
        return () => clearInterval(t);
    }, []);

    async function loadScs() {
        if (!hasPermission('SUB_CONTRACTORS', 'show')) return;
        setLoading(true);
        try {
            const res = await scApi.getAll();
            setScs(res.data || []);
        } catch (e) { toast(e.message, 'error'); }
        finally { setLoading(false); }
    }

    async function selectSc(sc) {
        setSelectedSc(sc);
        setBill(null);
        setBillLoading(true);
        try {
            const res = await billsApi.preview(sc.id, today());
            setBill(res.data);
        } catch (e) {
            toast(e.message, 'error');
            setBill(null);
        } finally { setBillLoading(false); }
    }

    function goFinalize(scId) {
        setLockedSc(scId);
        setPage('sub-bills');
    }

    const filtered = scs.filter(sc =>
        sc.name?.toLowerCase().includes(search.toLowerCase()) ||
        sc.subContractorId?.toLowerCase().includes(search.toLowerCase())
    );

    const now = time;
    const timeStr = now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    const dateStr = now.toLocaleDateString('en-GB', { day: '2-digit', month: 'long', year: 'numeric' });

    return (
        <div>
            {/* Welcome Banner */}
            <div className="welcome-banner">
                <div className="welcome-text">
                    <h2>Welcome, {user?.name}! 👋</h2>
                    <p>{user?.admin ? 'Company Admin' : user?.designation || 'User'} · {JSON.parse(localStorage.getItem('sph_auth') || '{}').companyName || ''}</p>
                </div>
                <div className="welcome-clock">
                    <div className="time">{timeStr}</div>
                    <div className="date">{dateStr}</div>
                </div>
            </div>

            {/* Quick Stats  */}
            <StatsRow />

            {/* Sub-bill search */}
            {hasPermission('SUB_CONTRACTORS', 'show') && (
                <div className="search-section">
                    <h3>Sub-Bill Quick View</h3>
                    <p>Search a sub-contractor to instantly view their bill for <strong>today ({fmtDate(new Date())})</strong></p>
                    <div className="search-input-wrap">
                        <span className="mi material-icons-outlined">search</span>
                        <input
                            value={search}
                            onChange={e => setSearch(e.target.value)}
                            placeholder="Search by name or ID..."
                        />
                    </div>

                    {loading ? <Spinner /> : (
                        <div className="sc-grid">
                            {filtered.length === 0 ? (
                                <div className="text-muted text-sm mt-2">No sub-contractors found.</div>
                            ) : filtered.map(sc => (
                                <div
                                    key={sc.id}
                                    className={`sc-bill-card${selectedSc?.id === sc.id ? ' active' : ''}`}
                                    onClick={() => selectSc(sc)}
                                    style={selectedSc?.id === sc.id ? { borderColor: 'var(--primary)' } : {}}
                                >
                                    <div className="sc-card-head">
                                        <div className="sc-avatar">{sc.name.substring(0, 2).toUpperCase()}</div>
                                        <div>
                                            <div className="sc-card-name">{sc.name}</div>
                                            <div className="sc-card-id">ID: {sc.subContractorId || '-'}</div>
                                        </div>
                                    </div>
                                    <div className="sc-card-hint">
                                        <span className="material-icons-outlined" style={{ fontSize: 16 }}>receipt_long</span>
                                        Click to view today's bill
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}
                </div>
            )}

            {/* Bill Preview */}
            {selectedSc && (
                <div className="bill-preview-wrap">
                    <div className="bill-preview-head">
                        <div>
                            <h3 style={{ fontWeight: 700 }}>Bill Preview: {selectedSc.name}</h3>
                            <p className="text-muted text-sm">As of {fmtDate(new Date())}</p>
                        </div>
                        <div className="flex gap-2 items-center">
                            <span className="live-badge">Live</span>
                            <button className="btn-icon" onClick={() => { setSelectedSc(null); setBill(null); }}>
                                <span className="material-icons-outlined" style={{ fontSize: 20 }}>close</span>
                            </button>
                        </div>
                    </div>

                    {billLoading ? <Spinner /> : bill ? (
                        <>
                            <BillView bill={bill} />
                            <div className="flex gap-2 mt-3 no-print" style={{ justifyContent: 'flex-end' }}>
                                <button className="btn btn-secondary btn-sm" onClick={() => window.print()}>
                                    <span className="material-icons-outlined" style={{ fontSize: 16 }}>print</span> Print
                                </button>
                                {hasPermission('SUB_BILL', 'add') && (
                                    <button className="btn btn-primary btn-sm" onClick={() => goFinalize(selectedSc.id)}>
                                        <span className="material-icons-outlined" style={{ fontSize: 16 }}>check_circle</span> Finalize Bill
                                    </button>
                                )}
                            </div>
                        </>
                    ) : (
                        <Empty title="No bill data" desc="No completed work in current period." />
                    )}
                </div>
            )}
        </div>
    );
}

function StatsRow() {
    const { hasPermission } = useApp();
    const [stats, setStats] = useState({ jobs: '-', scs: '-', items: '-', users: '-' });

    useEffect(() => {
        async function load() {
            const { jobsApi, scApi, itemsApi, usersApi } = await import('../api');
            const s = { jobs: 0, scs: 0, items: 0, users: 0 };
            try { if (hasPermission('JOBS', 'show')) { const r = await jobsApi.getAll(); s.jobs = (r.data || []).length; } } catch { }
            try { if (hasPermission('SUB_CONTRACTORS', 'show')) { const r = await scApi.getAll(); s.scs = (r.data || []).length; } } catch { }
            try { if (hasPermission('ITEMS', 'show')) { const r = await itemsApi.getCompany(); s.items = (r.data || []).length; } } catch { }
            try { if (hasPermission('USERS', 'show')) { const r = await usersApi.getAll(); s.users = (r.data || []).length; } } catch { }
            setStats(s);
        }
        load();
    }, []);

    return (
        <div className="stat-grid">
            {[
                { label: 'Active Jobs', value: stats.jobs, icon: 'work', cls: 'indigo' },
                { label: 'Sub Contractors', value: stats.scs, icon: 'engineering', cls: 'teal' },
                { label: 'Items', value: stats.items, icon: 'inventory_2', cls: 'emerald' },
                { label: 'Users', value: stats.users, icon: 'group', cls: 'amber' },
            ].map(s => (
                <div className="stat-card" key={s.label}>
                    <div className={`stat-icon ${s.cls}`}>
                        <span className="material-icons-outlined">{s.icon}</span>
                    </div>
                    <div>
                        <div className="stat-label">{s.label}</div>
                        <div className="stat-value">{s.value}</div>
                    </div>
                </div>
            ))}
        </div>
    );
}
