import { useEffect, useState } from "react";
import { useReceiverApi } from "../../api/useReceiverApi.js";

const formatDate = (value) => {
  if (!value) return "N/A";
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "N/A" : date.toLocaleString();
};

export default function History() {
  const { fetchHistory } = useReceiverApi();
  const [history, setHistory] = useState([]);
  const [selected, setSelected] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let mounted = true;
    const loadHistory = async () => {
      const response = await fetchHistory();
      if (mounted) setHistory(response?.data?.history || []);
      if (mounted) setLoading(false);
    };
    loadHistory();
    return () => {
      mounted = false;
    };
  }, [fetchHistory]);

  if (loading) {
    return <div className="w-full py-10 text-center text-gray-500">Loading history...</div>;
  }

  return (
    <div className="w-full max-w-md space-y-4">
      <h2 className="text-xl font-bold text-gray-800">Delivery History</h2>
      {history.length === 0 ? (
        <div className="rounded-2xl border border-gray-100 bg-white p-6 text-center text-sm text-gray-500 shadow-sm">
          No completed deliveries found.
        </div>
      ) : history.map((pickup) => {
        const details = pickup.details || {};
        const requester = pickup.requester_id;
        const isSelected = String(selected?._id) === String(pickup._id);

        return (
          <button
            type="button"
            key={pickup._id}
            onClick={() => setSelected(isSelected ? null : pickup)}
            className="w-full rounded-2xl border border-gray-100 bg-white p-4 text-left shadow-sm transition hover:border-blue-200"
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="font-bold text-gray-800">{details.item_name || "Pickup Request"}</p>
                <p className="text-xs text-gray-500">
                  {details.delivery_partner || "Unknown partner"} · {details.vendor || "Unknown vendor"}
                </p>
              </div>
              <span className="rounded-full bg-emerald-100 px-2 py-1 text-[10px] font-bold uppercase text-emerald-700">
                {pickup.status}
              </span>
            </div>

            {isSelected && (
              <div className="mt-4 space-y-3 border-t pt-3 text-sm">
                <div>
                  <p className="text-xs font-bold uppercase text-gray-400">Delivery details</p>
                  <p className="text-gray-700">
                    Block {details.block || "N/A"}, Floor {details.floor || "N/A"}, Room {details.room || "N/A"}
                  </p>
                  <p className="text-gray-700">Weight: {details.item_weight ? `${details.item_weight} kg` : "N/A"}</p>
                  <p className="text-gray-700">Delivered: {formatDate(pickup.timestamps?.delivered_at)}</p>
                </div>
                <div>
                  <p className="text-xs font-bold uppercase text-gray-400">Requester</p>
                  <p className="text-gray-700">{requester?.name || "N/A"}</p>
                  {requester?.email && <p className="text-gray-700">{requester.email}</p>}
                  {requester?.phone && <p className="text-gray-700">{requester.phone}</p>}
                </div>
              </div>
            )}
          </button>
        );
      })}
    </div>
  );
}
