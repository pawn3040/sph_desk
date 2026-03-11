import { createContext, useContext, useState, useCallback } from 'react';

const AppCtx = createContext(null);

export function useApp() {
    return useContext(AppCtx);
}

export function AppProvider({ children }) {
    const [user, setUser] = useState(null);
    const [toasts, setToasts] = useState([]);

    const toast = useCallback((msg, type = 'info') => {
        const id = Date.now();
        setToasts(t => [...t, { id, msg, type }]);
        setTimeout(() => setToasts(t => t.filter(x => x.id !== id)), 3500);
    }, []);

    function hasPermission(resource, action) {
        if (!user) return false;
        if (user.admin) return true;
        const perm = (user.permissions || []).find(p => p.resource === resource);
        if (!perm || !perm.canShow) return false;
        if (action === 'show') return true;
        if (action === 'add') return perm.canAdd;
        if (action === 'edit') return perm.canEdit;
        if (action === 'delete') return perm.canDelete;
        return false;
    }

    return (
        <AppCtx.Provider value={{ user, setUser, toast, hasPermission }}>
            {children}
            <div className="toast-area">
                {toasts.map(t => (
                    <div key={t.id} className={`toast ${t.type}`}>
                        <span className="mi material-icons-outlined" style={{ fontSize: 18 }}>
                            {t.type === 'success' ? 'check_circle' : t.type === 'error' ? 'error' : t.type === 'warning' ? 'warning' : 'info'}
                        </span>
                        <span>{t.msg}</span>
                    </div>
                ))}
            </div>
        </AppCtx.Provider>
    );
}
