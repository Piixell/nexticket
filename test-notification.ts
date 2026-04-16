import { prisma } from './src/lib/prisma';

async function test() {
    console.log("Starting test...");
    try {
        const ticket = await prisma.ticket.findFirst();
        const users = await prisma.profile.findMany();
        if (!ticket || users.length < 2) return console.log("Init failed");

        const targetUser = users.find(u => u.id !== ticket.creatorId);
        if (!targetUser) return console.log("No target user found");

        console.log(`Target userId: ${targetUser.id}`);

        const message = `Test notification`;

        const notification = await prisma.notification.create({
            data: {
                userId: targetUser.id,
                type: 'comment_added',
                title: `Nuovo commento su ${ticket.code}`,
                message,
                link: `/tickets/${ticket.id}`,
                metadata: { ticket_id: ticket.id, comment_id: 'test' },
            }
        });

        console.log("✅ Success!", notification);
    } catch(err) {
        console.error("❌ Failed:", err);
    }
}
test();
