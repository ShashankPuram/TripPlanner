import React, { useEffect, useState } from "react";
import { db } from "../lib/firebase";
import { collection, onSnapshot, orderBy, query } from "firebase/firestore";
import { Link } from "react-router-dom";
import { useUser } from "@clerk/clerk-react";

export default function Profile() {
  const [groups, setGroups] = useState([]);
  const { user } = useUser();

  useEffect(() => {
    const q = query(collection(db, "groups"), orderBy("createdAt", "desc"));
    const unsub = onSnapshot(q, (snap) => {
      const arr = [];
      snap.forEach((d) => arr.push({ id: d.id, ...d.data() }));
      setGroups(arr);
    });
    return () => unsub();
  }, []);

  const myCreatedTrips = groups.filter((g) => g.createdById === user?.id);
  // Joined trips are ones where memberIds includes user.id AND user is NOT the creator
  const joinedTrips = groups.filter(
    (g) => g.memberIds?.includes(user?.id) && g.createdById !== user?.id
  );

  return (
    <div className="min-h-screen bg-black text-white px-6 pt-28 pb-12 max-w-6xl mx-auto">
      <h1 className="text-3xl font-bold mb-8 text-indigo-400">My Profile</h1>

      <section className="mb-12">
        <h2 className="text-2xl font-semibold mb-6 flex items-center gap-2">
          <span>🛠️</span> Trips I've Created
        </h2>
        {myCreatedTrips.length === 0 ? (
          <div className="p-6 bg-gray-900 border border-gray-800 rounded">
            <p className="text-gray-400 mb-3">You haven't created any trips yet.</p>
            <Link to="/CreateTrip" className="text-indigo-400 hover:text-indigo-300">
              Create one now &rarr;
            </Link>
          </div>
        ) : (
          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {myCreatedTrips.map((g) => (
              <div key={g.id} className="bg-gray-900 border border-gray-800 rounded p-4 flex flex-col justify-between">
                <div>
                  <div className="flex items-center justify-between">
                    <h3 className="text-xl font-semibold">{g.groupName}</h3>
                    <span className="text-xs bg-indigo-900/50 text-indigo-300 border border-indigo-700/50 px-2 py-1 rounded">
                      CREATOR
                    </span>
                  </div>
                  <div className="mt-2 text-gray-300 text-sm space-y-1">
                    <div className="truncate">📍 {g.location}</div>
                    {g.startDate && g.endDate ? (
                      <div>🗓️ {g.startDate} to {g.endDate}</div>
                    ) : g.days ? (
                      <div>🗓️ {g.days} days</div>
                    ) : null}
                    <div>💰 ₹{g.budget}</div>
                    <div>👥 {g.membersCount ?? 0} joined members</div>
                    <div className="font-mono text-xs text-gray-500 mt-2">ID: {g.tripId || g.id}</div>
                  </div>
                </div>

                <div className="mt-4 flex flex-col gap-2">
                  <Link to={`/trip/${g.id}`} className="block text-center bg-gray-800 border border-gray-700 py-2 rounded hover:bg-gray-700">
                    Manage Trip Details
                  </Link>
                  <Link to={`/trip-plan/${g.id}`} className="block text-center bg-emerald-600 py-2 rounded hover:bg-emerald-700">
                    Open Planner
                  </Link>
                  <Link to={`/expenses/${g.id}`} className="block text-center bg-indigo-600 py-2 rounded hover:bg-indigo-700">
                    Expense Tracker
                  </Link>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      <section>
        <h2 className="text-2xl font-semibold mb-6 flex items-center gap-2">
          <span>🎒</span> Joined Trips
        </h2>
        {joinedTrips.length === 0 ? (
          <div className="p-6 bg-gray-900 border border-gray-800 rounded">
            <p className="text-gray-400 mb-3">You haven't joined any trips.</p>
            <Link to="/dashboard" className="text-indigo-400 hover:text-indigo-300">
              Explore public trips &rarr;
            </Link>
          </div>
        ) : (
          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
             {joinedTrips.map((g) => (
              <div key={g.id} className="bg-gray-900 border border-gray-800 rounded p-4 flex flex-col justify-between">
                <div>
                  <h3 className="text-xl font-semibold">{g.groupName}</h3>
                  <div className="mt-2 text-gray-300 text-sm space-y-1">
                    <div className="truncate">📍 {g.location}</div>
                    {g.startDate && g.endDate ? (
                      <div>🗓️ {g.startDate} to {g.endDate}</div>
                    ) : g.days ? (
                      <div>🗓️ {g.days} days</div>
                    ) : null}
                    <div>Creator: {g.createdBy || "Anonymous"}</div>
                  </div>
                </div>

                <div className="mt-4 flex flex-col gap-2">
                  <Link to={`/trip/${g.id}`} className="block text-center bg-gray-800 border border-gray-700 py-2 rounded hover:bg-gray-700">
                    View Trip Details
                  </Link>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
