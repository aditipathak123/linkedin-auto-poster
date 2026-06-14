import mongoose from 'mongoose';

const { Schema, model, Types } = mongoose;

const styleMemorySchema = new Schema(
  {
    userId: { type: Types.ObjectId, ref: 'User', required: true, index: true },
    content: { type: String, required: true },
    source: {
      type: String,
      enum: ['manual-linkedin-post', 'app-generated-post'],
      default: 'manual-linkedin-post',
    },
    embedding: [Number],
    tags: [String],
    postedAt: Date,
  },
  { timestamps: true }
);

styleMemorySchema.index({ userId: 1, createdAt: -1 });

export default model('StyleMemory', styleMemorySchema);
