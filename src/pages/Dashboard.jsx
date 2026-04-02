import React, { useEffect, useState } from "react";
import { db } from "../lib/firebase";
import {
  collection,
  onSnapshot,
  orderBy,
  query,
  doc,
  addDoc,
  updateDoc,
  increment,
  arrayUnion,
} from "firebase/firestore";
import { toast } from "react-hot-toast";
import { Link } from "react-router-dom";
import { useUser } from "@clerk/clerk-react";

export default function Dashboard() {
  const [groups, setGroups] = useState([]);
  const [tripIdInput, setTripIdInput] = useState("");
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

  const joinGroup = async (groupId) => {
    const group = groups.find(g => g.id === groupId);
    if (!group) return;

    if (group.createdById === user?.id) {
      toast.error("You are the creator of this trip");
      return;
    }

    if (group.memberIds?.includes(user?.id)) {
      toast.error("You have already joined this trip");
      return;
    }

    const name = prompt("Enter your name to join this group:");
    if (!name) return;
    const genderInput = prompt("Enter gender (male/female):", "male");
    const gender = (genderInput || "").toLowerCase();
    if (gender !== "male" && gender !== "female") {
      toast.error("Please enter a valid gender (male or female)");
      return;
    }

    try {
      await addDoc(collection(db, "groups", groupId, "members"), {
        name,
        gender,
        joinedAt: new Date(),
        clerkUserId: user?.id || "anonymous",
      });
      await updateDoc(doc(db, "groups", groupId), {
        membersCount: increment(1),
        memberIds: arrayUnion(user?.id || "anonymous"),
      });
      toast.success("Joined group!");
    } catch (e) {
      console.error(e);
      toast.error("Failed to join");
    }
  };

  const joinByTripId = () => {
    const found = groups.find((g) => (g.tripId || g.id) === tripIdInput.trim());
    if (!found) {
      toast.error("Trip not found");
      return;
    }
    joinGroup(found.id);
  };

  // Filter out created trips, keep only Public ones that are not solo trips
  // Solo trips should only show in "Find Partners".
  const exploreTrips = groups.filter((g) => 
    g.createdById !== (user?.id || "anonymous") && 
    g.isPublic === true &&
    g.tripType !== "solo"
  ).slice(0, 10);

  return (
    <div className="min-h-screen bg-black text-white px-6 pt-28 pb-12 max-w-6xl mx-auto">
      <div className="mb-6 flex items-center justify-between">
        <h1 className="text-3xl font-bold">Explore Group Trips</h1>
        <Link to="/profile" className="bg-gray-800 border border-gray-700 px-4 py-2 rounded hover:bg-gray-700">
          Go To My Profile
        </Link>
      </div>
      
      <div className="mb-8 bg-gray-900 border border-gray-800 rounded p-4">
        <h2 className="text-lg font-semibold mb-2">Join a Private Trip (via ID)</h2>
        <div className="flex gap-2">
          <input
            className="flex-1 p-2 rounded bg-gray-800 border border-gray-700"
            placeholder="Enter Group ID"
            value={tripIdInput}
            onChange={(e) => setTripIdInput(e.target.value)}
          />
          <button onClick={joinByTripId} className="bg-indigo-600 px-4 py-2 rounded hover:bg-indigo-700">
            Join Trip
          </button>
        </div>
      </div>

      {exploreTrips.length === 0 ? (
         <div className="text-center bg-gray-900 border border-gray-800 rounded p-8">
           <h2 className="text-xl font-semibold mb-2">Welcome to Trip Planner!</h2>
           <p className="text-gray-400 mb-4">There are no public group trips available at the moment.</p>
           <Link to="/CreateTrip" className="bg-indigo-600 text-white px-4 py-2 rounded hover:bg-indigo-700 inline-block">
             Create a Trip
           </Link>
         </div>
      ) : (
        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {exploreTrips.map((g) => {
            const hasJoined = g.memberIds?.includes(user?.id);

            return (
              <div key={g.id} className="bg-gray-900 border border-gray-800 rounded p-4">
                <div className="flex items-center justify-between">
                  <h2 className="text-xl font-semibold">{g.groupName}</h2>
                  <span className="text-xs bg-white/10 rounded px-2 py-1">
                    {g.groupType?.toUpperCase()}
                  </span>
                </div>
                <div className="mt-2 text-gray-300">
                  <div className="truncate">📍 {g.location}</div>
                  {g.startDate && g.endDate ? (
                    <div className="text-sm mt-1">🗓️ {g.startDate} to {g.endDate}</div>
                  ) : g.days ? (
                    <div className="text-sm mt-1">🗓️ {g.days} days</div>
                  ) : null}
                  <div className="text-sm">💰 ₹{g.budget} • 👥 {g.membersCount ?? 0} members</div>
                </div>

                <div className="flex gap-3 mt-4">
                  <Link
                    to={`/trip/${g.id}`}
                    className="flex-1 text-center bg-gray-800 border border-gray-700 py-2 rounded hover:bg-gray-700"
                  >
                    View Details
                  </Link>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
