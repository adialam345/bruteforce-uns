import { ArrowLeft, RefreshCw, Activity } from 'lucide-react';
import { useLayoutEffect, useRef } from 'react';
import gsap from 'gsap';

export default function ActivationStep({
    selectedStudent,
    csrfToken,
    captcha,
    setCaptcha,
    captchaImage,
    activationLoading,
    activationResult,
    error,
    sessionLoading,
    isSolvingCaptcha,
    onBack,
    onRefreshSession,
    onSubmit
}) {
    const containerRef = useRef(null);
    const captchaBoxRef = useRef(null);
    const scanlineRef = useRef(null);
    const alertRef = useRef(null);

    useLayoutEffect(() => {
        if (!containerRef.current) return;
        const ctx = gsap.context(() => {
            gsap.fromTo(
                '.gsap-field',
                { opacity: 0, y: 12 },
                { opacity: 1, y: 0, duration: 0.4, stagger: 0.08, ease: 'power2.out' }
            );
        }, containerRef);
        return () => ctx.revert();
    }, []);

    useLayoutEffect(() => {
        if (!captchaBoxRef.current || !captchaImage) return;
        const ctx = gsap.context(() => {
            gsap.fromTo(
                captchaBoxRef.current,
                { opacity: 0, scale: 0.96 },
                { opacity: 1, scale: 1, duration: 0.35, ease: 'power2.out' }
            );
        }, captchaBoxRef);
        return () => ctx.revert();
    }, [captchaImage]);

    useLayoutEffect(() => {
        if (!scanlineRef.current || !isSolvingCaptcha) return;
        const ctx = gsap.context(() => {
            gsap.fromTo(
                scanlineRef.current,
                { top: '0%' },
                { top: '95%', duration: 0.9, repeat: -1, yoyo: true, ease: 'sine.inOut' }
            );
        }, scanlineRef);
        return () => ctx.revert();
    }, [isSolvingCaptcha]);

    useLayoutEffect(() => {
        if (!alertRef.current || !activationResult) return;
        const ctx = gsap.context(() => {
            gsap.fromTo(
                alertRef.current,
                { opacity: 0, y: 8 },
                { opacity: 1, y: 0, duration: 0.35, ease: 'power2.out' }
            );
        }, alertRef);
        return () => ctx.revert();
    }, [activationResult]);

    return (
        <div ref={containerRef}>
            <button type="button" onClick={onBack} className="btn-ghost" style={{ marginBottom: '1.5rem' }}>
                <ArrowLeft size={15} /> Kembali
            </button>

            <div className="gsap-field" style={{ marginBottom: '2rem' }}>
                <h2 style={{ fontSize: '1.6rem' }}>{selectedStudent.nama}</h2>
                <p style={{ color: 'var(--text-secondary)', marginTop: '4px', fontFamily: 'var(--font-mono)', fontSize: '0.85rem' }}>
                    NIM: {selectedStudent.nim}
                </p>
            </div>

            <form onSubmit={onSubmit}>
                <div className="gsap-field" style={{ marginBottom: '1.75rem' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
                        <label className="input-label">KODE KEAMANAN</label>
                        <button type="button" onClick={onRefreshSession} className="btn-ghost" style={{ fontSize: '0.72rem', color: '#ffffff' }}>
                            <RefreshCw size={12} /> Muat Ulang
                        </button>
                    </div>

                    <div className="captcha-box" ref={captchaBoxRef}>
                        {captchaImage ? (
                            <img src={captchaImage} alt="Captcha" style={{ maxHeight: '48px' }} />
                        ) : (
                            <div style={{ color: '#000', fontSize: '0.85rem', fontWeight: 500 }}>
                                {sessionLoading ? 'Memuat...' : 'Gagal memuat'}
                            </div>
                        )}
                        {isSolvingCaptcha && <div className="captcha-scanline" ref={scanlineRef} />}
                    </div>

                    <input
                        className="input-field"
                        value={captcha}
                        onChange={e => setCaptcha(e.target.value)}
                        placeholder={isSolvingCaptcha ? "Mendeteksi..." : "Masukkan captcha"}
                        autoComplete="off"
                        style={{
                            textAlign: 'center',
                            letterSpacing: '0.3em',
                            fontWeight: 800,
                            fontSize: '1.2rem',
                            fontFamily: 'var(--font-mono)',
                            opacity: isSolvingCaptcha ? 0.6 : 1
                        }}
                    />
                    <div style={{
                        fontSize: '0.72rem',
                        color: 'var(--text-secondary)',
                        textAlign: 'center',
                        marginTop: '8px',
                        fontFamily: 'var(--font-mono)'
                    }}>
                        Jika kode berbeda dengan gambar, perbaiki atau sesuaikan sendiri.
                    </div>
                    {isSolvingCaptcha && (
                        <div style={{
                            fontSize: '0.7rem',
                            color: 'var(--text-secondary)',
                            textAlign: 'center',
                            marginTop: '8px',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            gap: '6px',
                            fontFamily: 'var(--font-mono)'
                        }}>
                            <div className="animate-spin" style={{ width: '10px', height: '10px', border: '2px solid var(--text-secondary)', borderTopColor: 'transparent', borderRadius: '50%' }} />
                            Menganalisis gambar...
                        </div>
                    )}
                </div>

                <button
                    type="submit"
                    className="btn gsap-field"
                    style={{ width: '100%' }}
                    disabled={activationLoading || !captcha}
                >
                    {activationLoading ? (
                        <Activity size={18} className="animate-spin" />
                    ) : (
                        <>Mulai Verifikasi</>
                    )}
                </button>
            </form>

            {error && (
                <div ref={alertRef} className="alert alert-error">
                    {error}
                </div>
            )}

            {activationResult && (
                <div ref={alertRef} className={`alert ${activationResult.success ? 'alert-success' : 'alert-error'}`}>
                    {activationResult.message}
                </div>
            )}
        </div>
    );
}
