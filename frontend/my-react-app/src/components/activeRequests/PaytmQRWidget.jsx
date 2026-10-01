import { useState } from "react";
import axios from "axios";
import { QRCodeSVG } from "qrcode.react";
import { useSelector } from "react-redux";

export default function PaytmQRWidget({ task }) {
  const selectedTask = useSelector((state) => state.selectedPickup.selectedTask);
  const currentTask = String(selectedTask?._id) === String(task?._id) ? selectedTask : task;
  const [amount, setAmount] = useState(currentTask?.payment?.amount || "");
  const [qrString, setQrString] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState("");

  const payment = currentTask?.payment || {};
  const paymentStatus = payment.status?.toUpperCase();
  const isPaid = paymentStatus === "PAID";
  const isFailed = paymentStatus === "FAILED";

  const createQr = async () => {
    const paymentAmount = Number(amount);
    if (!currentTask?._id || !Number.isFinite(paymentAmount) || paymentAmount <= 0) {
      setError("Enter a valid payment amount.");
      return;
    }

    setIsLoading(true);
    setError("");
    try {
      const response = await axios.post(
        `${import.meta.env.VITE_BACKEND_URL}pickup/receivePayment`,
        { orderId: currentTask._id, amount: paymentAmount }
      );

      setQrString(response.data.qrString);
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

      <label className="block text-xs font-semibold text-gray-600">
        Amount (INR)
        <input
          type="number"
          min="1"
          step="0.01"
          value={amount}
          onChange={(event) => setAmount(event.target.value)}
          disabled={Boolean(qrString) && !isFailed}
          className="mt-1 w-full border border-gray-300 bg-white px-3 py-2 text-sm outline-none focus:border-blue-500"
        />
      </label>

      {qrString && !isFailed && (
        <div className="flex justify-center bg-white p-3 border border-gray-200">
          <QRCodeSVG value={qrString} size={208} level="M" includeMargin />
        </div>
      )}

      {error && <p className="text-xs font-medium text-red-600">{error}</p>}
      {isFailed && <p className="text-xs font-medium text-red-600">Payment failed. Generate a new QR code to retry.</p>}

      <button
        onClick={createQr}
        disabled={isLoading}
        className="w-full bg-blue-600 py-2.5 text-sm font-bold text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:bg-gray-400"
      >
        {isLoading ? "Generating QR..." : isFailed ? "Retry Payment" : qrString ? "QR Generated" : "Show QR"}
      </button>
    </div>
  );
}
