const { Review } = require('../../models');
const { migrateLegacyReviews } = require('../../services/reviewService');

async function up({ dryRun = false } = {}) {
  return migrateLegacyReviews({ ReviewModel: Review, dryRun });
}

module.exports = {
  id: '001-review-moderation-upgrade',
  description: 'Backfill existing guest reviews with status, isRead=true, deletedAt=null, and booking verification integrity while preserving ratings and approvals.',
  up
};
