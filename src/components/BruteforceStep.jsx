import { useState, useEffect, useLayoutEffect, useRef } from 'react';
import { Smartphone, Activity } from 'lucide-react';
import gsap from 'gsap';

export default function BruteforceStep({
    maskedPhonePrefix,
    bruteForceLoading,
    progress,
    foundPin,
    fullPhoneNumber,
    onStart
}) {
    const [visualPhoneNumber, setVisualPhoneNumber] = useState('');
    const phoneRef = useRef(null);
    const barRef = useRef(null);
    const successRef = useRef(null);

    useEffect(() => {
        let interval;
        const prefixLength = maskedPhonePrefix ? maskedPhonePrefix.length : 0;

        if (bruteForceLoading) {
            interval = setInterval(() => {
                let revealIndex = Math.floor((progress / 800) * prefixLength);
                if (revealIndex > prefixLength) revealIndex = prefixLength;

                let generated = '';
                for (let i = 0; i < prefixLength; i++) {
                    if (i < 2) {
                        generated += maskedPhonePrefix[i];
                    } else if (i < revealIndex) {
                        generated += maskedPhonePrefix[i];
                    } else {
                        generated += Math.floor(Math.random() * 10);
                    }
                }
                for (let i = 0; i < 3; i++) {
                    generated += Math.floor(Math.random() * 10);
                }
                setVisualPhoneNumber(generated);
            }, 50);
        } else if (foundPin && fullPhoneNumber) {
            setVisualPhoneNumber(fullPhoneNumber);
        } else if (maskedPhonePrefix) {
            const totalLen = maskedPhonePrefix.length + 3;
            setVisualPhoneNumber('08' + '•'.repeat(totalLen - 2));
        }
        return () => clearInterval(interval);
    }, [bruteForceLoading, foundPin, fullPhoneNumber, maskedPhonePrefix, progress]);

    useLayoutEffect(() => {
        if (!barRef.current) return;
        gsap.to(barRef.current, {
            width: `${(progress / 1000) * 100}%`,
            duration: 0.25,
            ease: 'power2.out'
        });
    }, [progress]);

    useLayoutEffect(() => {
        if (!foundPin || !phoneRef.current) return;
        const ctx = gsap.context(() => {
            gsap.fromTo(
                phoneRef.current,
                { scale: 0.92, opacity: 0.6 },
                { scale: 1.04, opacity: 1, duration: 0.45, ease: 'back.out(1.7)' }
            );
            if (successRef.current) {
                gsap.fromTo(
                    successRef.current,
                    { opacity: 0, y: 10 },
                    { opacity: 1, y: 0, duration: 0.4, ease: 'power2.out' }
                );
            }
        });
        return () => ctx.revert();
    }, [foundPin]);

    return (
        <div>
            <div style={{ textAlign: 'center', marginBottom: '2.5rem' }}>
                <div className="input-label" style={{ marginBottom: '1rem' }}>
                    Cracker Number
                </div>
                <div
                    ref={phoneRef}
                    style={{
                        fontSize: 'clamp(1.45rem, 6.5vw, 2.35rem)',
                        fontWeight: 800,
                        letterSpacing: '0.06em',
                        wordBreak: 'break-all',
                        color: foundPin ? '#ffffff' : 'var(--text-primary)',
                        fontFamily: 'var(--font-mono)',
                        textShadow: foundPin ? '0 0 24px rgba(255,255,255,0.35)' : 'none'
                    }}
                >
                    {visualPhoneNumber}
                </div>
            </div>

            <div style={{ marginBottom: '2rem' }}>
                {foundPin ? (
                    <div ref={successRef} className="alert alert-success" style={{ textAlign: 'center' }}>
                        Nomor HP berhasil ditemukan. Crack selesai.
                    </div>
                ) : (
                    bruteForceLoading && (
                        <div style={{ marginTop: '1rem' }}>
                            <div style={{
                                width: '100%',
                                height: '3px',
                                background: 'rgba(255,255,255,0.08)',
                                borderRadius: '3px',
                                overflow: 'hidden',
                                marginBottom: '12px'
                            }}>
                                <div
                                    ref={barRef}
                                    style={{
                                        width: '0%',
                                        height: '100%',
                                        background: '#ffffff',
                                        boxShadow: '0 0 12px rgba(255,255,255,0.6)'
                                    }}
                                />
                            </div>
                            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.75rem', color: 'var(--text-secondary)', fontFamily: 'var(--font-mono)' }}>
                                <span style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                                    <Activity size={12} className="animate-spin" /> CRACKING
                                </span>
                                <span style={{ fontWeight: 700, color: '#ffffff' }}>{Math.round((progress / 1000) * 100)}%</span>
                            </div>
                        </div>
                    )
                )}
            </div>

            {!bruteForceLoading && !foundPin && (
                <button
                    className="btn"
                    style={{ width: '100%', padding: '1.15rem' }}
                    onClick={onStart}
                >
                    <Smartphone size={18} />
                    Mulai
                </button>
            )}
        </div>
    );
}
