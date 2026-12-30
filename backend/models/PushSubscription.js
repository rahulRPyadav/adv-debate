import mongoose from "mongoose";

const pushSubscriptionSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },

    endpoint: {
      type: String,
      required: true,
      maxlength: 2048,
      select: false,
    },

    endpointHash: {
      type: String,
      required: true,
      unique: true,
      minlength: 64,
      maxlength: 64,
    },

    keys: {
      p256dh: {
        type: String,
        required: true,
        maxlength: 256,
        select: false,
      },

      auth: {
        type: String,
        required: true,
        maxlength: 128,
        select: false,
      },
    },

    expirationTime: {
      type: Date,
      default: null,
    },

    sessionVersion: {
      type: Number,
      required: true,
      default: 0,
      min: 0,
    },

  },
  {
    timestamps: true,
  }
);

// Automatically remove expired subscriptions
pushSubscriptionSchema.index(
  { expirationTime: 1 },
  { expireAfterSeconds: 0 }
);

export default mongoose.model(
  "PushSubscription",
  pushSubscriptionSchema
);