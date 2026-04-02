import React, { useEffect, useRef, useState } from "react";
import { toast } from "react-hot-toast";
import { db } from "../lib/firebase";
import { collection, doc, serverTimestamp, setDoc } from "firebase/firestore";
import { useJsApiLoader } from "@react-google-maps/api";
import { useUser } from "@clerk/clerk-react";

const GOOGLE_MAPS_LIBRARIES = ["places"];

export default function CreateTrip() {
  const [step, setStep] = useState(1);
  const [location, setLocation] = useState("");
  const [groupName, setGroupName] = useState("");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [budget, setBudget] = useState("");
  const [groupType, setGroupType] = useState("public");
  const [isPublic, setIsPublic] = useState(true);
  const [allowPartners, setAllowPartners] = useState(true);
  const [tripType, setTripType] = useState("group");
  const [partnerPreference, setPartnerPreference] = useState("both");
  const [totalPeopleAllowed, setTotalPeopleAllowed] = useState(5);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState("");
  const placeInputHostRef = useRef(null);

  const [createdId, setCreatedId] = useState(null);
  const { user } = useUser();

  const mapsApiKey = import.meta.env.VITE_GOOGLE_MAPS_API_KEY;
  const { isLoaded, loadError } = useJsApiLoader({
    googleMapsApiKey: mapsApiKey || "",
    libraries: GOOGLE_MAPS_LIBRARIES,
  });

  const handleGroupCreate = async () => {
    if (isSubmitting) return;

    if (!groupName || !startDate || !endDate || !budget || !location) {
      toast.error("Please fill all fields");
      return;
    }
    
    const start = new Date(startDate);
    const end = new Date(endDate);
    
    if (end < start) {
      toast.error("End date cannot be before start date");
      return;
    }
    
    const diffTime = Math.abs(end - start);
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24)) + 1; // inclusive of start day

    if (tripType !== "solo" && Number(totalPeopleAllowed) < 1) {
      toast.error("Total people allowed must be at least 1");
      return;
    }

    setSubmitError("");
    setIsSubmitting(true);
    try {
      const data = {
        location,
        groupName,
        startDate,
        endDate,
        days: diffDays,
        budget: Number(budget),
        groupType,
        isPublic,
        allowPartners: tripType === "solo" ? allowPartners : true,
        tripType,
        partnerPreference: tripType === "solo" ? partnerPreference : "both",
        totalPeopleAllowed: tripType === "solo" ? 1 : Number(totalPeopleAllowed),
        createdAt: serverTimestamp(),
        createdBy: user?.fullName || user?.primaryEmailAddress?.emailAddress || "Anonymous",
        createdById: user?.id || "anonymous",
        membersCount: 0,
      };
      
      const groupRef = doc(collection(db, "groups"));
      const createGroupPromise = setDoc(groupRef, {
        ...data,
        tripId: groupRef.id,
      });
      const timeoutPromise = new Promise((_, reject) => {
        setTimeout(() => reject(new Error("Request timed out. Check your internet and Firebase rules.")), 12000);
      });
      await Promise.race([createGroupPromise, timeoutPromise]);
      setCreatedId(groupRef.id);
      toast.success("Group created!");

      setStep(3);
    } catch (e) {
      console.error(e);
      const message = e?.code
        ? `Failed to create group (${e.code})`
        : e?.message || "Failed to create group";
      setSubmitError(message);
      toast.error(message);
    } finally {
      setIsSubmitting(false);
    }
  };

  useEffect(() => {
    if (!isLoaded || !window.google?.maps || !placeInputHostRef.current) return;

    let cleanup = () => {};
    let isCancelled = false;

    const setupPlaceAutocomplete = async () => {
      const placesLibrary = await window.google.maps.importLibrary("places");
      if (isCancelled || !placeInputHostRef.current) return;

      const placeAutocomplete = new placesLibrary.PlaceAutocompleteElement();
      placeAutocomplete.setAttribute("placeholder", "Enter destination (e.g., Hyderabad)");

      const onPlaceSelected = async (event) => {
        const prediction =
          event?.placePrediction || event?.detail?.placePrediction || null;
        if (!prediction) return;

        const place = prediction.toPlace();
        await place.fetchFields({ fields: ["displayName", "formattedAddress"] });
        setLocation(place.formattedAddress || place.displayName || "");
      };

      // Support current and older event names across Places versions.
      placeAutocomplete.addEventListener("gmp-select", onPlaceSelected);
      placeAutocomplete.addEventListener("gmp-placeselect", onPlaceSelected);

      placeInputHostRef.current.innerHTML = "";
      placeInputHostRef.current.appendChild(placeAutocomplete);

      cleanup = () => {
        placeAutocomplete.removeEventListener("gmp-select", onPlaceSelected);
        placeAutocomplete.removeEventListener("gmp-placeselect", onPlaceSelected);
        if (placeInputHostRef.current?.contains(placeAutocomplete)) {
          placeInputHostRef.current.removeChild(placeAutocomplete);
        }
      };
    };

    setupPlaceAutocomplete();

    return () => {
      isCancelled = true;
      cleanup();
    };
  }, [isLoaded]);

  const shareLink = createdId
    ? `${window.location.origin}/trip/${createdId}`
    : "";

  if (!mapsApiKey) {
    return (
      <div className="text-white pt-24 text-center">
        Missing Google Maps key. Add <code>VITE_GOOGLE_MAPS_API_KEY</code> in <code>.env</code>.
      </div>
    );
  }

  if (loadError) {
    return (
      <div className="text-white pt-24 text-center">
        Failed to load Google Maps. Check API key restrictions and enabled APIs.
      </div>
    );
  }

  if (!isLoaded) {
    return <div className="text-white pt-24 text-center">Loading Maps…</div>;
  }

  return (
    <div className="min-h-screen bg-black text-white p-6 pt-24 max-w-xl mx-auto">
      {/* STEP 1: Location */}
      {step === 1 && (
        <>
          <h1 className="text-3xl font-bold mb-4">Where do you want to travel?</h1>
          <div ref={placeInputHostRef} className="w-full rounded bg-white text-black" />
          <p className="mt-2 text-sm text-gray-400">
            Selected destination: {location || "None"}
          </p>
          <button
            onClick={() => {
              if (!location.trim()) {
                toast.error("Please enter a destination");
                return;
              }
              setStep(2);
            }}
            className="mt-4 w-full bg-indigo-600 py-2 rounded"
          >
            Next
          </button>
        </>
      )}

      {/* STEP 2: Group form */}
      {step === 2 && (
        <>
          <h1 className="text-2xl font-bold mb-4">Create Trip to {location}</h1>
          <input
            className="w-full p-3 bg-gray-800 border border-gray-600 rounded mb-3"
            placeholder="Trip Title (e.g. Goa Vacation)"
            value={groupName}
            onChange={(e) => setGroupName(e.target.value)}
          />
          <div className="grid grid-cols-2 gap-3 mb-3">
            <div>
              <label className="text-sm text-gray-400">Start Date</label>
              <input
                className="w-full p-2 bg-gray-800 border border-gray-600 rounded mt-1"
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
              />
            </div>
            <div>
              <label className="text-sm text-gray-400">End Date</label>
              <input
                className="w-full p-2 bg-gray-800 border border-gray-600 rounded mt-1"
                type="date"
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
              />
            </div>
          </div>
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
            <p className="text-xs text-gray-400 mt-1">
              Public trips are visible to everyone. Private trips require the Trip ID to join.
            </p>
          </div>
          
          <div className="mb-3 rounded border border-gray-700 p-3 bg-gray-900">
            <label className="text-sm text-gray-300 block mb-2 font-semibold">
              Trip Style
            </label>
            <div className="flex gap-4 mb-4">
              <label className="flex items-center gap-2">
                <input
                  type="radio"
                  name="tripType"
                  value="group"
                  checked={tripType === "group"}
                  onChange={(e) => setTripType("group")}
                />
                Group Trip
              </label>
              <label className="flex items-center gap-2">
                <input
                  type="radio"
                  name="tripType"
                  value="solo"
                  checked={tripType === "solo"}
                  onChange={(e) => setTripType("solo")}
                />
                Solo Trip
              </label>
            </div>

            {tripType === "group" && (
              <label className="text-sm text-gray-300 block mt-3">
                Total People Allowed
                <input
                  className="w-full mt-1 p-2 bg-gray-800 border border-gray-600 rounded"
                  type="number"
                  min="1"
                  value={totalPeopleAllowed}
                  onChange={(e) => setTotalPeopleAllowed(e.target.value)}
                />
              </label>
            )}

            {tripType === "solo" && (
              <>
                <label className="flex items-center gap-2 mb-3 mt-2 text-sm">
                  <input
                    type="checkbox"
                    checked={allowPartners}
                    onChange={(e) => setAllowPartners(e.target.checked)}
                  />
                  I am open to travel partners joining me
                </label>
                
                {allowPartners && (
                  <label className="text-sm text-gray-300 block mt-2">
                    Partner Gender Preference
                    <select
                      className="w-full mt-1 p-2 bg-gray-800 border border-gray-600 rounded"
                      value={partnerPreference}
                      onChange={(e) => setPartnerPreference(e.target.value)}
                    >
                      <option value="male">Male</option>
                      <option value="female">Female</option>
                      <option value="both">Both / No preference</option>
                    </select>
                  </label>
                )}
              </>
            )}
          </div>
          
          <button onClick={handleGroupCreate} className="w-full bg-green-600 py-3 rounded">
            {isSubmitting ? "Creating..." : "Create Trip"}
          </button>
          {submitError && <p className="mt-3 text-sm text-red-400">{submitError}</p>}
        </>
      )}

      {/* STEP 3: Share link + ID */}
      {step === 3 && createdId && (
        <>
          <h1 className="text-3xl font-bold mb-4">Trip Created 🎉</h1>
          <div className="space-y-2 mb-4">
            <div className="text-sm text-gray-400">Trip ID</div>
            <div className="bg-gray-800 p-3 rounded border border-gray-700 break-all font-mono">
              {createdId}
            </div>
            <div className="text-sm text-gray-400">Shareable Link</div>
            <div className="bg-gray-800 p-3 rounded border border-gray-700 break-all font-mono">
              {shareLink}
            </div>
          </div>
          <div className="flex gap-3">
            <button
              className="flex-1 bg-indigo-600 py-2 rounded"
              onClick={() => {
                navigator.clipboard.writeText(`${createdId}`);
                toast.success("Trip ID copied!");
              }}
            >
              Copy Trip ID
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

          <div className="flex flex-col gap-3 mt-6">
            <button
              className="w-full bg-emerald-600 py-3 rounded hover:bg-emerald-700"
              onClick={() => (window.location.href = `/trip-plan/${createdId}`)}
            >
              Start Planning Trip
            </button>
            <button
              className="w-full bg-gray-700 py-3 rounded hover:bg-gray-600"
              onClick={() => (window.location.href = `/trip/${createdId}`)}
            >
              Go To Trip Details
            </button>
          </div>
        </>
      )}
    </div>
  );
}
