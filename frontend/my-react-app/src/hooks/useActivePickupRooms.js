import { useEffect, useMemo } from "react";
import { useDispatch } from "react-redux";
import { updateSelectedPickup } from "../redux/selectedPickup.js";
import { socket } from "./useSocket.js";

const getOrderId = (pickup) => pickup?.pickupId || pickup?._id;

function replacePickup(previousPickups, updatedPickup) {
  const index = previousPickups.findIndex(
    (pickup) => String(pickup._id) === String(updatedPickup._id)
  );

  if (index === -1) return [...previousPickups, updatedPickup];

  return [
    ...previousPickups.slice(0, index),
    updatedPickup,
    ...previousPickups.slice(index + 1),
  ];
}

export default function useActivePickupRooms(pickups, setPickups) {
  const dispatch = useDispatch();
  const roomIds = useMemo(
    () => [...new Set(pickups.map(getOrderId).filter(Boolean).map(String))],
    [pickups]
  );
  const roomKey = roomIds.join(":");

  useEffect(() => {
    const activeRoomIds = roomKey ? roomKey.split(":") : [];
    if (!activeRoomIds.length) return undefined;

    const joinRooms = () => {
      socket.emit("joinOrderRooms", activeRoomIds);
    };

    if (socket.connected) joinRooms();
    socket.on("connect", joinRooms);

    return () => {
      activeRoomIds.forEach((pickupId) => socket.emit("leaveOrderRoom", pickupId));
      socket.off("connect", joinRooms);
    };
  }, [roomKey]);

  useEffect(() => {
    const handlePickupUpdated = (pickup) => {
      if (!pickup?._id) return;

      setPickups((previousPickups) => replacePickup(previousPickups, pickup));
      dispatch(updateSelectedPickup(pickup));
    };

    socket.on("pickupUpdated", handlePickupUpdated);

    return () => socket.off("pickupUpdated", handlePickupUpdated);
  }, [dispatch, setPickups]);
}
