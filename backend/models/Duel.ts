import mongoose, { Schema, Document } from 'mongoose';
import { ISavedProblem } from './GameSession';

export interface IDuel extends Document {
  code: string;
  problem: ISavedProblem;
  creatorId: mongoose.Types.ObjectId | string;
  opponentId?: mongoose.Types.ObjectId | string;
  status: 'WAITING' | 'ACTIVE' | 'FINISHED';
  createdAt: Date;
  updatedAt: Date;
}

const DuelSchema = new Schema<IDuel>(
  {
    code: { type: String, required: true, unique: true, index: true },
    problem: {
      id: { type: String, required: true },
      title: { type: String, required: true },
      description: { type: String, required: true },
      category: { type: String, default: 'Duel' },
      difficulty: { type: String, default: 'intermediate' },
      constraints: { type: [String], default: [] },
      bonusObjectives: { type: [String], default: [] },
    },
    creatorId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    opponentId: { type: Schema.Types.ObjectId, ref: 'User' },
    status: {
      type: String,
      enum: ['WAITING', 'ACTIVE', 'FINISHED'],
      default: 'WAITING',
    },
  },
  { timestamps: true }
);

export default mongoose.models.Duel ||
  mongoose.model<IDuel>('Duel', DuelSchema);
