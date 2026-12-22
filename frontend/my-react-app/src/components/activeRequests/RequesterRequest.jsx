import { useState, useEffect } from "react";
import VisualTracker from "./VisualTracker";
import ProofImgPopup from "./proofImgPopup";
import TransactionPopup from "./transactionPopup";
import { socket } from "../../hooks/useSocket.js";
import { useSelector } from "react-redux";

export default function RequesterRequest({ request, onBack }) {
    const selectedReq = useSelector((state) => state.selectedPickup.selectedReq);
    const { details, receiver_id, status: initialStatus, createdAt, timestamps, payment, _id } = request;
    const releasePin = selectedReq?.security?.release_pin;
    const hasReleasePin = Boolean(releasePin && releasePin !== "1234");

    const [showProofPopup, setShowProofPopup] = useState(false);
    const [showTransactionPopup, setShowTransactionPopup] = useState(false);
    const [currentStatus, setCurrentStatus] = useState(initialStatus || "REQUESTED");
    const [proofImgUrl, setProofImgUrl] = useState(
        details?.pickupProofUrl || request?.pickupProofUrl || ""
    );
    const [currentReceiver, setCurrentReceiver] = useState(receiver_id || null);
    const currentPayment =
        String(selectedReq?._id) === String(_id)
            ? selectedReq?.payment
            : payment;
    const currentTimestamps =
        String(selectedReq?._id) === String(_id)
            ? selectedReq?.timestamps
            : timestamps;

    const isPaymentComplete = (payment) => {
        const paymentStatus = String(payment?.status || "").toUpperCase();
        return ["SUCCESS", "PAID"].includes(paymentStatus) && Boolean(payment?.transactionId);
    };

    // Sync state if request prop updates
    useEffect(() => {
        if (request?.status) {
            setCurrentStatus(request.status);
        }
        const proof = details?.pickupProofUrl || request?.pickupProofUrl;
        if (proof) {
            setProofImgUrl(proof);
        }
        setCurrentReceiver(receiver_id || null);
    }, [request?.status, details?.pickupProofUrl, request?.pickupProofUrl, receiver_id]);

    // Join private order room & listen for pickup socket events
    useEffect(() => {
        if (!_id || !socket) return;

        const orderIdStr = String(_id);

        const joinRoom = () => {
            socket.emit("joinOrderRoom", orderIdStr);
            console.log(`Socket joined room: order_${orderIdStr}`);
        };

        if (socket.connected) {
            joinRoom();
        }
        socket.on("connect", joinRoom);

        // Receiver just accepted — update status + receiver info
        const handlePickupAccepted = (data) => {
            const eventOrderId = String(data?.pickupId || data?._id || data?.pickupReq?._id || "");
            if (eventOrderId && eventOrderId !== orderIdStr) return;

            const updatedStatus = data?.status || data?.pickupReq?.status || "ACCEPTED";
            const updatedReceiver = data?.pickupReq?.receiver_id || data?.receiver_id || null;
            setCurrentStatus(updatedStatus);
            if (updatedReceiver) setCurrentReceiver(updatedReceiver);
        };

        const handlePickupDone = (data) => {
            console.log("WebSocket pickup event received in RequesterRequest:", data);

            const eventOrderId = String(data?.pickupId || data?._id || data?.pickupReq?._id || "");
            if (eventOrderId && eventOrderId !== orderIdStr) {
                return; // Event is for a different order
            }

            const updatedStatus = data?.status || data?.pickupReq?.status || data?.data?.status || "PICKED";
            const normalizedStatus = updatedStatus.toUpperCase();
            const payment =
                data?.payment ||
                data?.pickupReq?.payment ||
                data?.data?.payment ||
                data?.data?.data?.payment;
            const uploadedProof =
                data?.pickupProofUrl ||
                data?.proofUrl ||
                data?.details?.pickupProofUrl ||
                data?.pickupReq?.details?.pickupProofUrl ||
                data?.screenshot_url;

            setCurrentStatus(updatedStatus);
            if (uploadedProof) {
                setProofImgUrl(uploadedProof);
            }

            if (normalizedStatus === "PAID" && isPaymentComplete(payment)) {
                setShowProofPopup(false);
                setShowTransactionPopup(true);
            } else if (["PICKED", "PICKED"].includes(normalizedStatus)) {
                setShowTransactionPopup(false);
                setShowProofPopup(true);
            }
        };

        socket.on("pickupAccepted", handlePickupAccepted);
        // Listen for specific order room events & global pickup events
        socket.on(`order_${orderIdStr}:picked`, handlePickupDone);
        socket.on("pickup:picked", handlePickupDone);
        socket.on("pickupPicked", handlePickupDone);
        socket.on("pickupUpdated", handlePickupDone);

        return () => {
            socket.emit("leaveOrderRoom", orderIdStr);
            socket.off("connect", joinRoom);
            socket.off("pickupAccepted", handlePickupAccepted);
            socket.off(`order_${orderIdStr}:picked`, handlePickupDone);
            socket.off("pickup:picked", handlePickupDone);
            socket.off("pickupPicked", handlePickupDone);
            socket.off("pickupUpdated", handlePickupDone);
        };
    }, [_id]);

    // Handle click on Picked milestone in VisualTracker
    const handlePickedMilestoneClick = () => {
        const isPicked =
            ["PICKED", "ARRIVED", "DELIVERED", "COMPLETED", "PICKED"].includes(
                (currentStatus || "").toUpperCase()
            ) || Boolean(proofImgUrl);

        if (isPicked) {
            setShowProofPopup(true);
        } else {
            alert("The receiver has not picked up the parcel yet.");
        }
    };

    const handlePaidMilestoneClick = () => {
        if (isPaymentComplete(currentPayment)) {
            setShowTransactionPopup(true);
        }
    };

    const getStatusBadgeColor = (statusStr) => {
        switch (statusStr?.toUpperCase()) {
            case "ACCEPTED":
                return "bg-emerald-100 text-emerald-800";
            case "PICKED":
            case "PICKED":
                return "bg-purple-100 text-purple-800";
            case "REQUESTED":
                return "bg-amber-100 text-amber-800";
            case "COMPLETED":
            case "DELIVERED":
                return "bg-blue-100 text-blue-800";
            default:
                return "bg-gray-100 text-gray-800";
        }
    };

        if (!request) {
        return (
            <div className="flex flex-col items-center justify-center p-6 text-center">
                <p className="text-gray-500 mb-4">No request details available.</p>
                {onBack && (
                    <button
                        onClick={onBack}
                        className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition"
                    >
                        Go Back
                    </button>
                )}
            </div>
        );
    }

    return (
        <div className="w-full max-w-md mx-auto space-y-5 p-4 bg-white rounded-2xl shadow-sm border border-gray-100">
            {/* Header & Back Button */}
            <div className="flex items-center justify-between border-b pb-3">
                <button
                    onClick={onBack}
                    className="flex items-center gap-1.5 text-sm font-semibold text-gray-600 hover:text-gray-900 transition cursor-pointer"
                >
                    <svg
                        className="w-5 h-5"
                        fill="none"
                        stroke="currentColor"
                        viewBox="0 0 24 24"
                    >
                        <path
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            strokeWidth="2"
                            d="M15 19l-7-7 7-7"
                        />
                    </svg>
                    Back
                </button>
                <span
                    className={`px-3 py-1 text-xs font-bold rounded-full uppercase tracking-wide ${getStatusBadgeColor(
                        currentStatus
                    )}`}
                >
                    {currentStatus || "REQUESTED"}
                </span>
            </div>

            {/* Title */}
            <div className="flex items-start justify-between gap-3">
                <div>
                    <h2 className="text-xl font-bold text-gray-800">
                        {details?.item_name || "Pickup Request"}
                    </h2>
                    <p className="text-xs text-gray-400 mt-0.5">Request ID: {_id || "N/A"}</p>
                </div>
                {hasReleasePin && (
                    <div className="shrink-0 border border-emerald-300 bg-emerald-50 px-3 py-2 text-center">
                        <p className="text-[10px] font-bold uppercase text-emerald-700">Release PIN</p>
                        <p className="mt-0.5 font-mono text-lg font-bold tracking-widest text-emerald-900">{releasePin}</p>
                    </div>
                )}
            </div>

            {/* Item & Partner Summary Cards */}
            <div className="grid grid-cols-2 gap-3">
                <div className="bg-gray-50 p-3 rounded-xl border border-gray-100">
                    <span className="text-[11px] text-gray-400 font-semibold uppercase tracking-wider block">
                        Vendor
                    </span>
                    <span className="text-sm font-semibold text-gray-800 mt-1 block">
                        {details?.vendor || "N/A"}
                    </span>
                </div>

                <div className="bg-gray-50 p-3 rounded-xl border border-gray-100">
                    <span className="text-[11px] text-gray-400 font-semibold uppercase tracking-wider block">
                        Delivery Partner
                    </span>
                    <span className="text-sm font-semibold text-gray-800 mt-1 block">
                        {details?.delivery_partner || "N/A"}
                    </span>
                </div>

                <div className="bg-gray-50 p-3 rounded-xl border border-gray-100">
                    <span className="text-[11px] text-gray-400 font-semibold uppercase tracking-wider block">
                        Package Weight
                    </span>
                    <span className="text-sm font-semibold text-amber-700 mt-1 block">
                        {details?.item_weight ? `${details.item_weight} kg` : "N/A"}
                    </span>
                </div> 

                <div className="bg-gray-50 p-3 rounded-xl border border-gray-100">
                    <span className="text-[11px] text-gray-400 font-semibold uppercase tracking-wider block">
                        Est. Arrival Time 
                    </span>
                    <span className="text-sm font-semibold text-emerald-700 mt-1 block">
                        {details?.arrival_time ? `${details.arrival_time} mins` : "N/A"}
                    </span>
                </div>
            </div>

            {/* Destination Details */}
            <div className="bg-blue-50/60 p-4 rounded-xl border border-blue-100 space-y-2">
                <h3 className="text-xs font-bold uppercase tracking-wider text-blue-900 flex items-center gap-1.5">
                    <svg
                        className="w-4 h-4 text-blue-600"
                        fill="none"
                        stroke="currentColor"
                        viewBox="0 0 24 24"
                    >
                        <path
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            strokeWidth="2"
                            d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z"
                        />
                        <path
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            strokeWidth="2"
                            d="M15 11a3 3 0 11-6 0 3 3 0 016 0z"
                        />
                    </svg>
                    Delivery Destination
                </h3>
                <div className="grid grid-cols-3 gap-2 pt-1 text-center">
                    <div className="bg-white p-2 rounded-lg border border-blue-100">
                        <span className="text-[10px] text-gray-400 block font-medium">Block</span>
                        <span className="text-sm font-bold text-blue-800">
                            {details?.block || "N/A"}
                        </span>
                    </div>
                    <div className="bg-white p-2 rounded-lg border border-blue-100">
                        <span className="text-[10px] text-gray-400 block font-medium">Floor</span>
                        <span className="text-sm font-bold text-blue-800">
                            {details?.floor || "N/A"}
                        </span>
                    </div>
                    <div className="bg-white p-2 rounded-lg border border-blue-100">
                        <span className="text-[10px] text-gray-400 block font-medium">Room</span>
                        <span className="text-sm font-bold text-blue-800">
                            {details?.room || "N/A"}
                        </span>
                    </div>
                </div>
            </div>

            {/* Assigned Receiver Info */}
            <div className="bg-gray-50 p-4 rounded-xl border border-gray-100 space-y-2">
                <h3 className="text-xs font-bold uppercase tracking-wider text-gray-500">
                    Assigned Receiver Info
                </h3>
                {currentReceiver ? (
                    <div className="text-xs space-y-1.5 text-gray-700">
                        <p className="flex justify-between">
                            <span className="text-gray-400">Name:</span>
                            <span className="font-semibold text-emerald-700">
                                {currentReceiver.name || "Assigned"}
                            </span>
                        </p>
                        <p className="flex justify-between">
                            <span className="text-gray-400">Phone:</span>
                            <span className="font-semibold text-gray-800">
                                {currentReceiver.phone || "N/A"}
                            </span>
                        </p>
                        <p className="flex justify-between">
                            <span className="text-gray-400">Email:</span>
                            <span className="font-semibold text-gray-800 truncate max-w-[200px]">
                                {currentReceiver.email || "N/A"}
                            </span>
                        </p>
                    </div>
                ) : (
                    <div className="p-3 bg-amber-50 rounded-lg border border-amber-100 text-center">
                        <p className="text-xs text-amber-800 font-medium">
                            Waiting for a receiver to accept your pickup request...
                        </p>
                    </div>
                )}
            </div>

            {/* Optional Screenshot */}
            {details?.screenshot_url && (
                <div className="bg-gray-50 p-3 rounded-xl border border-gray-100 space-y-2">
                    <span className="text-xs font-bold uppercase tracking-wider text-gray-500 block">
                        Item Screenshot
                    </span>
                    <img
                        src={details.screenshot_url}
                        alt="Item screenshot"
                        className="w-full max-h-48 object-cover rounded-lg border border-gray-200"
                    />
                </div>
            )}

            {/* Timestamps */}
            {createdAt && (
                <div className="text-center text-[11px] text-gray-400 pt-1">
                    Created: {new Date(createdAt).toLocaleString()}
                </div>
            )}

            {/* Action Buttons */}
            <div className="flex gap-3 pt-2">
                {currentReceiver?.phone && (
                    <a
                        href={`tel:${currentReceiver.phone}`}
                        className="flex-1 text-center py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white font-semibold text-sm rounded-xl transition shadow-sm"
                    >
                        Call Receiver
                    </a>
                )}
                <button
                    onClick={onBack}
                    className="flex-1 py-2.5 bg-gray-100 hover:bg-gray-200 text-gray-700 font-semibold text-sm rounded-xl transition cursor-pointer"
                >
                    Close Details
                </button>
            </div>

            {/* Visual Tracker (Floating at bottom right viewport) */}
            <VisualTracker
                currentStatus={currentStatus}
                timestamps={currentTimestamps || {}}
                payment={currentPayment || {}}
                onPickedClick={handlePickedMilestoneClick}
                onPaidClick={handlePaidMilestoneClick}
            />

            {/* Proof Image Popup Modal */}
            <ProofImgPopup
                isOpen={showProofPopup}
                imageUrl={proofImgUrl}
                onClose={() => setShowProofPopup(false)}
                title={`Pickup Proof: ${details?.item_name || "Parcel"}`}
            />

            <TransactionPopup
                isOpen={showTransactionPopup}
                payment={currentPayment}
                onClose={() => setShowTransactionPopup(false)}
            />
        </div>
    );
}
