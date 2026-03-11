// Modal component
export function Modal({ title, onClose, children, size }) {
    return (
        <div className="modal-overlay" onClick={onClose}>
            <div className={`modal${size === 'lg' ? ' modal-lg' : ''}`} onClick={e => e.stopPropagation()}>
                <div className="modal-header">
                    <h3>{title}</h3>
                    <button className="btn-icon" onClick={onClose}>
                        <span className="material-icons-outlined" style={{ fontSize: 20 }}>close</span>
                    </button>
                </div>
                <div className="modal-body">{children}</div>
            </div>
        </div>
    );
}

// Format currency
export function fmt(v) {
    if (v == null) return 'Rs. 0.00';
    return 'Rs. ' + parseFloat(v).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

// Format date
export function fmtDate(d) {
    if (!d) return '-';
    return new Date(d).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' });
}

// Today iso string
export function today() {
    return new Date().toISOString().split('T')[0];
}

// Bill HTML renderer (for print)
export function BillView({ bill, extra }) {
    const siteGroups = bill.siteGroups || [];
    return (
        <div className="bill-card">
            <h2>SUB CONTRACTOR BILL</h2>
            <p className="bill-sub">{bill.finalized ? 'FINALIZED' : 'PREVIEW'}</p>
            <div className="bill-info-grid">
                <span><strong>Sub Contractor:</strong> {bill.subContractorName}</span>
                <span><strong>Bill Period:</strong> {fmtDate(bill.startDate)} – {fmtDate(bill.endDate)}</span>
                {bill.finalizedDate && <span><strong>Finalized:</strong> {fmtDate(bill.finalizedDate)}</span>}
            </div>

            <table className="bill-table">
                <thead>
                    <tr>
                        <th>Item</th>
                        <th style={{ textAlign: 'right' }}>Qty</th>
                        <th style={{ textAlign: 'right' }}>Amount/Item (Rs.)</th>
                        <th style={{ textAlign: 'right' }}>Amount (Rs.)</th>
                    </tr>
                </thead>
                <tbody>
                    {siteGroups.map(g => (
                        <>
                            <tr className="site-row" key={`site-${g.siteName}`}>
                                <td colSpan={4}><strong>{g.siteName}</strong></td>
                            </tr>
                            {(g.items || []).map((item, i) => (
                                <tr key={i}>
                                    <td>{item.itemName}</td>
                                    <td style={{ textAlign: 'right' }}>{item.quantity}</td>
                                    <td style={{ textAlign: 'right' }}>{fmt(item.amountPerItem)}</td>
                                    <td style={{ textAlign: 'right' }}>{fmt(item.totalAmount)}</td>
                                </tr>
                            ))}
                        </>
                    ))}
                    {siteGroups.length === 0 && (
                        <tr><td colSpan={4} style={{ textAlign: 'center', color: '#999' }}>No completed items in this period</td></tr>
                    )}
                    <tr className="total-row">
                        <td colSpan={3} style={{ textAlign: 'right' }}><strong>Total</strong></td>
                        <td style={{ textAlign: 'right' }}><strong>{fmt(bill.totalAmount)}</strong></td>
                    </tr>
                </tbody>
            </table>

            <div className="bill-summary">
                {(bill.advances || []).length > 0 && (
                    <>
                        <div className="bill-summary-row">
                            <span className="lbl"><strong>Advance Payments:</strong></span>
                            <span className="val"></span>
                        </div>
                        {bill.advances.map((a, i) => (
                            <div className="adv-item" key={i}>
                                <span>{fmtDate(a.paymentDate)}</span>
                                <span>{fmt(a.amount)}</span>
                            </div>
                        ))}
                        <div className="bill-summary-row">
                            <span className="lbl"><strong>Total Advance</strong></span>
                            <span className="val">{fmt(bill.totalAdvance)}</span>
                        </div>
                    </>
                )}

                {bill.pastBillBalance != null && bill.pastBillBalance !== 0 && (
                    <div className="bill-summary-row">
                        <span className="lbl">From Past Bill</span>
                        <span className="val">{fmt(Math.abs(bill.pastBillBalance))}</span>
                    </div>
                )}

                {bill.partialPayment > 0 && (
                    <div className="bill-summary-row">
                        <span className="lbl">Partial Payment</span>
                        <span className="val">{fmt(bill.partialPayment)}</span>
                    </div>
                )}

                <div className="bill-summary-row final">
                    <span className="lbl">Payable Amount</span>
                    <span className="val" style={{ color: '#059669' }}>{fmt(bill.payableAmount)}</span>
                </div>
            </div>
            {extra}
        </div>
    );
}

// Loading spinner
export function Spinner() {
    return <div className="spinner" />;
}

// Empty state
export function Empty({ icon = 'inbox', title = 'No data', desc = '' }) {
    return (
        <div className="empty-state">
            <span className="mi material-icons-outlined">{icon}</span>
            <h3>{title}</h3>
            {desc && <p>{desc}</p>}
        </div>
    );
}
