import { prisma } from '@/lib/prisma';

export interface AppProductModule {
    id: string;
    productId: string;
    group: string;
    code: string;
    description: string;
    createdAt: string;
    updatedAt: string;
}

export interface ProductModuleInput {
    group: string;
    code: string;
    description: string;
}

function mapModuleRow(r: any): AppProductModule {
    return {
        id: r.id,
        productId: r.productId,
        group: r.group,
        code: r.code,
        description: r.description,
        createdAt: r.createdAt instanceof Date ? r.createdAt.toISOString() : r.createdAt,
        updatedAt: r.updatedAt instanceof Date ? r.updatedAt.toISOString() : r.updatedAt,
    };
}

export async function getProductModules(productId: string): Promise<AppProductModule[]> {
    const modules = await prisma.productModule.findMany({
        where: { productId },
        orderBy: { group: 'asc' },
    });
    return modules.map(mapModuleRow);
}

export async function createProductModule(productId: string, input: ProductModuleInput): Promise<AppProductModule> {
    const mod = await prisma.productModule.create({
        data: {
            productId,
            group: input.group,
            code: input.code,
            description: input.description,
        },
    });
    return mapModuleRow(mod);
}

export async function updateProductModule(id: string, input: Partial<ProductModuleInput>): Promise<AppProductModule> {
    const data: Record<string, unknown> = {};
    if (input.group !== undefined) data.group = input.group;
    if (input.code !== undefined) data.code = input.code;
    if (input.description !== undefined) data.description = input.description;

    const mod = await prisma.productModule.update({
        where: { id },
        data,
    });
    return mapModuleRow(mod);
}

export async function deleteProductModule(id: string): Promise<void> {
    await prisma.productModule.delete({ where: { id } });
}