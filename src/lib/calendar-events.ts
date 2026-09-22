import type { ActivityStatus } from './activities/domain';
import { ACTIVITY_TIME_ZONE } from './activities/domain';
import { formatInTimeZone } from 'date-fns-tz';

export type CalendarEvent =
    | {
        kind: 'activity';
        id: string;
        activityId: string;
        title: string;
        start: Date;
        end: Date;
        status: ActivityStatus;
        subtitle: string;
    }
    | {
        kind: 'leave';
        id: string;
        leaveId: string;
        title: string;
        start: Date;
        end: Date;
        leaveType: string;
    };

type CalendarActivityInput = {
    id: string;
    title: string;
    startAt: string;
    endAt: string;
    status: ActivityStatus;
    clientName: string | null;
    commessaName: string | null;
};

type CalendarLeaveInput = {
    id: string;
    type: string;
    status: string;
    startDate: string;
    endDate: string;
    requestorFirstName?: string;
    requestorLastName?: string;
};

export function buildCalendarEvents(
    activities: CalendarActivityInput[],
    leaves: CalendarLeaveInput[]
): CalendarEvent[] {
    const activityEvents: CalendarEvent[] = activities.map(activity => ({
        kind: 'activity',
        id: `activity-${activity.id}`,
        activityId: activity.id,
        title: activity.title,
        start: new Date(activity.startAt),
        end: new Date(activity.endAt),
        status: activity.status,
        subtitle: [activity.clientName, activity.commessaName].filter(Boolean).join(' · '),
    }));
    const leaveEvents: CalendarEvent[] = leaves
        .filter(leave => leave.status === 'approved')
        .map(leave => ({
            kind: 'leave',
            id: `leave-${leave.id}`,
            leaveId: leave.id,
            title: [leave.requestorFirstName, leave.requestorLastName].filter(Boolean).join(' ') || 'Assenza',
            start: new Date(`${leave.startDate}T00:00:00`),
            end: new Date(`${leave.endDate}T23:59:59`),
            leaveType: leave.type,
        }));
    return [...activityEvents, ...leaveEvents];
}

export function activityOccursOnCalendarDay(
    event: Extract<CalendarEvent, { kind: 'activity' }>,
    day: Date
): boolean {
    return formatInTimeZone(event.start, ACTIVITY_TIME_ZONE, 'yyyy-MM-dd') ===
        formatInTimeZone(day, ACTIVITY_TIME_ZONE, 'yyyy-MM-dd');
}
