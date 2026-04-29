'use client';

import { useState, Suspense } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { signIn } from 'next-auth/react';
import { Eye, EyeOff, Zap, ArrowRight, Loader2, Mail, Lock } from 'lucide-react';

function LoginForm() {
    const router = useRouter();
    const searchParams = useSearchParams();
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [showPassword, setShowPassword] = useState(false);
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState('');

    const urlError = searchParams.get('error');

    const handleLogin = async (e: React.FormEvent) => {
        e.preventDefault();
        setIsLoading(true);
        setError('');

        const redirect = searchParams.get('redirect') || '/dashboard';
        console.log(`[DEBUG LOGIN] redirect target from searchParams=${searchParams.get('redirect')}, final redirect=${redirect}`);

        try {
            console.log(`[DEBUG LOGIN] calling signIn with redirect=false`);
            const result = await signIn('credentials', {
                email,
                password,
                redirect: false,
            });

            console.log(`[DEBUG LOGIN] signIn result:`, JSON.stringify(result, null, 2));

            if (result?.error) {
                console.log(`[DEBUG LOGIN] signIn returned error: ${result.error}`);
                setError('Email o password non validi. Riprova.');
                setIsLoading(false);
            } else {
                console.log(`[DEBUG LOGIN] signIn OK — navigating to ${redirect}`);
                router.push(redirect);
            }
        } catch (err: any) {
            console.log(`[DEBUG LOGIN] signIn threw exception:`, err);
            setError('Si è verificato un errore. Riprova.');
            setIsLoading(false);
        }
    };

    return (
        <div className="min-h-screen flex items-center justify-center p-8 bg-[var(--color-surface)]">
            <div className="w-full max-w-md">
                {/* Logo */}
                <div className="flex items-center gap-3 mb-8 justify-center">
                    <div className="w-12 h-12 rounded-xl flex items-center justify-center"
                        style={{ background: 'var(--color-accent)' }}>
                        <Zap size={24} style={{ color: 'var(--color-primary)' }} />
                    </div>
                    <span className="text-2xl font-bold" style={{ color: 'var(--color-primary)' }}>NexTicket</span>
                </div>

                <div className="mb-8 text-center">
                    <h2 className="text-3xl font-bold mb-2" style={{ color: 'var(--color-text-primary)' }}>
                        Accedi
                    </h2>
                    <p style={{ color: 'var(--color-text-secondary)' }}>
                        Inserisci le tue credenziali per continuare
                    </p>
                </div>

                <form onSubmit={handleLogin} className="space-y-5">
                    {/* Email */}
                    <div>
                        <label className="block text-sm font-medium mb-2" style={{ color: 'var(--color-text-primary)' }}>
                            Email
                        </label>
                        <div className="relative">
                            <Mail size={18} className="absolute left-3 top-1/2 -translate-y-1/2" style={{ color: 'var(--color-text-muted)' }} />
                            <input
                                id="login-email"
                                type="email"
                                value={email}
                                onChange={(e) => setEmail(e.target.value)}
                                placeholder="nome@azienda.it"
                                required
                                className="w-full pl-10 pr-4 py-3 rounded-xl border transition-all focus:outline-none focus:ring-2"
                                style={{
                                    background: 'var(--color-bg)',
                                    borderColor: 'var(--color-border)',
                                    color: 'var(--color-text-primary)',
                                }}
                            />
                        </div>
                    </div>

                    {/* Password */}
                    <div>
                        <label className="block text-sm font-medium mb-2" style={{ color: 'var(--color-text-primary)' }}>
                            Password
                        </label>
                        <div className="relative">
                            <Lock size={18} className="absolute left-3 top-1/2 -translate-y-1/2" style={{ color: 'var(--color-text-muted)' }} />
                            <input
                                id="login-password"
                                type={showPassword ? 'text' : 'password'}
                                value={password}
                                onChange={(e) => setPassword(e.target.value)}
                                placeholder="••••••••"
                                required
                                minLength={6}
                                className="w-full pl-10 pr-12 py-3 rounded-xl border transition-all focus:outline-none focus:ring-2"
                                style={{
                                    background: 'var(--color-bg)',
                                    borderColor: 'var(--color-border)',
                                    color: 'var(--color-text-primary)',
                                }}
                            />
                            <button
                                type="button"
                                onClick={() => setShowPassword(!showPassword)}
                                className="absolute right-3 top-1/2 -translate-y-1/2 p-1 rounded-md hover:bg-black/5 transition-colors"
                            >
                                {showPassword ?
                                    <EyeOff size={18} style={{ color: 'var(--color-text-muted)' }} /> :
                                    <Eye size={18} style={{ color: 'var(--color-text-muted)' }} />
                                }
                            </button>
                        </div>
                    </div>

                    {/* Errore */}
                    {(error || urlError) && (
                        <div className="p-3 rounded-xl text-sm border"
                            style={{ background: '#fef2f2', borderColor: '#fecaca', color: '#dc2626' }}>
                            {error || 'Email o password non validi. Riprova.'}
                        </div>
                    )}

                    {/* Submit */}
                    <button
                        id="login-submit"
                        type="submit"
                        disabled={isLoading}
                        className="w-full py-3 px-4 rounded-xl font-semibold text-white flex items-center justify-center gap-2 transition-all hover:shadow-lg disabled:opacity-60"
                        style={{ background: 'var(--color-primary)' }}
                    >
                        {isLoading ? (
                            <Loader2 size={20} className="animate-spin" />
                        ) : (
                            <>
                                Accedi
                                <ArrowRight size={18} />
                            </>
                        )}
                    </button>
                </form>

                {/* Footer */}
                <div className="mt-8 text-center text-xs" style={{ color: 'var(--color-text-muted)' }}>
                    © 2026 NexTicket
                </div>
            </div>
        </div>
    );
}

export default function LoginPage() {
    return (
        <Suspense fallback={
            <div className="min-h-screen flex items-center justify-center bg-[var(--color-surface)]">
                <Loader2 className="h-8 w-8 animate-spin text-primary" />
            </div>
        }>
            <LoginForm />
        </Suspense>
    );
}