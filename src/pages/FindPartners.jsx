import React, { useEffect, useMemo, useRef, useState } from "react";
import { collection, onSnapshot, orderBy, query, addDoc } from "firebase/firestore";
import { db } from "../lib/firebase";
import { useJsApiLoader } from "@react-google-maps/api";
import { toast } from "react-hot-toast";
import { useUser } from "@clerk/clerk-react";

export default function FindPartners() {
  const [searchLocation, setSearchLocation] = useState("");
  const [groups, setGroups] = useState([]);
  const placeInputHostRef = useRef(null);

  const [selectedTrip, setSelectedTrip] = useState(null);
  const [requestName, setRequestName] = useState("");
  const [requestGender, setRequestGender] = useState("male");
  const [requestContact, setRequestContact] = useState("");
  const [requestMessage, setRequestMessage] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const mapsApiKey = import.meta.env.VITE_GOOGLE_MAPS_API_KEY;
  const { isLoaded } = useJsApiLoader({
    googleMapsApiKey: mapsApiKey || "",
    libraries: ["places"],
  });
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

  useEffect(() => {
    if (!isLoaded || !window.google?.maps || !placeInputHostRef.current) return;
    let cleanup = () => {};
    let cancelled = false;
    const setup = async () => {
      if (cancelled) return;
      const placesLibrary = await window.google.maps.importLibrary("places");
      if (cancelled || !placeInputHostRef.current) return;
      const placeAutocomplete = new placesLibrary.PlaceAutocompleteElement();
      placeAutocomplete.setAttribute("placeholder", "Where do you want to go?");
      const onSelect = async (event) => {
        const prediction = event?.placePrediction || event?.detail?.placePrediction || null;
        if (!prediction) {
          setSearchLocation("");
          return;
        }
        const place = prediction.toPlace();
        await place.fetchFields({ fields: ["displayName", "formattedAddress"] });
        setSearchLocation(place.formattedAddress || place.displayName || "");
      };
      placeAutocomplete.addEventListener("gmp-select", onSelect);
      placeAutocomplete.addEventListener("gmp-placeselect", onSelect);
      placeInputHostRef.current.innerHTML = "";
      placeInputHostRef.current.appendChild(placeAutocomplete);
      cleanup = () => {
        placeAutocomplete.removeEventListener("gmp-select", onSelect);
        placeAutocomplete.removeEventListener("gmp-placeselect", onSelect);
      };
    };
    setup();
    return () => {
      cancelled = true;
      cleanup();
    };
  }, [isLoaded]);

  const normalized = searchLocation.trim().toLowerCase();
  
  const partnerTrips = useMemo(
    () =>
      groups.filter(
        (g) =>
          g.isPublic === true &&
          g.allowPartners === true &&
          g.tripType === "solo" &&
          g.createdById !== user?.id && // don't show my own trips
          (!normalized || (g.location || "").toLowerCase().includes(normalized)) 
          // Note: Ignoring partnerPreference early filtering so user sees more options, 
          // or we can strictly filter but he requested just relying on location.
      ),
    [groups, normalized, user?.id]
  );

  const handleRequestSubmit = async () => {
    if (!selectedTrip || !requestName.trim() || !requestContact.trim()) {
      toast.error("Please fill your name and contact details.");
      return;
    }
    
    setSubmitting(true);
    try {
      await addDoc(collection(db, "groups", selectedTrip.id, "joinRequests"), {
        requesterName: requestName,
        requesterGender: requestGender,
        requesterContact: requestContact,
        message: requestMessage,
        clerkUserId: user?.id || "anonymous",
        status: "pending",
        createdAt: new Date()
      });
      toast.success("Request to join sent successfully!");
      setSelectedTrip(null);
      setRequestMessage("");
      setRequestContact("");
      setRequestGender("male");
    } catch (e) {
      console.error(e);
      toast.error("Failed to send request.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-black text-white p-6 pt-24 max-w-4xl mx-auto relative">
      <h1 className="text-4xl font-bold mb-2">Find Travel Partners</h1>
      <p className="text-gray-400 mb-8">Discover solo travelers who are looking for company on their trips.</p>
      
      <div className="bg-gray-900 border border-gray-800 p-4 rounded mb-10 shadow-lg">
         <label className="text-sm text-gray-300 font-medium mb-2 block">Search by Destination</label>
         <div ref={placeInputHostRef} className="w-full rounded bg-white text-black" />
         {searchLocation && (
           <div className="mt-3 text-sm text-indigo-400 flex justify-between items-center">
             <span>Showing solo trips related to: <strong className="text-white">{searchLocation}</strong></span>
             <button onClick={() => setSearchLocation("")} className="text-xs border border-indigo-500/50 px-2 py-1 rounded hover:bg-indigo-900/50">Clear Filter</button>
           </div>
         )}
      </div>

      <h2 className="text-xl font-semibold mt-8 mb-4 border-b border-gray-800 pb-2">Solo Trips With Partner Openings</h2>
      <div className="space-y-4">
        {partnerTrips.map((trip) => (
          <div key={trip.id} className="bg-gray-900 p-5 rounded border border-gray-800 flex flex-col md:flex-row justify-between items-start md:items-center gap-4 transition hover:border-gray-700">
            <div>
              <h3 className="text-xl font-bold text-indigo-100">{trip.groupName}</h3>
              <p className="text-gray-300 mt-1">📍 {trip.location}</p>
              
              <div className="flex gap-4 mt-2 text-sm text-gray-400">
                {trip.startDate && trip.endDate ? (
                  <span>🗓️ {trip.startDate} to {trip.endDate}</span>
                ) : trip.days ? (
                  <span>🗓️ {trip.days} days</span>
                ) : null}
                <span>👤 Creator: <strong className="text-gray-200">{trip.createdBy || "Anonymous"}</strong></span>
              </div>
              <p className="text-gray-500 text-xs mt-2 bg-gray-800 inline-block px-2 py-0.5 rounded">Preference: {trip.partnerPreference || "both"}</p>
            </div>
            
            <button
              onClick={() => {
                setSelectedTrip(trip);
                setRequestName(user?.fullName || "");
              }}
              className="bg-indigo-600 px-6 py-2 rounded font-medium hover:bg-indigo-500 w-full md:w-auto mt-2 md:mt-0 shadow-lg shadow-indigo-900/20"
            >
              Request to Join
            </button>
          </div>
        ))}
        {partnerTrips.length === 0 && (
          <div className="text-center py-12 bg-gray-900 border border-gray-800 rounded">
             <p className="text-gray-400">No partner-enabled solo trips found matching your criteria.</p>
          </div>
        )}
      </div>

      {selectedTrip && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm">
          <div className="bg-gray-900 border border-gray-700 rounded-lg max-w-md w-full p-6 shadow-2xl relative">
            <button 
              onClick={() => setSelectedTrip(null)}
              className="absolute top-4 right-4 text-gray-500 hover:text-white"
            >
              ✕
            </button>
            <h2 className="text-2xl font-bold mb-1">Request to Join</h2>
            <p className="text-gray-400 text-sm mb-6">You're requesting to join <strong className="text-white">{selectedTrip.groupName}</strong> created by <strong className="text-white">{selectedTrip.createdBy}</strong>.</p>
            
            <div className="space-y-4">
              <div>
                <label className="block text-sm text-gray-300 mb-1">Your Name</label>
                <input 
                  className="w-full p-2 bg-gray-800 border border-gray-700 rounded text-white" 
                  value={requestName}
                  onChange={e => setRequestName(e.target.value)}
                  placeholder="John Doe"
                />
              </div>
              
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm text-gray-300 mb-1">Gender</label>
                  <select 
                    className="w-full p-2 bg-gray-800 border border-gray-700 rounded text-white"
                    value={requestGender}
                    onChange={e => setRequestGender(e.target.value)}
                  >
                    <option value="male">Male</option>
                    <option value="female">Female</option>
                  </select>
                </div>
                <div>
                  <label className="block text-sm text-gray-300 mb-1">Contact Details</label>
                  <input 
                    className="w-full p-2 bg-gray-800 border border-gray-700 rounded text-white" 
                    value={requestContact}
                    onChange={e => setRequestContact(e.target.value)}
                    placeholder="Phone or Email"
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm text-gray-300 mb-1">Message (Optional)</label>
                <textarea 
                  className="w-full p-2 bg-gray-800 border border-gray-700 rounded text-white min-h-[80px]" 
                  value={requestMessage}
                  onChange={e => setRequestMessage(e.target.value)}
                  placeholder="Say hi! Tell the creator why you'd be a great travel partner."
                />
              </div>

              <div className="pt-2">
                <button 
                  onClick={handleRequestSubmit}
                  disabled={submitting}
                  className="w-full bg-emerald-600 hover:bg-emerald-500 py-3 rounded font-bold disabled:opacity-50"
                >
                  {submitting ? "Sending..." : "Submit Request"}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
