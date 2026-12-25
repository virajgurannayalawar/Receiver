import User from "../models/User.js";

export const returnGPSimulationStatus = async (req, res) => {
  try {
 
    return res.status(200).json({ status: req.User.gpsSimulation});
  } catch (error) {
    console.error("Error in returning GPSimulation Status:", error);
    return res.status(500).json({ message: "Internal server error" });
  }
};
export const configGPS = async (req, res) => {
  try {
    const user=await User.updateOne({
      _id:String(req.user.id)
    },
    {
      $set:{
        gpsSimulation:Boolean(req.body.state)
      }
    }
    )
    if(!user){
    return res.status(409).json({ message:"GPS is already in correct configuration"});
    }
    return res.status(200).json({ status:Boolean(req.body.state)});
  } catch (error) {
    console.error("Error in returning GPSimulation Status:", error);
    return res.status(500).json({ message: "Internal server error" });
  }
};
 