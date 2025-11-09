import React, { useState } from "react";
import { useNavigate } from "react-router-dom";

const localGuides = {
  Hyderabad: [
    { id: "lh1", name: "Ravi", age: 25, rating: 4.8, languages: "Telugu, Hindi", bio: "Knows old city food & hidden spots." },
    { id: "lh2", name: "Shreya", age: 22, rating: 4.5, languages: "Telugu, English", bio: "Great with historic places & cafes." }
  ],
  Bangalore: [
    { id: "lb1", name: "Arjun", age: 26, rating: 4.2, languages: "Kannada, English", bio: "Tech parks to pubs, he knows it all." },
    { id: "lb2", name: "Ananya", age: 23, rating: 4.9, languages: "English, Hindi", bio: "Nature lover, knows best trekking spots." }
  ],
  Pune: [
    { id: "lp1", name: "Saurabh", age: 24, rating: 4.3, languages: "Marathi, Hindi", bio: "Hill stations & historical places expert." }
  ],
  Kolkata: [
    { id: "lk1", name: "Joy", age: 27, rating: 4.6, languages: "Bengali, English", bio: "Cultural tours expert." },
    { id: "lk2", name: "Meera", age: 22, rating: 4.7, languages: "Bengali, Hindi", bio: "Food & markets specialist." }
  ],
};

export default function LocalConnect() {
  const [city, setCity] = useState("");
  const navigate = useNavigate();
  const guides = localGuides[city] || [];

  return (
    <div className="min-h-screen bg-black text-white p-6 pt-24">
      <h1 className="text-3xl font-bold mb-6">Local Connect</h1>

      <select
        className="w-full p-3 bg-gray-800 border border-gray-600 rounded"
        value={city}
        onChange={(e) => setCity(e.target.value)}
      >
        <option value="">Select a city</option>
        {Object.keys(localGuides).map((city) => (
          <option key={city} value={city}>{city}</option>
        ))}
      </select>

      {city && (
        <>
          <h2 className="text-2xl font-semibold mt-6 mb-3">
            Local Guides in {city}:
          </h2>

          <div className="space-y-4">
            {guides.map((g) => (
              <div key={g.id} className="bg-gray-900 p-4 rounded border border-gray-700 flex justify-between items-center">
                <div>
                  <h3 className="text-xl font-semibold">{g.name}</h3>
                  <p className="text-gray-400">{g.age} yrs • Rating: ⭐ {g.rating}</p>
                  <p className="text-gray-400">Languages: {g.languages}</p>
                  <p className="text-gray-400 text-sm mt-1">{g.bio}</p>
                </div>

                <button
                  onClick={() => navigate(`/guide/${g.id}`)}
                  className="bg-green-600 px-3 py-2 rounded hover:bg-green-700"
                >
                  Request Appointment
                </button>
              </div>
            ))}
          </div>
        </>
      )}
    </div>
  );
}
