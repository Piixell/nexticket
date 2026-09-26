export function isClientCommessaRole(role: string | null | undefined): boolean {
    return role === 'client' || role === 'client_admin';
}

export function canManageCommessa(role: string | null | undefined): boolean {
    return role === 'admin' || role === 'manager';
}

export function canManageTask(role: string | null | undefined): boolean {
    return role === 'admin' || role === 'manager' || role === 'employee';
}
