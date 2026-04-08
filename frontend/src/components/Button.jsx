import React from "react";

// This component automatically uses your Brand Green (#58ba47)
// You can just use <Button>Save</Button> anywhere now!

export default function Button({ children, onClick, variant = "primary", className = "", ...props }) {
  const baseStyle = "px-4 py-2 rounded-lg font-medium transition-colors shadow-sm flex items-center gap-2 justify-center";
  
  // Define styles
  const styles = {
    primary: "bg-[#58ba47] hover:bg-[#469539] text-white", // Brand Green
    secondary: "bg-white border border-gray-300 text-gray-700 hover:bg-gray-50", // White/Gray
    danger: "bg-red-600 hover:bg-red-700 text-white", // Red (Delete)
  };

  return (
    <button 
      onClick={onClick} 
      className={`${baseStyle} ${styles[variant]} ${className}`}
      {...props}
    >
      {children}
    </button>
  );
}