import { useState } from 'react';
import { authApi, setToken } from '../api';
import { useApp } from '../context';

export default function AuthPage() {
    const { setUser, toast } = useApp();
    const [tab, setTab] = useState('login');
    const [loading, setLoading] = useState(false);

    // Login state
    const [email, setEmail] = useState('');
    const [pass, setPass] = useState('');

    // Register state
    const [reg, setReg] = useState({
        companyName: '', companyAddress: '', companyPhone: '', companyEmail: '', companyRegistrationNo: '',
        userName: '', userEmail: '', password: '', designation: ''
    });

    async function handleLogin(e) {
        e.preventDefault();
        if (!email || !pass) return toast('Fill all fields', 'error');
        setLoading(true);
        try {
            const res = await authApi.login({ email, password: pass });
            setToken(res.data.token);
            localStorage.setItem('sph_auth', JSON.stringify(res.data));
            const me = await authApi.me();
            setUser(me.data);
            toast('Login successful', 'success');
        } catch (err) {
            toast(err.message, 'error');
        } finally { setLoading(false); }
    }

    async function handleRegister(e) {
        e.preventDefault();
        if (!reg.companyName || !reg.userName || !reg.userEmail || !reg.password)
            return toast('Fill required fields', 'error');
        setLoading(true);
        try {
            const res = await authApi.register(reg);
            setToken(res.data.token);
            localStorage.setItem('sph_auth', JSON.stringify(res.data));
            const me = await authApi.me();
            setUser(me.data);
            toast('Account created!', 'success');
        } catch (err) {
            toast(err.message, 'error');
        } finally { setLoading(false); }
    }

    return (
        <div className="auth-wrap">
            <div className="auth-card">
                <div className="auth-logo">
                    <div className="auth-logo-icon">
                        <span className="material-icons-outlined" style={{ color: 'white', fontSize: 28 }}>construction</span>
                    </div>
                    <h1>SPH</h1>
                    <p>Sub Project Handler</p>
                </div>

                <div className="auth-tabs">
                    <button className={`auth-tab${tab === 'login' ? ' active' : ''}`} onClick={() => setTab('login')}>Sign In</button>
                    <button className={`auth-tab${tab === 'register' ? ' active' : ''}`} onClick={() => setTab('register')}>Create Account</button>
                </div>

                {tab === 'login' ? (
                    <form onSubmit={handleLogin}>
                        <div className="form-group">
                            <label>Email *</label>
                            <input type="email" value={email} onChange={e => setEmail(e.target.value)} placeholder="your@email.com" required />
                        </div>
                        <div className="form-group">
                            <label>Password *</label>
                            <input type="password" value={pass} onChange={e => setPass(e.target.value)} placeholder="Password" required />
                        </div>
                        <button type="submit" className="btn btn-primary btn-full" disabled={loading}>
                            {loading ? 'Signing in...' : 'Sign In'}
                        </button>
                    </form>
                ) : (
                    <form onSubmit={handleRegister}>
                        <div className="form-section-title">Company Details</div>
                        <div className="form-row">
                            <div className="form-group">
                                <label>Company Name *</label>
                                <input value={reg.companyName} onChange={e => setReg({ ...reg, companyName: e.target.value })} placeholder="ABC Construction Pvt Ltd" required />
                            </div>
                            <div className="form-group">
                                <label>Registration No</label>
                                <input value={reg.companyRegistrationNo} onChange={e => setReg({ ...reg, companyRegistrationNo: e.target.value })} placeholder="REG-001" />
                            </div>
                        </div>
                        <div className="form-row">
                            <div className="form-group">
                                <label>Company Phone</label>
                                <input value={reg.companyPhone} onChange={e => setReg({ ...reg, companyPhone: e.target.value })} placeholder="+94 11 000 0000" />
                            </div>
                            <div className="form-group">
                                <label>Company Email</label>
                                <input type="email" value={reg.companyEmail} onChange={e => setReg({ ...reg, companyEmail: e.target.value })} placeholder="info@company.com" />
                            </div>
                        </div>
                        <div className="form-group">
                            <label>Address</label>
                            <input value={reg.companyAddress} onChange={e => setReg({ ...reg, companyAddress: e.target.value })} placeholder="123, Main St, Colombo" />
                        </div>
                        <div className="form-section-title" style={{ marginTop: 16 }}>Admin Details</div>
                        <div className="form-row">
                            <div className="form-group">
                                <label>Full Name *</label>
                                <input value={reg.userName} onChange={e => setReg({ ...reg, userName: e.target.value })} placeholder="Pawan" required />
                            </div>
                            <div className="form-group">
                                <label>Designation</label>
                                <input value={reg.designation} onChange={e => setReg({ ...reg, designation: e.target.value })} placeholder="Senior Project Engineer" />
                            </div>
                        </div>
                        <div className="form-row">
                            <div className="form-group">
                                <label>Email *</label>
                                <input type="email" value={reg.userEmail} onChange={e => setReg({ ...reg, userEmail: e.target.value })} placeholder="admin@email.com" required />
                            </div>
                            <div className="form-group">
                                <label>Password *</label>
                                <input type="password" value={reg.password} onChange={e => setReg({ ...reg, password: e.target.value })} placeholder="Create password" required />
                            </div>
                        </div>
                        <button type="submit" className="btn btn-primary btn-full" disabled={loading}>
                            {loading ? 'Creating...' : 'Create Account'}
                        </button>
                    </form>
                )}
            </div>
        </div>
    );
}
