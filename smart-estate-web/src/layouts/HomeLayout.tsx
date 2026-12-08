"use client";

import { useState } from "react";
import type { ReactNode } from "react";
import { AppSidebar } from "@/components/common/AppSidebar";

/**
 * HomeLayout — Layout chính sử dụng Sidebar bên trái cố định (Collapsible glassmorphism aside).
 * Tự động căn lề (margin-left) mượt mà cho phần nội dung chính.
 */
export const HomeLayout = ({ children }: { children: ReactNode }) => {
  const [collapsed, setCollapsed] = useState(false);

  return (
    <div className="min-h-dvh w-full flex bg-[#F9F8F6] dark:bg-[#0c0c0e] text-zinc-900 dark:text-zinc-100">
      {/* ── Fixed Left Collapsible Sidebar ── */}
      <AppSidebar onToggleCollapse={setCollapsed} />

      {/* ── Main Content Area ── */}
      <main
        className={`flex-1 w-full transition-all duration-300 ease-in-out ${
          collapsed ? "lg:pl-[92px]" : "lg:pl-[284px]"
        } min-w-0 px-3 sm:px-4 lg:pr-6 pt-[68px] pb-4 lg:py-4`}
      >
        {children}
      </main>
    </div>
  );
};
