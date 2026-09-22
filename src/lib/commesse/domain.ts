export type CommessaCoreInput = {
    clientId: string;
    name: string;
    allowsTravel: boolean;
    billable: boolean;
};

export function validateCommessaInput(input: CommessaCoreInput): CommessaCoreInput {
    const clientId = input.clientId.trim();
    const name = input.name.trim();

    if (!clientId) {
        throw new Error('Il cliente è obbligatorio');
    }
    if (!name) {
        throw new Error('Il nome della commessa è obbligatorio');
    }

    return {
        clientId,
        name,
        allowsTravel: Boolean(input.allowsTravel),
        billable: Boolean(input.billable),
    };
}
