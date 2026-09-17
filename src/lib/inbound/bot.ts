import { prisma } from '@/lib/prisma';
import bcrypt from 'bcryptjs';
import { randomUUID } from 'crypto';

/**
 * Profilo di sistema usato come `creatorId` dei ticket generati da email di
 * mittenti non ancora censiti. È `isActive: false`, quindi non può fare login
 * (`authorize()` in `src/lib/auth.ts` scarta i profili non attivi).
 */

const BOT_EMAIL = (process.env.INBOUND_BOT_EMAIL || 'bot@nexvia.cloud').toLowerCase();

let cachedBotId: string | null = null;

export async function getInboundBotProfileId(): Promise<string> {
    if (cachedBotId) return cachedBotId;

    const existing = await prisma.profile.findUnique({
        where: { email: BOT_EMAIL },
        select: { id: true },
    });
    if (existing) {
        cachedBotId = existing.id;
        return existing.id;
    }

    try {
        const created = await prisma.profile.create({
            data: {
                email: BOT_EMAIL,
                // Password casuale mai comunicata: l'account non è utilizzabile.
                passwordHash: await bcrypt.hash(randomUUID() + randomUUID(), 12),
                firstName: 'NexTicket',
                lastName: 'Bot',
                role: 'employee',
                position: 'Automazione email',
                isActive: false,
            },
            select: { id: true },
        });
        cachedBotId = created.id;
        return created.id;
    } catch (error) {
        // Creazione concorrente: rileggi.
        if ((error as { code?: string })?.code === 'P2002') {
            const profile = await prisma.profile.findUnique({
                where: { email: BOT_EMAIL },
                select: { id: true },
            });
            if (profile) {
                cachedBotId = profile.id;
                return profile.id;
            }
        }
        throw error;
    }
}
