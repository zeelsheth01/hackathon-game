import mongoose, { Schema, Document } from 'mongoose';

export interface IProblemStatement extends Document {
  title: string;
  description: string;
  stack: string;
  pace: string;
}

const ProblemStatementSchema = new Schema<IProblemStatement>({
  title: { type: String, required: true },
  description: { type: String, required: true },
  stack: { type: String, required: true },
  pace: { type: String, required: true },
});

export const ProblemStatement =
  mongoose.models.ProblemStatement ||
  mongoose.model<IProblemStatement>('ProblemStatement', ProblemStatementSchema);

export interface ISavedProblem {
  id: string;
  title: string;
  description: string;
  category: string;
  difficulty: string;
  constraints: string[];
  bonusObjectives: string[];
}

export interface IGameSession extends Document {
  userId: mongoose.Types.ObjectId | string;
  stack: string;
  pace: string;
  problemId?: mongoose.Types.ObjectId | string;
  problem?: ISavedProblem;
  githubRepoUrl?: string;
  githubRepoName?: string;
  currentScore: number;
  analysisResult?: string;
  status: string;
  createdAt: Date;
  updatedAt: Date;
}

const SavedProblemSchema = new Schema<ISavedProblem>(
  {
    id: { type: String, required: true },
    title: { type: String, required: true },
    description: { type: String, required: true },
    category: { type: String, default: 'Hackathon' },
    difficulty: { type: String, default: 'intermediate' },
    constraints: { type: [String], default: [] },
    bonusObjectives: { type: [String], default: [] },
  },
  { _id: false }
);

const GameSessionSchema = new Schema<IGameSession>(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    stack: { type: String, default: 'General' },
    pace: { type: String, default: 'MEDIUM' },
    problemId: { type: Schema.Types.ObjectId, ref: 'ProblemStatement' },
    problem: { type: SavedProblemSchema, required: false },
    githubRepoUrl: { type: String },
    githubRepoName: { type: String },
    currentScore: { type: Number, default: 0 },
    analysisResult: { type: String },
    status: { type: String, default: 'IN_PROGRESS' },
  },
  { timestamps: true }
);

export default mongoose.models.GameSession ||
  mongoose.model<IGameSession>('GameSession', GameSessionSchema);
