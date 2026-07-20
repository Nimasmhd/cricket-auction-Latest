import React, { useState } from "react";
import Sidebar from "./Sidebar";
import { Outlet } from "react-router-dom";

const SidebarOnlyLayout = () => {
  const [isOpen, setIsOpen] = useState(true);

  return (
    <div className="flex h-screen">
      {/* Sidebar fixed on left */}
      <Sidebar isOpen={isOpen} setIsOpen={setIsOpen} />

      {/* Page content next to sidebar */}
      <div className="flex-1 bg-slate-900 p-8 overflow-auto ml-64">
        <Outlet />
      </div>
    </div>
  );
};

export default SidebarOnlyLayout;
