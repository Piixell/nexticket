'use client';
import { useEffect } from 'react';

export function ConsoleFilter() {
    useEffect(() => {
        if (typeof window !== 'undefined') {
            const originalLog = console.log;
            console.log = function (...args) {
                if (typeof args[0] === 'string' && args[0].includes('[Fast Refresh]')) {
                    return;
                }
                originalLog.apply(console, args);
            };
        }
    }, []);
    return null;
}
