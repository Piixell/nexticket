import { prisma } from '@/lib/prisma';

export interface AppProduct {
    id: string;
    name: string;
    description: string | null;
    isActive: boolean;
    createdAt: string;
    updatedAt: string;
}

export interface ProductInput {
    name: string;
    description?: string;
    isActive?: boolean;
}

function mapProductRow(r: any): AppProduct {
    return {
        id: r.id,
        name: r.name,
        description: r.description,
        isActive: r.isActive,
        createdAt: r.createdAt instanceof Date ? r.createdAt.toISOString() : r.createdAt,
        updatedAt: r.updatedAt instanceof Date ? r.updatedAt.toISOString() : r.updatedAt,
    };
}

export async function getProducts(): Promise<AppProduct[]> {
    const products = await prisma.product.findMany({
        orderBy: { name: 'asc' },
    });
    return products.map(mapProductRow);
}

export async function getProductById(id: string): Promise<AppProduct | null> {
    const product = await prisma.product.findUnique({
        where: { id },
    });
    if (!product) return null;
    return mapProductRow(product);
}

export async function createProduct(input: ProductInput): Promise<AppProduct> {
    const product = await prisma.product.create({
        data: {
            name: input.name,
            description: input.description ?? null,
            isActive: input.isActive ?? true,
        },
    });
    return mapProductRow(product);
}

export async function updateProduct(id: string, input: Partial<ProductInput>): Promise<AppProduct> {
    const data: Record<string, unknown> = {};
    if (input.name !== undefined) data.name = input.name;
    if (input.description !== undefined) data.description = input.description;
    if (input.isActive !== undefined) data.isActive = input.isActive;

    const product = await prisma.product.update({
        where: { id },
        data,
    });
    return mapProductRow(product);
}

export async function deleteProduct(id: string): Promise<void> {
    await prisma.product.delete({ where: { id } });
}
