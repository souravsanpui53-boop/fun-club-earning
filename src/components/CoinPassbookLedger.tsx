import React, { useState, useEffect, useMemo } from "react";
import { 
  collection, 
  query, 
  where, 
  getDocs, 
  addDoc, 
  doc, 
  getDoc, 
  updateDoc, 
  onSnapshot 
} from "firebase/firestore";
import { ArrowLeft } from "lucide-react";
import { db, ArcadeUser } from "../lib/firebase";
import { TransactionRecord } from "../types";

export interface PassbookItem {
  id: string;
  userId: string;
  type: "credit" | "debit";
  title?: string;
  reason?: string;
  amount: number;
  status?: "Approved" | "Pending" | "Rejected" | "Success" | "completed" | string;
  phoneNumber?: string;
  studentId?: string;
  orderId?: string;
  fromStudentId?: string;
  fromStudentName?: string;
  accountName?: string;
  time?: any;
  createdAt?: any;
}

interface CoinPassbookLedgerProps {
  userId: string;
  studentId?: string;
  currentBalance?: number;
  initialTransactions?: TransactionRecord[];
  onClose?: () => void;
}

export default function CoinPassbookLedger({ 
  userId, 
  studentId: propStudentId, 
  currentBalance,
  initialTransactions = [], 
  onClose 
}: CoinPassbookLedgerProps) {
  // ONLY 2 TABS: Credits History or Debits History (Default: Credits)
  const [tab, setTab] = useState<"Credits" | "Debits">("Credits");
  const [transactions, setTransactions] = useState<PassbookItem[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [userProfile, setUserProfile] = useState<ArcadeUser | null>(null);
  const [resolvedDocId, setResolvedDocId] = useState<string>("");

  // 1. Resolve User Document & Listen for live profile of ONLY the logged-in user
  useEffect(() => {
    setUserProfile(null);
    setResolvedDocId("");
    setTransactions([]);

    const cleanUid = String(userId || "").trim();
    const cleanStuProp = String(propStudentId || "").trim();
    if (!cleanUid && !cleanStuProp) {
      setLoading(false);
      return;
    }

    let unsubUserDoc: (() => void) | null = null;
    let cancelled = false;

    const resolveAndListen = async () => {
      let targetDocId = cleanUid;

      if (cleanUid) {
        try {
          const directSnap = await getDoc(doc(db, "users", cleanUid));
          if (directSnap.exists()) {
            targetDocId = directSnap.id;
          } else {
            targetDocId = "";
          }
        } catch {
          targetDocId = "";
        }
      }

      if (!targetDocId) {
        const lookupStu = (cleanStuProp || (cleanUid.toUpperCase().startsWith("STU") ? cleanUid : "")).trim().toUpperCase();
        if (lookupStu) {
          try {
            const q = query(collection(db, "users"), where("studentId", "==", lookupStu));
            const snap = await getDocs(q);
            if (!snap.empty) {
              targetDocId = snap.docs[0].id;
            } else {
              const q2 = query(collection(db, "users"), where("stuId", "==", lookupStu));
              const snap2 = await getDocs(q2);
              if (!snap2.empty) targetDocId = snap2.docs[0].id;
            }
          } catch {}
        }
      }

      if (!targetDocId && cleanUid) {
        targetDocId = cleanUid;
      }

      if (cancelled || !targetDocId) return;
      setResolvedDocId(targetDocId);

      try {
        const uRef = doc(db, "users", targetDocId);
        unsubUserDoc = onSnapshot(
          uRef,
          (snap) => {
            if (cancelled) return;
            if (snap.exists()) {
              setUserProfile({ id: snap.id, ...(snap.data() as any) } as ArcadeUser);
            }
          },
          (err) => {
            console.warn("User doc snapshot error:", err);
          }
        );
      } catch (e) {
        console.warn("Error setting up user doc listener:", e);
      }
    };

    resolveAndListen();

    return () => {
      cancelled = true;
      if (unsubUserDoc) unsubUserDoc();
    };
  }, [userId, propStudentId]);

  // 2. Fetch and Subscribe ONLY to currently logged-in student's transactions & passbook records
  useEffect(() => {
    const cleanUid = String(userId || "").trim();
    const cleanStuProp = String(propStudentId || "").trim();

    if (!cleanUid && !cleanStuProp) {
      setTransactions([]);
      setLoading(false);
      return;
    }

    let isMounted = true;
    setLoading(true);
    setTransactions([]);

    const rawOwnIds = [
      cleanUid,
      resolvedDocId,
      cleanStuProp,
      userProfile?.uid,
      (userProfile as any)?.id,
      userProfile?.studentId,
      (userProfile as any)?.stuId,
    ]
      .map((v) => String(v || "").trim())
      .filter((v) => Boolean(v) && v.toLowerCase() !== "undefined" && v.toLowerCase() !== "null");

    const candidateIdsSet = new Set<string>();
    const ownIdsLowerSet = new Set<string>();

    for (const idVal of rawOwnIds) {
      candidateIdsSet.add(idVal);
      ownIdsLowerSet.add(idVal.toLowerCase());
      if (/^STU-?\d+$/i.test(idVal)) {
        const digits = idVal.replace(/^STU-?/i, "");
        const withDash = `STU-${digits}`;
        const noDash = `STU${digits}`;
        candidateIdsSet.add(withDash);
        candidateIdsSet.add(noDash);
        ownIdsLowerSet.add(withDash.toLowerCase());
        ownIdsLowerSet.add(noDash.toLowerCase());
      }
    }

    // Legacy alias ONLY if the currently logged-in user IS actually STU-00003 (SOURAV)
    if (
      ownIdsLowerSet.has("stu-00003") ||
      ownIdsLowerSet.has("sourav_stu_00003") ||
      ownIdsLowerSet.has("user_sourav_00003")
    ) {
      ["STU-00003", "sourav_stu_00003", "user_sourav_00003"].forEach((alias) => {
        candidateIdsSet.add(alias);
        ownIdsLowerSet.add(alias.toLowerCase());
      });
    }

    const candidateIds = Array.from(candidateIdsSet);
    const activeStuUpper = String(
      cleanStuProp || userProfile?.studentId || (userProfile as any)?.stuId || ""
    )
      .trim()
      .toUpperCase();

    const belongsToCurrentStudent = (d: any): boolean => {
      if (!d || typeof d !== "object" || ownIdsLowerSet.size === 0) return false;

      const category = String(d.category || "").trim().toLowerCase();
      const titleLower = String(d.title || "").trim().toLowerCase();
      const recipientType = String(d.recipientType || "").trim().toUpperCase();
      const capId = String(d.captain_id || d.captainId || "").trim().toLowerCase();
      const subAdminId = String(d.subAdminId || "").trim().toLowerCase();
      const docUserId = String(d.userId || "").trim().toLowerCase();
      const docStudentId = String(d.studentId || d.stuId || "").trim().toLowerCase();

      // Captain activation / Captain-only payouts belong to the Captain, never the team member
      if (
        category === "captain_activation" ||
        recipientType === "CAPTAIN" ||
        titleLower.includes("sathi captain activation income")
      ) {
        return Boolean(
          (docUserId && ownIdsLowerSet.has(docUserId)) ||
          (capId && ownIdsLowerSet.has(capId))
        );
      }

      if (subAdminId) {
        return Boolean(docUserId && ownIdsLowerSet.has(docUserId));
      }

      if (docUserId && ownIdsLowerSet.has(docUserId)) {
        return true;
      }

      if (docStudentId && ownIdsLowerSet.has(docStudentId)) {
        if (
          docUserId &&
          !ownIdsLowerSet.has(docUserId) &&
          (docUserId.startsWith("sc") ||
            docUserId.startsWith("cap") ||
            docUserId.startsWith("mgr") ||
            docUserId.startsWith("tch"))
        ) {
          return false;
        }
        return true;
      }

      return false;
    };

    const parseItem = (docIdStr: string, d: any): PassbookItem => {
      const rawType = String(d.type || d.category || "").toLowerCase();
      const isDebit =
        rawType === "debit" ||
        rawType.includes("withdraw") ||
        rawType.includes("expense") ||
        rawType.includes("bet");

      const type: "credit" | "debit" = isDebit ? "debit" : "credit";

      const rawAmount = Number(d.amount ?? d.coins ?? 0);
      const amount = Math.abs(rawAmount);

      const title = d.title || d.type || (isDebit ? "Debit" : "Credit");
      const reason = d.description || d.reason || d.message || "";
      const status = d.status || (isDebit ? "Pending" : "completed");
      const candidateFromId = String(
        d.fromStudentId || d.referral_student_id || d.new_active_id || ""
      ).trim();
      const fromStudentId =
        candidateFromId && candidateFromId.toUpperCase() !== activeStuUpper
          ? candidateFromId
          : "";
      const fromStudentName = String(d.fromStudentName || d.fromName || "").trim();
      const timeVal = d.createdAt || d.time || d.created_at || new Date();

      return {
        id: docIdStr,
        userId: String(d.userId || d.studentId || d.stuId || ""),
        studentId: String(d.studentId || d.stuId || ""),
        type,
        title,
        reason,
        amount,
        status,
        orderId: d.orderId || d.order_id || "",
        fromStudentId,
        fromStudentName,
        phoneNumber: d.phoneNumber || d.phone,
        accountName: d.accountName || d.account_name,
        time: timeVal,
      };
    };

    // Each snapshot listener maintains its own bucket so updates/deletions stay accurate
    const sourceBuckets = new Map<string, Map<string, PassbookItem>>();

    const initBucket = new Map<string, PassbookItem>();
    if (initialTransactions && initialTransactions.length > 0) {
      initialTransactions.forEach((t) => {
        if (belongsToCurrentStudent(t)) {
          initBucket.set(`tx_${t.id}`, parseItem(t.id, t));
        }
      });
    }
    sourceBuckets.set("initialProps", initBucket);

    const recomputeList = () => {
      if (!isMounted) return;
      const combinedMap = new Map<string, PassbookItem>();
      sourceBuckets.forEach((bucket) => {
        bucket.forEach((item, key) => {
          combinedMap.set(key, item);
        });
      });

      const allItems = Array.from(combinedMap.values());

      // Sort by timestamp descending (newest on top)
      allItems.sort((a, b) => {
        const timeA = a.time?.toDate ? a.time.toDate().getTime() : new Date(a.time || 0).getTime();
        const timeB = b.time?.toDate ? b.time.toDate().getTime() : new Date(b.time || 0).getTime();
        return timeB - timeA;
      });

      // Deduplicate mirrored writes across passbook & transactions collections safely
      const seenFp = new Set<string>();
      const deduped: PassbookItem[] = [];

      for (const item of allItems) {
        const tVal = item.time?.toDate ? item.time.toDate().getTime() : new Date(item.time || 0).getTime();
        const timeSec = Math.floor(tVal / 1000);
        const fp = `${item.type}_${item.amount}_${item.title}_${item.reason}_${timeSec}`;
        if (!seenFp.has(fp)) {
          seenFp.add(fp);
          deduped.push(item);
        }
      }

      setTransactions(deduped);
      setLoading(false);
    };

    const unsubscribers: (() => void)[] = [];

    const subscribeQuery = (
      bucketKey: string,
      prefix: "tx" | "pb",
      qRef: ReturnType<typeof query>
    ) => {
      try {
        const unsub = onSnapshot(
          qRef,
          (snap) => {
            const bucket = new Map<string, PassbookItem>();
            snap.forEach((d) => {
              const raw = d.data();
              if (belongsToCurrentStudent(raw)) {
                bucket.set(`${prefix}_${d.id}`, parseItem(d.id, raw));
              }
            });
            sourceBuckets.set(bucketKey, bucket);
            recomputeList();
          },
          (err) => console.warn(`${bucketKey} warn:`, err)
        );
        unsubscribers.push(unsub);
      } catch {}
    };

    // Query ONLY candidate IDs belonging to the currently logged-in student
    candidateIds.forEach((id) => {
      subscribeQuery(`tx_uid_${id}`, "tx", query(collection(db, "transactions"), where("userId", "==", id)));
      subscribeQuery(`tx_stu_${id}`, "tx", query(collection(db, "transactions"), where("studentId", "==", id)));
      subscribeQuery(`tx_stuid_${id}`, "tx", query(collection(db, "transactions"), where("stuId", "==", id)));
      subscribeQuery(`pb_uid_${id}`, "pb", query(collection(db, "passbook"), where("userId", "==", id)));
      subscribeQuery(`pb_stu_${id}`, "pb", query(collection(db, "passbook"), where("studentId", "==", id)));
    });

    // Run initial recompute
    recomputeList();

    const timer = setTimeout(() => {
      if (isMounted) setLoading(false);
    }, 800);

    return () => {
      isMounted = false;
      clearTimeout(timer);
      unsubscribers.forEach((u) => u());
    };
  }, [
    userId,
    resolvedDocId,
    propStudentId,
    userProfile?.uid,
    userProfile?.studentId,
    (userProfile as any)?.stuId,
    initialTransactions,
  ]);

  // Logged-in user's own coin balance (never sum of all users)
  const userCoinBalance = useMemo(() => {
    const profileBalance =
      typeof userProfile?.coins === "number"
        ? userProfile.coins
        : typeof (userProfile as any)?.walletBalance === "number"
          ? (userProfile as any).walletBalance
          : typeof (userProfile as any)?.balance === "number"
            ? (userProfile as any).balance
            : undefined;
    if (typeof profileBalance === "number" && Number.isFinite(profileBalance)) {
      return Math.max(0, profileBalance);
    }
    return Math.max(0, Number(currentBalance ?? 0) || 0);
  }, [userProfile, currentBalance]);

  const activeStudentLabel = String(
    userProfile?.studentId || (userProfile as any)?.stuId || propStudentId || ""
  ).trim();

  // Tab Filtering (Credits or Debits)
  const filtered = useMemo(() => {
    return transactions.filter((t) => {
      if (tab === "Credits") return t.type === "credit";
      if (tab === "Debits") return t.type === "debit";
      return true;
    });
  }, [transactions, tab]);

  const creditsCount = useMemo(() => transactions.filter(t => t.type === 'credit').length, [transactions]);
  const debitsCount = useMemo(() => transactions.filter(t => t.type === 'debit').length, [transactions]);

  return (
    <div className="min-h-screen w-full bg-[#090e1b] text-slate-100 flex flex-col">
      {/* Full-Width Sticky Header with Back Button + Title + Logged-in User's Coin Balance */}
      <header className="sticky top-0 z-30 w-full bg-[#090e1b]/95 backdrop-blur-md border-b border-slate-800 px-4 sm:px-6 py-3">
        <div className="w-full flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            {onClose && (
              <button
                type="button"
                onClick={onClose}
                aria-label="Back"
                className="min-w-[44px] min-h-[44px] -ml-1 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-700/80 text-white flex items-center justify-center transition active:scale-95 cursor-pointer shrink-0"
              >
                <ArrowLeft className="w-5 h-5 stroke-[2.2]" />
              </button>
            )}
            <div className="min-w-0">
              <h1 className="text-lg sm:text-xl font-extrabold text-white leading-tight truncate">
                Coin Passbook Ledger
              </h1>
              <p className="text-xs sm:text-sm text-slate-400 truncate">
                {activeStudentLabel ? `${activeStudentLabel} • Credit & debit history` : "Simple credit & debit history"}
              </p>
            </div>
          </div>

          <div className="shrink-0 text-right bg-slate-900/90 border border-emerald-500/30 rounded-xl px-3 py-1.5">
            <p className="text-[10px] uppercase tracking-wider font-bold text-slate-400">
              Total Coin Balance
            </p>
            <p className="text-sm sm:text-base font-extrabold text-emerald-400 tabular-nums">
              {userCoinBalance.toLocaleString()} Coins
            </p>
          </div>
        </div>
      </header>

      {/* Full-Width 2 Tabs: Credits History & Debits History */}
      <div className="w-full bg-[#0d1426] border-b border-slate-800 px-4 sm:px-6 py-3 shrink-0">
        <div className="w-full grid grid-cols-2 gap-2.5 bg-[#080d19] p-1.5 rounded-xl border border-slate-800">
          <button
            type="button"
            onClick={() => setTab("Credits")}
            className={`w-full min-h-[44px] py-2.5 px-3 rounded-lg text-sm font-bold transition cursor-pointer flex items-center justify-center gap-2 whitespace-nowrap ${
              tab === "Credits"
                ? "bg-emerald-600 text-white shadow-md font-extrabold"
                : "text-slate-400 hover:text-white hover:bg-slate-800/60"
            }`}
          >
            <span>Credits History</span>
            {creditsCount > 0 && (
              <span className="font-mono tabular-nums text-xs font-extrabold">
                +{creditsCount}
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={() => setTab("Debits")}
            className={`w-full min-h-[44px] py-2.5 px-3 rounded-lg text-sm font-bold transition cursor-pointer flex items-center justify-center gap-2 whitespace-nowrap ${
              tab === "Debits"
                ? "bg-rose-600 text-white shadow-md font-extrabold"
                : "text-slate-400 hover:text-white hover:bg-slate-800/60"
            }`}
          >
            <span>Debits History</span>
            {debitsCount > 0 && (
              <span className="font-mono tabular-nums text-xs font-extrabold">
                -{debitsCount}
              </span>
            )}
          </button>
        </div>
      </div>

      {/* Full-Width Scrollable Ledger List (No small card box) */}
      <main className="flex-1 w-full pb-12">
        {loading && transactions.length === 0 ? (
          <div className="py-16 px-4 text-center text-slate-400 text-sm flex flex-col items-center justify-center gap-3">
            <div className="w-6 h-6 border-2 border-emerald-500 border-t-transparent rounded-full animate-spin" />
            <span>Loading passbook records...</span>
          </div>
        ) : filtered.length === 0 ? (
          <div className="py-16 px-4 text-center text-slate-400">
            <p className="text-base text-slate-200 font-semibold mb-1">
              No transactions yet
            </p>
            <p className="text-sm text-slate-500">
              Your {tab.toLowerCase()} transactions will appear here automatically.
            </p>
          </div>
        ) : (
          <div className="w-full divide-y divide-slate-800/80">
            {filtered.map((t) => {
              const timeDate = t.time?.toDate
                ? t.time.toDate()
                : t.time
                  ? new Date(t.time)
                  : new Date();

              const dateText = timeDate.toLocaleDateString("en-GB", {
                day: "2-digit",
                month: "short",
                year: "numeric",
              });

              const timeText = timeDate.toLocaleTimeString("en-GB", {
                hour: "2-digit",
                minute: "2-digit",
                hour12: true,
              });

              const normalizedStatus = String(t.status || "").trim();
              const lowerStatus = normalizedStatus.toLowerCase();
              const isSuccessStatus =
                lowerStatus === "approved" ||
                lowerStatus === "success" ||
                lowerStatus === "completed";
              const isRejectedStatus = lowerStatus === "rejected";

              const statusColorClass = isSuccessStatus
                ? "text-emerald-400"
                : isRejectedStatus
                  ? "text-rose-400"
                  : "text-amber-400";

              return (
                <div
                  key={t.id}
                  className="w-full px-4 sm:px-6 py-4 sm:py-5 hover:bg-slate-900/60 transition"
                >
                  {/* Top Row: Left Title + Right Large Amount */}
                  <div className="flex items-start justify-between gap-4">
                    <div className="min-w-0 flex-1">
                      <h2 className="text-base sm:text-lg font-bold text-white leading-snug break-words">
                        {t.title || (t.type === "credit" ? "Credit" : "Debit")}
                      </h2>

                      {(t.fromStudentId || t.fromStudentName) && (
                        <p className="text-xs sm:text-sm font-medium text-amber-300 mt-1">
                          From: {t.fromStudentId}
                          {t.fromStudentName ? ` (${t.fromStudentName})` : ""}
                        </p>
                      )}

                      {t.reason && t.reason !== t.title && (
                        <p className="text-xs sm:text-sm text-slate-300 mt-1 leading-relaxed break-words">
                          {t.reason}
                        </p>
                      )}
                    </div>

                    <div
                      className={`text-lg sm:text-xl font-extrabold tabular-nums whitespace-nowrap shrink-0 text-right ${
                        t.type === "credit" ? "text-emerald-400" : "text-rose-400"
                      }`}
                    >
                      {t.type === "credit" ? "+" : "-"}
                      {Number(t.amount || 0).toLocaleString()} Coins
                    </div>
                  </div>

                  {/* Bottom Metadata Row: Date, Time, Order ID, Status */}
                  <div className="mt-2.5 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs sm:text-sm text-slate-400 tabular-nums">
                    <span>{dateText}</span>
                    <span aria-hidden="true" className="text-slate-600">·</span>
                    <span>{timeText}</span>
                    {t.orderId && (
                      <>
                        <span aria-hidden="true" className="text-slate-600">·</span>
                        <span className="font-mono text-slate-300">
                          Order ID: {t.orderId}
                        </span>
                      </>
                    )}
                    {normalizedStatus && (
                      <>
                        <span aria-hidden="true" className="text-slate-600">·</span>
                        <span className={`font-bold uppercase tracking-wide ${statusColorClass}`}>
                          {normalizedStatus}
                        </span>
                      </>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </main>
    </div>
  );
}

// ===== BACKEND FUNCTIONS =====

// Credit add helper
export const addCredit = async (
  userId: string, 
  amount: number, 
  title: string, 
  reason: string
) => {
  try {
    if (title.includes("Welcome")) {
      const existingQ = query(
        collection(db, "passbook"),
        where("userId", "==", userId)
      );
      const existing = await getDocs(existingQ);
      const hasWelcome = existing.docs.some((d) => {
        const dTitle = d.data().title || "";
        return dTitle.includes("Welcome");
      });
      if (hasWelcome) return;
    }

    await addDoc(collection(db, "passbook"), {
      userId,
      type: "credit",
      title,
      reason,
      amount,
      status: "completed",
      time: new Date()
    });

    try {
      await addDoc(collection(db, "transactions"), {
        userId,
        type: "credit",
        title,
        reason,
        amount,
        status: "completed",
        createdAt: new Date()
      });
    } catch (e) {}

    const userRef = doc(db, "users", userId);
    const userSnap = await getDoc(userRef);
    if (userSnap.exists()) {
      const data = userSnap.data();
      const currentBalance = (data.balance !== undefined ? data.balance : data.coins) || 0;
      const newBal = currentBalance + amount;
      await updateDoc(userRef, { 
        balance: newBal,
        coins: newBal,
        walletBalance: newBal
      });
    }
  } catch (err) {
    console.warn("addCredit Firestore error:", err);
  }
};

// Debit add helper
export const addDebit = async (
  userId: string, 
  amount: number, 
  title: string, 
  reason: string, 
  status: "Pending" | "Approved" | "Rejected" | "completed" = "Pending",
  extraData?: {
    phoneNumber?: string;
    studentId?: string;
    accountName?: string;
  }
) => {
  try {
    const docData: any = {
      userId,
      type: "debit",
      title,
      reason,
      amount,
      status,
      time: new Date()
    };

    if (extraData?.phoneNumber) docData.phoneNumber = extraData.phoneNumber;
    if (extraData?.studentId) docData.studentId = extraData.studentId;
    if (extraData?.accountName) docData.accountName = extraData.accountName;

    const docRef = await addDoc(collection(db, "passbook"), docData);

    try {
      await addDoc(collection(db, "transactions"), {
        userId,
        type: "debit",
        title,
        reason,
        amount,
        status: status === "Approved" ? "completed" : status,
        createdAt: new Date()
      });
    } catch (e) {}

    if (status === "Approved" || status === "completed") {
      const userRef = doc(db, "users", userId);
      const userSnap = await getDoc(userRef);
      if (userSnap.exists()) {
        const data = userSnap.data();
        const currentBalance = (data.balance !== undefined ? data.balance : data.coins) || 0;
        const newBal = Math.max(0, currentBalance - amount);
        await updateDoc(userRef, { 
          balance: newBal,
          coins: newBal,
          walletBalance: newBal
        });
      }
    }

    return docRef;
  } catch (err) {
    console.warn("addDebit Firestore error:", err);
  }
};
