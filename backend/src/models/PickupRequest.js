import mongoose from "mongoose";
const  MilestoneLocationSchema= new mongoose.Schema(
  {
    type: {
      type: String,
      enum: ["Point"],
      default: "Point",
      required: true,
    },
    coordinates: {
      type: [Number], 
      required: true,
    },
     
  },
  { _id: false }  
);
const PickUp = new mongoose.Schema({
  requester_id: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  }, 
  receiver_id: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    default: null
  },
  status: {
    type: String,
    enum: ["REQUESTED", 'ACCEPTED', 'PICKED', 'ARRIVED', 'DELIVERED', 'CANCELLED', 'DISPUTED', 'PAID'],
    default: 'REQUESTED',
    uppercase: true,
    trim: true
  },
  details: {
    vendor: {
      type: String,
      required: [true, 'Vendor name is required'],
      trim: true
    },
    delivery_partner: {
      type: String,
      required: [true, 'deliviery partenr name is required'],
      trim: true
    },
    item_name: {
      type: String,
      required: [true, 'item name is required'],
      trim: true
    },
    item_weight: {
      type: Number,
      required: [true, 'item weight is required'],
      trim: true
    },
    arrival_time: {
      type: Number,
      required: [true, 'arrival time is required'],
      trim: true
    },
    block: {
      type: String,
      required: [true, 'block name is required'],
      trim: true
    },
    floor: {
      type: String,
      required: [true, 'floor name is required'],
      trim: true
    },
    room: {
      type: String,
      required: [true, 'room name is required'],
      trim: true
    },
    blockLocation:{
      type: {
        type: String,
        enum: ['Point'],
        default: 'Point'
      },
      coordinates: {
        type: [Number],
        required: true
      }
    },
 
    MilestoneLocation: {
  assignedAt: MilestoneLocationSchema,
  pickedAt: MilestoneLocationSchema,
  arrivedAt: MilestoneLocationSchema,
  deliveredAt: MilestoneLocationSchema,
  /* will be implemented in version 2 using redis */
  // totalDistanceMeters: { type: Number },
  // routeSummary: [MilestoneSchema],  
},
     
    screenshot_url: {
      type: String,
      trim: true
    },
    pickupProofUrl: {
      type: String,
      trim: true,
      default: ""
    }
  },
  payment: {
    status: {
      type: String,
      enum: [ 'PENDING','FAILED', 'SUCCESS'],
      default: 'PENDING',
      uppercase: true,
      trim: true
    },
    transactionId: {
      type: String,
      trim: true,
      default: ""
    },
    amount: {
      type: Number,
      default: 0
    },
    paidAt: {
      type: Date
    }
  },
  security: {
    release_pin: {
      type: String,
    },
    pin_attempts: {
      type: Number,
      default: 0
    }
  },
  timestamps: {
    created_at: {
      type: Date
    },
    assigned_at: {
      type: Date
    },
    picked_at: {
      type: Date
    },
    arrived_at: {
      type: Date
    },
    delivered_at: {
      type: Date
    }
  }
},
  {
    timestamps: true
  })

export default mongoose.model("PickUp", PickUp)
