import assert from 'node:assert/strict';
import test from 'node:test';
import { readFileSync } from 'node:fs';
import ts from 'typescript';
import { loadServerModule } from './helpers/server-module';
import * as inboundText from '../src/lib/inbound/text';
import type { NormalizedInboundEmail } from '../src/lib/inbound/types';

function setup(role: string, status: string, type = 'support', failStatusUpdate = false) {
    let ticket = {
        id: 'ticket-1', code: 'TKT-001', title: 'Richiesta', description: '', type, status,
        deletedAt: null, creatorId: 'cliente-1', assigneeId: 'operatore-1', clientId: 'azienda-1',
        priority: 'medium', estimatedHours: null, actualHours: 0, dueDate: null, tags: [],
        createdAt: new Date('2026-10-09'), updatedAt: new Date('2026-10-09'),
        commessaId: null, productId: null, developmentCategoryId: null, productModuleId: null,
        source: 'web', senderEmail: null, senderName: null,
        client: { id: 'azienda-1', name: 'Azienda', email: 'azienda@example.test' }, commessa: null,
        assignee: null, creator: null, product: null, productModule: null, developmentCategory: null,
        _count: { comments: 0, attachments: 0 },
    };
    let comments: { id: string; ticketId: string; authorId: string; content: string }[] = [];
    const statusEmails: { oldLabel: string; newLabel: string }[] = [];
    const author = { id: 'cliente-1', role, firstName: 'Mario', lastName: 'Rossi', email: 'mario@example.test' };
    const db = {
        profile: { findUnique: async () => author, findMany: async () => [], findFirst: async () => null },
        ticketComment: { create: async ({ data }: { data: Omit<typeof comments[number], 'id'> }) => {
            const comment = { ...data, id: `commento-${comments.length + 1}` }; comments.push(comment); return comment;
        } },
        ticket: {
            findUnique: async () => ({ ...ticket }),
            update: async ({ data }: { data: { status: string } }) => { ticket = { ...ticket, ...data }; return { ...ticket }; },
            updateMany: async ({ where, data }: { where: { status: string; deletedAt: null; type: string }; data: { status: string } }) => {
                if (failStatusUpdate) throw new Error('Cambio stato fallito');
                if (where.status !== ticket.status || ticket.deletedAt || where.type !== ticket.type) return { count: 0 };
                ticket = { ...ticket, ...data }; return { count: 1 };
            },
        },
    };
    const prisma = {
        ...db,
        $transaction: async (run: (tx: typeof db) => Promise<unknown>) => {
            const oldTicket = { ...ticket }; const oldComments = [...comments];
            try { return await run(db); } catch (error) { ticket = oldTicket; comments = oldComments; throw error; }
        },
    };
    const dal = loadServerModule<typeof import('../src/lib/dal/tickets')>('src/lib/dal/tickets.ts', {
        '@/lib/prisma': { prisma },
        '@/lib/dal/notifications': { createNotificationSafe: async () => {} },
        '@/lib/email': { sendTicketCommentEmail: async () => {}, sendTicketReceivedEmail: async () => {},
            sendTicketStatusEmail: async (_ticket: unknown, _recipient: string, oldLabel: string, newLabel: string) => { statusEmails.push({ oldLabel, newLabel }); } },
    });
    return { dal, ticket: () => ticket, comments: () => comments, statusEmails, db };
}

for (const role of ['client', 'client_admin']) {
    for (const status of ['closed', 'waiting']) {
        test(`${role}: rispondere a ${status} salva il commento e porta il ticket in corso`, async () => {
            const ctx = setup(role, status);
            const id = await ctx.dal.createTicketComment('ticket-1', 'cliente-1', 'Ho nuove informazioni');
            assert.equal(id, 'commento-1');
            assert.equal(ctx.comments()[0].content, 'Ho nuove informazioni');
            assert.equal(ctx.ticket().status, 'in_progress');
            assert.deepEqual(ctx.statusEmails, [{ oldLabel: status === 'closed' ? 'Chiuso' : 'In attesa', newLabel: 'In corso' }]);
        });
    }
    for (const status of ['open', 'in_progress']) {
        test(`${role}: un ticket ${status} mantiene il proprio stato dopo la risposta`, async () => {
            const ctx = setup(role, status);
            await ctx.dal.createTicketComment('ticket-1', 'cliente-1', 'Risposta');
            assert.equal(ctx.ticket().status, status);
            assert.equal(ctx.statusEmails.length, 0);
        });
    }
    test(`${role}: una risposta email su un ticket chiuso resta in corso`, async () => {
        const ctx = setup(role, 'closed');
        await ctx.dal.createTicketComment('ticket-1', 'cliente-1', 'Risposta email');
        // Il processore email richiede la riapertura sulla base dello stato letto prima del commento.
        await ctx.dal.updateTicketStatus('ticket-1', 'open', 'cliente-1', 'mario@example.test');
        assert.equal(ctx.ticket().status, 'in_progress');
        assert.equal(ctx.statusEmails.length, 1);
    });
}

for (const role of ['admin', 'manager', 'employee']) {
    for (const status of ['closed', 'waiting']) {
        test(`${role}: un commento interno non cambia ${status}`, async () => {
            const ctx = setup(role, status);
            await ctx.dal.createTicketComment('ticket-1', 'cliente-1', 'Commento interno');
            assert.equal(ctx.ticket().status, status);
        });
    }
}

test('la regola cliente non si applica alle issue di sviluppo', async () => {
    const ctx = setup('client', 'closed', 'development');
    await ctx.dal.createTicketComment('ticket-1', 'cliente-1', 'Risposta');
    assert.equal(ctx.ticket().status, 'closed');
});

test('un cambio stato fallito annulla anche il salvataggio del commento', async () => {
    const ctx = setup('client', 'waiting', 'support', true);
    await assert.rejects(ctx.dal.createTicketComment('ticket-1', 'cliente-1', 'Risposta'), /Cambio stato fallito/);
    assert.equal(ctx.comments().length, 0);
    assert.equal(ctx.ticket().status, 'waiting');
});

test('la riapertura email preesistente per gli utenti interni resta disponibile', async () => {
    const ctx = setup('employee', 'closed');
    await ctx.dal.createTicketComment('ticket-1', 'cliente-1', 'Risposta interna');
    await ctx.dal.updateTicketStatus('ticket-1', 'open', 'cliente-1', 'mario@example.test');
    assert.equal(ctx.ticket().status, 'open');
});

for (const role of ['client', 'client_admin']) {
    for (const status of ['closed', 'waiting']) {
        test(`la pipeline email completa gestisce ${role} su ${status}`, async () => {
            const ctx = setup(role, status);
            const processor = loadServerModule<typeof import('../src/lib/inbound/process')>('src/lib/inbound/process.ts', {
                '@/lib/prisma': { prisma: {
                    ...ctx.db,
                    profile: { ...ctx.db.profile, findFirst: async () => ({ id: 'cliente-1', role, clientId: 'azienda-1' }) },
                    inboundEmail: { create: async () => ({ id: 'email-1' }), update: async () => ({}) },
                } },
                '@/lib/dal/tickets': ctx.dal,
                '@/lib/dal/ticket-attachments': { storeTicketAttachment: async () => {} },
                './bot': { getInboundBotProfileId: async () => 'bot-1' },
                './text': inboundText,
            });
            const email: NormalizedInboundEmail = {
                provider: 'resend', providerEventId: 'evento-1', messageId: 'messaggio-1',
                fromEmail: 'mario@example.test', fromName: 'Mario Rossi', toEmails: ['support@ticket.nexvia.cloud'],
                subject: 'Re: [TKT-001] Richiesta', text: 'Ecco altre informazioni.', html: null,
                referenceMessageIds: [], headers: {}, attachments: [], receivedAt: new Date(),
            };
            const outcome = await processor.processInboundEmail(email);
            assert.equal(outcome.status, 'comment_added');
            assert.equal(ctx.comments().length, 1);
            assert.equal(ctx.ticket().status, 'in_progress');
            assert.equal(ctx.statusEmails.length, 1);
        });
    }
}

test('una modifica concorrente ad Aperto non viene sovrascritta dal commento', async () => {
    const ctx = setup('client', 'closed');
    const createComment = ctx.db.ticketComment.create;
    ctx.db.ticketComment.create = async query => {
        await ctx.db.ticket.update({ data: { status: 'open' } });
        return createComment(query);
    };
    await ctx.dal.createTicketComment('ticket-1', 'cliente-1', 'Nuova risposta');
    assert.equal(ctx.ticket().status, 'open');
    assert.equal(ctx.comments().length, 1);
    assert.equal(ctx.statusEmails.length, 0);
});

test('la pagina aggiorna lo stato dal server subito dopo l’invio della risposta', async () => {
    const source = ts.createSourceFile('page.tsx', readFileSync('src/app/(app)/tickets/[id]/page.tsx', 'utf8'), ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
    let callback: ts.Expression | undefined;
    function findCallback(node: ts.Node): void {
        if (ts.isVariableDeclaration(node) && node.name.getText(source) === 'handleSubmitComment') callback = node.initializer;
        ts.forEachChild(node, findCallback);
    }
    findCallback(source);
    assert.ok(callback);
    const compiled = ts.transpileModule(`const submit = ${callback.getText(source)};`, { compilerOptions: { target: ts.ScriptTarget.ES2020 } }).outputText;
    let visibleStatus = 'closed';
    let draft = 'Risposta';
    let saved = false;
    const submit = new Function('dependencies', `with (dependencies) { ${compiled}; return submit; }`)({
        newComment: draft, user: { id: 'cliente-1' }, ticketId: 'ticket-1', submittingComment: false, commentImagesUploading: false,
        setSubmittingComment: () => {}, createTicketComment: async () => { saved = true; },
        getTicketComments: async () => { assert.ok(saved); return []; },
        getTicketById: async () => { assert.ok(saved); return { status: 'in_progress' }; },
        setComments: () => {}, setTicket: (ticket: { status: string }) => { visibleStatus = ticket.status; },
        setNewComment: (value: string) => { draft = value; },
    });
    await submit();
    assert.equal(visibleStatus, 'in_progress');
    assert.equal(draft, '');
});
