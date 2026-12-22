import { useState, useEffect, useLayoutEffect, useRef } from 'react';
import gsap from 'gsap';
import { ArrowLeft, RefreshCw, Trash2, Copy, Check, Download, Lock, Search, BarChart3, History, LogOut } from 'lucide-react';
import { verifyAdminCredentials, fetchSearchHistory, deleteSearchHistory, fetchAnalytics, resetAnalytics } from '../utils/apiHelpers';

export default function AdminPage({ onBack }) {
    const [adminToken, setAdminToken] = useState(() => sessionStorage.getItem('admin_token') || '');
    const [username, setUsername] = useState('');
    const [password, setPassword] = useState('');
    const [authenticated, setAuthenticated] = useState(false);
    const [authError, setAuthError] = useState('');
    const [authLoading, setAuthLoading] = useState(false);

    const [activeTab, setActiveTab] = useState('history');
    const [items, setItems] = useState([]);
    const [analytics, setAnalytics] = useState(null);
    const [loading, setLoading] = useState(false);
    const [filter, setFilter] = useState('');
    const [copiedId, setCopiedId] = useState(null);

    const containerRef = useRef(null);

    useLayoutEffect(() => {
        if (!containerRef.current) return;
        const ctx = gsap.context(() => {
            gsap.fromTo(
                containerRef.current,
                { opacity: 0, y: 14 },
                { opacity: 1, y: 0, duration: 0.4, ease: 'power2.out' }
            );
        }, containerRef);
        return () => ctx.revert();
    }, [authenticated]);

    const loadDashboard = async (tokenToUse) => {
        setLoading(true);
        try {
            const [historyList, analyticsData] = await Promise.all([
                fetchSearchHistory(tokenToUse),
                fetchAnalytics(tokenToUse)
            ]);
            setItems(historyList);
            setAnalytics(analyticsData);
            setAuthenticated(true);
        } catch {
            sessionStorage.removeItem('admin_token');
            setAuthenticated(false);
            setAdminToken('');
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        if (adminToken) {
            loadDashboard(adminToken);
        }
    }, []);

    const handleLogin = async (e) => {
        e.preventDefault();
        if (!username.trim() || !password) return;
        setAuthLoading(true);
        setAuthError('');
        try {
            const res = await verifyAdminCredentials(username.trim(), password);
            if (!res?.token) throw new Error('Invalid response');
            sessionStorage.setItem('admin_token', res.token);
            setAdminToken(res.token);
            await loadDashboard(res.token);
        } catch {
            setAuthError('Username atau password salah.');
        } finally {
            setAuthLoading(false);
        }
    };

    const handleLogout = () => {
        sessionStorage.removeItem('admin_token');
        setAdminToken('');
        setAuthenticated(false);
        setPassword('');
    };

    const handleDelete = async (id) => {
        try {
            const updated = await deleteSearchHistory(adminToken, id);
            setItems(updated);
        } catch (err) {
            console.error(err);
        }
    };

    const handleClearAll = async () => {
        if (!window.confirm('Hapus semua history pencarian?')) return;
        try {
            const updated = await deleteSearchHistory(adminToken);
            setItems(updated);
        } catch (err) {
            console.error(err);
        }
    };

    const handleResetAnalytics = async () => {
        if (!window.confirm('Reset seluruh data analytic pengunjung?')) return;
        try {
            const updated = await resetAnalytics(adminToken);
            setAnalytics(updated);
        } catch (err) {
            console.error(err);
        }
    };

    const handleCopy = async (text, id) => {
        try {
            await navigator.clipboard.writeText(text);
            setCopiedId(id);
            setTimeout(() => setCopiedId(null), 1500);
        } catch (err) {
            console.error(err);
        }
    };

    const handleExportCsv = () => {
        const header = 'Waktu,NIM,Email,Nomor HP\n';
        const rows = filteredItems
            .map((item) =>
                [item.createdAt, item.nim, item.email, item.phoneNumber]
                    .map((v) => `"${String(v || '').replace(/"/g, '""')}"`)
                    .join(',')
            )
            .join('\n');

        const blob = new Blob([header + rows], { type: 'text/csv;charset=utf-8;' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `history-cracker-${new Date().toISOString().slice(0, 10)}.csv`;
        a.click();
        URL.revokeObjectURL(url);
    };

    const filteredItems = items.filter((item) => {
        const q = filter.trim().toLowerCase();
        if (!q) return true;
        return (
            String(item.nim || '').toLowerCase().includes(q) ||
            String(item.email || '').toLowerCase().includes(q) ||
            String(item.phoneNumber || '').toLowerCase().includes(q)
        );
    });

    const last7Days = analytics?.last7Days || [];
    const maxViews = Math.max(1, ...last7Days.map((d) => d.views));

    const formatDate = (iso) => {
        if (!iso) return '-';
        try {
            return new Date(iso).toLocaleString('id-ID', {
                dateStyle: 'short',
                timeStyle: 'short'
            });
        } catch {
            return iso;
        }
    };

    return (
        <div className="admin-container" ref={containerRef}>
            <div className="glass-panel">
                <div className="hud-corner hud-corner-tl" />
                <div className="hud-corner hud-corner-tr" />
                <div className="hud-corner hud-corner-bl" />
                <div className="hud-corner hud-corner-br" />

                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.75rem' }}>
                    <button type="button" onClick={onBack} className="btn-ghost">
                        <ArrowLeft size={15} /> Kembali ke App
                    </button>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
                        <span className="input-label" style={{ margin: 0 }}>ADMIN // DASHBOARD</span>
                        {authenticated && (
                            <button type="button" onClick={handleLogout} className="btn-ghost" style={{ fontSize: '0.75rem' }}>
                                <LogOut size={14} /> Keluar
                            </button>
                        )}
                    </div>
                </div>

                {!authenticated ? (
                    <form onSubmit={handleLogin} style={{ maxWidth: '380px', margin: '1rem auto' }}>
                        <div style={{ textAlign: 'center', marginBottom: '1.5rem' }}>
                            <div style={{
                                width: '44px',
                                height: '44px',
                                borderRadius: '12px',
                                border: '1px solid var(--border-color)',
                                display: 'inline-flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                marginBottom: '0.85rem'
                            }}>
                                <Lock size={18} />
                            </div>
                            <h2 style={{ fontSize: '1.35rem' }}>Admin Login</h2>
                            <p style={{ color: 'var(--text-secondary)', fontSize: '0.82rem', marginTop: '4px' }}>
                                Masuk untuk melihat analytic &amp; history pencarian.
                            </p>
                        </div>

                        <div style={{ marginBottom: '0.85rem' }}>
                            <label className="input-label" style={{ marginBottom: '6px' }}>USERNAME</label>
                            <input
                                type="text"
                                className="input-field"
                                placeholder="Username"
                                value={username}
                                onChange={(e) => setUsername(e.target.value)}
                                autoComplete="username"
                                style={{ fontFamily: 'var(--font-mono)' }}
                                autoFocus
                            />
                        </div>

                        <div style={{ marginBottom: '1.25rem' }}>
                            <label className="input-label" style={{ marginBottom: '6px' }}>PASSWORD</label>
                            <input
                                type="password"
                                className="input-field"
                                placeholder="Password"
                                value={password}
                                onChange={(e) => setPassword(e.target.value)}
                                autoComplete="current-password"
                                style={{ fontFamily: 'var(--font-mono)' }}
                            />
                        </div>

                        <button type="submit" className="btn" style={{ width: '100%' }} disabled={authLoading || !username.trim() || !password}>
                            {authLoading ? 'Memeriksa...' : 'Masuk'}
                        </button>

                        {authError && (
                            <div className="alert alert-error" style={{ textAlign: 'center' }}>
                                {authError}
                            </div>
                        )}
                    </form>
                ) : (
                    <div>
                        <div style={{
                            display: 'grid',
                            gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))',
                            gap: '10px',
                            marginBottom: '1.5rem'
                        }}>
                            <div className="stat-box">
                                <span className="input-label">TOTAL KUNJUNGAN</span>
                                <div className="stat-value">{analytics?.totalViews ?? 0}</div>
                            </div>
                            <div className="stat-box">
                                <span className="input-label">PENGUNJUNG UNIK</span>
                                <div className="stat-value">{analytics?.uniqueVisitorsCount ?? 0}</div>
                            </div>
                            <div className="stat-box">
                                <span className="input-label">HARI INI</span>
                                <div className="stat-value">{analytics?.todayViews ?? 0}</div>
                            </div>
                            <div className="stat-box">
                                <span className="input-label">CRACK SELESAI</span>
                                <div className="stat-value">{items.length}</div>
                            </div>
                        </div>

                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '8px', marginBottom: '1.25rem' }}>
                            <div style={{ display: 'flex', gap: '8px' }}>
                                <button
                                    type="button"
                                    onClick={() => setActiveTab('history')}
                                    className={`btn ${activeTab === 'history' ? '' : 'btn-secondary'}`}
                                    style={{ padding: '0.65rem 1.1rem', fontSize: '0.82rem', borderRadius: '12px' }}
                                >
                                    <History size={15} /> History ({items.length})
                                </button>
                                <button
                                    type="button"
                                    onClick={() => setActiveTab('analytics')}
                                    className={`btn ${activeTab === 'analytics' ? '' : 'btn-secondary'}`}
                                    style={{ padding: '0.65rem 1.1rem', fontSize: '0.82rem', borderRadius: '12px' }}
                                >
                                    <BarChart3 size={15} /> Analytic Pengunjung
                                </button>
                            </div>

                            <button type="button" className="btn btn-secondary" onClick={() => loadDashboard(adminToken)} style={{ padding: '0.65rem 1rem', fontSize: '0.8rem', borderRadius: '12px' }}>
                                <RefreshCw size={14} className={loading ? 'animate-spin' : ''} /> Muat Ulang
                            </button>
                        </div>

                        {activeTab === 'history' ? (
                            <div>
                                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px', marginBottom: '1.1rem' }}>
                                    <div style={{ position: 'relative', flex: '1 1 220px' }}>
                                        <Search size={15} style={{ position: 'absolute', left: '14px', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-secondary)' }} />
                                        <input
                                            type="text"
                                            className="input-field"
                                            placeholder="Filter NIM, email, atau nomor HP..."
                                            value={filter}
                                            onChange={(e) => setFilter(e.target.value)}
                                            style={{ paddingLeft: '2.5rem', paddingTop: '0.68rem', paddingBottom: '0.68rem', fontSize: '0.85rem' }}
                                        />
                                    </div>
                                    <button type="button" className="btn btn-secondary" onClick={handleExportCsv} disabled={filteredItems.length === 0} style={{ padding: '0.68rem 1rem', fontSize: '0.8rem' }}>
                                        <Download size={14} /> CSV
                                    </button>
                                    <button type="button" className="btn btn-secondary" onClick={handleClearAll} disabled={items.length === 0} style={{ padding: '0.68rem 1rem', fontSize: '0.8rem' }}>
                                        <Trash2 size={14} /> Hapus Semua
                                    </button>
                                </div>

                                {filteredItems.length === 0 ? (
                                    <div className="empty-box">
                                        Belum ada history pencarian yang selesai.
                                    </div>
                                ) : (
                                    <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', maxHeight: '420px', overflowY: 'auto' }}>
                                        {filteredItems.map((item) => (
                                            <div key={item.id} className="history-row">
                                                <div style={{ flex: 1, minWidth: 0 }}>
                                                    <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
                                                        <span style={{ fontFamily: 'var(--font-mono)', fontWeight: 700, fontSize: '1rem', color: '#ffffff' }}>
                                                            {item.phoneNumber}
                                                        </span>
                                                        <span className="mono-pill">{item.nim}</span>
                                                    </div>
                                                    <div className="history-meta">
                                                        {item.email} · {formatDate(item.createdAt)}
                                                    </div>
                                                </div>

                                                <div style={{ display: 'flex', gap: '6px' }}>
                                                    <button
                                                        type="button"
                                                        className="btn-secondary"
                                                        onClick={() => handleCopy(item.phoneNumber, item.id)}
                                                        title="Salin Nomor HP"
                                                        style={{ padding: '0.5rem', borderRadius: '10px', cursor: 'pointer', display: 'flex', alignItems: 'center' }}
                                                    >
                                                        {copiedId === item.id ? <Check size={14} /> : <Copy size={14} />}
                                                    </button>
                                                    <button
                                                        type="button"
                                                        className="btn-secondary"
                                                        onClick={() => handleDelete(item.id)}
                                                        title="Hapus"
                                                        style={{ padding: '0.5rem', borderRadius: '10px', cursor: 'pointer', display: 'flex', alignItems: 'center' }}
                                                    >
                                                        <Trash2 size={14} />
                                                    </button>
                                                </div>
                                            </div>
                                        ))}
                                    </div>
                                )}
                            </div>
                        ) : (
                            <div>
                                <div className="stat-box" style={{ marginBottom: '1.25rem' }}>
                                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
                                        <span className="input-label">TRAFIK 7 HARI TERAKHIR</span>
                                        <button type="button" className="btn-ghost" onClick={handleResetAnalytics} style={{ fontSize: '0.72rem' }}>
                                            <Trash2 size={12} /> Reset Analytic
                                        </button>
                                    </div>
                                    <div className="chart-grid">
                                        {last7Days.map((day) => {
                                            const pct = Math.round((day.views / maxViews) * 100);
                                            return (
                                                <div key={day.date} className="chart-col">
                                                    <div className="chart-count">{day.views}</div>
                                                    <div className="chart-bar-wrap">
                                                        <div
                                                            className="chart-bar"
                                                            style={{ height: `${Math.max(4, pct)}%` }}
                                                            title={`${day.date}: ${day.views} views (${day.unique} unik)`}
                                                        />
                                                    </div>
                                                    <div className="chart-date">{day.date.slice(5)}</div>
                                                </div>
                                            );
                                        })}
                                    </div>
                                </div>

                                <div className="input-label" style={{ marginBottom: '0.75rem' }}>
                                    PENGUNJUNG TERBARU ({analytics?.recentVisits?.length ?? 0})
                                </div>
                                {!analytics?.recentVisits?.length ? (
                                    <div className="empty-box">
                                        Belum ada data kunjungan tercatat.
                                    </div>
                                ) : (
                                    <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', maxHeight: '320px', overflowY: 'auto' }}>
                                        {analytics.recentVisits.map((v) => (
                                            <div key={v.id} className="history-row">
                                                <div style={{ flex: 1, minWidth: 0 }}>
                                                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                                                        <span style={{ fontFamily: 'var(--font-mono)', fontWeight: 600, fontSize: '0.88rem', color: '#ffffff' }}>
                                                            {v.device}
                                                        </span>
                                                        <span className="mono-pill">{v.ip}</span>
                                                    </div>
                                                    <div className="history-meta">
                                                        {v.path} · {formatDate(v.createdAt)}
                                                    </div>
                                                </div>
                                            </div>
                                        ))}
                                    </div>
                                )}
                            </div>
                        )}
                    </div>
                )}
            </div>
        </div>
    );
}
