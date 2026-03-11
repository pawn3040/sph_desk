const API_BASE = '/api';

let _token = null;

export function setToken(token) {
    _token = token;
    if (token) localStorage.setItem('sph_token', token);
    else localStorage.removeItem('sph_token');
}

export function getToken() {
    if (!_token) _token = localStorage.getItem('sph_token');
    return _token;
}

function headers() {
    const h = { 'Content-Type': 'application/json' };
    const t = getToken();
    if (t) h['Authorization'] = `Bearer ${t}`;
    return h;
}

async function call(method, path, body) {
    const opts = { method, headers: headers() };
    if (body) opts.body = JSON.stringify(body);
    const res = await fetch(`${API_BASE}${path}`, opts);
    const json = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(json.message || `Error ${res.status}`);
    return json;
}

// Auth
export const authApi = {
    register: (d) => call('POST', '/auth/register', d),
    login: (d) => call('POST', '/auth/login', d),
    me: () => call('GET', '/users/me'),
};

// Users
export const usersApi = {
    getAll: () => call('GET', '/users'),
    create: (d) => call('POST', '/users', d),
    update: (id, d) => call('PUT', `/users/${id}`, d),
    remove: (id) => call('DELETE', `/users/${id}`),
};

// Items
export const itemsApi = {
    getAll: () => call('GET', '/items/all'),
    createGlobal: (d) => call('POST', '/items', d),
    getCompany: () => call('GET', '/items/company'),
    addCompany: (d) => call('POST', '/items/company', d),
    updateCompany: (id, d) => call('PUT', `/items/company/${id}`, d),
    deleteCompany: (id) => call('DELETE', `/items/company/${id}`),
};

// Sub Contractors
export const scApi = {
    getAll: () => call('GET', '/sub-contractors'),
    create: (d) => call('POST', '/sub-contractors', d),
    update: (id, d) => call('PUT', `/sub-contractors/${id}`, d),
    remove: (id) => call('DELETE', `/sub-contractors/${id}`),
    addAdvance: (d) => call('POST', '/sub-contractors/advance', d),
    getAdvances: (id) => call('GET', `/sub-contractors/${id}/advances`),
};

// Jobs
export const jobsApi = {
    getAll: () => call('GET', '/jobs'),
    getOne: (id) => call('GET', `/jobs/${id}`),
    create: (d) => call('POST', '/jobs', d),
    update: (id, d) => call('PUT', `/jobs/${id}`, d),
    remove: (id) => call('DELETE', `/jobs/${id}`),
    addItem: (jobId, d) => call('POST', `/jobs/${jobId}/items`, d),
    assign: (d) => call('POST', '/jobs/assign', d),
    updateProgress: (aid, d) => call('POST', `/jobs/assignments/${aid}/progress`, d),
    completeAssignment: (aid) => call('POST', `/jobs/assignments/${aid}/complete`),
};

// Sub Bills
export const billsApi = {
    preview: (scId, endDate) => {
        let url = `/sub-bills/preview?subContractorId=${scId}`;
        if (endDate) url += `&endDate=${endDate}`;
        return call('GET', url);
    },
    finalize: (scId, endDate, partial) => {
        let url = `/sub-bills/finalize?subContractorId=${scId}`;
        if (endDate) url += `&endDate=${endDate}`;
        if (partial) url += `&partialPayment=${partial}`;
        return call('POST', url);
    },
    history: (scId) => call('GET', `/sub-bills/history/${scId}`),
    get: (id) => call('GET', `/sub-bills/${id}`),
};
