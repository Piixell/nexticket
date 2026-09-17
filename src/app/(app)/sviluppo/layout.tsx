import type { ReactNode } from 'react';
import { redirect } from 'next/navigation';
import { auth } from '@/lib/auth';
import { isInternalRole } from '@/lib/authz';

export default async function DevelopmentLayout({ children }: { children: ReactNode }) {
    const session = await auth();

    if (!session?.user) redirect('/login?redirect=/sviluppo');
    if (!isInternalRole(session.user.role)) redirect('/tickets?access=denied');

    return children;
}
