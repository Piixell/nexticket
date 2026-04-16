import { prisma } from '@/lib/prisma';

export interface AppSettingsData {
    id: string;
    companyName: string;
    companyVat: string | null;
    companyEmail: string | null;
    companyPhone: string | null;
    companyAddress: string | null;
    dailyHoursTarget: number;
    weeklyHoursTarget: number;
    defaultHourlyRate: number;
    budgetWarningThreshold: number;
    dailyActivityThreshold: number;
    annualLeaveDays: number;
    fiscalYearStart: number;
    createdAt: string;
    updatedAt: string;
}

export interface AppSettingsInput {
    companyName?: string;
    companyVat?: string | null;
    companyEmail?: string | null;
    companyPhone?: string | null;
    companyAddress?: string | null;
    dailyHoursTarget?: number;
    weeklyHoursTarget?: number;
    defaultHourlyRate?: number;
    budgetWarningThreshold?: number;
    dailyActivityThreshold?: number;
    annualLeaveDays?: number;
    fiscalYearStart?: number;
}

function mapRow(row: any): AppSettingsData {
    return {
        id: row.id,
        companyName: row.companyName,
        companyVat: row.companyVat,
        companyEmail: row.companyEmail,
        companyPhone: row.companyPhone,
        companyAddress: row.companyAddress,
        dailyHoursTarget: Number(row.dailyHoursTarget),
        weeklyHoursTarget: Number(row.weeklyHoursTarget),
        defaultHourlyRate: Number(row.defaultHourlyRate),
        budgetWarningThreshold: Number(row.budgetWarningThreshold),
        dailyActivityThreshold: Number(row.dailyActivityThreshold),
        annualLeaveDays: row.annualLeaveDays,
        fiscalYearStart: row.fiscalYearStart,
        createdAt: row.createdAt instanceof Date ? row.createdAt.toISOString() : row.createdAt,
        updatedAt: row.updatedAt instanceof Date ? row.updatedAt.toISOString() : row.updatedAt,
    };
}

export async function getAppSettings(): Promise<AppSettingsData | null> {
    const settings = await prisma.appSettings.findFirst();
    if (!settings) return null;
    return mapRow(settings);
}

export async function updateAppSettings(id: string, input: AppSettingsInput): Promise<AppSettingsData> {
    const data: Record<string, unknown> = {};
    if (input.companyName !== undefined) data.companyName = input.companyName;
    if (input.companyVat !== undefined) data.companyVat = input.companyVat;
    if (input.companyEmail !== undefined) data.companyEmail = input.companyEmail;
    if (input.companyPhone !== undefined) data.companyPhone = input.companyPhone;
    if (input.companyAddress !== undefined) data.companyAddress = input.companyAddress;
    if (input.dailyHoursTarget !== undefined) data.dailyHoursTarget = input.dailyHoursTarget;
    if (input.weeklyHoursTarget !== undefined) data.weeklyHoursTarget = input.weeklyHoursTarget;
    if (input.defaultHourlyRate !== undefined) data.defaultHourlyRate = input.defaultHourlyRate;
    if (input.budgetWarningThreshold !== undefined) data.budgetWarningThreshold = input.budgetWarningThreshold;
    if (input.dailyActivityThreshold !== undefined) data.dailyActivityThreshold = input.dailyActivityThreshold;
    if (input.annualLeaveDays !== undefined) data.annualLeaveDays = input.annualLeaveDays;
    if (input.fiscalYearStart !== undefined) data.fiscalYearStart = input.fiscalYearStart;

    const settings = await prisma.appSettings.update({ where: { id }, data });
    return mapRow(settings);
}

export async function createDefaultAppSettings(): Promise<AppSettingsData> {
    const settings = await prisma.appSettings.create({
        data: { companyName: 'La Mia Azienda' },
    });
    return mapRow(settings);
}
