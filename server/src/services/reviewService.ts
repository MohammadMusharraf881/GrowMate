import { Types } from 'mongoose';
import { Review } from '../models/Review.js';
import { Project } from '../models/Project.js';
import { TeamMembership } from '../models/TeamMembership.js';
import { AppError } from '../utils/AppError.js';
import { assertValidObjectId } from '../utils/objectId.js';

export interface CreateReviewInput {
  projectId: string;
  revieweeId: string;
  overallRating: number;
  communicationRating: number;
  reliabilityRating: number;
  contributionRating: number;
  collaborationRating: number;
  comment: string;
}

async function computeReviewStats(match: Record<string, unknown>) {
  const agg = await Review.aggregate<{
    avgOverall: number;
    avgCommunication: number;
    avgReliability: number;
    avgContribution: number;
    avgCollaboration: number;
    count: number;
  }>([
    { $match: { ...match, status: 'approved' } },
    {
      $group: {
        _id: null,
        avgOverall: { $avg: '$overallRating' },
        avgCommunication: { $avg: '$communicationRating' },
        avgReliability: { $avg: '$reliabilityRating' },
        avgContribution: { $avg: '$contributionRating' },
        avgCollaboration: { $avg: '$collaborationRating' },
        count: { $sum: 1 },
      },
    },
  ]);

  if (agg.length === 0) {
    return {
      averageRating: null,
      reviewCount: 0,
      breakdown: {
        communication: null,
        reliability: null,
        contribution: null,
        collaboration: null,
      },
    };
  }

  const row = agg[0];
  if (!row) {
    return {
      averageRating: null,
      reviewCount: 0,
      breakdown: {
        communication: null,
        reliability: null,
        contribution: null,
        collaboration: null,
      },
    };
  }
  return {
    averageRating: Math.round(row.avgOverall * 10) / 10,
    reviewCount: row.count,
    breakdown: {
      communication: Math.round(row.avgCommunication * 10) / 10,
      reliability: Math.round(row.avgReliability * 10) / 10,
      contribution: Math.round(row.avgContribution * 10) / 10,
      collaboration: Math.round(row.avgCollaboration * 10) / 10,
    },
  };
}

export async function createReview(reviewerId: string, input: CreateReviewInput) {
  assertValidObjectId(input.projectId, 'project ID');
  assertValidObjectId(input.revieweeId, 'collaborator ID');

  if (reviewerId === input.revieweeId) {
    throw new AppError('You cannot review yourself', 400, 'SELF_REVIEW_FORBIDDEN');
  }

  const project = await Project.findById(input.projectId);
  if (!project) {
    throw new AppError('Project not found', 404, 'PROJECT_NOT_FOUND');
  }
  if (project.status !== 'completed') {
    throw new AppError(
      'Reviews can only be submitted after the project is completed',
      400,
      'PROJECT_NOT_COMPLETED'
    );
  }

  const [reviewerMember, revieweeMember] = await Promise.all([
    TeamMembership.findOne({ projectId: project._id, userId: reviewerId, status: 'active' }),
    TeamMembership.findOne({ projectId: project._id, userId: input.revieweeId, status: 'active' }),
  ]);

  if (!reviewerMember || !revieweeMember) {
    throw new AppError(
      'Only collaborators who participated in this completed project can review one another',
      403,
      'NOT_PROJECT_COLLABORATOR'
    );
  }

  const existing = await Review.findOne({
    projectId: project._id,
    reviewerId,
    revieweeId: input.revieweeId,
  });
  if (existing) {
    throw new AppError(
      'You have already submitted a review for this collaborator on this project',
      409,
      'DUPLICATE_REVIEW'
    );
  }

  const review = await Review.create({
    projectId: project._id,
    reviewerId,
    revieweeId: input.revieweeId,
    overallRating: input.overallRating,
    communicationRating: input.communicationRating,
    reliabilityRating: input.reliabilityRating,
    contributionRating: input.contributionRating,
    collaborationRating: input.collaborationRating,
    comment: input.comment.trim(),
    status: 'approved',
  });

  return Review.findById(review._id)
    .populate('reviewerId', 'name avatarUrl')
    .populate('revieweeId', 'name avatarUrl')
    .populate('projectId', 'title')
    .lean();
}

export async function getUserReviews(userId: string) {
  assertValidObjectId(userId, 'user ID');
  const [reviews, stats] = await Promise.all([
    Review.find({ revieweeId: userId, status: 'approved' })
      .populate('reviewerId', 'name avatarUrl')
      .populate('projectId', 'title category')
      .sort({ createdAt: -1 })
      .lean(),
    computeReviewStats({ revieweeId: new Types.ObjectId(userId) }),
  ]);
  return { reviews, stats };
}

export async function getProjectReviews(projectId: string) {
  assertValidObjectId(projectId, 'project ID');
  const [reviews, stats] = await Promise.all([
    Review.find({ projectId, status: 'approved' })
      .populate('reviewerId', 'name avatarUrl')
      .populate('revieweeId', 'name avatarUrl')
      .sort({ createdAt: -1 })
      .lean(),
    computeReviewStats({ projectId: new Types.ObjectId(projectId) }),
  ]);
  return { reviews, stats };
}

export async function reportReview(reviewId: string, reporterId: string) {
  assertValidObjectId(reviewId, 'review ID');
  const review = await Review.findById(reviewId);
  if (!review) {
    throw new AppError('Review not found', 404, 'REVIEW_NOT_FOUND');
  }
  if (review.reportedBy.some((id) => id.toString() === reporterId)) {
    throw new AppError('You have already reported this review', 409, 'ALREADY_REPORTED');
  }
  review.reportedBy.push(new Types.ObjectId(reporterId));
  review.reportCount += 1;
  if (review.reportCount >= 3) {
    review.status = 'hidden';
  }
  await review.save();
  return { reportCount: review.reportCount, status: review.status };
}
