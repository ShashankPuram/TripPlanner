import React, { useEffect, useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { addDoc, collection, onSnapshot, orderBy, query, serverTimestamp } from "firebase/firestore";
import { db } from "../lib/firebase";
import { useUser } from "@clerk/clerk-react";
import { useJsApiLoader } from "@react-google-maps/api";
import { toast } from "react-hot-toast";

export default function PublicTrips() {
  const navigate = useNavigate();
  const { user } = useUser();
  const [trips, setTrips] = useState([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [expandedTripId, setExpandedTripId] = useState("");
  const [requestName, setRequestName] = useState("");
  const [requestGender, setRequestGender] = useState("male");
  const [requestContact, setRequestContact] = useState("");
  const [requestMessage, setRequestMessage] = useState("");
  const placeInputHostRef = useRef(null);
  const mapsApiKey = import.meta.env.VITE_GOOGLE_MAPS_API_KEY;
  const { isLoaded } = useJsApiLoader({
    googleMapsApiKey: mapsApiKey || "",
    libraries: ["places"],
  });

  useEffect(() => {
    const q = query(collection(db, "groups"), orderBy("createdAt", "desc"));
    const unsub = onSnapshot(q, (snap) => {
      const arr = [];
      snap.forEach((d) => arr.push({ id: d.id, ...d.data() }));
      setTrips(arr);
    });
    return () => unsub();
  }, []);

  useEffect(() => {
    if (!isLoaded || !window.google?.maps || !placeInputHostRef.current) return;
    let cleanup = () => {};
    let cancelled = false;
    const setup = async () => {
      const placesLibrary = await window.google.maps.importLibrary("places");
      if (cancelled || !placeInputHostRef.current) return;
      const placeAutocomplete = new placesLibrary.PlaceAutocompleteElement();
      placeAutocomplete.setAttribute("placeholder", "Search public trips by location");
      const onPlaceSelected = async (event) => {
        const prediction = event?.placePrediction || event?.detail?.placePrediction || null;
        if (!prediction) return;
        const place = prediction.toPlace();
        await place.fetchFields({ fields: ["displayName", "formattedAddress"] });
        setSearchQuery(place.formattedAddress || place.displayName || "");
      };
      placeAutocomplete.addEventListener("gmp-select", onPlaceSelected);
      placeAutocomplete.addEventListener("gmp-placeselect", onPlaceSelected);
      placeInputHostRef.current.innerHTML = "";
      placeInputHostRef.current.appendChild(placeAutocomplete);
      cleanup = () => {
        placeAutocomplete.removeEventListener("gmp-select", onPlaceSelected);
        placeAutocomplete.removeEventListener("gmp-placeselect", onPlaceSelected);
      };
    };
    setup();
    return () => {
      cancelled = true;
      cleanup();
    };
  }, [isLoaded]);

  const visibleTrips = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return trips.filter((t) => {
      if (!t.isPublic) return false;
      if (t.createdById === (user?.id || "anonymous")) return false;
      if (!q) return true;
      return (
        (t.location || "").toLowerCase().includes(q) ||
        (t.tripId || t.id || "").toLowerCase().includes(q) ||
        (t.groupName || "").toLowerCase().includes(q)
      );
    });
  }, [trips, searchQuery, user?.id]);

  const submitJoinRequest = async (trip) => {
    if (!requestName || !requestMessage) {
      toast.error("Please enter your name and message");
      return;
    }
    try {
      await addDoc(collection(db, "groups", trip.id, "joinRequests"), {
        requesterName: requestName,
        requesterGender: requestGender,
        requesterContact: requestContact,
        message: requestMessage,
        requesterId: user?.id || "anonymous",
        status: "pending",
        createdAt: serverTimestamp(),
      });
      toast.success("Join request sent");
      setExpandedTripId("");
      setRequestName("");
      setRequestGender("male");
      setRequestContact("");
      setRequestMessage("");
    } catch (e) {
      console.error(e);
      toast.error("Failed to send request");
    }
  };

  return (
    <div className="min-h-screen bg-black text-white p-6 pt-24">
      <h1 className="text-3xl font-bold mb-6">Public Trips</h1>
      <div ref={placeInputHostRef} className="w-full max-w-2xl rounded bg-white text-black mb-4" />
      <input
        value={searchQuery}
        onChange={(e) => setSearchQuery(e.target.value)}
        placeholder="Search by tripId, group name or location"
        className="w-full max-w-2xl p-3 mb-6 rounded bg-gray-800 border border-gray-600"
      />

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {visibleTrips.map((trip) => {
          const totalAllowed = Number(trip.totalPeopleAllowed || 0);
          const current = Number(trip.membersCount || 0);
          const remaining = Math.max(totalAllowed - current, 0);
          return (
          <div
            key={trip.id}
            className="bg-gray-900 p-5 rounded-lg border border-gray-700"
          >
            <h2 className="text-2xl font-semibold">{trip.groupName}</h2>
            <p className="text-xs text-gray-400 mt-1">Trip ID: {trip.tripId || trip.id}</p>
            <p className="mt-2 text-gray-300">Destination: {trip.location}</p>
            <p className="text-gray-300">Trip Duration: {trip.days} days</p>
            <p className="text-gray-400 text-sm mt-2">
              Organizer: {trip.createdBy}
            </p>
            <p className="text-sm text-gray-300 mt-2">
              Capacity: {totalAllowed} • Participants: {current} • Vacancy: {remaining}
            </p>

            <button
              onClick={() => navigate(`/trip/${trip.id}`)}
              className="mt-4 w-full bg-indigo-600 py-2 rounded hover:bg-indigo-700"
            >
              View Trip
            </button>
            <button
              disabled={remaining <= 0}
              onClick={() => setExpandedTripId(expandedTripId === trip.id ? "" : trip.id)}
              className="mt-2 w-full bg-emerald-600 py-2 rounded hover:bg-emerald-700 disabled:opacity-60"
            >
              {remaining > 0 ? "Join Trip" : "Trip Full"}
            </button>
            {expandedTripId === trip.id && (
              <div className="mt-3 space-y-2">
                <input
                  className="w-full p-2 rounded bg-gray-800 border border-gray-700"
                  placeholder="Your name"
                  value={requestName}
                  onChange={(e) => setRequestName(e.target.value)}
                />
                <input
                  className="w-full p-2 rounded bg-gray-800 border border-gray-700"
                  placeholder="Phone or email"
                  value={requestContact}
                  onChange={(e) => setRequestContact(e.target.value)}
                />
                <select
                  className="w-full p-2 rounded bg-gray-800 border border-gray-700"
                  value={requestGender}
                  onChange={(e) => setRequestGender(e.target.value)}
                >
                  <option value="male">male</option>
                  <option value="female">female</option>
                </select>
                <textarea
                  className="w-full p-2 rounded bg-gray-800 border border-gray-700"
                  placeholder="Why do you want to join?"
                  value={requestMessage}
                  onChange={(e) => setRequestMessage(e.target.value)}
                />
                <button
                  onClick={() => submitJoinRequest(trip)}
                  className="w-full bg-blue-600 py-2 rounded hover:bg-blue-700"
                >
                  Send Join Request
                </button>
              </div>
            )}
          </div>
        )})}
      </div>
    </div>
  );
}
