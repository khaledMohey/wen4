interface StatCardProps {
  title: string;
  value: string;
  subtitle?: string;
  color?: "green" | "red" | "blue" | "amber";
}

const colorMap = {
  green: "border-emerald-500 bg-emerald-50 text-emerald-700",
  red: "border-red-500 bg-red-50 text-red-700",
  blue: "border-blue-500 bg-blue-50 text-blue-700",
  amber: "border-amber-500 bg-amber-50 text-amber-700",
};

export default function StatCard({ title, value, subtitle, color = "blue" }: StatCardProps) {
  return (
    <div className={`rounded-xl border-r-4 p-5 shadow-sm ${colorMap[color]}`}>
      <p className="text-sm font-medium opacity-80">{title}</p>
      <p className="text-2xl font-bold mt-1">{value}</p>
      {subtitle && <p className="text-xs mt-1 opacity-70">{subtitle}</p>}
    </div>
  );
}
