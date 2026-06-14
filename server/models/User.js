import mongoose from 'mongoose';

const { Schema, model } = mongoose;

const userSchema = new Schema(
  {
    linkedinId: { type: String, required: true, unique: true },
    name: String,
    email: String,
    accessToken: String,
    postingMode: { type: String, enum: ['auto-post', 'ask-first'], default: 'ask-first' },
    postingIntervalDays: { type: Number, min: 1, max: 30, default: 7 },
    postingTime: { type: String, default: '21:00' },
    postingTimezone: { type: String, default: 'Asia/Kolkata' },
    lastScheduledPostAt: Date,
    githubUsername: String,
    leetcodeUsername: String,
    codeforcesHandle: String,
    codechefUsername: String,
    hackerrankUsername: String,
    gfgUsername: String,
    atcoderUsername: String,
    kaggleUsername: String,
  },
  { timestamps: true }
);

export default model('User', userSchema);
