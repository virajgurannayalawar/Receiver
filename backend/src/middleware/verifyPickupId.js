
import  PickUp   from "../models/PickupRequest.js";
import mongoose from "mongoose";

export const validateMilestoneLocation = (req, res, next) => {
  const location = req.body?.location;
  const coordinates = location?.coordinates;

  if (
    location?.type !== "Point" ||
    !Array.isArray(coordinates) ||
    coordinates.length !== 2 ||
    !coordinates.every((coordinate) => Number.isFinite(Number(coordinate))) ||
    Number(coordinates[0]) < -180 ||
    Number(coordinates[0]) > 180 ||
    Number(coordinates[1]) < -90 ||
    Number(coordinates[1]) > 90
  ) {
    return res.status(400).json({
      success: false,
      message: "location must be a valid GeoJSON Point with [longitude, latitude] coordinates",
    });
  }

  req.body.location = {
    type: "Point",
    coordinates: coordinates.map(Number),
  };
  next();
};


export const verifyPickupId=(role)=>{
  
  return async(req,res,next)=>{
     try {
        const { pickupId } = req.body;
        const id = String(pickupId);
        console.log(id)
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
        const pickup=await PickUp.findById(id);
        if(!pickup){
           return res.status(404).json({
            success: false,
            message: "Pickup request not found",
          });
         }
         if(role==="receiver"&&!(String(pickup.receiver_id)===req.user.id )){
 
           return res.status(403).json({
             success: false,
             message: "user forbiddon for this Pickup request  ",
            });
          }
         if(role==="requester"&&!(String(pickup.requester_id)===req.user.id )){
 
           return res.status(403).json({
             success: false,
             message: "user forbiddon for this Pickup request  ",
            });
          }
        req.pickup=pickup;
        next();
        }catch(err){
                  console.error("error in verifiying pickupID",err) ;
                  next(err);
        }
}
}