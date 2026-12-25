import PickUp from "../models/PickupRequest.js";

export const getReceiverHistory = async (req, res) => {
  try {
    const history = await PickUp.find({
      receiver_id: req.user.id,
      status: "DELIVERED",
    })
      .populate("requester_id", "name email phone")
      .sort({ "timestamps.delivered_at": -1, updatedAt: -1 });

    return res.status(200).json({
      success: true,
      count: history.length,
      history,
    });
  } catch (error) {
    console.error("Error fetching receiver history:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to fetch receiver history",
    });
  }
};

export const getRequesterHistory = async (req, res) => {
  try {
    const history = await PickUp.find({
      $or: [
        { requester_id: req.user.id },
        { client_id: req.user.id },
      ],
      status: "DELIVERED",
    })
      .populate("receiver_id", "name email phone")
      .sort({ "timestamps.delivered_at": -1, updatedAt: -1 });

    return res.status(200).json({
      success: true,
      count: history.length,
      history,
    });
  } catch (error) {
    console.error("Error fetching requester history:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to fetch requester history",
    });
  }
};
