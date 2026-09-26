import assert from 'node:assert/strict';
import test from 'node:test';
import {
    clientAuthorLabel,
    taskCommentNotice,
    taskCommentRecipients,
    notificationEmailHeaders,
} from '../src/lib/commesse/task-notifications';

test('il commento cliente raggiunge i referenti o i responsabili di riserva', () => {
    assert.deepEqual(taskCommentRecipients('client', 'u1', ['u2', 'u2'], ['u3'], ['u4']), ['u2']);
    assert.deepEqual(taskCommentRecipients('client_admin', 'u1', [], ['u3'], ['u4', 'u4']), ['u4']);
});

test('il commento Nexvia raggiunge tutti gli utenti cliente tranne l’autore', () => {
    assert.deepEqual(taskCommentRecipients('employee', 'u1', ['u2'], ['u3', 'u1', 'u3'], ['u4']), ['u3']);
});

test('la vista cliente nasconde i tecnici non indicati come referenti', () => {
    assert.equal(clientAuthorLabel({ firstName: 'Mario', lastName: 'Rossi', isPublicContact: false }), 'Nexvia');
    assert.equal(clientAuthorLabel({ firstName: 'Mario', lastName: 'Rossi', isPublicContact: true }), 'Mario Rossi');
});

test('la notifica contiene un link alla Task e nessun testo del commento', () => {
    const notice = taskCommentNotice('commessa-1', 'COM-2026-001', 'task-1', 'Analisi');
    assert.equal(notice.link, '/commesse/commessa-1?task=task-1');
    assert.equal(notice.metadata.notification_origin, 'commessa_task');
    assert.equal(JSON.stringify(notice).includes('corpo riservato'), false);
});

test('le email Task non rispondono alla casella di ingestione ticket', () => {
    const headers = notificationEmailHeaders('commessa_task', 'Supporto <support@nexvia.cloud>', 'support@ticket.nexvia.cloud');
    assert.equal(headers.replyTo, 'noreply@nexvia.cloud');
    assert.equal(headers.from, 'NexTicket <noreply@nexvia.cloud>');
});
