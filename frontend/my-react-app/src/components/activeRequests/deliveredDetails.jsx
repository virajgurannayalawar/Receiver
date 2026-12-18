import { useState, useRef } from "react";
import { useSelector, useDispatch } from "react-redux";
import { ban } from "../../redux/banCheck.js";
import { suspect } from "../../redux/checkSuspect.js";
import { setIsAuthenticated } from "../../redux/authentication.js";
import { updateSelectedPickup } from "../../redux/selectedPickup.js";
import ConfirmSlider from "./ConfirmSlider.jsx";
import { useReceiverApi } from "../../api/useReceiverApi.js";
import PaytmQRWidget from "./PaytmQRWidget.jsx";

// Legacy payment preview retained below while the dedicated widget owns QR generation.
function LegacyPaytmQRWidget({ qrUrl }) {
  // Initially blurred interface state
  const [showQR, setShowQR] = useState(false);

  // Paytm / UPI sample QR code URL (or custom prop URL)
  const qrImageSrc =
    qrUrl ||
    "https://api.qrserver.com/v1/create-qr-code/?size=220x220&data=upi://pay?pa=paytmqr@paytm&pn=Receiver%20Service&mc=0000&mode=02&purpose=00";

  return (
    <div className="w-full bg-gray-50 rounded-2xl border border-gray-200 p-4 flex flex-col items-center space-y-3 relative overflow-hidden my-2 font-sans">
      {/* Header & Paytm Branding */}
      <div className="flex items-center justify-between w-full border-b border-gray-200 pb-2">
        <span className="text-xs font-bold text-gray-700 uppercase tracking-wider flex items-center gap-1.5">
          <span className="w-2 h-2 rounded-full bg-blue-600"></span>
          Paytm Gateway Payment
        </span>
        <span className="text-[10px] font-extrabold px-2.5 py-0.5 rounded-full bg-blue-100 text-blue-800 uppercase tracking-wider">
          UPI QR
        </span>
      </div>

      {/* QR Container with Blur Overlay */}
      <div className="relative w-48 h-48 rounded-xl overflow-hidden border border-gray-200 bg-white shadow-sm flex items-center justify-center my-1">
        {/* QR Code Image (blurred when showQR is false) */}
        <img
          src={qrImageSrc}
          alt="Paytm UPI QR Code"
          className={`w-full h-full object-contain p-2 transition-all duration-300 ${
            showQR
              ? "filter-none scale-100"
              : "filter blur-md scale-105 select-none pointer-events-none"
          }`}
        />

        {/* Blurred Interface Overlay with Centered "Show QR" Button */}
        {!showQR && (
          <div className="absolute inset-0 bg-white/60 backdrop-blur-xs flex flex-col items-center justify-center p-3 text-center">
            <p className="text-[11px] font-bold text-gray-800 mb-2">
              Scan to Pay Receiver
            </p>
            <button
              onClick={() => setShowQR(true)}
              className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs rounded-full shadow-md hover:shadow-lg active:scale-95 transition-all cursor-pointer flex items-center gap-1.5"
            >
              <svg
                className="w-4 h-4 text-white"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth="2"
                  d="M15 12a3 3 0 11-6 0 3 3 0 016 0z"
                />
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth="2"
                  d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z"
                />
              </svg>
              Show QR
            </button>
          </div>
        )}
      </div>

      {/* Option to re-hide QR Code once revealed */}
      {showQR && (
        <button
          onClick={() => setShowQR(false)}
          className="text-[11px] font-semibold text-gray-500 hover:text-gray-700 underline transition cursor-pointer"
        >
          🔒 Hide QR Code
        </button>
      )}

      <p className="text-[11px] text-gray-500 text-center">
        Scan using Paytm, Google Pay, PhonePe or any UPI app to pay the delivery fee.
      </p>
    </div>
  );
}

void LegacyPaytmQRWidget;

// Simple 4-Digit Delivery Release PIN Verification Widget
function DeliveryPinWidget({ expectedPin, onPinComplete }) {
  const [pin, setPin] = useState(["", "", "", ""]);
  const [isVerified, setIsVerified] = useState(false);
  const inputRefs = [useRef(null), useRef(null), useRef(null), useRef(null)];

  const handleChange = (index, value) => {
    // Accept numbers only
    if (value && !/^[0-9]$/.test(value)) return;

    const newPin = [...pin];
    newPin[index] = value;
    setPin(newPin);

    // Auto-focus next input box
    if (value && index < 3) {
      inputRefs[index + 1].current?.focus();
    }

    // Trigger complete callback when all 4 digits are filled
    const fullPin = newPin.join("");
    if (fullPin.length === 4) {
      setIsVerified(Boolean(expectedPin) && fullPin === String(expectedPin));
      if (onPinComplete) {
        onPinComplete(fullPin);
      }
    } else {
      setIsVerified(false);
    }
  };

  const handleKeyDown = (index, e) => {
    // Auto-focus previous input box on backspace if current is empty
    if (e.key === "Backspace" && !pin[index] && index > 0) {
      inputRefs[index - 1].current?.focus();
    }
  };

  return (
    <div className="w-full bg-gray-50 rounded-2xl border border-gray-200 p-4 flex flex-col items-center space-y-3 font-sans my-2">
      {/* Title Header */}
      <div className="flex items-center justify-between w-full border-b border-gray-200 pb-2">
        <span className="text-xs font-bold text-gray-700 uppercase tracking-wider flex items-center gap-1.5">
          <span className="w-2 h-2 rounded-full bg-emerald-500"></span>
          Delivery Release PIN
        </span>
        <span className="text-[10px] font-extrabold px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-800 uppercase tracking-wider">
          4-Digit Verification
        </span>
      </div>

      <p className="text-xs text-gray-500 text-center">
        Ask the requester for their 4-digit release PIN to verify parcel handover.
      </p>

      {/* 4 Input Digit Boxes */}
      <div className="flex items-center gap-3 my-1">
        {pin.map((digit, idx) => (
          <input
            key={idx}
            ref={inputRefs[idx]}
            type="text"
            inputMode="numeric"
            maxLength={1}
            value={digit}
            onChange={(e) => handleChange(idx, e.target.value)}
            onKeyDown={(e) => handleKeyDown(idx, e)}
            placeholder="•"
            className={`w-12 h-12 text-center text-xl font-extrabold rounded-xl border-2 transition-all outline-none ${
              isVerified
                ? "border-emerald-500 bg-emerald-50 text-emerald-700 shadow-sm"
                : digit
                ? "border-blue-500 bg-white text-gray-900 shadow-sm"
                : "border-gray-300 bg-white text-gray-400 focus:border-blue-500 focus:bg-blue-50/30"
            }`}
          />
        ))}
      </div>

      {/* Verification Feedback Badge */}
      {isVerified ? (
        <span className="text-xs font-bold text-emerald-600 flex items-center gap-1">
          ✓ PIN Entered: <span className="tracking-widest">{pin.join("")}</span>
        </span>
      ) : pin.every(Boolean) ? (
        <span className="text-[11px] font-semibold text-red-600">Release PIN does not match</span>
      ) : (
        <span className="text-[11px] text-gray-400">
          Enter all 4 digits above
        </span>
      )}
    </div>
  );
}

export default function DeliveredDetails({ task, onBack, onConfirmDelivered }) {
  const [enteredPin, setEnteredPin] = useState("");
  const selectedTask = useSelector((state) => state.selectedPickup.selectedTask);
  const dispatch = useDispatch();
  const { confirmDelivery: confirmDeliveryApi } = useReceiverApi();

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
  const { details } = currentTask;
  const backendReleasePin = currentTask.security?.release_pin || "";
  const releasePin = backendReleasePin === "1234" ? "" : backendReleasePin;
  const isReleasePinVerified = Boolean(releasePin) && enteredPin === String(releasePin);
  const isDeliveryCompleted = ["DELIVERED", "COMPLETED"].includes(
    String(currentTask.status || "").toUpperCase()
  );

  const confirmDelivery = async () => {
    try {
      const response = await confirmDeliveryApi({
        taskId: currentTask._id,
        releasePin: enteredPin,
      });
      if (response.data?.data) {
        dispatch(updateSelectedPickup(response.data.data));
      }
      if (onConfirmDelivered) {
        await onConfirmDelivered({ ...currentTask, releasePin: enteredPin, responseData: response.data });
      }
      console.log(response)
    } catch (error) {
      console.log(error);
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
      console.error("Confirm delivery error:", error);
      throw error;
    }
  };

  return (
    <div className="w-full max-w-md mx-auto space-y-5 p-4 bg-white rounded-2xl shadow-sm border border-gray-100 font-sans">
      {/* Stage Header */}
      <div className="flex items-center justify-between border-b pb-3">
        <span className="text-xs font-bold text-gray-500 uppercase tracking-wider">
          Delivery Stage
        </span>
        <span className="px-3 py-1 text-xs font-bold rounded-full bg-emerald-100 text-emerald-800 uppercase tracking-wide">
          DELIVERED & COMPLETED
        </span>
      </div>

      {/* Stage Title */}
      <div className="text-center py-2 space-y-1">
        <div className="w-12 h-12 bg-emerald-100 text-emerald-600 rounded-full flex items-center justify-center mx-auto text-xl font-bold">
          ✓
        </div>
        <h2 className="text-xl font-bold text-gray-800">
          Delivery Completed!
        </h2>
        <p className="text-xs text-gray-500">
          Package successfully handed over for item:{" "}
          <span className="font-semibold text-gray-700">
            {details?.item_name || "Package"}
          </span>
        </p>
      </div>

      {/* Paytm Gateway UPI QR Code Widget */}
      <PaytmQRWidget task={currentTask} />

      {!isDeliveryCompleted && (
        <>
          {/* 4-Digit Delivery Release PIN Verification Widget */}
          <DeliveryPinWidget expectedPin={releasePin} onPinComplete={setEnteredPin} />

          {/* Slide to Confirm Delivered Slider */}
          <ConfirmSlider
            text="Slide right to confirm Delivered >>"
            onConfirm={confirmDelivery}
            disabled={!isReleasePinVerified}
            disabledText="Verify release PIN to unlock >>"
            trackBgClass="bg-emerald-400"
            knobBgClass="bg-emerald-600 hover:bg-emerald-700"
          />
        </>
      )}

      {onBack && (
        <button
          onClick={onBack}
          className="w-full py-2.5 bg-gray-100 hover:bg-gray-200 text-gray-700 font-semibold text-sm rounded-xl transition cursor-pointer"
        >
          Return to Task List
        </button>
      )}
    </div>
  );
}
