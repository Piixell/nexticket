import { prisma } from './src/lib/prisma';

async function testGetProfiles() {
    try {
        console.log('Testing getProfiles...');
        const profiles = await prisma.profile.findMany({
            orderBy: { firstName: 'asc' },
        });
        console.log('Profiles found:', profiles.length);
        console.log('First profile:', profiles[0]);
    } catch (error) {
        console.error('Error:', error);
    } finally {
        await prisma.$disconnect();
    }
}

testGetProfiles();