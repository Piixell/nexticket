const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function test() {
    console.log("Starting test...");
    
    // Pick the first ticket created by the seed
    const ticket = await prisma.ticket.findFirst({ include: { assignee: true, creator: true } });
    if (!ticket) return console.log("No ticket found");

    console.log(`Testing with ticket ${ticket.code}`);
    console.log(`Creator: ${ticket.creatorId}, Assignee: ${ticket.assigneeId}`);

    // If both are same or assignee is null, let's fix it for the test
    let testUserId = null;
    const users = await prisma.profile.findMany();
    const otherUser = users.find(u => u.id !== ticket.creatorId);
    if (!otherUser) return console.log("No other user to assign");

    await prisma.ticket.update({ where: { id: ticket.id }, data: { assigneeId: otherUser.id }});
    testUserId = otherUser.id;

    console.log(`Ticket assigned to ${otherUser.email}`);

    // Let the creator write a comment to trigger a notification for the assignee
    const authorId = ticket.creatorId;

    try {
        console.log(`Simulating createTicketComment from author ${authorId}...`);
        
        // Simulating the exact payload from src/lib/dal/tickets.ts
        const content = "Test comment";
        const metadata = { ticket_id: ticket.id, ticket_code: ticket.code, comment_id: 'test-comment-uuid', author_id: authorId };
        
        const message = `Someone ha risposto: ${content}`;

        const notification = await prisma.notification.create({
            data: {
                userId: testUserId,
                type: 'comment_added',
                title: `Nuovo commento su ${ticket.code}`,
                message,
                link: `/tickets/${ticket.id}`,
                metadata,
            }
        });

        console.log("Notification created successfully!", notification);

    } catch(err) {
        console.error("FAILED to create notification:", err);
    }

    await prisma.$disconnect();
}
test();
