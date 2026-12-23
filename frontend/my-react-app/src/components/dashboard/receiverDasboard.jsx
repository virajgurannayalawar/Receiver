//

import { useEffect, useState } from "react";
import { useSelector, useDispatch } from "react-redux";
import { useReceiverApi } from "../../api/useReceiverApi.js";
import useSocket from "../../hooks/useSocket.js";


// Redux Actions
import { setLocation, setError,setIsSimulated } from "../../redux/location.js";
import LiveReq from "./liveReq.jsx";
import { setPickupReqs } from "../../redux/pickupReq.js";



export default function Dashboard() {
const [showPopup, setShowPopup] = useState(false);

  const locationState = useSelector((state) => state.location.value);
  const pickupReqs = useSelector((state) => state.pickupReqs.value);
  const dispatch = useDispatch();
  const { fetchPickupRequests: fetchPickupRequestsApi } = useReceiverApi();
   const {isGpsSimulation}=useReceiverApi();


  // Handle Geolocation
  useEffect(() => {
     dispatch(setIsSimulated(isGpsSimulation));
  },[dispatch]);
  useEffect(() => {
 
    if(locationState.isSimulated){
    if (!("geolocation" in navigator)) {
      dispatch(
        setError(
          "Geolocation is not supported by your browser. Please switch to a supported device."
        )
      );
      setShowPopup(true);
      return;
    }

    dispatch(setError(""));
    
    navigator.geolocation.getCurrentPosition(
      (position) => {
        dispatch(
          setLocation({
            latitude: position.coords.latitude,
            longitude: position.coords.longitude,
            accuracy: position.coords.accuracy,
          })
        );
      },
      (err) => {
        let message = "Failed to get location.";
        switch (err.code) {
          case err.PERMISSION_DENIED:
            message = "Permission denied.";
            break;
          case err.POSITION_UNAVAILABLE:
            message = "Location unavailable.";
            break;
          case err.TIMEOUT:
            message = "Request timed out.";
            break;
          default:
            console.log("Failed to get location for unknown reason: ", err);
        }
        dispatch(setError(message));
        setShowPopup(true);
      },
      { timeout: 10000 }

    );
  }else{
    dispatch(
          setLocation({
            latitude: 12.907946695411201,
            longitude:77.56603796354176,
            accuracy: 0,
          })
        );
  }
  }, [dispatch]);

  useEffect(() => {
    fetchPickupRequestsApi();
  }, [fetchPickupRequestsApi]);

  useSocket("newPickup", (pickup) => {
    if (!pickupReqs.some((req) => req._id === pickup._id)) {
      dispatch(setPickupReqs([pickup, ...pickupReqs]));
    }
  });


  return (
    <>
      <div className="w-full space-y-4">
        {pickupReqs.length === 0 ? (
          <p className="text-center text-gray-500">
            No pickup requests available.
          </p>
        ) : (
          (pickupReqs || []).map((pickup) => (
            <LiveReq key={pickup._id} pickup={pickup}/> 
          ))
        )}
      </div>

      {/* Dynamic Error Popup */}
      {showPopup && locationState.error && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
          <div className="bg-white p-8 rounded-xl shadow-xl w-96 text-center">
            <h2 className="text-2xl font-bold mb-4">Location Required</h2>
            <p className="mb-6 text-gray-600">{locationState.error}</p>
            <button
              onClick={() => setShowPopup(false)}
              className="bg-blue-500 hover:bg-blue-600 text-white px-6 py-2 rounded-lg transition"
            >
              Close
            </button>
          </div>
        </div>
      )}
    </>
  );
}