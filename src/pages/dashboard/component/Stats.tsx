import {
  MdShoppingCart,
  MdIncompleteCircle,
  MdAccessTimeFilled,
} from "react-icons/md";
import { FaCoins } from "react-icons/fa";
import StatsCard from "./StatsCard";
import { useEffect, useState } from "react";
import { useAuth } from "../../../context/AuthContext";
import {
  fetchAssignedOrders,
  fetchTotalCommission,
  fetchTotalConfirmedOrders,
  fetchTotalPendingOrders,
} from "../../../api/distributorApi";

interface StatsData {
  balance: number;
  totalDeliveries: number;
  completed: number;
  pending: number;
}

const Stats = () => {
  const { user, isLoading: authLoading } = useAuth();
  const [stats, setStats] = useState<StatsData>({
    balance: 0,
    totalDeliveries: 0,
    completed: 0,
    pending: 0,
  });

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Derived from auth state, so no setState is needed in the effect.
  const notSignedIn = !authLoading && !user;

  useEffect(() => {
    // Wait for the initial auth check (/profile) to resolve, and skip
    // fetching when there is no user.
    if (authLoading || !user) return;

    const distributorId = user._id;

    const fetchAllStats = async () => {
      try {
        setLoading(true);
        setError(null);

        const [assignedRes, confirmedRes, pendingRes, commissionRes] =
          await Promise.allSettled([
            fetchAssignedOrders(distributorId),
            fetchTotalConfirmedOrders(distributorId),
            fetchTotalPendingOrders(distributorId),
            fetchTotalCommission(distributorId),
          ]);

        setStats({
          totalDeliveries:
            assignedRes.status === "fulfilled"
              ? assignedRes.value.data.totalAssignedOrders || 0
              : 0,

          completed:
            confirmedRes.status === "fulfilled"
              ? confirmedRes.value.data.totalConfirmedOrders || 0
              : 0,

          pending:
            pendingRes.status === "fulfilled"
              ? pendingRes.value.data.totalPendingOrders || 0
              : 0,

          balance:
            commissionRes.status === "fulfilled"
              ? commissionRes.value.data.totalCommission || 0
              : 0,
        });

        const failures = [
          { name: "assignedOrders", result: assignedRes },
          { name: "confirmedOrders", result: confirmedRes },
          { name: "pendingOrders", result: pendingRes },
          { name: "commission", result: commissionRes },
        ].filter((r) => r.result.status === "rejected");

        if (failures.length > 0) {
          failures.forEach((f) => {
            console.warn(
              `⚠️ Failed to fetch ${f.name}:`,
              (f.result as PromiseRejectedResult).reason,
            );
          });
        }
      } catch (err) {
        console.error("Unexpected error fetching stats:", err);
        setError("Failed to load statistics. Please try again.");
      } finally {
        setLoading(false);
      }
    };

    fetchAllStats();
  }, [authLoading, user]);

  // Must come before the `loading` check: loading starts as true and is
  // never cleared when there is no user.
  if (notSignedIn) {
    return (
      <div className="text-red-500 p-4">
        You're not signed in. Please log in again.
      </div>
    );
  }

  if (loading) {
    return (
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 lg:gap-6">
        {[...Array(4)].map((_, i) => (
          <div key={i} className="h-32 bg-gray-100 animate-pulse rounded-xl" />
        ))}
      </div>
    );
  }

  if (error) {
    return <div className="text-red-500 p-4">{error}</div>;
  }

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 lg:gap-6">
      <StatsCard
        title="Balance"
        value={`₦${stats.balance.toLocaleString()}`}
        icon={FaCoins}
        cardColor="#EEF2FF"
        iconColor="#5d81f8"
      />
      <StatsCard
        title="Total Deliveries"
        value={stats.totalDeliveries.toLocaleString()}
        icon={MdShoppingCart}
        iconColor="#1680a3"
        cardColor="#1680a325"
      />
      <StatsCard
        title="Completed"
        value={stats.completed.toLocaleString()}
        icon={MdIncompleteCircle}
        iconColor="#16A34A"
        cardColor="#16A34A25"
      />
      <StatsCard
        title="Pending"
        value={stats.pending.toLocaleString()}
        icon={MdAccessTimeFilled}
        iconColor="#a38416"
        cardColor="#a3841625"
      />
    </div>
  );
};

export default Stats;
