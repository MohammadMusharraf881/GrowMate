import bcrypt from 'bcryptjs';
import { connectDatabase, disconnectDatabase } from '../config/db.js';
import { env } from '../config/env.js';
import { User } from '../models/User.js';
import { Project } from '../models/Project.js';
import { TeamMembership } from '../models/TeamMembership.js';
import { Milestone } from '../models/Milestone.js';

async function seed(): Promise<void> {
  if (env.NODE_ENV === 'production') {
    throw new Error('Refusing to run dev seed script in production');
  }

  await connectDatabase();

  const existingCount = await Project.countDocuments();
  if (existingCount > 0) {
    console.info('Database already contains projects. Skipping seed.');
    await disconnectDatabase();
    return;
  }

  const passwordHash = await bcrypt.hash('Growmate123!', 12);

  const [maya, alex] = await User.create([
    {
      name: 'Maya Lin',
      email: 'maya@growmate.dev',
      passwordHash,
      bio: 'Product designer and community builder passionate about local sustainability tools.',
      experienceLevel: 'intermediate',
      skills: ['UI Design', 'Product Strategy', 'Figma'],
      interests: ['Sustainability', 'Civic Tech', 'Design Systems'],
    },
    {
      name: 'Alex Rivera',
      email: 'alex@growmate.dev',
      passwordHash,
      bio: 'Full-stack TypeScript developer learning geospatial web apps.',
      experienceLevel: 'intermediate',
      skills: ['React', 'TypeScript', 'Node.js'],
      interests: ['Maps', 'Open Source', 'Web Apps'],
    },
  ]);

  const [compostProject, showcaseProject] = await Project.create([
    {
      organizerId: maya!._id,
      title: 'Neighborhood Composting Map',
      description:
        'An interactive community map helping residents locate neighborhood compost drop-off points, garden hubs, and volunteer pickup schedules.',
      category: 'community',
      requiredSkills: ['React', 'TypeScript', 'Copywriting'],
      expectedDuration: '4 weeks',
      teamSize: 4,
      activeMemberCount: 2,
      status: 'open',
    },
    {
      organizerId: alex!._id,
      title: 'Open-Source Study Timer & Focus Log',
      description:
        'A minimal, distraction-free Pomodoro and session reflection web app built for study groups.',
      category: 'technology',
      requiredSkills: ['React', 'CSS', 'UX Writing'],
      expectedDuration: '3 weeks',
      teamSize: 3,
      activeMemberCount: 2,
      status: 'completed',
      outcomeSummary:
        'Shipped v1 with keyboard shortcuts, customizable intervals, and local session export used by 40+ beta learners.',
      outcomeUrl: 'https://github.com/example/focus-log',
      completedAt: new Date(),
    },
  ]);

  await TeamMembership.create([
    { projectId: compostProject!._id, userId: maya!._id, role: 'organizer', status: 'active' },
    { projectId: compostProject!._id, userId: alex!._id, role: 'member', status: 'active' },
    { projectId: showcaseProject!._id, userId: alex!._id, role: 'organizer', status: 'active' },
    { projectId: showcaseProject!._id, userId: maya!._id, role: 'member', status: 'active' },
  ]);

  await Milestone.create([
    {
      projectId: compostProject!._id,
      title: 'Finalize map data schema & drop-off categories',
      description: 'Define JSON structure for community hubs and hours.',
      status: 'done',
      assigneeId: maya!._id,
      createdBy: maya!._id,
      completedAt: new Date(),
    },
    {
      projectId: compostProject!._id,
      title: 'Build interactive neighborhood map view',
      description: 'Implement filterable markers and mobile drawer.',
      status: 'in_progress',
      assigneeId: alex!._id,
      createdBy: maya!._id,
    },
  ]);

  console.info('Seeded development users, projects, memberships, and milestones.');
  await disconnectDatabase();
}

void seed();
