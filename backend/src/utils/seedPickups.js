import dotenv from "dotenv";
import ConnectDB from "../config/db.js";
import User from "../models/User.js";
import PickUp from "../models/PickupRequest.js";
import { CAMPUS_LANDMARKS } from "../constants/campusLandmarks.js";

dotenv.config();

const seedPickupRequests = async () => {
  try {
    await ConnectDB();

    // Find or create user with email sam@example.com to act as requester_id
    let user = await User.findOne({ email: "sam@example.com" });
    if (!user) {
      user = await User.create({
        name: "Sam",
        email: "sam@example.com",
        phone: "9998887771",
        roles: ["requester"],
        currentRole: "requester",
      });
      console.log("Created user sam@example.com for seed data:", user._id);
    } else {
      console.log("Using existing user sam@example.com for seed data:", user._id);
    }

    // Delete all existing pickup documents
    await PickUp.deleteMany({});
    console.log("Cleared all existing pickup requests.");

    const vendors = ["Amazon", "Flipkart", "Swiggy", "Zomato", "Myntra"];
    const partners = ["Dunzo", "Shadowfax", "Delhivery", "Ekart", "Porter"];
    const items = [
      "MacBook Pro", "Wireless Headphones", "Mechanical Keyboard", "Pizza Box", "Sneakers"
    ];
    const blockNames = [
      "main_gate",
      "dsi_library",
      "auditorium",
      "girls_hostel",
      "new_cse_building",
    ];
    const floors = ["Ground Floor", "1st Floor", "2nd Floor", "3rd Floor", "4th Floor"];
    const rooms = ["101", "204", "305", "410", "502"];

    const arrivalTimes = [15, 30, 45, 60, 90];
    const itemWeights = [1.5, 0.8, 2.0, 1.2, 3.5];

    const imageUrl = "https://res.cloudinary.com/dqm6qq81y/image/upload/v1786883607/os8d9pmeufabsvuwqlze.jpg";
    const dummyRequests = [];

    for (let i = 0; i < 5; i++) {
      const landmark = CAMPUS_LANDMARKS.find(
        ({ block }) => block === blockNames[i]
      );

      if (!landmark) {
        throw new Error(`Seed landmark not found: ${blockNames[i]}`);
      }

      dummyRequests.push({
        requester_id: user._id,
        status: "REQUESTED",
        timestamps: {
          created_at: new Date()
        },
        details: {
          vendor: vendors[i],
          delivery_partner: partners[i],
          item_name: items[i],
          item_weight: itemWeights[i],
          arrival_time: arrivalTimes[i],
          block: landmark.block,
          floor: floors[i],
          room: rooms[i],
          blockLocation: landmark.blockLocation,
          MilestoneLocation: {
            assignedAt: undefined,
            pickedAt: undefined,
            arrivedAt: undefined,
            deliveredAt: undefined,
          },
          screenshot_url: imageUrl,
          pickupProofUrl: "",
        },
        payment: {
          status: "PENDING",
          transactionId: "",
          amount: 0
        },
        security: {
          release_pin: "",
          pin_attempts: 0
        }
      });
    }

    // Insert dummy pickup requests
    const inserted = await PickUp.insertMany(dummyRequests);
    console.log(`Successfully created and inserted ${inserted.length} dummy pickup requests!`);

    process.exit(0);
  } catch (error) {
    console.error("Error seeding pickup requests:", error);
    process.exit(1);
  }
};

seedPickupRequests();
