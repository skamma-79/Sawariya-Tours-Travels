const mongoose = require('mongoose');

const adminNotificationSchema = new mongoose.Schema({
  type: {
    type: String,
    enum: ['new_review', 'system'],
    default: 'new_review',
    index: true
  },
  reviewId: { type: mongoose.Schema.Types.ObjectId, ref: 'Review', index: true, default: null },
  title: { type: String, required: true, trim: true, maxlength: 160 },
  message: { type: String, required: true, trim: true, maxlength: 320 },
  dedupeKey: { type: String, trim: true, unique: true, sparse: true },
  isRead: { type: Boolean, default: false, index: true },
  readAt: { type: Date, default: null }
}, {
  timestamps: true
});

adminNotificationSchema.index({ isRead: 1, createdAt: -1 });

module.exports = mongoose.models.AdminNotification || mongoose.model('AdminNotification', adminNotificationSchema);
