import mongoose from 'mongoose';

export const MEDIUMS = ['film', 'music', 'music-video', 'soundtrack'];
export const STATUSES = ['concept', 'in-production', 'mastering', 'scheduled', 'released'];
export const CHANNELS = ['YouTube', 'Spotify', 'Apple Music', 'Vimeo', 'Festival', 'Social'];

const deliverableSchema = new mongoose.Schema(
  {
    id: { type: String, required: true, trim: true },
    label: { type: String, required: true, trim: true, maxlength: 200 },
    completed: { type: Boolean, required: true, default: false },
  },
  { _id: false },
);

const releaseSchema = new mongoose.Schema(
  {
    catalogCode: {
      type: String,
      required: true,
      unique: true,
      trim: true,
      uppercase: true,
      match: [/^SF-\d{3,}$/, 'Catalog code must look like SF-001.'],
    },
    title: { type: String, required: true, trim: true, maxlength: 200 },
    medium: { type: String, required: true, enum: MEDIUMS },
    status: { type: String, required: true, enum: STATUSES },
    lead: { type: String, trim: true, maxlength: 120, default: '' },
    targetDate: {
      type: String,
      required: true,
      match: [/^\d{4}-\d{2}-\d{2}$/, 'Target date must use YYYY-MM-DD.'],
    },
    channels: {
      type: [{ type: String, enum: CHANNELS }],
      default: [],
    },
    aiTools: {
      type: [{ type: String, trim: true, maxlength: 120 }],
      default: [],
    },
    deliverables: {
      type: [deliverableSchema],
      default: [],
    },
    coverVariant: { type: Number, required: true, min: 0, validate: Number.isInteger },
    notes: { type: String, default: '', maxlength: 5000 },
  },
  {
    timestamps: true,
    versionKey: false,
    toJSON: {
      transform(_doc, ret) {
        ret.id = ret._id.toString();
        delete ret._id;
        return ret;
      },
    },
  },
);

releaseSchema.index({ targetDate: 1 });

export const Release = mongoose.model('Release', releaseSchema);
