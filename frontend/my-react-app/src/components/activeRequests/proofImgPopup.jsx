import React from "react";

export default function ProofImgPopup({ imageUrl, isOpen, onClose, title = "Pickup Proof Image" }) {
  if (!isOpen) return null;

  return (
    <div 
      className="fixed inset-0 bg-black/60 backdrop-blur-xs flex items-center justify-center z-[9999] p-4 animate-in fade-in duration-200"
      onClick={onClose}
    >
      <div 
        className="bg-white rounded-2xl max-w-md w-full overflow-hidden shadow-2xl border border-gray-100 transform transition-all animate-in zoom-in-95 duration-200"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-gray-100 bg-gray-50/80">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-full bg-emerald-100 text-emerald-700 flex items-center justify-center font-bold text-sm">
              ✓
            </div>
            <div>
              <h3 className="font-bold text-gray-800 text-base">{title}</h3>
              <p className="text-xs text-gray-500">Uploaded by Receiver as pickup proof</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="w-8 h-8 rounded-full bg-gray-200/80 hover:bg-gray-300 flex items-center justify-center text-gray-600 font-bold transition text-lg cursor-pointer"
            title="Close"
          >
            ✕
          </button>
        </div>

        {/* Body Image */}
        <div className="p-4 bg-gray-900/5 flex items-center justify-center min-h-[220px]">
          {imageUrl ? (
            <img
              src={imageUrl}
              alt="Proof of Pickup"
              className="max-h-[380px] w-auto max-w-full object-contain rounded-xl shadow-md border border-gray-200"
            />
          ) : (
            <div className="text-center py-8 px-4 text-gray-400">
              <p className="text-sm">No proof image available yet.</p>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="p-4 bg-gray-50 flex items-center justify-between border-t border-gray-100 text-xs text-gray-500">
          <span className="flex items-center gap-1 text-emerald-600 font-semibold">
            <span className="w-2 h-2 rounded-full bg-emerald-500"></span>
            Verified Pickup Proof
          </span>
          <button
            onClick={onClose}
            className="px-4 py-2 bg-gray-900 text-white rounded-xl font-semibold hover:bg-gray-800 transition cursor-pointer"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
}
