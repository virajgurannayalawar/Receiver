import mongoose from "mongoose";
import dotenv from "dotenv";
import ConnectDB from "../config/db.js";
import PickUp from "../models/PickupRequest.js";

dotenv.config();

const clearProofUrls = async () => {
  try {
    await ConnectDB();

    const result = await PickUp.updateMany(
      {},
      {
        $set: {
          "details.pickupProofUrl": "",
          pickupProofUrl: "",
        },
      }
    );

    console.log(`Successfully updated existing pickup documents! Matched: ${result.matchedCount}, Modified: ${result.modifiedCount}`);
    process.exit(0);
  } catch (error) {
    console.error("Error clearing pickup proof URLs:", error);
    process.exit(1);
  }
};

clearProofUrls();
