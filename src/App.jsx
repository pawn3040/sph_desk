import { useState, useEffect } from 'react';
import './App.css';
import { AppProvider, useApp } from './context';
import { authApi, getToken, setToken } from './api';

import Navbar from './navbar';
import AuthPage from './pages/Auth';
import Home from './pages/home';
import ProjectsPage from './pages/projects';
import SubContractorsPage from './pages/subcontractors';
import ItemsPage from './pages/item';
import SubBillsPage from './pages/subBills';
import UsersPage from './pages/users';

const PAGE_TITLES = {
  home: 'Dashboard',
  jobs: 'Jobs',
  'sub-contractors': 'Sub Contractors',
  items: 'Items',
  'sub-bills': 'Sub Bills',
  users: 'Users',
};

function AppInner() {
  const { user, setUser } = useApp();
  const [page, setPage] = useState('home');
  const [lockedSc, setLockedSc] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function init() {
      const token = getToken();
      if (token) {
        try {
          const res = await authApi.me();
          setUser(res.data);
        } catch {
          setToken(null);
        }
      }
      setLoading(false);
    }
    init();
  }, []);

  if (loading) {
    return (
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '100vh', background: 'var(--bg)' }}>
        <div style={{ textAlign: 'center' }}>
          <div className="spinner" style={{ margin: '0 auto 12px' }} />
          <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem' }}>Loading SPH...</p>
        </div>
      </div>
    );
  }

  if (!user) return <AuthPage />;

  function renderPage() {
    switch (page) {
      case 'home': return <Home setPage={setPage} setLockedSc={setLockedSc} />;
      case 'jobs': return <ProjectsPage />;
      case 'sub-contractors': return <SubContractorsPage />;
      case 'items': return <ItemsPage />;
      case 'sub-bills': return (
        <SubBillsPage
          lockedSc={lockedSc}
          clearLockedSc={() => setLockedSc(null)}
        />
      );
      case 'users': return <UsersPage />;
      default: return <Home setPage={setPage} setLockedSc={setLockedSc} />;
    }
  }

  return (
    <div className="app-layout">
      <Navbar page={page} setPage={setPage} />
      <div className="main-content">
        <header className="topbar">
          <h1>{PAGE_TITLES[page] || 'SPH'}</h1>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <span style={{
              padding: '4px 12px', borderRadius: 20,
              background: 'var(--primary-bg)', color: 'var(--primary-light)',
              fontSize: '0.78rem', fontWeight: 600
            }}>
              {user.admin ? '⭐ Admin' : user.designation || 'User'}
            </span>
          </div>
        </header>
        <div className="content">
          {renderPage()}
        </div>
      </div>
    </div>
  );
}

export default function App() {
  return (
    <AppProvider>
      <AppInner />
    </AppProvider>
  );
}
