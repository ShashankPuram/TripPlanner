import React, { useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { toast } from "react-hot-toast";

const partnerDetails = {
  h1: { name: "Sandeep", city: "Hyderabad" },
  h2: { name: "Nisha", city: "Hyderabad" },
  b1: { name: "Rahul", city: "Bangalore" },
  b2: { name: "Priya", city: "Bangalore" },
  p1: { name: "Akanksha", city: "Pune" },
  k1: { name: "Arjun", city: "Kolkata" },
  k2: { name: "Sneha", city: "Kolkata" },
  k3: { name: "Ritesh", city: "Kolkata" },
};

export default function PartnerRequest() {
  const { partnerId } = useParams();
  const navigate = useNavigate();
  const partner = partnerDetails[partnerId];

  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");

  const sendRequest = () => {
    if (!name || !phone) {
      toast.error("Please fill all fields");
      return;
    }

    toast.success(`Request sent to ${partner.name}!`);
    navigate("/find-partners");
  };

  return (
    <div className="min-h-screen bg-black text-white p-6 pt-24 max-w-lg mx-auto">
      <h1 className="text-3xl font-bold mb-4">Request to travel with {partner.name}</h1>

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
        onClick={sendRequest}
        className="w-full bg-green-600 py-3 rounded hover:bg-green-700"
      >
        Send Request
      </button>
    </div>
  );
}
