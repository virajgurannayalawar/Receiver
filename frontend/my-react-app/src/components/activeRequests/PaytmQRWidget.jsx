import { useEffect, useState } from "react";
import { QRCodeSVG } from "qrcode.react";
import { useSelector } from "react-redux";
import { useReceiverApi } from "../../api/useReceiverApi.js";

export default function PaytmQRWidget({ task }) {
  const selectedTask = useSelector((state) => state.selectedPickup.selectedTask);
  const currentTask = String(selectedTask?._id) === String(task?._id) ? selectedTask : task;
  const [qrString, setQrString] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState("");
  const { receivePayment } = useReceiverApi();

  const payment = currentTask?.payment || {};
  const paymentStatus = payment.status?.toUpperCase();
  const isPaid = paymentStatus === "SUCCESS";
  const isFailed = paymentStatus === "FAILED";

  useEffect(() => {
    if (isFailed) {
      setQrString("");
    }
  }, [
    isFailed,
    paymentStatus,
    payment.transactionId,
    payment.paidAt,
  ]);

  useEffect(() => {
    setQrString("");
    setError("");
  }, [currentTask?._id]);

  const createQr = async () => {
    if (!currentTask?._id) {
      setError("Pickup order is not available.");
      return;
    }

    setIsLoading(true);
    setError("");
    setQrString("");
    try {
      const response = await receivePayment(currentTask._id);
      const nextQrString = response.data?.qrString;
      if (!nextQrString) {
        throw new Error("Payment gateway did not return a QR code.");
      }
      setQrString(nextQrString);
    } catch (requestError) {
      setError(requestError.response?.data?.message || "Could not create a payment QR code.");
    } finally {
      setIsLoading(false);
    }
  };

  if (isPaid) {
    return (
      <div className="w-full bg-emerald-50 border border-emerald-300 p-4 space-y-2">
        <p className="text-sm font-bold text-emerald-800">Payment Received</p>
        <p className="text-xs text-emerald-700">Transaction ID: {payment.transactionId || "Pending"}</p>
        <p className="text-xs text-emerald-700">Amount paid: Rs. {Number(payment.amount || 0).toFixed(2)}</p>
      </div>
    );
  }

  return (
    <div className="w-full bg-gray-50 border border-gray-200 p-4 space-y-3">
      <div className="flex items-center justify-between border-b border-gray-200 pb-2">
        <span className="text-xs font-bold text-gray-700 uppercase tracking-wider">Paytm Payment</span>
        <span className="text-[10px] font-extrabold px-2 py-0.5 bg-blue-100 text-blue-800 uppercase">UPI QR</span>
      </div>

      {qrString && (
        <div className="flex justify-center bg-white p-3 border border-gray-200">
          <QRCodeSVG value={qrString} size={208} level="M" includeMargin />
        </div>
      )}

      {error && <p className="text-xs font-medium text-red-600">{error}</p>}
      {isFailed && !qrString && (
        <p className="text-xs font-medium text-red-600">
          Payment failed. Generate a new QR code to retry.
        </p>
      )}

      <button
        onClick={createQr}
        disabled={isLoading}
        className="w-full bg-blue-600 py-2.5 text-sm font-bold text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:bg-gray-400"
      >
        {isLoading
          ? "Generating QR..."
          : qrString
            ? "Generate New QR"
            : isFailed
              ? "Retry Payment"
              : "Show QR"}
      </button>
    </div>
  );
}
