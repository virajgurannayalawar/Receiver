import React from "react";
import axios from "axios";
import { useSelector, useDispatch } from "react-redux";
import { ban } from "../../redux/banCheck.js";
import { suspect } from "../../redux/checkSuspect.js";
import { setIsAuthenticated } from "../../redux/authentication.js";
import ConfirmSlider from "./ConfirmSlider.jsx";

export default function ArrivedDetails({ task, onBack, onConfirmArrived }) {
  const authentication = useSelector((state) => state.authentication.value);
  const dispatch = useDispatch();

  if (!task) {
    return (
      <div className="flex flex-col items-center justify-center p-6 text-center">
        <p className="text-gray-500 mb-4">No task details available.</p>
        {onBack && (
          <button
            onClick={onBack}
            className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition cursor-pointer"
          >
            Go Back
          </button>
        )}
      </div>
    );
  }

  const { details, requester_id } = task;

  const confirmArrival = async () => {
    try {
      const response = await axios.post(
        `${import.meta.env.VITE_BACKEND_URL}confirm-arrival`,
        {
          taskId: task?._id,
        },
        {
          headers: {
            Authorization: `Bearer ${authentication?.token}`,
          },
        }
      );
      if (onConfirmArrived) {
        await onConfirmArrived({ ...task, responseData: response.data });
      }
    } catch (error) {
      const serverMessage = error.response?.data?.message;

      if (serverMessage === "User is banned" || serverMessage === "Device is banned") {
        dispatch(ban());
        throw error;
      }
      if (serverMessage === "Device is suspected need further verification.please verify face  ") {
        dispatch(suspect());
        throw error;
      }
      if (serverMessage === "session expired") {
        dispatch(setIsAuthenticated(false));
        throw error;
      }
      console.error("Confirm arrival error:", error);
      throw error;
    }
  };

  return (
    <div className="w-full max-w-md mx-auto space-y-5 p-4 bg-white rounded-2xl shadow-sm border border-gray-100">
      <div className="flex items-center justify-between border-b pb-3">
        <span className="text-xs font-bold text-gray-500 uppercase tracking-wider">
          Arrival Stage
        </span>
        <span className="px-3 py-1 text-xs font-bold rounded-full bg-blue-100 text-blue-800 uppercase tracking-wide">
          ARRIVED AT LOCATION
        </span>
      </div>

      <div>
        <h2 className="text-xl font-bold text-gray-800">
          Arrived at Destination
        </h2>
        <p className="text-xs text-gray-500 mt-1">
          You are at Block {details?.block || "N/A"}, Floor {details?.floor || "N/A"}, Room {details?.room || "N/A"}
        </p>
      </div>

      <div className="bg-blue-50 p-4 rounded-xl border border-blue-100 space-y-2">
        <h3 className="text-xs font-bold uppercase tracking-wider text-blue-900">
          Notify Requester
        </h3>
        <p className="text-xs text-blue-800">
          Contact {requester_id?.name || "Requester"} to hand over the parcel.
        </p>
      </div>

      {/* Slide to Confirm Arrived Slider */}
      <ConfirmSlider
        text="Slide right to confirm Arrived >>"
        onConfirm={confirmArrival}
        trackBgClass="bg-blue-400"
        knobBgClass="bg-blue-600 hover:bg-blue-700"
      />

      {requester_id?.phone && (
        <a
          href={`tel:${requester_id.phone}`}
          className="block w-full text-center py-2.5 bg-blue-600 hover:bg-blue-700 text-white font-semibold text-sm rounded-xl transition shadow-sm"
        >
          Call {requester_id.name || "Requester"}
        </a>
      )}
    </div>
  );
}
