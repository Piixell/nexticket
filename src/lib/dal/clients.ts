import { prisma } from '@/lib/prisma';

export interface AppClient {
    id: string;
    name: string;
    vatNumber: string | null;
    email: string | null;
    phone: string | null;
    address: string | null;
    website: string | null;
    notes: string | null;
    isActive: boolean;
    createdAt: string;
    updatedAt: string;
}

function rowToClient(row: {
    id: string; name: string; vatNumber: string | null; email: string | null;
    phone: string | null; address: string | null; website: string | null;
    notes: string | null; isActive: boolean; createdAt: Date; updatedAt: Date;
}): AppClient {
    return {
        id: row.id,
        name: row.name,
        vatNumber: row.vatNumber,
        email: row.email,
        phone: row.phone,
        address: row.address,
        website: row.website,
        notes: row.notes,
        isActive: row.isActive,
        createdAt: row.createdAt.toISOString(),
        updatedAt: row.updatedAt.toISOString(),
    };
}

export async function getClients(includeInactive = false): Promise<AppClient[]> {
    const clients = await prisma.client.findMany({
        where: includeInactive ? undefined : { isActive: true },
        orderBy: { name: 'asc' },
    });
    return clients.map(rowToClient);
}

export async function getClientById(id: string): Promise<AppClient | null> {
    const client = await prisma.client.findUnique({ where: { id } });
    if (!client) return null;
    return rowToClient(client);
}

export interface ClientInput {
    name: string;
    vatNumber?: string | null;
    email?: string | null;
    phone?: string | null;
    address?: string | null;
    website?: string | null;
    notes?: string | null;
    isActive?: boolean;
}

export async function createClientCompany(input: ClientInput): Promise<AppClient> {
    const client = await prisma.client.create({
        data: {
            name: input.name,
            vatNumber: input.vatNumber ?? null,
            email: input.email ?? null,
            phone: input.phone ?? null,
            address: input.address ?? null,
            website: input.website ?? null,
            notes: input.notes ?? null,
            isActive: input.isActive ?? true,
        },
    });
    return rowToClient(client);
}

export async function updateClientCompany(id: string, input: Partial<ClientInput>): Promise<AppClient> {
    const data: Record<string, unknown> = {};
    if (input.name !== undefined) data.name = input.name;
    if (input.vatNumber !== undefined) data.vatNumber = input.vatNumber;
    if (input.email !== undefined) data.email = input.email;
    if (input.phone !== undefined) data.phone = input.phone;
    if (input.address !== undefined) data.address = input.address;
    if (input.website !== undefined) data.website = input.website;
    if (input.notes !== undefined) data.notes = input.notes;
    if (input.isActive !== undefined) data.isActive = input.isActive;

    const client = await prisma.client.update({ where: { id }, data });
    return rowToClient(client);
}

export async function deleteClientCompany(id: string): Promise<void> {
    await prisma.client.delete({ where: { id } });
}
