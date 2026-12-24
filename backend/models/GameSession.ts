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

export interface IScoreBreakdown {
  innovation: number;
  execution: number;
  design: number;
  pitch: number;
  bonus: number;
}

export interface IJudgeVerdict {
  id: string;
  name: string;
  role: string;
  persona: 'architect' | 'vc' | 'reviewer';
  score: number;
  verdict: string;
  highlight: string;
}

export interface IScoreHistoryItem {
  commitSha?: string;
  commitMessage?: string;
  totalScore: number;
  breakdown: IScoreBreakdown;
  scoredAt: Date;
}

export interface ITwistEvent {
  id: string;
  title: string;
  description: string;
  bonusPoints: number;
  type: 'twist' | 'scope_creep' | 'crisis';
  completed: boolean;
  triggeredAt: Date;
}

export interface IPitchDraft {
  elevatorPitch: string;
  readmeCritique: string;
  devpostBullets: string[];
}

export interface IRepoSignals {
  hasReadme: boolean;
  hasTests: boolean;
  hasCI: boolean;
  hasLicense: boolean;
  typescriptRatio: number;
  commitCount: number;
  fileCount: number;
  primaryLanguage: string;
  stars: number;
  forks: number;
  qualityScore: number;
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
  lastScoreBreakdown?: IScoreBreakdown;
  analysisResult?: string;
  judges?: IJudgeVerdict[];
  scoreHistory?: IScoreHistoryItem[];
  twistEvent?: ITwistEvent;
  pitchDraft?: IPitchDraft;
  repoSignals?: IRepoSignals;
  webhookToken?: string;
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

const ScoreBreakdownSchema = new Schema<IScoreBreakdown>(
  {
    innovation: { type: Number, default: 0 },
    execution: { type: Number, default: 0 },
    design: { type: Number, default: 0 },
    pitch: { type: Number, default: 0 },
    bonus: { type: Number, default: 0 },
  },
  { _id: false }
);

const JudgeVerdictSchema = new Schema<IJudgeVerdict>(
  {
    id: { type: String, required: true },
    name: { type: String, required: true },
    role: { type: String, required: true },
    persona: { type: String, enum: ['architect', 'vc', 'reviewer'], required: true },
    score: { type: Number, required: true },
    verdict: { type: String, required: true },
    highlight: { type: String, default: '' },
  },
  { _id: false }
);

const ScoreHistorySchema = new Schema<IScoreHistoryItem>(
  {
    commitSha: { type: String },
    commitMessage: { type: String },
    totalScore: { type: Number, required: true },
    breakdown: { type: ScoreBreakdownSchema, required: true },
    scoredAt: { type: Date, default: Date.now },
  },
  { _id: false }
);

const TwistEventSchema = new Schema<ITwistEvent>(
  {
    id: { type: String, required: true },
    title: { type: String, required: true },
    description: { type: String, required: true },
    bonusPoints: { type: Number, default: 30 },
    type: { type: String, enum: ['twist', 'scope_creep', 'crisis'], default: 'twist' },
    completed: { type: Boolean, default: false },
    triggeredAt: { type: Date, default: Date.now },
  },
  { _id: false }
);

const PitchDraftSchema = new Schema<IPitchDraft>(
  {
    elevatorPitch: { type: String, default: '' },
    readmeCritique: { type: String, default: '' },
    devpostBullets: { type: [String], default: [] },
  },
  { _id: false }
);

const RepoSignalsSchema = new Schema<IRepoSignals>(
  {
    hasReadme: { type: Boolean, default: false },
    hasTests: { type: Boolean, default: false },
    hasCI: { type: Boolean, default: false },
    hasLicense: { type: Boolean, default: false },
    typescriptRatio: { type: Number, default: 0 },
    commitCount: { type: Number, default: 0 },
    fileCount: { type: Number, default: 0 },
    primaryLanguage: { type: String, default: 'Unknown' },
    stars: { type: Number, default: 0 },
    forks: { type: Number, default: 0 },
    qualityScore: { type: Number, default: 0 },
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
    lastScoreBreakdown: { type: ScoreBreakdownSchema, required: false },
    analysisResult: { type: String },
    judges: { type: [JudgeVerdictSchema], default: [] },
    scoreHistory: { type: [ScoreHistorySchema], default: [] },
    twistEvent: { type: TwistEventSchema, required: false },
    pitchDraft: { type: PitchDraftSchema, required: false },
    repoSignals: { type: RepoSignalsSchema, required: false },
    webhookToken: { type: String, sparse: true, index: true },
    status: { type: String, default: 'IN_PROGRESS' },
  },
  { timestamps: true }
);

export default mongoose.models.GameSession ||
  mongoose.model<IGameSession>('GameSession', GameSessionSchema);
