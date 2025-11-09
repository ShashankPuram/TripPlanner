import React, { useEffect, useMemo, useState } from "react";
import { useParams } from "react-router-dom";
import { db } from "../lib/firebase";
import {
  doc,
  getDoc,
  onSnapshot,
  collection,
  addDoc,
  updateDoc,
} from "firebase/firestore";
import { toast } from "react-hot-toast";

export default function TripDetails() {
  const { tripId } = useParams();
  const [group, setGroup] = useState(null);
  const [members, setMembers] = useState([]);
  const [expenses, setExpenses] = useState([]);

  // expense form state
  const [desc, setDesc] = useState("");
  const [amount, setAmount] = useState("");
  const [payerId, setPayerId] = useState("");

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

    const unsubExpenses = onSnapshot(collection(db, "groups", tripId, "expenses"), (snap) => {
      const arr = [];
      snap.forEach((d) => arr.push({ id: d.id, ...d.data() }));
      // optional: newest first
      arr.sort((a, b) => (b.createdAt?.seconds ?? 0) - (a.createdAt?.seconds ?? 0));
      setExpenses(arr);
    });

    return () => {
      unsubMembers();
      unsubExpenses();
    };
  }, [tripId]);

  const addExpense = async () => {
    if (!desc || !amount || !payerId) {
      toast.error("Fill description, amount and payer");
      return;
    }
    if (members.length === 0) {
      toast.error("No members to split with");
      return;
    }
    const amt = Number(amount);
    if (Number.isNaN(amt) || amt <= 0) {
      toast.error("Enter a valid amount");
      return;
    }

    // Equal split among all members
    const share = Math.round((amt / members.length) * 100) / 100;
    const splits = members.map((m) => ({
      memberId: m.id,
      memberName: m.name,
      owed: share,
      paid: m.id === payerId, // payer is already settled
    }));

    try {
      await addDoc(collection(db, "groups", tripId, "expenses"), {
        description: desc,
        amount: amt,
        payerId,
        payerName: members.find((m) => m.id === payerId)?.name || "Unknown",
        splits,
        createdAt: new Date(),
      });
      setDesc("");
      setAmount("");
      setPayerId("");
      toast.success("Expense added");
    } catch (e) {
      console.error(e);
      toast.error("Failed to add expense");
    }
  };

  const settleShare = async (expenseId, memberId) => {
    const exp = expenses.find((e) => e.id === expenseId);
    if (!exp) return;

    const updatedSplits = exp.splits.map((s) =>
      s.memberId === memberId ? { ...s, paid: true } : s
    );

    try {
      await updateDoc(doc(db, "groups", tripId, "expenses", expenseId), {
        splits: updatedSplits,
      });
      toast.success("Marked as paid");
    } catch (e) {
      console.error(e);
      toast.error("Failed to update");
    }
  };

  const totalOwedMap = useMemo(() => {
    // build a quick balance view (who still owes)
    const m = new Map(); // memberId -> outstanding
    members.forEach((mem) => m.set(mem.id, 0));
    expenses.forEach((e) => {
      e.splits.forEach((s) => {
        if (!s.paid) m.set(s.memberId, (m.get(s.memberId) || 0) + s.owed);
      });
    });
    return m;
  }, [members, expenses]);

  if (!group) {
    return <div className="text-white pt-24 text-center">Loading…</div>;
  }

  return (
    <div className="min-h-screen bg-black text-white px-6 pt-28 pb-16 max-w-6xl mx-auto">
      <div className="flex items-start justify-between gap-6 flex-wrap">
        <div>
          <h1 className="text-3xl font-bold">{group.groupName}</h1>
          <div className="text-gray-300 mt-1">
            📍 {group.location} • 🗓️ {group.days} days • 💰 ₹{group.budget} •{" "}
            <span className="bg-white/10 px-2 py-0.5 rounded">
              {group.groupType?.toUpperCase()}
            </span>
          </div>
          <div className="text-gray-400 mt-1 text-sm">Group ID: {group.id}</div>
          <div className="text-gray-400 mt-1 text-sm break-all">
            Share Link: {window.location.origin}/trip/{group.id}
          </div>
        </div>

        <a
          href={`/trip-plan/${group.id}`}
          className="bg-emerald-600 px-4 py-2 rounded hover:bg-emerald-700"
        >
          Open Planner
        </a>
      </div>

      {/* Members */}
      <section className="mt-10">
        <h2 className="text-2xl font-semibold mb-4">Members ({members.length})</h2>
        {members.length === 0 ? (
          <div className="text-gray-400">No members yet.</div>
        ) : (
          <div className="grid sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3">
            {members.map((m) => (
              <div key={m.id} className="bg-gray-900 border border-gray-800 rounded p-3">
                <div className="font-medium">{m.name}</div>
                <div className="text-xs text-gray-400">
                  Owes now: ₹{(totalOwedMap.get(m.id) || 0).toFixed(2)}
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Expense Tracker */}
      <section className="mt-10">
        <h2 className="text-2xl font-semibold mb-4">Expense Tracker</h2>

        <div className="bg-gray-900 border border-gray-800 rounded p-4 mb-6">
          <div className="grid md:grid-cols-4 gap-3">
            <input
              className="p-2 rounded bg-gray-800 border border-gray-700"
              placeholder="Description (e.g., Lunch at Paradise)"
              value={desc}
              onChange={(e) => setDesc(e.target.value)}
            />
            <input
              type="number"
              className="p-2 rounded bg-gray-800 border border-gray-700"
              placeholder="Amount (₹)"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
            />
            <select
              className="p-2 rounded bg-gray-800 border border-gray-700"
              value={payerId}
              onChange={(e) => setPayerId(e.target.value)}
            >
              <option value="">Select Payer</option>
              {members.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.name}
                </option>
              ))}
            </select>
            <button
              onClick={addExpense}
              className="bg-indigo-600 rounded hover:bg-indigo-700"
            >
              Add Expense
            </button>
          </div>
          <div className="text-xs text-gray-400 mt-2">
            Split is equal among all members. Payer is auto-marked as paid.
          </div>
        </div>

        {expenses.length === 0 ? (
          <div className="text-gray-400">No expenses yet.</div>
        ) : (
          <div className="space-y-4">
            {expenses.map((e) => (
              <div key={e.id} className="bg-gray-900 border border-gray-800 rounded p-4">
                <div className="flex items-center justify-between">
                  <div>
                    <div className="font-semibold">{e.description}</div>
                    <div className="text-sm text-gray-400">
                      Amount ₹{e.amount} • Payer: {e.payerName}
                    </div>
                  </div>
                </div>

                <div className="mt-3">
                  <div className="text-sm font-medium mb-2">Splits</div>
                  <div className="grid sm:grid-cols-2 md:grid-cols-3 gap-2">
                    {e.splits.map((s) => (
                      <div
                        key={s.memberId}
                        className="flex items-center justify-between bg-gray-800 border border-gray-700 rounded p-2"
                      >
                        <div>
                          <div className="text-sm">{s.memberName}</div>
                          <div className="text-xs text-gray-400">Owes ₹{s.owed}</div>
                        </div>
                        {s.paid ? (
                          <span className="text-xs bg-emerald-700 px-2 py-1 rounded">
                            Paid
                          </span>
                        ) : (
                          <button
                            onClick={() => settleShare(e.id, s.memberId)}
                            className="text-xs bg-indigo-600 px-2 py-1 rounded hover:bg-indigo-700"
                          >
                            Mark Paid
                          </button>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
