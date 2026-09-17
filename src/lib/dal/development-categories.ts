import { prisma } from '@/lib/prisma';

export interface AppDevelopmentCategory {
    id: string;
    slug: string;
    name: string;
    color: string;
    sortOrder: number;
    isActive: boolean;
}

export interface DevelopmentCategoryInput {
    slug: string;
    name: string;
    color: string;
    sortOrder?: number;
    isActive?: boolean;
}

export async function getDevelopmentCategories(
    includeInactive = false
): Promise<AppDevelopmentCategory[]> {
    return prisma.developmentCategory.findMany({
        where: includeInactive ? undefined : { isActive: true },
        orderBy: [{ sortOrder: 'asc' }, { name: 'asc' }],
        select: {
            id: true,
            slug: true,
            name: true,
            color: true,
            sortOrder: true,
            isActive: true,
        },
    });
}

export async function createDevelopmentCategory(
    input: DevelopmentCategoryInput
): Promise<AppDevelopmentCategory> {
    return prisma.developmentCategory.create({
        data: {
            slug: input.slug,
            name: input.name,
            color: input.color,
            sortOrder: input.sortOrder ?? 0,
            isActive: input.isActive ?? true,
        },
        select: {
            id: true,
            slug: true,
            name: true,
            color: true,
            sortOrder: true,
            isActive: true,
        },
    });
}

export async function updateDevelopmentCategory(
    id: string,
    input: Partial<DevelopmentCategoryInput>
): Promise<AppDevelopmentCategory> {
    return prisma.developmentCategory.update({
        where: { id },
        data: input,
        select: {
            id: true,
            slug: true,
            name: true,
            color: true,
            sortOrder: true,
            isActive: true,
        },
    });
}
