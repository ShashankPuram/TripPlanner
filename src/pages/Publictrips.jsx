import React from "react";
import { useNavigate } from "react-router-dom";

export default function PublicTrips() {
  const navigate = useNavigate();

const trips = [
  {
    id: "1",
    place: "Goa",
    groupName: "Goa New Year Trip",
    days: 3,
    createdBy: "Akash",
    price: 3500,
    totalSlots: 10,
    filledSlots: 4,
  },
  {
    id: "2",
    place: "Ooty",
    groupName: "Weekend Hills Getaway",
    days: 2,
    createdBy: "Shravya",
    price: 2500,
    totalSlots: 6,
    filledSlots: 3,
  },
  {
    id: "3",
    place: "Gokarna",
    groupName: "Beach Trek Adventure",
    days: 4,
    createdBy: "Rohith",
    price: 4500,
    totalSlots: 12,
    filledSlots: 8,
  },
];


  return (
    <div className="min-h-screen bg-black text-white p-6 pt-24">
      <h1 className="text-3xl font-bold mb-6">Public Trips</h1>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {trips.map((trip) => (
          <div
            key={trip.id}
            className="bg-gray-900 p-5 rounded-lg border border-gray-700"
          >
            <h2 className="text-2xl font-semibold">{trip.groupName}</h2>
            <p className="mt-2 text-gray-300">Destination: {trip.place}</p>
            <p className="text-gray-300">Trip Duration: {trip.days} days</p>
            <p className="text-gray-400 text-sm mt-2">
              Organizer: {trip.createdBy}
            </p>

            <button
              onClick={() => navigate(`/trip/${trip.id}`)}
              className="mt-4 w-full bg-indigo-600 py-2 rounded hover:bg-indigo-700"
            >
              View Trip
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}
