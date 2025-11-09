import React, { useState } from "react";
import { useNavigate } from "react-router-dom";

const partnersData = {
  Hyderabad: [
    { id: "h1", name: "Sandeep", age: 21, gender: "Male" },
    { id: "h2", name: "Nisha", age: 22, gender: "Female" }
  ],
  Bangalore: [
    { id: "b1", name: "Rahul", age: 23, gender: "Male" },
    { id: "b2", name: "Priya", age: 21, gender: "Female" }
  ],
  Pune: [
    { id: "p1", name: "Akanksha", age: 20, gender: "Female" }
  ],
  Kolkata: [
    { id: "k1", name: "Arjun", age: 24, gender: "Male" },
    { id: "k2", name: "Sneha", age: 22, gender: "Female" },
    { id: "k3", name: "Ritesh", age: 23, gender: "Male" }
  ],
};

export default function FindPartners() {
  const [selectedCity, setSelectedCity] = useState("");
  const navigate = useNavigate();
  const partnerList = partnersData[selectedCity] || [];

  return (
    <div className="min-h-screen bg-black text-white p-6 pt-24">
      <h1 className="text-3xl font-bold mb-6">Find Travel Partners</h1>

      <select
        className="w-full p-3 bg-gray-800 border border-gray-600 rounded"
        value={selectedCity}
        onChange={(e) => setSelectedCity(e.target.value)}
      >
        <option value="">Select your destination</option>
        {Object.keys(partnersData).map((city) => (
          <option key={city} value={city}>{city}</option>
        ))}
      </select>

      {selectedCity && (
        <>
          <h2 className="text-2xl font-semibold mt-6 mb-3">
            People waiting to travel to {selectedCity}:
          </h2>

          <div className="space-y-4">
            {partnerList.map((p) => (
              <div key={p.id} className="bg-gray-900 p-4 rounded border border-gray-700 flex justify-between items-center">
                <div>
                  <h3 className="text-xl font-semibold">{p.name}</h3>
                  <p className="text-gray-400">{p.age} yrs • {p.gender}</p>
                </div>

                <button
                  onClick={() => navigate(`/partner/${p.id}`)}
                  className="bg-indigo-600 px-3 py-2 rounded hover:bg-indigo-700"
                >
                  Request to Join
                </button>
              </div>
            ))}
          </div>
        </>
      )}
    </div>
  );
}
