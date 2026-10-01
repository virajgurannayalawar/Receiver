export default function TransactionPopup({ isOpen, payment, onClose }) {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4" onClick={onClose}>
      <div
        className="w-full max-w-sm bg-white p-5 shadow-xl"
        role="dialog"
        aria-modal="true"
        aria-label="Payment transaction details"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-gray-200 pb-3">
          <h2 className="text-base font-bold text-gray-800">Payment Confirmed</h2>
          <button
            onClick={onClose}
            aria-label="Close transaction details"
            className="text-lg font-bold leading-none text-gray-500 hover:text-gray-800"
          >
            x
          </button>
        </div>

        <dl className="mt-4 space-y-3 text-sm">
          <div className="flex justify-between gap-4">
            <dt className="text-gray-500">Transaction ID</dt>
            <dd className="break-all text-right font-semibold text-gray-800">{payment?.transactionId}</dd>
          </div>
          <div className="flex justify-between gap-4">
            <dt className="text-gray-500">Amount paid</dt>
            <dd className="font-semibold text-emerald-700">Rs. {Number(payment?.amount || 0).toFixed(2)}</dd>
          </div>
          <div className="flex justify-between gap-4">
            <dt className="text-gray-500">Paid at</dt>
            <dd className="text-right font-medium text-gray-800">
              {payment?.paidAt ? new Date(payment.paidAt).toLocaleString() : "Confirmed"}
            </dd>
          </div>
        </dl>
      </div>
    </div>
  );
}
