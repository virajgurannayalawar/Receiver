import { useSelector } from "react-redux";
import ConfirmSlider from "./ConfirmSlider.jsx";
import { useReceiverApi } from "../../api/useReceiverApi.js";
import { canConfirm } from "../../utils/geoUtils.js";

export default function ArrivedDetails({ task, onBack, onConfirmArrived }) {
  const selectedTask = useSelector((state) => state.selectedPickup.selectedTask);
  const receiverLocation = useSelector((state) => state.location.value.location);
  const { confirmArrival: confirmArrivalApi } = useReceiverApi();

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

  const currentTask = String(selectedTask?._id) === String(task._id) ? selectedTask : task;
  const { details, requester_id } = currentTask;
  const isArrivalConfirmed = ["ARRIVED", "DELIVERED", "COMPLETED", "PAID"].includes(
    (currentTask.status || "").toUpperCase()
  );

  const confirmArrival = async () => {
    if (isArrivalConfirmed) return;

    const destinationCoordinates =
      currentTask.details?.blockLocation?.coordinates;
    const targetRequesterPosition =
      Array.isArray(destinationCoordinates) && destinationCoordinates.length === 2
        ? [destinationCoordinates[1], destinationCoordinates[0]]
        : null;

    if (!canConfirm(receiverLocation, targetRequesterPosition, 20)) {
      alert("Cannot confirm arrival without reaching destination");
      throw new Error("Receiver has not reached the destination");
    }

    await confirmArrivalApi({
      pickupId: currentTask._id,
      onConfirmArrived,
    });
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

      {isArrivalConfirmed ? (
        <div className="w-full py-3.5 px-4 bg-emerald-50 border border-emerald-300 rounded-xl text-center text-emerald-800 font-bold text-sm flex items-center justify-center gap-2 shadow-xs">
          <svg className="w-5 h-5 text-emerald-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M5 13l4 4L19 7" />
          </svg>
          <span>Arrival Confirmed</span>
        </div>
      ) : (
        <ConfirmSlider
          text="Slide right to confirm Arrived >>"
          onConfirm={confirmArrival}
          trackBgClass="bg-blue-400"
          knobBgClass="bg-blue-600 hover:bg-blue-700"
        />
      )}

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
