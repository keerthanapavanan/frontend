export const fmtDate = d =>
  new Date(d).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });

// Local date as YYYY-MM-DD (avoids the UTC shift of toISOString).
export const today = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};

// Rupees in the Indian style: 12.50 Cr, 45.2 L, or the plain amount below one lakh.
export const fmtInr = rupees => {
  const n = Math.abs(rupees);
  if (n >= 1e7) return `₹${(rupees / 1e7).toFixed(2)} Cr`;
  if (n >= 1e5) return `₹${(rupees / 1e5).toFixed(1)} L`;
  return '₹' + Math.round(rupees).toLocaleString('en-IN');
};
