import { Search, ExternalLink } from 'lucide-react';
import { useState, useLayoutEffect, useRef } from 'react';
import gsap from 'gsap';

export default function SearchStep({
    onSelectStudent
}) {
    const [manualNim, setManualNim] = useState('');
    const formRef = useRef(null);

    useLayoutEffect(() => {
        if (!formRef.current) return;
        const ctx = gsap.context(() => {
            gsap.fromTo(
                formRef.current,
                { opacity: 0, y: 10 },
                { opacity: 1, y: 0, duration: 0.35, ease: 'power2.out' }
            );
        }, formRef);
        return () => ctx.revert();
    }, []);

    const handleNimSubmit = (e) => {
        e.preventDefault();
        if (!manualNim.trim()) return;
        onSelectStudent({
            nama: 'Target Mahasiswa',
            nim: manualNim.trim(),
            nama_prodi: ''
        });
    };

    return (
        <div ref={formRef}>
            <form onSubmit={handleNimSubmit}>
                <label className="input-label" style={{ marginBottom: '8px' }}>
                    NIM MAHASISWA
                </label>
                <div style={{ position: 'relative' }}>
                    <input
                        type="text"
                        className="input-field"
                        placeholder="Masukkan NIM mahasiswa..."
                        value={manualNim}
                        onChange={(e) => setManualNim(e.target.value)}
                        style={{ paddingRight: '4rem', fontFamily: 'var(--font-mono)' }}
                        autoFocus
                    />
                    <button
                        type="submit"
                        disabled={!manualNim.trim()}
                        style={{
                            position: 'absolute',
                            right: '8px',
                            top: '8px',
                            bottom: '8px',
                            background: '#ffffff',
                            border: 'none',
                            borderRadius: '10px',
                            color: '#000000',
                            width: '2.75rem',
                            cursor: !manualNim.trim() ? 'not-allowed' : 'pointer',
                            opacity: !manualNim.trim() ? 0.35 : 1,
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center'
                        }}
                    >
                        <Search size={18} />
                    </button>
                </div>
            </form>

            <div style={{
                marginTop: '1rem',
                padding: '0.85rem 1rem',
                borderRadius: '12px',
                border: '1px solid var(--border-color)',
                background: 'rgba(255, 255, 255, 0.02)',
                fontSize: '0.78rem',
                lineHeight: 1.6,
                color: 'var(--text-secondary)',
                fontFamily: 'var(--font-mono)',
                display: 'flex',
                flexDirection: 'column',
                gap: '6px'
            }}>
                <div>
                    • Tools ini dikhususkan untuk mencari data mahasiswa <strong style={{ color: '#ffffff' }}>UNS (Universitas Sebelas Maret)</strong> saja.
                </div>
                <div>
                    • Jika tidak mengetahui NIM, NIM bisa dicari menggunakan nama di{' '}
                    <a
                        href="https://pddikti.kemdiktisaintek.go.id/"
                        target="_blank"
                        rel="noopener noreferrer"
                        style={{
                            color: '#ffffff',
                            textDecoration: 'underline',
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: '4px',
                            wordBreak: 'break-all'
                        }}
                    >
                        https://pddikti.kemdiktisaintek.go.id/
                        <ExternalLink size={12} />
                    </a>
                </div>
            </div>
        </div>
    );
}
