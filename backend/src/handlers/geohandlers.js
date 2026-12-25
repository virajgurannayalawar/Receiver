import User from "../models/User.js"

export const updateCurrPos=async (payload, acknowledge) => {
        try {
            const userId = socket.data.userId;
            const location = payload?.location;
            const coordinates = location?.coordinates;
            const timestamp = payload?.timestamp;

            if (
                location?.type !== "Point" ||
                !Array.isArray(coordinates) ||
                coordinates.length !== 2 ||
                !coordinates.every((coordinate) => Number.isFinite(Number(coordinate))) ||
                Number(coordinates[0]) < -180 ||
                Number(coordinates[0]) > 180 ||
                Number(coordinates[1]) < -90 ||
                Number(coordinates[1]) > 90 ||
                !timestamp ||
                Number.isNaN(new Date(timestamp).getTime())
            ) {
                acknowledge?.({ success: false, message: "Invalid location payload" });
                return;
            }

            const updatedLocation = {
                type: "Point",
                coordinates: coordinates.map(Number),
            };
            const updatedTimestamp = new Date(timestamp);

            await User.findByIdAndUpdate(
                userId,
                { $set: { currentLocation: updatedLocation } },
                { new: true, runValidators: true }
            );

            const response = {
                success: true,
                location: updatedLocation,
                timestamp: updatedTimestamp,
            };
            acknowledge?.(response);
        } catch (error) {
            console.error("Error updating socket location:", error);
            acknowledge?.({ success: false, message: "Failed to update location" });
        }
    }