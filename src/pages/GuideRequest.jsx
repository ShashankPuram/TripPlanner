import React, { useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { toast } from "react-hot-toast";

const guideDetails = {
  lh1: { name: "Ravi", city: "Hyderabad" },
  lh2: { name: "Shreya", city: "Hyderabad" },
  lb1: { name: "Arjun", city: "Bangalore" },
  lb2: { name: "Ananya", city: "Bangalore" },
  lp1: { name: "Saurabh", city: "Pune" },
  lk1: { name: "Joy", city: "Kolkata" },
  lk2: { name: "Meera", city: "Kolkata" },
};

export default function GuideRequest() {
  const { guideId } = useParams();
  const navigate = useNavigate();
  const guide = guideDetails[guideId];

  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");

  const handleSendRequest = () => {
    if (!name || !phone) {
      toast.error("Please fill all fields");
      return;
    }
    toast.success(`Appointment request sent to ${guide.name}!`);
    navigate("/localconnect");
  };

  return (
    <div className="min-h-screen bg-black text-white p-6 pt-24 max-w-lg mx-auto">
      <h1 className="text-3xl font-bold mb-4">Request Appointment with {guide.name}</h1>

      <input
        className="w-full p-3 mb-3 bg-gray-800 border border-gray-600 rounded"
        placeholder="Your Name"
        value={name}
        onChange={(e) => setName(e.target.value)}
      />

      <input
        className="w-full p-3 mb-3 bg-gray-800 border border-gray-600 rounded"
        placeholder="Phone Number"
        value={phone}
        onChange={(e) => setPhone(e.target.value)}
      />

      <button
        onClick={handleSendRequest}
        className="w-full bg-green-600 py-3 rounded hover:bg-green-700"
      >
        Send Request
      </button>
    </div>
  );
}
