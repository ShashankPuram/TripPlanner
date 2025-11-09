// src/components/AuthBar.jsx
import { useEffect, useState } from "react"
import { auth, login, logout } from "../lib/firebase"

export default function AuthBar() {
  const [user, setUser] = useState(null)
  useEffect(() => {
    const unsub = auth.onAuthStateChanged(setUser)
    return unsub
  }, [])
  return (
    <div className="fixed top-3 right-3 flex items-center gap-3">
      {user ? (
        <>
          <img src={user.photoURL} className="w-8 h-8 rounded-full" />
          <button onClick={logout} className="px-3 py-1 text-sm bg-gray-800 rounded">Logout</button>
        </>
      ) : (
        <button onClick={login} className="px-3 py-1 text-sm bg-indigo-600 rounded">Login with Google</button>
      )}
    </div>
  )
}
