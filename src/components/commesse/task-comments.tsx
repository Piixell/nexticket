'use client';

import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import {
    addTaskComment, getTaskComments, hideTaskComment, type AppCommessaTaskComment,
} from '@/lib/api';
import { useApp } from '@/lib/context';

export function TaskComments({ commessaId, taskId }: { commessaId: string; taskId: string }) {
    const { user } = useApp();
    const [comments, setComments] = useState<AppCommessaTaskComment[]>([]);
    const [content, setContent] = useState('');
    const [loading, setLoading] = useState(true);
    const [sending, setSending] = useState(false);
    const [error, setError] = useState('');

    const refresh = useCallback(async () => {
        try {
            setComments(await getTaskComments(commessaId, taskId));
            setError('');
        } catch (err) {
            setError(err instanceof Error ? err.message : 'Impossibile caricare i commenti');
        } finally {
            setLoading(false);
        }
    }, [commessaId, taskId]);
    useEffect(() => { void refresh(); }, [refresh]);

    async function submit(event: FormEvent) {
        event.preventDefault();
        if (!content.trim()) return;
        try {
            setSending(true);
            await addTaskComment(commessaId, taskId, content);
            setContent('');
            await refresh();
        } catch (err) {
            setError(err instanceof Error ? err.message : 'Impossibile pubblicare il commento');
        } finally {
            setSending(false);
        }
    }

    async function remove(commentId: string) {
        try {
            await hideTaskComment(commessaId, taskId, commentId);
            await refresh();
        } catch (err) {
            setError(err instanceof Error ? err.message : 'Impossibile rimuovere il commento');
        }
    }

    return <section aria-label="Commenti Task" className="space-y-4 border-t pt-4">
        <h4 className="font-semibold">Commenti</h4>
        {loading && <p role="status" className="text-sm text-muted-foreground">Caricamento commenti…</p>}
        {!loading && comments.length === 0 && <p className="text-sm text-muted-foreground">Nessun commento.</p>}
        <div className="max-h-80 space-y-3 overflow-y-auto">
            {comments.map(comment => <div key={comment.id} className="rounded-lg border p-3 text-sm">
                <div className="flex flex-wrap items-start justify-between gap-2">
                    <div><strong>{comment.authorName}</strong><span className="ml-2 text-xs text-muted-foreground">
                        {new Date(comment.createdAt).toLocaleString('it-IT')}</span></div>
                    {(comment.isOwn || user?.role === 'admin' || user?.role === 'manager') &&
                        <Button type="button" variant="ghost" size="sm"
                        onClick={() => void remove(comment.id)}>Rimuovi</Button>}
                </div>
                <p className="mt-2 whitespace-pre-wrap break-words">{comment.content}</p>
            </div>)}
        </div>
        <form onSubmit={submit} className="space-y-2">
            <label htmlFor="task-comment" className="text-sm font-medium">Aggiungi un commento</label>
            <Textarea id="task-comment" value={content} onChange={event => setContent(event.target.value)}
                maxLength={5000} rows={3} placeholder="Scrivi un aggiornamento per il progetto…" />
            {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
            <Button type="submit" disabled={sending || !content.trim()}>{sending ? 'Invio…' : 'Pubblica commento'}</Button>
        </form>
    </section>;
}
