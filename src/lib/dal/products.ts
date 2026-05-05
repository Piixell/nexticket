import { prisma } from '@/lib/prisma';

export interface AppProduct {
    id: string;
    name: string;
    description: string | null;
    clientId: string;
    clientName?: string;
    isActive: boolean;
    createdAt: string;
    updatedAt: string;
}

export interface ProductInput {
    name: string;
    description?: string;
    clientId: string;
    isActive?: boolean;
}

const productInclude = {
    client: { select: { id: true, name: true } },
} as const;

function mapProductRow(r: any): AppProduct {
    return {
        id: r.id,
        name: r.name,
        description: r.description,
        clientId: r.clientId,
        clientName: r.client?.name,
        isActive: r.isActive,
        createdAt: r.createdAt instanceof Date ? r.createdAt.toISOString() : r.createdAt,
        updatedAt: r.updatedAt instanceof Date ? r.updatedAt.toISOString() : r.updatedAt,
    };
}

export async function getProducts(clientId?: string): Promise<AppProduct[]> {
    const where = clientId ? { clientId } : {};
    const products = await prisma.product.findMany({
        where,
        orderBy: { name: 'asc' },
        include: productInclude,
    });
    return products.map(mapProductRow);
}

export async function getProductById(id: string): Promise<AppProduct | null> {
    const product = await prisma.product.findUnique({
        where: { id },
        include: productInclude,
    });
    if (!product) return null;
    return mapProductRow(product);
}

export async function createProduct(input: ProductInput): Promise<AppProduct> {
    const product = await prisma.product.create({
        data: {
            name: input.name,
            description: input.description ?? null,
            clientId: input.clientId,
            isActive: input.isActive ?? true,
        },
        include: productInclude,
    });
    return mapProductRow(product);
}

export async function updateProduct(id: string, input: Partial<ProductInput>): Promise<AppProduct> {
    const data: Record<string, unknown> = {};
    if (input.name !== undefined) data.name = input.name;
    if (input.description !== undefined) data.description = input.description;
    if (input.clientId !== undefined) data.clientId = input.clientId;
    if (input.isActive !== undefined) data.isActive = input.isActive;

    const product = await prisma.product.update({
        where: { id },
        data,
        include: productInclude,
    });
    return mapProductRow(product);
}

export async function deleteProduct(id: string): Promise<void> {
    await prisma.product.delete({ where: { id } });
}
