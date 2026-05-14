import { prisma } from '@/lib/prisma';

export interface AppContact {
    id: string;
    clientId: string;
    firstName: string | null;
    lastName: string | null;
    phone: string | null;
    email: string | null;
    department: string | null;
    isActive: boolean;
    createdAt: string;
    updatedAt: string;
}

function rowToContact(row: {
    id: string; clientId: string; firstName: string | null; lastName: string | null;
    phone: string | null; email: string | null; department: string | null;
    isActive: boolean; createdAt: Date; updatedAt: Date;
}): AppContact {
    return {
        id: row.id,
        clientId: row.clientId,
        firstName: row.firstName,
        lastName: row.lastName,
        phone: row.phone,
        email: row.email,
        department: row.department,
        isActive: row.isActive,
        createdAt: row.createdAt.toISOString(),
        updatedAt: row.updatedAt.toISOString(),
    };
}

export interface ContactInput {
    firstName?: string | null;
    lastName?: string | null;
    phone?: string | null;
    email?: string | null;
    department?: string | null;
    isActive?: boolean;
}

export async function getContactsByClient(clientId: string): Promise<AppContact[]> {
    const contacts = await prisma.contact.findMany({
        where: { clientId },
        orderBy: { createdAt: 'desc' },
    });
    return contacts.map(rowToContact);
}

export async function createContact(clientId: string, input: ContactInput): Promise<AppContact> {
    const contact = await prisma.contact.create({
        data: {
            clientId,
            firstName: input.firstName ?? null,
            lastName: input.lastName ?? null,
            phone: input.phone ?? null,
            email: input.email ?? null,
            department: input.department ?? null,
            isActive: input.isActive ?? true,
        },
    });
    return rowToContact(contact);
}

export async function updateContact(id: string, input: Partial<ContactInput>): Promise<AppContact> {
    const data: Record<string, unknown> = {};
    if (input.firstName !== undefined) data.firstName = input.firstName;
    if (input.lastName !== undefined) data.lastName = input.lastName;
    if (input.phone !== undefined) data.phone = input.phone;
    if (input.email !== undefined) data.email = input.email;
    if (input.department !== undefined) data.department = input.department;
    if (input.isActive !== undefined) data.isActive = input.isActive;

    const contact = await prisma.contact.update({ where: { id }, data });
    return rowToContact(contact);
}

export async function deleteContact(id: string): Promise<void> {
    await prisma.contact.delete({ where: { id } });
}
