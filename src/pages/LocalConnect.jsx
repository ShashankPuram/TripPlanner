import React, { useEffect, useMemo, useRef, useState } from "react";
import { addDoc, collection, onSnapshot, orderBy, query, serverTimestamp } from "firebase/firestore";
import { db } from "../lib/firebase";
import { useJsApiLoader } from "@react-google-maps/api";
import { toast } from "react-hot-toast";
import { useUser } from "@clerk/clerk-react";

export default function LocalConnect() {
  const [city, setCity] = useState("");
  const [guides, setGuides] = useState([]);
  const [suggestions, setSuggestions] = useState([]);
  const [guideName, setGuideName] = useState("");
  const [guideEmail, setGuideEmail] = useState("");
  const [guideContact, setGuideContact] = useState("");
  const [guideLocation, setGuideLocation] = useState("");
  const [languages, setLanguages] = useState("");
  const [bio, setBio] = useState("");
  const [placeTitle, setPlaceTitle] = useState("");
  const [placeNote, setPlaceNote] = useState("");
  const placeInputHostRef = useRef(null);
  const guideLocationRef = useRef(null);
  const { user } = useUser();

  const mapsApiKey = import.meta.env.VITE_GOOGLE_MAPS_API_KEY;
  const { isLoaded } = useJsApiLoader({
    googleMapsApiKey: mapsApiKey || "",
    libraries: ["places"],
  });

  useEffect(() => {
    const unsubGuides = onSnapshot(query(collection(db, "localGuides"), orderBy("createdAt", "desc")), (snap) => {
      const arr = [];
      snap.forEach((d) => arr.push({ id: d.id, ...d.data() }));
      setGuides(arr);
    });
    const unsubSuggestions = onSnapshot(
      query(collection(db, "locationRecommendations"), orderBy("createdAt", "desc")),
      (snap) => {
        const arr = [];
        snap.forEach((d) => arr.push({ id: d.id, ...d.data() }));
        setSuggestions(arr);
      }
    );
    return () => {
      unsubGuides();
      unsubSuggestions();
    };
  }, []);

  useEffect(() => {
    if (!isLoaded || !window.google?.maps) return;
    let cleanupSearch = () => {};
    let cleanupGuide = () => {};
    let cancelled = false;

    const setup = async () => {
      const placesLibrary = await window.google.maps.importLibrary("places");
      if (cancelled) return;

      if (placeInputHostRef.current) {
        const placeAutocomplete = new placesLibrary.PlaceAutocompleteElement();
        placeAutocomplete.setAttribute("placeholder", "Select city with Google Places");
        const onSelect = async (event) => {
          const prediction = event?.placePrediction || event?.detail?.placePrediction || null;
          if (!prediction) return;
          const place = prediction.toPlace();
          await place.fetchFields({ fields: ["displayName", "formattedAddress"] });
          const picked = place.formattedAddress || place.displayName || "";
          setCity(picked);
          setGuideLocation((prev) => prev || picked);
        };
        placeAutocomplete.addEventListener("gmp-select", onSelect);
        placeAutocomplete.addEventListener("gmp-placeselect", onSelect);
        placeInputHostRef.current.innerHTML = "";
        placeInputHostRef.current.appendChild(placeAutocomplete);
        cleanupSearch = () => {
          placeAutocomplete.removeEventListener("gmp-select", onSelect);
          placeAutocomplete.removeEventListener("gmp-placeselect", onSelect);
        };
      }

      if (guideLocationRef.current) {
        const guideAutocomplete = new placesLibrary.PlaceAutocompleteElement();
        guideAutocomplete.setAttribute("placeholder", "Location you guide in (Google Maps)");
        const onGuideSelect = async (event) => {
          const prediction = event?.placePrediction || event?.detail?.placePrediction || null;
          if (!prediction) return;
          const place = prediction.toPlace();
          await place.fetchFields({ fields: ["displayName", "formattedAddress"] });
          const picked = place.formattedAddress || place.displayName || "";
          setGuideLocation(picked);
        };
        guideAutocomplete.addEventListener("gmp-select", onGuideSelect);
        guideAutocomplete.addEventListener("gmp-placeselect", onGuideSelect);
        guideLocationRef.current.innerHTML = "";
        guideLocationRef.current.appendChild(guideAutocomplete);
        cleanupGuide = () => {
          guideAutocomplete.removeEventListener("gmp-select", onGuideSelect);
          guideAutocomplete.removeEventListener("gmp-placeselect", onGuideSelect);
        };
      }
    };
    setup();

    return () => {
      cancelled = true;
      cleanupSearch();
      cleanupGuide();
    };
  }, [isLoaded]);

  const filteredGuides = useMemo(
    () => guides.filter((g) => !city || (g.location || "").toLowerCase().includes(city.toLowerCase())),
    [guides, city]
  );
  const filteredSuggestions = useMemo(
    () => suggestions.filter((s) => !city || (s.location || "").toLowerCase().includes(city.toLowerCase())),
    [suggestions, city]
  );

  const registerGuide = async () => {
    if (!guideName || !guideEmail || !guideContact || !guideLocation || !languages || !bio) {
      toast.error("Fill all guide fields");
      return;
    }
    await addDoc(collection(db, "localGuides"), {
      location: guideLocation,
      name: guideName,
      email: guideEmail,
      contact: guideContact,
      languages,
      bio,
      userId: user?.id || "anonymous",
      createdAt: serverTimestamp(),
    });
    setGuideName("");
    setGuideEmail("");
    setGuideContact("");
    setGuideLocation("");
    setLanguages("");
    setBio("");
    toast.success("Guide profile submitted");
  };

  const submitSuggestion = async () => {
    if (!city || !placeTitle || !placeNote) {
      toast.error("Fill recommendation fields");
      return;
    }
    await addDoc(collection(db, "locationRecommendations"), {
      location: city,
      title: placeTitle,
      note: placeNote,
      by: user?.fullName || "Anonymous",
      createdAt: serverTimestamp(),
    });
    setPlaceTitle("");
    setPlaceNote("");
    toast.success("Recommendation submitted");
  };

  return (
    <div className="min-h-screen bg-black text-white p-6 pt-24">
      <h1 className="text-3xl font-bold mb-6">Local Connect</h1>
      <div ref={placeInputHostRef} className="w-full rounded bg-white text-black mb-3" />
      <input
        className="w-full p-3 bg-gray-800 border border-gray-600 rounded mb-6"
        value={city}
        onChange={(e) => setCity(e.target.value)}
        placeholder="Type a location"
      />

      <div className="grid md:grid-cols-2 gap-6">
        <div className="bg-gray-900 border border-gray-700 rounded p-4">
          <h2 className="text-xl font-semibold mb-3">Register as Local Guide</h2>
          <input className="w-full p-2 mb-2 rounded bg-gray-800 border border-gray-700" placeholder="Your name" value={guideName} onChange={(e) => setGuideName(e.target.value)} />
          <input className="w-full p-2 mb-2 rounded bg-gray-800 border border-gray-700" placeholder="Email" value={guideEmail} onChange={(e) => setGuideEmail(e.target.value)} />
          <input className="w-full p-2 mb-2 rounded bg-gray-800 border border-gray-700" placeholder="Contact details" value={guideContact} onChange={(e) => setGuideContact(e.target.value)} />
          <div ref={guideLocationRef} className="w-full rounded bg-white text-black mb-2" />
          <input className="w-full p-2 mb-2 rounded bg-gray-800 border border-gray-700" placeholder="Languages (comma separated)" value={languages} onChange={(e) => setLanguages(e.target.value)} />
          <textarea className="w-full p-2 mb-2 rounded bg-gray-800 border border-gray-700" placeholder="Short bio" value={bio} onChange={(e) => setBio(e.target.value)} />
          <button onClick={registerGuide} className="w-full bg-green-600 py-2 rounded hover:bg-green-700">Submit Guide Profile</button>
        </div>
        <div className="bg-gray-900 border border-gray-700 rounded p-4">
          <h2 className="text-xl font-semibold mb-3">Suggest Places</h2>
          <input className="w-full p-2 mb-2 rounded bg-gray-800 border border-gray-700" placeholder="Place title (food spot / attraction)" value={placeTitle} onChange={(e) => setPlaceTitle(e.target.value)} />
          <textarea className="w-full p-2 mb-2 rounded bg-gray-800 border border-gray-700" placeholder="Recommendation note" value={placeNote} onChange={(e) => setPlaceNote(e.target.value)} />
          <button onClick={submitSuggestion} className="w-full bg-indigo-600 py-2 rounded hover:bg-indigo-700">Submit Recommendation</button>
        </div>
      </div>

      <h2 className="text-2xl font-semibold mt-8 mb-3">Local Guides</h2>
      <div className="space-y-3">
        {filteredGuides.map((g) => (
          <div key={g.id} className="bg-gray-900 p-4 rounded border border-gray-700">
            <h3 className="text-xl font-semibold">{g.name}</h3>
            <p className="text-gray-400">{g.location}</p>
            <p className="text-gray-400 text-sm">Email: {g.email || "-"}</p>
            <p className="text-gray-400 text-sm">Contact: {g.contact || "-"}</p>
            <p className="text-gray-400">Languages: {g.languages}</p>
            <p className="text-gray-400 text-sm mt-1">{g.bio}</p>
          </div>
        ))}
        {filteredGuides.length === 0 && <p className="text-gray-400">No guides yet for this location.</p>}
      </div>

      <h2 className="text-2xl font-semibold mt-8 mb-3">User Recommendations</h2>
      <div className="space-y-3">
        {filteredSuggestions.map((s) => (
          <div key={s.id} className="bg-gray-900 p-4 rounded border border-gray-700">
            <h3 className="text-lg font-semibold">{s.title}</h3>
            <p className="text-gray-400">{s.location}</p>
            <p className="text-gray-300 mt-1">{s.note}</p>
            <p className="text-xs text-gray-500 mt-2">By {s.by || "Anonymous"}</p>
          </div>
        ))}
        {filteredSuggestions.length === 0 && <p className="text-gray-400">No recommendations yet.</p>}
      </div>
    </div>
  );
}
