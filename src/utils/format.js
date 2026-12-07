/* Formatting helpers. All money travels as integer paisa (1 BDT = 100 paisa). */

export const money = (paisa, { withDecimals = false } = {}) => {
  const taka = (paisa || 0) / 100;
  const formatted = withDecimals
    ? taka.toLocaleString("en-BD", { minimumFractionDigits: 2, maximumFractionDigits: 2 })
    : Math.round(taka).toLocaleString("en-BD");
  return `৳${formatted}`;
};

export const discountPct = (price, sale) => {
  if (!sale || !price) return null;
  const pct = Math.round(((price - sale) / price) * 100);
  return pct > 0 ? pct : null;
};

export const formatDate = (iso) => {
  if (!iso) return "";
  const d = new Date(iso);
  return d.toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" });
};

export const formatDateTime = (iso) => {
  if (!iso) return "";
  const d = new Date(iso);
  return `${formatDate(iso)} · ${d.toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" })}`;
};

export const relativeTime = (iso) => {
  if (!iso) return "";
  const diff = Date.now() - new Date(iso).getTime();
  const mins = Math.round(diff / 60000);
  if (mins < 60) return `${mins}m ago`;
  const hours = Math.round(mins / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.round(hours / 24);
  if (days < 30) return `${days}d ago`;
  return formatDate(iso);
};

/* ---------- order lifecycle ---------- */
export const ORDER_STATUSES = ["pending", "confirmed", "processing", "shipped", "delivered", "completed", "cancelled", "returned"];
export const ORDER_FLOW = ["pending", "confirmed", "processing", "shipped", "delivered", "completed"];

export const statusLabel = (s) => ({
  pending: "Pending", confirmed: "Confirmed", processing: "Processing", shipped: "Shipped",
  delivered: "Delivered", completed: "Completed", cancelled: "Cancelled", returned: "Returned",
  unpaid: "Unpaid", paid: "Paid", pending_verification: "Verifying", refunded: "Refunded",
  failed: "Failed", verified: "Verified",
}[s] || s);

export const METHOD_LABELS = { cod: "Cash on Delivery", bkash: "bKash", nagad: "Nagad", rocket: "Rocket", card: "Card" };

/* Bangladesh districts */
export const DISTRICTS = [
  "Barguna", "Barishal", "Bhola", "Jhalokati", "Patuakhali", "Pirojpur", "Bandarban", "Brahmanbaria", "Chandpur",
  "Chattogram", "Cumilla", "Cox's Bazar", "Feni", "Khagrachhari", "Lakshmipur", "Noakhali", "Rangamati",
  "Dhaka", "Faridpur", "Gazipur", "Gopalganj", "Kishoreganj", "Madaripur", "Manikganj", "Munshiganj", "Narayanganj",
  "Narsingdi", "Rajbari", "Shariatpur", "Tangail", "Bagerhat", "Chuadanga", "Jashore", "Jhenaidah", "Khulna",
  "Kushtia", "Magura", "Meherpur", "Narail", "Satkhira", "Jamalpur", "Mymensingh", "Netrokona", "Sherpur",
  "Bogura", "Chapainawabganj", "Joypurhat", "Naogaon", "Natore", "Pabna", "Rajshahi", "Sirajganj", "Dinajpur",
  "Gaibandha", "Kurigram", "Lalmonirhat", "Nilphamari", "Panchagarh", "Rangpur", "Thakurgaon", "Habiganj",
  "Moulvibazar", "Sunamganj", "Sylhet",
];
