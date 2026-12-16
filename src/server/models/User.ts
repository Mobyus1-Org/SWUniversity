import { Schema, model, models, type Model } from "mongoose";

export type UserRole = "user" | "admin";

export type UserDocument = {
  username: string;
  email: string;
  passwordHash: string;
  passwordPepperVersion?: string;
  role: UserRole;
  /** Override of the per-user undeployed-puzzle limit; absent = default. Set directly in Mongo. */
  puzzleCap?: number;
  createdAt: Date;
  updatedAt: Date;
};

const userSchema = new Schema<UserDocument>(
  {
    username: {
      type: String,
      required: true,
      trim: true,
      minlength: 3,
      maxlength: 32,
    },
    email: {
      type: String,
      required: true,
      trim: true,
      lowercase: true,
      maxlength: 254,
    },
    passwordHash: {
      type: String,
      required: true,
    },
    passwordPepperVersion: {
      type: String,
      required: false,
      trim: true,
    },
    puzzleCap: { type: Number, min: 0 },
    role: {
      type: String,
      enum: ["user", "admin"],
      default: "user",
      required: true,
    },
  },
  {
    timestamps: true,
  },
);

userSchema.index({ username: 1 }, { unique: true });

export const UserModel = (models.User as Model<UserDocument>) || model<UserDocument>("User", userSchema);
