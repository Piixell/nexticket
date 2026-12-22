// The current single-company policy. Scope is derived from the authenticated actor,
// never from a browser-supplied operator or client identifier.
export type PolicyActor = { id?: string | null; role?: string | null; clientId?: string | null };

export function isInternalActor(actor: PolicyActor): boolean {
    return Boolean(actor.id && ['admin', 'manager', 'employee'].includes(actor.role ?? ''));
}

export function canManageWork(actor: PolicyActor): boolean {
    return Boolean(actor.id && (actor.role === 'admin' || actor.role === 'manager'));
}

// undefined means unfiltered, and is only returned for an authorized manager/admin.
export function workOwnerScope(actor: PolicyActor, requestedId?: string | null): string | undefined {
    if (!isInternalActor(actor) || !actor.id) throw new Error('Non autorizzato');
    return canManageWork(actor) ? requestedId || undefined : actor.id;
}

export function isOwnAccount(actor: PolicyActor, requestedId?: unknown): boolean {
    return Boolean(actor.id && (requestedId == null || requestedId === actor.id));
}

export function canReadClientAccount(actor: PolicyActor, clientId: string): boolean {
    return isInternalActor(actor) || Boolean(
        actor.id && actor.clientId && actor.clientId === clientId &&
        (actor.role === 'client' || actor.role === 'client_admin')
    );
}
