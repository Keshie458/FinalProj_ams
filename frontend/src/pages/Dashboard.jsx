import Layout from "../components/Layout";

export default function Dashboard() {
  // We can get the user role from storage to say hello
  const userRole = localStorage.getItem("role") || "Staff";

  return (
    <Layout>
      <header className="mb-8">
        <h1 className="text-3xl font-bold text-gray-800">Dashboard</h1>
        <p className="text-gray-500">Welcome back, {userRole}!</p>
      </header>

      {/* Quick Stats Grid */}
      <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
        {/* Stat Card 1 */}
        <div className="rounded-xl bg-white p-6 shadow-sm border border-gray-200">
          <h3 className="text-sm font-medium text-gray-500">Total Assets</h3>
          <p className="mt-2 text-3xl font-bold text-blue-600">0</p>
        </div>

        {/* Stat Card 2 */}
        <div className="rounded-xl bg-white p-6 shadow-sm border border-gray-200">
          <h3 className="text-sm font-medium text-gray-500">Pending Requests</h3>
          <p className="mt-2 text-3xl font-bold text-orange-500">0</p>
        </div>

        {/* Stat Card 3 */}
        <div className="rounded-xl bg-white p-6 shadow-sm border border-gray-200">
          <h3 className="text-sm font-medium text-gray-500">Total Value</h3>
          <p className="mt-2 text-3xl font-bold text-green-600">$0.00</p>
        </div>
      </div>
    </Layout>
  );
}