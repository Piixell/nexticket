import { prisma } from '@/lib/prisma';

export interface AppClientContact {
    id: string;
    clientId: string;
    name: string;
    role: string | null;
    phone: string | null;
    email: string | null;
    isActive: boolean;
    createdAt: string;
    updatedAt: string;
}

export interface ClientContactInput {
    name: string;
    role?: string | null;
    phone?: string | null;
    email?: string | null;
}

function optionalText(value: string | null | undefined): string | null {
    const normalized = value?.trim();
    return normalized || null;
}

function normalizeEmail(value: string | null | undefined): string | null {
    const email = optionalText(value)?.toLowerCase() ?? null;
    if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        throw new Error('Indirizzo email non valido');
    }
    return email;
}

function normalizeInput(input: ClientContactInput) {
    const name = input.name.trim();
    if (!name) throw new Error('Il nome del contatto è obbligatorio');

    return {
        name,
        role: optionalText(input.role),
        phone: optionalText(input.phone),
        email: normalizeEmail(input.email),
    };
}

function mapContact(row: {
    id: string;
    clientId: string;
    name: string;
    role: string | null;
    phone: string | null;
    email: string | null;
    isActive: boolean;
    createdAt: Date;
    updatedAt: Date;
}): AppClientContact {
    return {
        ...row,
        createdAt: row.createdAt.toISOString(),
        updatedAt: row.updatedAt.toISOString(),
    };
}

export async function getClientContacts(
    clientId: string,
    includeInactive = false
): Promise<AppClientContact[]> {
    const contacts = await prisma.clientContact.findMany({
        where: {
            clientId,
            ...(includeInactive ? {} : { isActive: true }),
        },
        orderBy: [{ isActive: 'desc' }, { name: 'asc' }],
    });
    return contacts.map(mapContact);
}

export async function createClientContact(
    clientId: string,
    input: ClientContactInput
): Promise<AppClientContact> {
    const client = await prisma.client.findFirst({ where: { id: clientId, isActive: true } });
    if (!client) throw new Error('Cliente non trovato o non attivo');

    const contact = await prisma.clientContact.create({
        data: { clientId, ...normalizeInput(input) },
    });
    return mapContact(contact);
}

export async function updateClientContact(
    clientId: string,
    contactId: string,
    input: Partial<ClientContactInput>
): Promise<AppClientContact> {
    const current = await prisma.clientContact.findFirst({
        where: { id: contactId, clientId },
    });
    if (!current) throw new Error('Contatto non trovato');

    const normalized = normalizeInput({
        name: input.name ?? current.name,
        role: input.role === undefined ? current.role : input.role,
        phone: input.phone === undefined ? current.phone : input.phone,
        email: input.email === undefined ? current.email : input.email,
    });
    const contact = await prisma.clientContact.update({
        where: { id: contactId },
        data: normalized,
    });
    return mapContact(contact);
}

export async function deactivateClientContact(
    clientId: string,
    contactId: string
): Promise<void> {
    const result = await prisma.clientContact.updateMany({
        where: { id: contactId, clientId },
        data: { isActive: false },
    });
    if (result.count === 0) throw new Error('Contatto non trovato');
}
