import mongoose from 'mongoose';

const { Schema, model } = mongoose;

const UserSchema = new Schema({
  email: { type: String, required: true, unique: true, lowercase: true, trim: true },
  passwordHash: { type: String, required: true },
  name: { type: String, required: true },
  role: { type: String, enum: ['fan', 'admin'], default: 'fan' },
}, { timestamps: true });

const MatchSchema = new Schema({
  _id: { type: String },
  teams: { type: [String], validate: v => v.length === 2 },
  status: { type: String, enum: ['scheduled', 'live', 'ended'], default: 'live' },
  startedAt: { type: Date, default: Date.now },
  currentInnings: { type: Number, default: 1 },
  currentOver: { type: Number, default: 0 },
  nextSeq: { type: Number, default: 1 },
}, { timestamps: true });

const BallSchema = new Schema({
  matchId: { type: String, required: true, index: true },
  seq: { type: Number, required: true },
  innings: Number,
  over: Number,
  ballInOver: Number,
  legal: { type: Boolean, default: true },
  runs: { type: Number, default: 0 },
  extras: { type: String, default: null },
  wicket: { type: Boolean, default: false },
  batter: String,
  bowler: String,
  commentary: { type: String, default: null },
  createdAt: { type: Date, default: Date.now },
});
BallSchema.index({ matchId: 1, seq: 1 }, { unique: true });

const PredictionSchema = new Schema({
  matchId: { type: String, required: true },
  userId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  innings: Number,
  over: Number,
  bucket: { type: String, enum: ['0-5', '6-10', '11+'] },
  points: { type: Number, default: 0 },
  scored: { type: Boolean, default: false },
  lockedAt: { type: Date, default: Date.now },
});
PredictionSchema.index({ matchId: 1, userId: 1, innings: 1, over: 1 }, { unique: true });

const ChatMessageSchema = new Schema({
  matchId: { type: String, required: true, index: true },
  userId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  name: String,
  text: String,
  blocked: { type: Boolean, default: false },
  createdAt: { type: Date, default: Date.now },
});

export const User = model('User', UserSchema);
export const Match = model('Match', MatchSchema);
export const Ball = model('Ball', BallSchema);
export const Prediction = model('Prediction', PredictionSchema);
export const ChatMessage = model('ChatMessage', ChatMessageSchema);
