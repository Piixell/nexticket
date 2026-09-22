import assert from 'node:assert/strict';
import test from 'node:test';

import { activityHoursFromMinutes, getActivityReportTotals } from '../src/lib/activities/report';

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
