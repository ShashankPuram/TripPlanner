import React, { useState, useEffect } from "react";
import { useParams, Link } from "react-router-dom";
import { DragDropContext, Droppable, Draggable } from "@hello-pangea/dnd";
import { db } from "../lib/firebase";
import { doc, getDoc, updateDoc } from "firebase/firestore";
import { useJsApiLoader } from "@react-google-maps/api";
import { toast } from "react-hot-toast";

const GOOGLE_MAPS_LIBRARIES = ["places"];

export default function TripPlanner() {
  const { groupId } = useParams();
  const [groupData, setGroupData] = useState(null);
  const [places, setPlaces] = useState([]);
  const [days, setDays] = useState([{ id: 1, places: [] }]);
  const [isSaving, setIsSaving] = useState(false);

  const mapsApiKey = import.meta.env.VITE_GOOGLE_MAPS_API_KEY;
  const { isLoaded, loadError } = useJsApiLoader({
    googleMapsApiKey: mapsApiKey || "",
    libraries: GOOGLE_MAPS_LIBRARIES
  });

  useEffect(() => {
    const getGroup = async () => {
      const ref = doc(db, "groups", groupId);
      const snap = await getDoc(ref);
      if (snap.exists()) {
        const data = snap.data();
        setGroupData(data);
        if (data.plan && data.plan.length > 0) {
          setDays(data.plan);
        }
      }
    };
    getGroup();
  }, [groupId]);

  useEffect(() => {
    if (!isLoaded || !groupData?.location) return;

    const service = new window.google.maps.places.PlacesService(document.createElement("div"));

    service.textSearch(
      { query: `${groupData.location} tourist attractions` },
      (results) => {
        if (results) {
          // Filter out places that are already in the plan
          const usedPlaceIds = new Set();
          days.forEach(day => {
            day.places.forEach(p => usedPlaceIds.add(p.id));
          });

          setPlaces(results
            .filter(p => !usedPlaceIds.has(p.place_id))
            .slice(0, 15)
            .map((p) => ({
              id: p.place_id,
              name: p.name,
              rating: p.rating ?? "N/A",
            })));
        }
      }
    );
     // Note: we don't put days in dependency array here to avoid infinite fetch loops, 
     // just initializing un-used places on mount.
  }, [isLoaded, groupData?.location]);

  const handleDragEnd = (result) => {
    if (!result.destination) return;
    const place = places.find((p) => p.id === result.draggableId);
    if (!place) return; // Means dragging between days, which isn't fully implemented yet, only from places right now
    
    setPlaces(places.filter((p) => p.id !== place.id));
    setDays(
      days.map((day) =>
        day.id.toString() === result.destination.droppableId
          ? { ...day, places: [...day.places, place] }
          : day
      )
    );
  };

  const removeFromDay = (dayIndex, placeIndex) => {
    const place = days[dayIndex].places[placeIndex];
    setPlaces([...places, place]);
    const updated = [...days];
    updated[dayIndex].places.splice(placeIndex, 1);
    setDays(updated);
  };

  const savePlan = async () => {
    setIsSaving(true);
    try {
      await updateDoc(doc(db, "groups", groupId), { plan: days });
      toast.success("Trip plan saved successfully!");
    } catch (e) {
      console.error(e);
      toast.error("Failed to save plan.");
    } finally {
      setIsSaving(false);
    }
  };

  if (!groupData) return <div className="text-white pt-24 text-center">Loading trip...</div>;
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

  return (
    <div className="min-h-screen bg-black text-white p-6 pt-24 max-w-6xl mx-auto">
      <Link to={`/trip/${groupId}`} className="text-indigo-400 hover:text-indigo-300 mb-4 inline-block">&larr; Back to Trip Details</Link>
      
      <div className="flex items-center justify-between mb-6 flex-wrap gap-4">
        <h1 className="text-3xl font-bold">Plan Trip for: {groupData.groupName}</h1>
        <button
          onClick={savePlan}
          disabled={isSaving}
          className="bg-green-600 px-6 py-2 rounded font-semibold hover:bg-green-700 disabled:opacity-50"
        >
          {isSaving ? "Saving..." : "Save Trip Plan"}
        </button>
      </div>

      <button
        className="bg-indigo-600 px-4 py-2 rounded mb-6 hover:bg-indigo-700"
        onClick={() => setDays([...days, { id: days.length + 1, places: [] }])}
      >
        + Add Day
      </button>

      <DragDropContext onDragEnd={handleDragEnd}>
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6">

          <Droppable droppableId="places">
            {(provided) => (
              <div ref={provided.innerRef} {...provided.droppableProps}
                className="bg-gray-900 p-4 rounded border border-gray-700">
                <h2 className="text-xl font-semibold mb-3">Suggested Places</h2>
                <div className="text-xs text-gray-400 mb-3">Drag places from here to your days</div>
                {places.map((place, i) => (
                  <Draggable key={place.id} draggableId={place.id} index={i}>
                    {(provided) => (
                      <div ref={provided.innerRef} {...provided.draggableProps} {...provided.dragHandleProps}
                        className="bg-gray-800 p-3 mb-3 rounded border border-gray-600 cursor-pointer">
                        {place.name} <span className="text-xs ml-1 inline-block bg-gray-700 px-1 rounded text-yellow-400">⭐ {place.rating}</span>
                      </div>
                    )}
                  </Draggable>
                ))}
                {provided.placeholder}
              </div>
            )}
          </Droppable>

          {days.map((day, dayIndex) => (
            <Droppable droppableId={day.id.toString()} key={day.id}>
              {(provided) => (
                <div ref={provided.innerRef} {...provided.droppableProps}
                  className="bg-gray-900 p-4 rounded border border-gray-700">
                  <h2 className="text-xl font-semibold mb-3">Day {day.id}</h2>
                  {day.places.length === 0 && <div className="text-sm text-gray-500 mb-3">Drag places here</div>}
                  {day.places.map((place, placeIdx) => (
                    <div key={placeIdx}
                      className="bg-indigo-800 p-3 mb-3 rounded flex justify-between items-center text-sm shadow-md">
                      {place.name}
                      <button
                        onClick={() => removeFromDay(dayIndex, placeIdx)}
                        className="text-xs px-2 py-1 ml-2 bg-red-600 rounded hover:bg-red-700">
                        Remove
                      </button>
                    </div>
                  ))}
                  {provided.placeholder}
                </div>
              )}
            </Droppable>
          ))}

        </div>
      </DragDropContext>
    </div>
  );
}
