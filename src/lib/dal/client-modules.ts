import { prisma } from '@/lib/prisma';

export interface AppClientModule {
    id: string;
    clientId: string;
    moduleId: string;
    createdAt: string;
}

export interface ClientModulesGroup {
    productId: string;
    productName: string;
    selected: {
        id: string;
        group: string;
        code: string;
        description: string;
    }[];
    available: {
        id: string;
        group: string;
        code: string;
        description: string;
    }[];
}

export async function getClientModules(clientId: string): Promise<ClientModulesGroup[]> {
    const clientProducts = await prisma.clientProduct.findMany({
        where: { clientId },
        include: { product: true },
        orderBy: { createdAt: 'asc' },
    });

    if (clientProducts.length === 0) return [];

    const productIds = clientProducts.map(cp => cp.productId);
    const [allModules, assignments] = await Promise.all([
        prisma.productModule.findMany({
            where: { productId: { in: productIds } },
            orderBy: [{ productId: 'asc' }, { group: 'asc' }],
        }),
        prisma.clientModule.findMany({
            where: { clientId },
            select: { moduleId: true },
        }),
    ]);

    const assignedIds = new Set(assignments.map(a => a.moduleId));

    return clientProducts.map(cp => {
        const productModules = allModules.filter(m => m.productId === cp.productId);
        return {
            productId: cp.productId,
            productName: cp.product.name,
            selected: productModules
                .filter(m => assignedIds.has(m.id))
                .map(m => ({ id: m.id, group: m.group, code: m.code, description: m.description })),
            available: productModules
                .filter(m => !assignedIds.has(m.id))
                .map(m => ({ id: m.id, group: m.group, code: m.code, description: m.description })),
        };
    });
}

export async function addClientModule(clientId: string, moduleId: string): Promise<void> {
    await prisma.clientModule.upsert({
        where: { clientId_moduleId: { clientId, moduleId } },
        create: { clientId, moduleId },
        update: {},
    });
}

export async function removeClientModule(clientId: string, moduleId: string): Promise<void> {
    await prisma.clientModule.deleteMany({
        where: { clientId, moduleId },
    });
}