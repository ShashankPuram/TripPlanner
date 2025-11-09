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
} from "firebase/firestore";
import { toast } from "react-hot-toast";
import { Link } from "react-router-dom";

export default function Dashboard() {
  const [groups, setGroups] = useState([]);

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
    const name = prompt("Enter your name to join this group:");
    if (!name) return;

    try {
      await addDoc(collection(db, "groups", groupId, "members"), {
        name,
        joinedAt: new Date(),
      });
      await updateDoc(doc(db, "groups", groupId), {
        membersCount: increment(1),
      });
      toast.success("Joined group!");
    } catch (e) {
      console.error(e);
      toast.error("Failed to join");
    }
  };

  return (
    <div className="min-h-screen bg-black text-white px-6 pt-28 pb-12 max-w-6xl mx-auto">
      <h1 className="text-3xl font-bold mb-6">Explore Groups</h1>

      {groups.length === 0 && (
        <p className="text-gray-400">No groups yet. Create one to get started!</p>
      )}

      <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
        {groups.map((g) => (
          <div key={g.id} className="bg-gray-900 border border-gray-800 rounded p-4">
            <div className="flex items-center justify-between">
              <h2 className="text-xl font-semibold">{g.groupName}</h2>
              <span className="text-xs bg-white/10 rounded px-2 py-1">
                {g.groupType?.toUpperCase()}
              </span>
            </div>
            <div className="mt-2 text-gray-300">
              <div>📍 {g.location}</div>
              <div>🗓️ {g.days} days • 💰 ₹{g.budget}</div>
              <div>👥 {g.membersCount ?? 0} members</div>
            </div>

            <div className="flex gap-3 mt-4">
              <button
                className="flex-1 bg-indigo-600 py-2 rounded hover:bg-indigo-700"
                onClick={() => joinGroup(g.id)}
              >
                Join Group
              </button>
              <Link
                to={`/trip/${g.id}`}
                className="flex-1 text-center bg-gray-700 py-2 rounded hover:bg-gray-600"
              >
                View Details
              </Link>
            </div>

            <Link
              to={`/trip-plan/${g.id}`}
              className="mt-3 block text-center bg-emerald-700 py-2 rounded hover:bg-emerald-800"
            >
              Open Planner
            </Link>
          </div>
        ))}
      </div>
    </div>
  );
}
