// backend\src\controllers\orderController.js
import PickUp from "../models/PickupRequest.js";  
import { generateReleasePin } from "../utils/releasePin.js";
import { mongoose } from "mongoose";
import axios from "axios";
import { signRequest } from "../utils/hmac.js";
import mongoose from "mongoose";
 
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
            currentLocation,
        } = req.body;
 
        const user =req.user

        // 4. Validate Input Data
        if (!vendor || !delivery_partner || !item_name || !block || !floor || !room || !screenshot_url) {
            return res.status(400).json({ message: "All fields including screenshot are required" });
        }

        // 5. Create Pickup Request Record in MongoDB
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

    currentLocation: {
      type: 'Point',
      coordinates: currentLocation?.coordinates || [0, 0]
    },
    screenshot_url
  },
  status: "REQUESTED"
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
  try {
    const {  pickupId } = req.body;
    const id = String(pickupId);
 
    if (!id) {
      return res.status(400).json({
        success: false,
        message: "Pickup ID is required",
      });
    }
    const valid= mongoose.isValidObjectId(id);
    if(!valid){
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
      }
    }
    ,{
      returnDocument:"after",
    }
  );

    if (!pickupReq) {
      return res.status(404).json({
        success: false,
        message: "Pickup request not found",
      });
    }
 
    // await pickupReq.populate("receiver_id", "name email phone");
    // await pickupReq.populate("requester_id", "name email phone");
    // or
  //  await pickupReq
  // .populate("receiver_id", "name email phone")
  // .populate("requester_id", "name email phone");
//   or 
//   await pickupReq.populate([
//   { path: "receiver_id", select: "name email phone" },
//   { path: "requester_id", select: "name email phone" },
// ]);

// or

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
      status: { $in: ["ACCEPTED", "PICKED_UP", "PICKED", "ARRIVED"] },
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
      status: { $in: ["REQUESTED", "ACCEPTED", "PICKED_UP", "PICKED", "ARRIVED", "PAID"] }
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
    const { orderId } = req.body;
    const amount = Number(process.env.AMOUNT);
    if (!orderId) {
      return res.status(400).json({
        success: false,
        message: "orderId is required",
      });
    }
    if (!Number.isFinite(amount) || amount <= 0) {
      return res.status(500).json({
        success: false,
        message: "internal server error in configuring payment ",
      });
    }
    
    const gatewayUrl = process.env.PAYMENT_GATEWAY_URL || 'http://localhost:5001';
    const path = "/api/payment/create-qr";
    const body={ orderId, amount };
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
      orderId: response.data.orderId,
      amount,
      data: response.data,
    });
  } catch (error) {
    console.error("Error in receiving Payment:", error.message);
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
    const { transactionId, orderId, amount ,status} = req.body;
    const OrderId=String(orderId);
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
    if (!mongoose.isValidObjectId(OrderId)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid orderId',
      });
    }
    const exists= await PickUp.exists({_id:OrderId})
    if (!exists) {
          return res.status(404).json({
          message: `Order with id ${OrderId} does not exist` ,
        });
    }
    const paymentStatus = String(status).toUpperCase();
    if (!['SUCCESS', 'FAILED'].includes(paymentStatus)) {
      return res.status(400).json({
        success: false,
        message: 'status must be SUCCESS or FAILED',
      });
    }
    let pickupReq;
    if(paymentStatus==="SUCCESS"){

        pickupReq = await PickUp.findOneAndUpdate({
        _id:String(orderId),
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
    if (!pickupReq) {
        return res.status(409).json({
          message: "Transaction already updated to SUCCESS",
        });
      }
    }else{
      pickupReq = await PickUp.findOneAndUpdate({
        _id:String(orderId),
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
         if (!pickupReq) {
        return res.status(409).json({
          message: "Transaction already updated to FAILED",
        });
      }

    }
 
      
      console.log(`Payment Webhook Received: Order ${String(orderId)}, Transaction ${String(transactionId)}, Status ${paymentStatus}`);

 
      await pickupReq.populate([
        { path: "requester_id", select: "name email phone" },
        { path: "receiver_id", select: "name email phone" },
      ]);

      const io = req.app.get("io");
      if (io) {
        io.to(`order_${pickupReq._id}`).emit("pickupUpdated", pickupReq);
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

// Handle /picked request: update status to PICKED_UP and notify requester/room via socket
export const confirmPicked = async (req, res) => {
  try {
    const { pickupId, taskId, pickupProofUrl } = req.body;
    const id = pickupId || taskId;

    if (!id) {
      return res.status(400).json({
        success: false,
        message: "Pickup ID (pickupId or taskId) is required",
      });
    }

    const pickupReq = await PickUp.findById(id);
    if (!pickupReq) {
      return res.status(404).json({
        success: false,
        message: "Pickup request not found",
      });
    }

    // Update status and proof image URL
    pickupReq.status = "PICKED_UP";
    if (pickupProofUrl) {
      if (!pickupReq.details) {
        pickupReq.details = {};
      }
      pickupReq.details.pickupProofUrl = pickupProofUrl;
    }

    await pickupReq.save();
    await pickupReq.populate("requester_id", "name email phone");
    await pickupReq.populate("receiver_id", "name email phone");

    // The active-list room is the single real-time update path for this pickup.
    const io = req.app.get("io");
    if (io) {
      io.to(`order_${pickupReq._id}`).emit("pickupUpdated", pickupReq);
    }

    return res.status(200).json({
      success: true,
      message: "Pickup status updated to PICKED_UP successfully",
      data: pickupReq,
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
    const { pickupId, taskId } = req.body;
    const id = pickupId || taskId;

    if (!id) {
      return res.status(400).json({
        success: false,
        message: "Pickup ID (pickupId or taskId) is required",
      });
    }

    const pickupReq = await PickUp.findById(id);
    if (!pickupReq) {
      return res.status(404).json({
        success: false,
        message: "Pickup request not found",
      });
    }

    const receiverId = req.user.id || req.user._id;
    if (String(pickupReq.receiver_id) !== String(receiverId)) {
      return res.status(403).json({
        success: false,
        message: "Only the assigned receiver can confirm arrival",
      });
    }

    if (pickupReq.status !== "PICKED_UP") {
      return res.status(409).json({
        success: false,
        message: "Pickup must be confirmed before arrival can be confirmed",
      });
    }

    pickupReq.status = "ARRIVED";
    if (!pickupReq.timestamps) {
      pickupReq.timestamps = {};
    }
    pickupReq.timestamps.arrived_at = new Date();
    await pickupReq.save();
    await pickupReq.populate("requester_id", "name email phone");
    await pickupReq.populate("receiver_id", "name email phone");

    const io = req.app.get("io");
    if (io) {
      io.to(`order_${pickupReq._id}`).emit("pickupUpdated", pickupReq);
    }

    return res.status(200).json({
      success: true,
      message: "Pickup arrival confirmed successfully",
      data: pickupReq,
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
    const { pickupId, taskId, releasePin } = req.body;
    const id = pickupId || taskId;

    if (!id || !releasePin) {
      return res.status(400).json({
        success: false,
        message: "Pickup ID and release PIN are required",
      });
    }

    const pickupReq = await PickUp.findById(id);
    if (!pickupReq) {
      return res.status(404).json({
        success: false,
        message: "Pickup request not found",
      });
    }

    const receiverId = req.user.id || req.user._id;
    if (String(pickupReq.receiver_id) !== String(receiverId)) {
      return res.status(403).json({
        success: false,
        message: "Only the assigned receiver can confirm delivery",
      });
    }

    if (pickupReq.payment?.status !== "SUCCESS") {
      return res.status(409).json({
        success: false,
        message: "Payment must be completed before delivery can be confirmed",
      });
    }

    if (!pickupReq.security?.release_pin || String(pickupReq.security.release_pin) !== String(releasePin)) {
      return res.status(403).json({
        success: false,
        message: "Invalid release PIN",
      });
    }

    pickupReq.status = "DELIVERED";
    if (!pickupReq.timestamps) {
      pickupReq.timestamps = {};
    }
    pickupReq.timestamps.completed_at = new Date();
    await pickupReq.save();
    await pickupReq.populate("requester_id", "name email phone");
    await pickupReq.populate("receiver_id", "name email phone");

    const io = req.app.get("io");
    if (io) {
      io.to(`order_${pickupReq._id}`).emit("pickupUpdated", pickupReq);
    }

    return res.status(200).json({
      success: true,
      message: "Delivery confirmed successfully",
      data: pickupReq,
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

// Check whether pickup proof URL already exists for a pickup request
export const checkPickupConfirmation = async (req, res) => {
  try {
    const { pickupId, taskId } = req.query;
    const id = pickupId || taskId;

    if (!id) {
      return res.status(400).json({
        success: false,
        message: "Pickup ID (pickupId or taskId) is required",
      });
    }

    const pickupReq = await PickUp.findById(id);
    if (!pickupReq) {
      return res.status(404).json({
        success: false,
        message: "Pickup request not found",
      });
    }

    const proofUrl = pickupReq.details?.pickupProofUrl || pickupReq.pickupProofUrl || "";
    const exists = Boolean(proofUrl && proofUrl.trim().length > 0);

    return res.status(200).json({
      success: true,
      exists,
      pickupProofUrl: proofUrl,
      data: pickupReq,
    });
  } catch (error) {
    console.error("Error in checkPickupConfirmation:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to check pickup confirmation",
      error: error.message,
    });
  }
};






  
