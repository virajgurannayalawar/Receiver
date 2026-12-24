// backend\src\controllers\orderController.js
import PickUp from "../models/PickupRequest.js";  
import { generateReleasePin } from "../utils/releasePin.js";
import { mongoose } from "mongoose";
import axios from "axios";
import { signRequest } from "../utils/hmac.js";
import { CAMPUS_LANDMARKS } from "../constants/campusLandmarks.js";
 
export const pickup = async (req, res) => {
    try {
        const {
            vendor,
            delivery_partner,
            item_name,
            item_weight,
            arrival_time,
            block,
            floor,
            room,
            screenshot_url,
        } = req.body;
 
        const user =req.user

        if (!vendor || !delivery_partner || !item_name || !block || !floor || !room || !screenshot_url) {
            return res.status(400).json({ message: "All fields including screenshot are required" });
        }

        const Block=CAMPUS_LANDMARKS.find((obj)=>{
          return obj.block===block
        })
        if (!Block) {
          return res.status(400).json({ error: "Invalid block name" });
        }
        const blockLocation=Block.blockLocation;
        const newPickup = await PickUp.create({
  requester_id: user.id,
  details: {
    vendor,
    delivery_partner,
    item_name,
    item_weight,
    arrival_time,
    block,
    floor,
    room,
    blockLocation,
    screenshot_url
  },
  status: "REQUESTED",
  timestamps: {
    created_at: new Date()
  }
});

const io=req.app.get("io");
io.emit("newPickup", newPickup);
        return res.status(201).json({
            success: true, 
            message: "Pickup request created successfully",
            data:newPickup
        });

    } catch (error) {
        console.error("Error creating pickup request:", error);
        return res.status(500).json({ 
            success: false, 
            message: "Internal server error" 
        });
    }
};
// Get all active (pending) pickups
export const activePickups = async (req, res) => {
  try {
    const pickups = await PickUp.find({ status: "REQUESTED" })
      .populate("client_id", "name email phone")
      .sort({ createdAt: -1 });

    return res.status(200).json({
      success: true,
      count: pickups.length,
      data: pickups,
    });
  } catch (error) {
    console.error("Error fetching active pickups:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to fetch active pickups",
      error: error.message,
    });
  }
};

// Fetch all pending/requested pickup requests sorted descending by arrival_time
export const fetchPickupRequests = async (req, res) => {
  try {
    const pickupReqs = await PickUp.find({ status: "REQUESTED" })
      .populate("requester_id", "name email phone")
      .sort({ "details.arrival_time": -1 });

    return res.status(200).json({
      success: true,
      count: pickupReqs.length,
      pickupReqs,
    });
  } catch (error) {
    console.error("Error fetching pending pickup requests:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to fetch pickup requests",
      error: error.message,
    });
  }
};

// Assign receiver to pickup request and set status to ACCEPTED
export const assignReceiver = async (req, res) => {
  try{ 
  const {  pickupId, location } = req.body;
    const id = String(pickupId);
 
    if (!id) {
      return res.status(400).json({
        success: false,
        message: "Pickup ID is required",
      });
    }
     const validId= mongoose.isValidObjectId(id);
            if(!validId){
              return res.status(400).json({
                success: false,
                message: "Invalid Pickup ID ",
              });
            }
    const pickupReq = await PickUp.findOneAndUpdate({
      _id:id,
      status:"REQUESTED"
    },
    {
      $set:{
        status:"ACCEPTED",
        receiver_id : req.user.id,
        "details.MilestoneLocation.assignedAt": location,
        "timestamps.assigned_at": new Date()
      }
    }
    ,{
      returnDocument:"after",
    }
  );

    if (!pickupReq) {
      return res.status(409).json({
        success: false,
        message: "Receiver already exist for this Pickup request ",
      });
    }

 {/*
    await pickupReq.populate("receiver_id", "name email phone");
    await pickupReq.populate("requester_id", "name email phone");
    or
   await pickupReq
  .populate("receiver_id", "name email phone")
  .populate("requester_id", "name email phone");
  or 
  await pickupReq.populate([
  { path: "receiver_id", select: "name email phone" },
  { path: "requester_id", select: "name email phone" },
]);

or 
 */
 }
await pickupReq.populate("receiver_id requester_id", "name email phone");

    // The requester and receiver active tabs share this order room.
    const io = req.app.get("io");
    if (io) {
      io.to(`order_${pickupReq._id}`).emit("pickupUpdated", pickupReq);
    }

    return res.status(200).json({
      success: true,
      message: "Pickup request accepted successfully",
      data: pickupReq,
    });
  } catch (error) {
    console.error("Error to assignReceiver:", error);
    return res.status(500).json({
      success: false,
      message: "Internal server error",
      error: error.message,
    });
  }
};

// Fetch active tasks assigned to the current receiver
export const fetchActiveTask = async (req, res) => {
  try {
    const receiverId = req.user.id || req.user._id;

    const activeTasks = await PickUp.find({
      receiver_id: receiverId,
      status: { $in: ["ACCEPTED", "PICKED", "PICKED", "ARRIVED"] },
    })
      .populate("requester_id", "name email phone")
      .sort({ updatedAt: -1 });

    return res.status(200).json({
      success: true,
      count: activeTasks.length,
      activeTasks,
    });
  } catch (error) {
    console.error("Error fetching active tasks:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to fetch active tasks",
      error: error.message,
    });
  }
};

// Fetch active requests created by the current requester
export const fetchActiveReq = async (req, res) => {
  try {
    const requesterId = req.user.id || req.user._id;

    const activeReqs = await PickUp.find({
      $or: [{ requester_id: requesterId }, { client_id: requesterId }],
      status: { $in: ["REQUESTED", "ACCEPTED", "PICKED", "PICKED", "ARRIVED", "PAID"] }
    })
      .populate("receiver_id", "name email phone")
      .sort({ updatedAt: -1 });

    return res.status(200).json({
      success: true,
      count: activeReqs.length,
      activeReqs,
    });
  } catch (error) {
    console.error("Error fetching active requests:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to fetch active requests",
      error: error.message,
    });
  }
};

// Receive payment and generate QR code payload from Payment Gateway
export const createQr = async (req, res) => {
  try {
    const pickupId  = String(req.pickup._id);
    const amount = Number(process.env.AMOUNT);
 
    if (!Number.isFinite(amount) || amount <= 0) {
      return res.status(500).json({
        success: false,
        message: "internal server error in configuring payment ",
      });
    }
    
    const gatewayUrl = process.env.PAYMENT_GATEWAY_URL || 'http://localhost:5001';
    const path = "/api/payment/create-qr";
    const body={ pickupId, amount };
    const response = await axios.post(`${gatewayUrl}${path}`,body,{
      headers:{
        ...signRequest({
          method: "POST",
          
          path,
          rawBody: JSON.stringify(body)
        })
      },
      timeout: 10000
    }
    
  );
  
  
  if ( !response.data.success) {
      return res.status(response.status || 500).json({
        success: false,
        message: response.data?.message || "Failed to create QR code from payment gateway",
        error: response.data?.error,
      });
    }

    return res.status(200).json({
      success: true,
      qrString: response.data.qrString,
      transactionId: response.data.transactionId,
      pickupId: response.data.pickupId,
      amount,
      data: response.data,
    });
  } catch (error) {
    
    console.error("Error in receiving Payment:", error);
    return res.status(500).json({
      success: false,
      message: "Internal server error while connecting to payment gateway",
      error: error.message,
    });
  }
};

// Handle payment webhook from Payment Gateway server 
export const handleTransactionUpdate = async (req, res) => { 
  try {
    const { transactionId, amount ,status} = req.body;
     const pickupReq=req.pickup
    const TransactionId=String(transactionId);
    if (!Number.isFinite(amount) || amount <= 0){
        return res.status(400).json({
            success: false,
            message: 'Invalid amount',
          });
    }
    if (!mongoose.isValidObjectId(TransactionId)) {
          return res.status(400).json({
            success: false,
            message: 'Invalid transactionId',
          });
        }
     
    const paymentStatus = String(status).toUpperCase();
    if (!['SUCCESS', 'FAILED'].includes(paymentStatus)) {
      return res.status(400).json({
        success: false,
        message: 'status must be SUCCESS or FAILED',
      });
    }
    let newPickupReq;
    if(paymentStatus==="SUCCESS"){

        newPickupReq = await PickUp.findOneAndUpdate({
        _id:String(pickupReq._id),
        status:{$ne :"SUCCESS"}
      },
     {
      $set:{
        payment:{
          transactionId:String(transactionId),
          amount:Number(amount),
          status :"SUCCESS",
          paidAt:new Date()
        },
          status:"PAID",
          "security.release_pin": generateReleasePin(),
       }
     },{
      new:true
     }
    );
    if (!newPickupReq) {
        return res.status(409).json({
          message: "Transaction already updated to SUCCESS",
        });
      }
    }else{
      newPickupReq = await PickUp.findOneAndUpdate({
        _id:String(pickupReq._id),
        status:{$ne :"FAILED"}
      },
     {
      $set:{
        payment:{
          transactionId:String(transactionId),
          status:"FAILED",
          amount:Number(amount),
          paidAt:new Date()
        },
       }
     },{
      new:true
     }
    );
         if (!newPickupReq) {
        return res.status(409).json({
          message: "Transaction already updated to FAILED",
        });
      }

    }
 
      
      console.log(`Payment Webhook Received: Order ${String(newPickupReq._id)}, Transaction ${String(transactionId)}, Status ${paymentStatus}`);

 
      await pickupReq.populate([
        { path: "requester_id", select: "name email phone" },
        { path: "receiver_id", select: "name email phone" },
      ]);

      const io = req.app.get("io");
      if (io) {
        io.to(`order_${newPickupReq._id}`).emit("pickupUpdated", newPickupReq);
      }
    

    return res.status(200).json({
      success: true,
      message: "Payment webhook received and processed successfully",
    });
  } catch (error) {
    console.error("Error handling payment webhook:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to process payment webhook",
      error: error.message,
    });
  }
};

// Handle /picked request: update status to PICKED and notify requester/room via socket
export const confirmPicked = async (req, res) => {
  try {

    const { pickup  } = req ;
    const {  pickupProofUrl, location } = req.body;
 
    
    const PickupProofUrl=String(pickupProofUrl);
    if(!pickupProofUrl){
      return res.status(404).json({
        success:false,
        message:"PickupProofUrl required"
      })
    }
    
    // Update status and proof image URL atomically
 
 const newPickup=await PickUp.findOneAndUpdate(
      {
        _id:pickup._id,
        status:"ACCEPTED"
      },{
        $set:{
          status:"PICKED",
         "details.pickupProofUrl" : PickupProofUrl,
         "details.MilestoneLocation.pickedAt": location,
         "timestamps.picked_at": new Date()
        }
      },{
        returnDocument:"after"
      }
    )
    if(!newPickup){
       return res.status(409).json({
        success: false,
        message: "current status is unfit for confirming pickup",
      });
    }
    await newPickup.populate("requester_id receiver_id", "name email phone");

    const io = req.app.get("io");
    if (io) {
      io.to(`order_${newPickup._id}`).emit("pickupUpdated", newPickup);
    }

    return res.status(200).json({
      success: true,
      message: "Pickup status updated to PICKED successfully",
      data: newPickup,
    });
  } catch (error) {
    console.error("Error in confirmPicked:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to confirm pickup",
      error: error.message,
    });
  }
};

export const confirmArrival = async (req, res) => {
  try {
    const { pickup } = req;
    const { location } = req.body;
    const newPickup=await PickUp.findOneAndUpdate(
      {
        _id:pickup._id,
        status:"PICKED"
      },{
        $set:{
          status:"DELIVERED",
          "details.MilestoneLocation.arrivedAt": location,
          "timestamps.arrived_at": new Date()
        }
      },{
        returnDocument:"after"
      }
    )
    if(!newPickup){
       return res.status(409).json({
        success: false,
        message: "current status is unfit for confirming arrival",
      });
    }
    await newPickup.populate("requester_id receiver_id", "name email phone");

    const io = req.app.get("io");
    if (io) {
      io.to(`order_${newPickup._id}`).emit("pickupUpdated", newPickup);
    }


    return res.status(200).json({
      success: true,
      message: "Pickup arrival confirmed successfully",
      data: newPickup,
    });
  } catch (error) {
    console.error("Error in confirmArrival:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to confirm arrival",
      error: error.message,
    });
  }
};

export const confirmDelivery = async (req, res) => {
  try {
    const { pickup  } = req;
    const {  releasePin, location } = req.body;
    const ReleasePin=Number(releasePin)

    if (!ReleasePin) {
      return res.status(400).json({
        success: false,
        message: "release PIN is required",
      });
    }
  
    if (pickup.payment?.status !== "SUCCESS") {
      return res.status(409).json({
        success: false,
        message: "Payment must be completed before delivery can be confirmed",
      });
    }

    if (!pickup.security?.release_pin || String(pickup.security.release_pin) !== String(releasePin)) {
      return res.status(403).json({
        success: false,
        message: "Invalid release PIN",
      });
    }
    const newPickup=await PickUp.findOneAndUpdate(
      {
        _id:pickup._id,
        status:"PAID"
      },{
        $set:{
          status:"DELIVERED",
          "details.MilestoneLocation.deliveredAt": location,
          "timestamps.delivered_at":new Date()
        }
      },{
        returnDocument:"after"
      }
    )
    if(!newPickup){
       return res.status(409).json({
        success: false,
        message: "current status is unfit for confirming delivery",
      });
    }
    await newPickup.populate("requester_id receiver_id", "name email phone");

    const io = req.app.get("io");
    if (io) {
      io.to(`order_${newPickup._id}`).emit("pickupUpdated", newPickup);
    }

    return res.status(200).json({
      success: true,
      message: "Delivery confirmed successfully",
      data: newPickup,
    });
  } catch (error) {
    console.error("Error in confirmDelivery:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to confirm delivery",
      error: error.message,
    });
  }
};

 





  
