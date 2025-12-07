import Sidebar from "./Sidebar";

export default function Layout({ children }) {
  return (
    <div className="flex h-screen w-full bg-gray-100">
      {/* 1. The Sidebar stays fixed on the left */}
      <Sidebar />
      
      {/* 2. The 'children' (your page content) goes here on the right */}
      <main className="flex-1 overflow-y-auto p-8">
        {children}
      </main>
    </div>
  );
}