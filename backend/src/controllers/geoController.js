export const returnGPSimulationStatus = async (req, res) => {
  try {
 
    return res.status(200).json({ status: req.user.gpsSimulation});
  } catch (error) {
    console.error("Error in returning GPSimulation Status:", error);
    return res.status(500).json({ message: "Internal server error" });
  }
};