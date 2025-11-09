import React, { useState } from "react";
import { toast } from "react-hot-toast";
import { db } from "../lib/firebase";
import { addDoc, collection, serverTimestamp } from "firebase/firestore";
import { useJsApiLoader, Autocomplete } from "@react-google-maps/api";

export default function CreateTrip() {
  const [step, setStep] = useState(1);
  const [location, setLocation] = useState("");
  const [groupName, setGroupName] = useState("");
  const [days, setDays] = useState("");
  const [budget, setBudget] = useState("");
  const [groupType, setGroupType] = useState("public");

  const [createdId, setCreatedId] = useState(null);

  const { isLoaded } = useJsApiLoader({
    googleMapsApiKey: import.meta.env.VITE_GOOGLE_MAPS_API_KEY,
    libraries: ["places"],
  });

  if (!isLoaded) {
    return <div className="text-white pt-24 text-center">Loading Maps…</div>;
  }

  const handleGroupCreate = async () => {
    if (!groupName || !days || !budget || !location) {
      toast.error("Please fill all fields");
      return;
    }
    try {
      const data = {
        location,
        groupName,
        days: Number(days),
        budget: Number(budget),
        groupType,
        createdAt: serverTimestamp(),
        createdBy: "TEMP_USER", // plug auth UID later
        membersCount: 1,
      };
      const ref = await addDoc(collection(db, "groups"), data);
      setCreatedId(ref.id);
      toast.success("Group created!");

      // Show share section first, then let them jump to planner
      setStep(3);
    } catch (e) {
      console.error(e);
      toast.error("Failed to create group");
    }
  };

  const shareLink = createdId
    ? `${window.location.origin}/trip/${createdId}`
    : "";

  return (
    <div className="min-h-screen bg-black text-white p-6 pt-24 max-w-xl mx-auto">
      {/* STEP 1: Location */}
      {step === 1 && (
        <>
          <h1 className="text-3xl font-bold mb-4">Where do you want to travel?</h1>
          <Autocomplete>
            <input
              className="w-full p-3 rounded bg-gray-800 border border-gray-600"
              placeholder="Enter destination (e.g., Hyderabad)"
              value={location}
              onChange={(e) => setLocation(e.target.value)}
            />
          </Autocomplete>
          <button
            onClick={() => location && setStep(2)}
            className="mt-4 w-full bg-indigo-600 py-2 rounded"
          >
            Next
          </button>
        </>
      )}

      {/* STEP 2: Group form */}
      {step === 2 && (
        <>
          <h1 className="text-2xl font-bold mb-4">Create Group for {location}</h1>
          <input
            className="w-full p-3 bg-gray-800 border border-gray-600 rounded mb-3"
            placeholder="Group Name"
            value={groupName}
            onChange={(e) => setGroupName(e.target.value)}
          />
          <input
            className="w-full p-3 bg-gray-800 border border-gray-600 rounded mb-3"
            placeholder="Number of Days"
            type="number"
            value={days}
            onChange={(e) => setDays(e.target.value)}
          />
          <input
            className="w-full p-3 bg-gray-800 border border-gray-600 rounded mb-3"
            placeholder="Budget (₹)"
            type="number"
            value={budget}
            onChange={(e) => setBudget(e.target.value)}
          />
          <div className="mb-4">
            <label className="mr-4">
              <input
                type="radio"
                checked={groupType === "public"}
                onChange={() => setGroupType("public")}
              />{" "}
              Public
            </label>
            <label className="ml-4">
              <input
                type="radio"
                checked={groupType === "private"}
                onChange={() => setGroupType("private")}
              />{" "}
              Private
            </label>
          </div>
          <button onClick={handleGroupCreate} className="w-full bg-green-600 py-3 rounded">
            Create Group
          </button>
        </>
      )}

      {/* STEP 3: Share link + ID */}
      {step === 3 && createdId && (
        <>
          <h1 className="text-3xl font-bold mb-4">Group Created 🎉</h1>
          <div className="space-y-2 mb-4">
            <div className="text-sm text-gray-400">Group ID</div>
            <div className="bg-gray-800 p-3 rounded border border-gray-700 break-all">
              {createdId}
            </div>
            <div className="text-sm text-gray-400">Shareable Link</div>
            <div className="bg-gray-800 p-3 rounded border border-gray-700 break-all">
              {shareLink}
            </div>
          </div>
          <div className="flex gap-3">
            <button
              className="flex-1 bg-indigo-600 py-2 rounded"
              onClick={() => {
                navigator.clipboard.writeText(`${createdId}`);
                toast.success("Group ID copied!");
              }}
            >
              Copy Group ID
            </button>
            <button
              className="flex-1 bg-blue-600 py-2 rounded"
              onClick={() => {
                navigator.clipboard.writeText(shareLink);
                toast.success("Link copied!");
              }}
            >
              Copy Link
            </button>
          </div>

          <button
            className="mt-6 w-full bg-emerald-600 py-3 rounded hover:bg-emerald-700"
            onClick={() => (window.location.href = `/trip-plan/${createdId}`)}
          >
            Start Planning Trip
          </button>
        </>
      )}
    </div>
  );
}
