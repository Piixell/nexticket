import { prisma } from '@/lib/prisma';
import type { AppProduct } from './products';

export async function getClientProducts(clientId: string): Promise<AppProduct[]> {
    const clientProducts = await prisma.clientProduct.findMany({
        where: { clientId },
        include: {
            product: true,
        },
        orderBy: { product: { name: 'asc' } },
    });
    return clientProducts.map(cp => ({
        id: cp.product.id,
        name: cp.product.name,
        description: cp.product.description,
        isActive: cp.product.isActive,
        createdAt: cp.product.createdAt instanceof Date ? cp.product.createdAt.toISOString() : cp.product.createdAt,
        updatedAt: cp.product.updatedAt instanceof Date ? cp.product.updatedAt.toISOString() : cp.product.updatedAt,
    }));
}

export async function addClientProduct(clientId: string, productId: string): Promise<void> {
    await prisma.clientProduct.create({
        data: { clientId, productId },
    });
}

export async function removeClientProduct(clientId: string, productId: string): Promise<void> {
    await prisma.clientProduct.deleteMany({
        where: { clientId, productId },
    });
}

export async function setClientProducts(clientId: string, productIds: string[]): Promise<void> {
    await prisma.clientProduct.deleteMany({
        where: { clientId },
    });
    if (productIds.length > 0) {
        await prisma.clientProduct.createMany({
            data: productIds.map(productId => ({ clientId, productId })),
        });
    }
}
