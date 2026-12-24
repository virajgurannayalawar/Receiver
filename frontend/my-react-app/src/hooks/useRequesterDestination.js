import { useState, useEffect } from "react";

export const useRequesterDestination = ({ task, requesterLocation = null } = {}) => {
  const [targetRequesterPos, setTargetRequesterPos] = useState(null);

  useEffect(() => {
    if (task) {
      const coords = task?.details?.blockLocation?.coordinates;
      if (Array.isArray(coords) && coords.length === 2 && (coords[0] !== 0 || coords[1] !== 0)) {
        const latLng = [coords[1], coords[0]];
        setTargetRequesterPos(latLng);
      }
    }
  }, [task, requesterLocation]);

  return {
    targetRequesterPos,
    setTargetRequesterPos,
  };
};