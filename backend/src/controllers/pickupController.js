// backend\src\controllers\orderController.js
import PickUp from "../models/PickupRequest.js";  
import User from "../models/User.js";                 

 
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
            roles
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
  status: "PENDING"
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
    const pickupReqs = await PickUp.find({ status: { $in: ["REQUESTED", "PENDING"] } })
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
    const { pickup_id, pickupId } = req.body;
    const id = pickup_id || pickupId;

    if (!id) {
      return res.status(400).json({
        success: false,
        message: "Pickup ID (pickup_id) is required",
      });
    }

    const pickupReq = await PickUp.findById(id);

    if (!pickupReq) {
      return res.status(404).json({
        success: false,
        message: "Pickup request not found",
      });
    }

    pickupReq.status = "ACCEPTED";
    pickupReq.receiver_id = req.user.id || req.user._id;

    await pickupReq.save();
    await pickupReq.populate("receiver_id", "name email phone");
    await pickupReq.populate("requester_id", "name email phone");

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
    console.error("Error in assignReceiver:", error);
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
      status: { $in: ["REQUESTED", "PENDING", "ACCEPTED", "PICKED_UP", "PICKED", "ARRIVED", "PAID"] }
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
export const receivePayment = async (req, res) => {
  try {
    const { orderId, amount } = req.body;

    if (!orderId || amount === undefined || amount === null) {
      return res.status(400).json({
        success: false,
        message: "orderId and amount are required",
      });
    }

    const gatewayUrl = process.env.PAYMENT_GATEWAY_URL || 'http://localhost:5001';

    const response = await fetch(`${gatewayUrl}/api/payment/create-qr`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ orderId, amount }),
    });

    const data = await response.json();

    if (!response.ok || !data.success) {
      return res.status(response.status || 500).json({
        success: false,
        message: data.message || "Failed to create QR code from payment gateway",
        error: data.error,
      });
    }

    return res.status(200).json({
      success: true,
      qrString: data.qrString,
      transactionId: data.transactionId,
      orderId: data.orderId,
      amount: data.amount,
      data: data,
    });
  } catch (error) {
    console.error("Error in receivePayment:", error);
    return res.status(500).json({
      success: false,
      message: "Internal server error while connecting to payment gateway",
      error: error.message,
    });
  }
};

// Handle payment webhook from Payment Gateway server
export const handlePaymentWebhook = async (req, res) => {
  try {
    const { transactionId, orderId, amount, status } = req.body;
    console.log(`Payment Webhook Received: Order ${orderId}, Transaction ${transactionId}, Status ${status}`);

    if (orderId) {
      try {
        const pickupReq = await PickUp.findById(orderId);
        if (pickupReq) {
          pickupReq.payment = {
            status: status === 'success' ? 'PAID' : 'FAILED',
            transactionId: transactionId || "",
            amount: Number(amount) || 0,
            paidAt: new Date(),
          };
          if (status === 'success') {
            pickupReq.status = 'PAID';
          }
          await pickupReq.save();
        }
      } catch (dbErr) {
        console.warn("Could not find or update Pickup doc by orderId:", dbErr.message);
      }

      const io = req.app.get("io");
      if (io) {
        // Emit targeted event to the specific order room
        io.to(`order_${orderId}`).emit("paymentUpdate", { orderId, transactionId, amount, status });
        // Global emit fallback
        io.emit("paymentUpdate", { orderId, transactionId, amount, status });
      }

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






  
