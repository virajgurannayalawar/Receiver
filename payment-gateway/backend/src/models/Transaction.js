const mongoose = require('mongoose');
const statusHistorySchema = new mongoose.Schema(
  {
    state: {
      type: String,
      enum: ['PENDING', 'SUCCESS', 'FAILED'],
      default: 'PENDING',
      required: true,
    },
  },
  {
    timestamps: true, // Adds createdAt and updatedAt to each status entry
    _id: false,       //  keeping each entry clean without an extra _id
  }
);
const transactionSchema = new mongoose.Schema(
  {
    pickupId: {
      type: String,
      required: true,
      trim: true,
      unique: true,
      index: true,
    },
    amount: {
      type: Number,
      required: true,
    },
    currency: {
      type: String,
      default: 'INR',
    },
    status: {
      type:[ statusHistorySchema],
      default:()=>[{state:"PENDING"}]

    },
  },
  {
    timestamps: true,
  }
);

module.exports = mongoose.model('Transaction', transactionSchema);
