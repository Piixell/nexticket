'use client';

import { useEffect } from 'react';

export default function Home() {
  useEffect(() => {
    // In modalità demo (senza Supabase), redirect al dashboard
    // Con Supabase configurato, il middleware gestirà il redirect a /login
    window.location.href = '/dashboard';
  }, []);

  return (
    <div className="min-h-screen flex items-center justify-center" style={{ background: 'var(--color-bg)' }}>
      <div className="flex flex-col items-center gap-4" style={{ animation: 'pulse-gentle 2s ease-in-out infinite' }}>
        <div className="w-16 h-16 rounded-2xl flex items-center justify-center" style={{ background: 'var(--color-primary)' }}>
          <svg className="w-8 h-8 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
          </svg>
        </div>
        <h1 className="text-2xl font-bold tracking-tight" style={{ color: 'var(--color-text-primary)' }}>
          Nex<span style={{ color: 'var(--color-accent)' }}>Ticket</span>
        </h1>
        <p className="text-sm" style={{ color: 'var(--color-text-muted)' }}>Caricamento in corso...</p>
      </div>
    </div>
  );
}
