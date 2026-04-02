import React, { useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import { db } from "../lib/firebase";
import {
  doc,
  getDoc,
  onSnapshot,
  collection,
  addDoc,
  updateDoc,
  increment,
  arrayUnion,
} from "firebase/firestore";
import { toast } from "react-hot-toast";
import { useUser } from "@clerk/clerk-react";

export default function TripDetails() {
  const { tripId } = useParams();
  const [group, setGroup] = useState(null);
  const [members, setMembers] = useState([]);
  const [joinRequests, setJoinRequests] = useState([]);
  const { user } = useUser();
  const [memberName, setMemberName] = useState("");
  const [memberContact, setMemberContact] = useState("");
  const [memberGender, setMemberGender] = useState("male");

  useEffect(() => {
    const load = async () => {
      const snap = await getDoc(doc(db, "groups", tripId));
      if (snap.exists()) setGroup({ id: snap.id, ...snap.data() });
    };
    load();
  }, [tripId]);

  useEffect(() => {
    const unsubMembers = onSnapshot(collection(db, "groups", tripId, "members"), (snap) => {
      const arr = [];
      snap.forEach((d) => arr.push({ id: d.id, ...d.data() }));
      setMembers(arr);
    });

    return () => {
      unsubMembers();
    };
  }, [tripId]);

  useEffect(() => {
    const unsub = onSnapshot(collection(db, "groups", tripId, "joinRequests"), (snap) => {
      const arr = [];
      snap.forEach((d) => arr.push({ id: d.id, ...d.data() }));
      setJoinRequests(arr);
    });
    return () => unsub();
  }, [tripId]);

  const handleRequestAction = async (req, action) => {
    if (!group) return;
    try {
      if (action === "accept") {
        const totalAllowed = Number(group.totalPeopleAllowed || 0);
        const current = Number(group.membersCount || 0);
        if (group.tripType !== "solo" && totalAllowed > 0 && current >= totalAllowed) {
          toast.error("Trip has no remaining slots");
          return;
        }
        await addDoc(collection(db, "groups", tripId, "members"), {
          name: req.requesterName || "New member",
          gender: req.requesterGender || "male",
          contact: req.requesterContact || "",
          joinedAt: new Date(),
          clerkUserId: req.clerkUserId || "anonymous"
        });
        await updateDoc(doc(db, "groups", tripId), { 
          membersCount: increment(1),
          memberIds: arrayUnion(req.clerkUserId || "anonymous") 
        });
        setGroup((prev) => ({ 
          ...prev, 
          membersCount: (prev?.membersCount || 0) + 1,
          memberIds: [...(prev?.memberIds || []), req.clerkUserId]
        }));
      }
      await updateDoc(doc(db, "groups", tripId, "joinRequests", req.id), { status: action });
      toast.success(`Request ${action}ed`);
    } catch (e) {
      console.error(e);
      toast.error("Failed to update request");
    }
  };

  const addManualMember = async () => {
    if (!memberName || !memberContact) {
      toast.error("Enter member name and contact");
      return;
    }
    try {
      const totalAllowed = Number(group.totalPeopleAllowed || 0);
      const current = Number(group.membersCount || 0);
      if (group.tripType !== "solo" && totalAllowed > 0 && current >= totalAllowed) {
        toast.error("Trip has no remaining slots");
        return;
      }
      await addDoc(collection(db, "groups", tripId, "members"), {
        name: memberName,
        contact: memberContact,
        gender: memberGender,
        joinedAt: new Date(),
        source: "manual",
      });
      await updateDoc(doc(db, "groups", tripId), { membersCount: increment(1) });
      setGroup((prev) => ({ ...prev, membersCount: (prev?.membersCount || 0) + 1 }));
      setMemberName("");
      setMemberContact("");
      setMemberGender("male");
      toast.success("Member added");
    } catch (e) {
      console.error(e);
      toast.error("Failed to add member");
    }
  };

  const joinGroup = async () => {
    const name = prompt("Enter your name to join this group:");
    if (!name) return;
    const genderInput = prompt("Enter gender (male/female):", "male");
    const gender = (genderInput || "").toLowerCase();
    if (gender !== "male" && gender !== "female") {
      toast.error("Please enter a valid gender (male or female)");
      return;
    }

    try {
      if (group.tripType === "solo") {
        // Solo trips require an explicit join request approval flow usually, but we can reuse joinRequests
        await addDoc(collection(db, "groups", tripId, "joinRequests"), {
          requesterName: name,
          requesterGender: gender,
          requesterContact: "Direct Join", 
          clerkUserId: user?.id || "anonymous",
          status: "pending",
          createdAt: new Date()
        });
        toast.success("Request sent to the creator!");
      } else {
        await addDoc(collection(db, "groups", tripId, "members"), {
          name,
          gender,
          joinedAt: new Date(),
          clerkUserId: user?.id || "anonymous",
        });
        await updateDoc(doc(db, "groups", tripId), {
          membersCount: increment(1),
          memberIds: arrayUnion(user?.id || "anonymous"),
        });
        toast.success("Joined group!");
      }
    } catch (e) {
      console.error(e);
      toast.error("Failed to join");
    }
  };

  const maleCount = members.filter((m) => (m.gender || "").toLowerCase() === "male").length;
  const femaleCount = members.filter((m) => (m.gender || "").toLowerCase() === "female").length;

  if (!group) {
    return <div className="text-white pt-24 text-center">Loading…</div>;
  }

  const isCreator = group.createdById === user?.id;
  const isMember = group.memberIds?.includes(user?.id);
  const canAccessDetails = isCreator || isMember;

  return (
    <div className="min-h-screen bg-black text-white px-6 pt-28 pb-16 max-w-6xl mx-auto">
      <div className="flex items-start justify-between gap-6 flex-wrap">
        <div>
          <h1 className="text-3xl font-bold">{group.groupName}</h1>
          <div className="text-gray-300 mt-2 space-y-1">
            <div>📍 {group.location}</div>
            
            {group.startDate && group.endDate ? (
              <div>🗓️ {group.startDate} to {group.endDate}</div>
            ) : group.days ? (
              <div>🗓️ {group.days} days</div>
            ) : null}

            <div>💰 ₹{group.budget} • <span className="bg-white/10 px-2 py-0.5 rounded ml-2">{group.groupType?.toUpperCase()}</span></div>
            <div>👤 Creator: {group.createdBy}</div>
          </div>
          {isCreator && (
            <div className="text-gray-400 mt-4 text-sm font-mono border border-gray-700 bg-gray-900 p-3 rounded">
              <div className="mb-1"><strong>Group ID:</strong> {group.id}</div>
              <div><strong>Share Link:</strong> {window.location.origin}/trip/{group.id}</div>
            </div>
          )}
        </div>

        <div className="flex gap-3">
          {canAccessDetails ? (
            <>
               <a
                href={`/expenses/${group.id}`}
                className="bg-indigo-600 px-4 py-2 rounded hover:bg-indigo-700"
              >
                Expense Tracker
              </a>
              <a
                href={`/trip-plan/${group.id}`}
                className="bg-emerald-600 px-4 py-2 rounded hover:bg-emerald-700"
              >
                Open Planner
              </a>
            </>
          ) : (
            <button
              onClick={joinGroup}
              className="bg-indigo-600 px-6 py-2 xl rounded hover:bg-indigo-700 font-semibold"
            >
              Request to Join Trip
            </button>
          )}
        </div>
      </div>

      <div className="mt-10 border-t border-gray-800 pt-10">
        {!canAccessDetails ? (
           <div className="text-center py-12 bg-gray-900 border border-gray-800 rounded">
             <h2 className="text-xl font-semibold mb-2">Private Trip Contents</h2>
             <p className="text-gray-400">Join the trip to see the itinerary, chat, and members.</p>
           </div>
        ) : (
          <>
            {/* Display the Trip Plan locally */}
            {group.plan && group.plan.length > 0 && (
              <section className="mb-10">
                <h2 className="text-2xl font-semibold mb-4">Itinerary / Trip Plan</h2>
                <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                  {group.plan.map(day => (
                    <div key={day.id} className="bg-gray-900 border border-gray-700 rounded p-4">
                       <h3 className="text-xl border-b border-gray-700 pb-2 mb-3">Day {day.id}</h3>
                       {day.places.length === 0 ? (
                         <div className="text-gray-500 text-sm">No places planned</div>
                       ) : (
                         <ul className="space-y-2">
                           {day.places.map((p, idx) => (
                              <li key={idx} className="bg-gray-800 p-2 rounded text-sm shadow-sm">{p.name}</li>
                           ))}
                         </ul>
                       )}
                    </div>
                  ))}
                </div>
              </section>
            )}

            {/* Members */}
            <section className="mb-10">
              <h2 className="text-2xl font-semibold mb-4">Members ({members.length + 1})</h2>
              <div className="text-sm text-gray-400 mb-3">{maleCount} male • {femaleCount} female</div>
              <div className="grid sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3">
                 {/* Explicitly show creator */}
                 <div className="bg-gray-900 border border-indigo-500/50 rounded p-3 relative overflow-hidden">
                    <div className="absolute top-0 right-0 bg-indigo-600 text-xs px-2 py-0.5 rounded-bl">Creator</div>
                    <div className="font-medium mt-2">{group.createdBy}</div>
                  </div>
                {members.map((m) => (
                  <div key={m.id} className="bg-gray-900 border border-gray-800 rounded p-3">
                    <div className="font-medium">{m.name}</div>
                  </div>
                ))}
              </div>
            </section>

            {isCreator && (
              <section>
                <div className="grid md:grid-cols-2 gap-6">
                  {/* Join Requests */}
                  <div>
                    <h2 className="text-2xl font-semibold mb-4">Join Requests</h2>
                    {joinRequests.length === 0 ? (
                      <div className="text-gray-400 bg-gray-900 p-4 rounded border border-gray-800">No requests yet.</div>
                    ) : (
                      <div className="space-y-3">
                        {joinRequests.map((req) => (
                          <div key={req.id} className="bg-gray-900 border border-gray-800 rounded p-4 flex justify-between items-center gap-4">
                            <div>
                              <div className="font-medium">{req.requesterName}</div>
                              <div className="text-sm text-gray-400">{req.requesterContact}</div>
                              <div className="text-sm text-gray-300 mt-1">{req.message}</div>
                              <div className="text-xs text-gray-500 mt-1">Status: {req.status || "pending"}</div>
                            </div>
                            {(req.status || "pending") === "pending" && (
                              <div className="flex gap-2">
                                <button onClick={() => handleRequestAction(req, "accept")} className="bg-emerald-600 px-3 py-2 rounded hover:bg-emerald-700">Accept</button>
                                <button onClick={() => handleRequestAction(req, "reject")} className="bg-red-600 px-3 py-2 rounded hover:bg-red-700">Reject</button>
                              </div>
                            )}
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                  
                  {/* Manual Participant Addition */}
                  <div>
                    <h2 className="text-2xl font-semibold mb-4">Manual Addition</h2>
                    <div className="bg-gray-900 border border-gray-800 rounded p-4 flex flex-col gap-3">
                      <input
                        className="p-2 rounded bg-gray-800 border border-gray-700"
                        placeholder="Member name"
                        value={memberName}
                        onChange={(e) => setMemberName(e.target.value)}
                      />
                      <input
                        className="p-2 rounded bg-gray-800 border border-gray-700"
                        placeholder="Member contact"
                        value={memberContact}
                        onChange={(e) => setMemberContact(e.target.value)}
                      />
                      <select
                        className="p-2 rounded bg-gray-800 border border-gray-700"
                        value={memberGender}
                        onChange={(e) => setMemberGender(e.target.value)}
                      >
                        <option value="male">male</option>
                        <option value="female">female</option>
                      </select>
                      <button onClick={addManualMember} className="bg-emerald-600 rounded hover:bg-emerald-700 py-2 mt-2">
                        Add Member Directly
                      </button>
                    </div>
                  </div>
                </div>
              </section>
            )}
          </>
        )}
      </div>
    </div>
  );
}
