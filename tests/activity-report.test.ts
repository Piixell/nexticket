import assert from 'node:assert/strict';
import test from 'node:test';

import {
    activityHoursFromMinutes,
    getActivityReportTotals,
    groupActivitiesByCommessa,
} from '../src/lib/activities/report';

test('conteggia tutti gli stati e usa la fatturabilità corrente della commessa', () => {
    const totals = getActivityReportTotals([
        { durationMinutes: 60, status: 'open', commessaBillable: true, travel: false },
        { durationMinutes: 90, status: 'planned', commessaBillable: false, travel: true },
        { durationMinutes: 30, status: 'closed', commessaBillable: true, travel: false },
    ]);
    assert.deepEqual(totals, {
        totalMinutes: 180,
        billableMinutes: 90,
        nonBillableMinutes: 90,
        travelCount: 1,
        activityCount: 3,
    });
});

test('usa la stessa conversione minuti/ore del totale materializzato sul ticket', () => {
    assert.equal(activityHoursFromMinutes(150), 2.5);
});

test('raggruppa il consuntivo per commessa', () => {
    const groups = groupActivitiesByCommessa([
        { durationMinutes: 60, status: 'open', commessaBillable: true, travel: false, commessaId: 'c1', commessaCode: 'A-1', commessaName: 'Assistenza', creatorId: 'u1' },
        { durationMinutes: 30, status: 'closed', commessaBillable: true, travel: false, commessaId: 'c1', commessaCode: 'A-1', commessaName: 'Assistenza', creatorId: 'u2' },
        { durationMinutes: 15, status: 'planned', commessaBillable: false, travel: false, commessaId: 'c2', commessaCode: 'B-1', commessaName: 'Interna', creatorId: 'u1' },
    ]);

    assert.deepEqual(groups.map(group => ({
        id: group.commessaId,
        minutes: group.totalMinutes,
        billable: group.billableMinutes,
        operators: group.operatorCount,
    })), [
        { id: 'c1', minutes: 90, billable: 90, operators: 2 },
        { id: 'c2', minutes: 15, billable: 0, operators: 1 },
    ]);
});
