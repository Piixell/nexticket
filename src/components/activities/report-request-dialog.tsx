'use client';

import { useState } from 'react';
import { FileText, Loader2, Mail } from 'lucide-react';
import { toast } from 'sonner';

import { Button } from '@/components/ui/button';
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from '@/components/ui/dialog';
import { createActivityReportRequest, type AppActivity } from '@/lib/api';
import type { ReportRecipient } from '@/lib/activities/domain';

type ReportRequestDialogProps = {
    activity: AppActivity | null;
    recipient: ReportRecipient | null;
    open: boolean;
    onOpenChange: (open: boolean) => void;
};

export function ReportRequestDialog({
    activity,
    recipient,
    open,
    onOpenChange,
}: ReportRequestDialogProps) {
    const [saving, setSaving] = useState(false);

    const confirm = async () => {
        if (!activity || !recipient) return;
        try {
            setSaving(true);
            await createActivityReportRequest(activity.id);
            toast.success('Richiesta rapportino creata');
            onOpenChange(false);
        } catch (error) {
            toast.error(error instanceof Error ? error.message : 'Errore nella richiesta del rapportino');
        } finally {
            setSaving(false);
        }
    };

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="sm:max-w-md">
                <DialogHeader>
                    <DialogTitle className="flex items-center gap-2">
                        <FileText className="h-5 w-5" />
                        Creare il rapportino?
                    </DialogTitle>
                    <DialogDescription>
                        L’attività è stata salvata. Puoi predisporre ora una richiesta di rapportino da completare successivamente.
                    </DialogDescription>
                </DialogHeader>
                {recipient && (
                    <div className="rounded-lg border bg-muted/30 p-3">
                        <p className="text-sm font-medium">{recipient.name}</p>
                        <p className="mt-1 flex items-center gap-1.5 text-sm text-muted-foreground">
                            <Mail className="h-3.5 w-3.5" />
                            {recipient.email}
                        </p>
                    </div>
                )}
                <DialogFooter>
                    <Button variant="outline" onClick={() => onOpenChange(false)} disabled={saving}>
                        Non ora
                    </Button>
                    <Button onClick={confirm} disabled={saving || !activity || !recipient}>
                        {saving && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                        Crea richiesta rapportino
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
}
