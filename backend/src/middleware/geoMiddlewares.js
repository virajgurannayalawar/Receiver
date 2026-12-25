export const validateMilestoneLocation = (req, res, next) => {
  const location = req.body?.location;
  const coordinates = location?.coordinates;

  if (
    location?.type !== "Point" ||
    !Array.isArray(coordinates) ||
    coordinates.length !== 2 ||
    !coordinates.every((coordinate) => Number.isFinite(Number(coordinate))) ||
    Number(coordinates[0]) < -180 ||
    Number(coordinates[0]) > 180 ||
    Number(coordinates[1]) < -90 ||
    Number(coordinates[1]) > 90
  ) {
    return res.status(400).json({
      success: false,
      message: "location must be a valid GeoJSON Point with [longitude, latitude] coordinates",
    });
  }

  req.body.location = {
    type: "Point",
    coordinates: coordinates.map(Number),
  };
  next();
};
 