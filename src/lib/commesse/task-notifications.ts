export function clientAuthorLabel(author: {
    firstName: string;
    lastName: string;
    isPublicContact: boolean;
}): string {
    return author.isPublicContact ? `${author.firstName} ${author.lastName}`.trim() : 'Nexvia';
}

export function taskCommentRecipients(
    authorRole: string,
    authorId: string,
    referentIds: string[],
    clientUserIds: string[],
    fallbackManagerIds: string[]
): string[] {
    const candidates = authorRole === 'client' || authorRole === 'client_admin'
        ? (referentIds.length ? referentIds : fallbackManagerIds)
        : clientUserIds;
    return [...new Set(candidates)].filter(id => id !== authorId);
}

export function taskCommentNotice(commessaId: string, code: string, taskId: string, title: string) {
    return {
        type: 'comment_added' as const,
        title: `Nuovo commento sulla Task ${title}`,
        message: `C'è un nuovo commento nella commessa ${code}.`,
        link: `/commesse/${encodeURIComponent(commessaId)}?task=${encodeURIComponent(taskId)}`,
        metadata: { commessa_id: commessaId, task_id: taskId, notification_origin: 'commessa_task' },
    };
}

export function notificationEmailHeaders(
    origin: string | undefined,
    defaultFrom: string,
    inboundAddress: string
): { from: string; replyTo?: string } {
    if (origin === 'commessa_task') {
        return { from: 'NexTicket <noreply@nexvia.cloud>', replyTo: 'noreply@nexvia.cloud' };
    }
    return { from: defaultFrom, ...(inboundAddress ? { replyTo: inboundAddress } : {}) };
}
