import { useApp } from './context';
import { setToken } from './api';

const PAGES = [
    { key: 'home', label: 'Dashboard', icon: 'dashboard', resource: null },
    { key: 'jobs', label: 'Jobs', icon: 'work', resource: 'JOBS' },
    { key: 'sub-contractors', label: 'Sub Contractors', icon: 'engineering', resource: 'SUB_CONTRACTORS' },
    { key: 'items', label: 'Items', icon: 'inventory_2', resource: 'ITEMS' },
    { key: 'sub-bills', label: 'Sub Bills', icon: 'receipt_long', resource: 'SUB_BILL' },
    { key: 'users', label: 'Users', icon: 'group', resource: 'USERS' },
];

export default function Navbar({ page, setPage }) {
    const { user, setUser, hasPermission } = useApp();
    const auth = JSON.parse(localStorage.getItem('sph_auth') || '{}');

    function logout() {
        setToken(null);
        localStorage.removeItem('sph_auth');
        setUser(null);
    }

    const visible = PAGES.filter(p => !p.resource || user?.admin || hasPermission(p.resource, 'show'));

    return (
        <nav className="sidebar">
            <div className="sidebar-brand">
                <div className="brand-icon">
                    <span className="material-icons-outlined" style={{ color: 'white', fontSize: 20 }}>construction</span>
                </div>
                <div>
                    <h2>SPH</h2>
                    <span className="sub">Sub Project Handler</span>
                </div>
            </div>

            {auth.companyName && (
                <div className="company-badge" title={auth.companyName}>
                    🏢 {auth.companyName}
                </div>
            )}

            <ul className="nav-menu">
                {visible.map(p => (
                    <li
                        key={p.key}
                        className={`nav-item${page === p.key ? ' active' : ''}`}
                        onClick={() => setPage(p.key)}
                    >
                        <span className="mi material-icons-outlined">{p.icon}</span>
                        {p.label}
                    </li>
                ))}
            </ul>

            <div className="sidebar-footer">
                <div className="user-row">
                    <div className="user-avatar">
                        {user?.name?.charAt(0).toUpperCase() || 'U'}
                    </div>
                    <div style={{ flex: 1, minWidth: 0 }}>
                        <div className="user-name">{user?.name}</div>
                        <div className="user-role">{user?.admin ? 'Admin' : user?.designation || 'User'}</div>
                    </div>
                    <button className="logout-btn" onClick={logout} title="Logout">
                        <span className="material-icons-outlined" style={{ fontSize: 20 }}>logout</span>
                    </button>
                </div>
            </div>
        </nav>
    );
}
