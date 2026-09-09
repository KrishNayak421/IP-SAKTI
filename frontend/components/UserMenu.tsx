"use client";

import { useAuth } from "@/context/AuthContext";
import { LogOut, User as UserIcon } from "lucide-react";
import { useState } from "react";

export function UserMenu() {
  const { user, logout } = useAuth();
  const [isOpen, setIsOpen] = useState(false);

  if (!user) return null;

  return (
    <div className="relative">
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="flex items-center space-x-2 rounded-full border border-[#d8cdbc] bg-[#faf6ee] p-1.5 pr-3 shadow-xs hover:bg-[#f3ece0] transition-colors focus:outline-none focus:ring-2 focus:ring-[#1b5e3a]"
      >
        {user.picture ? (
          <img
            src={user.picture}
            alt={user.name || "User"}
            className="h-8 w-8 rounded-full object-cover border border-[#c4b59f]"
          />
        ) : (
          <div className="flex h-8 w-8 items-center justify-center rounded-full bg-[#1b5e3a] text-[#f7f3e8]">
            <UserIcon className="h-4 w-4" />
          </div>
        )}
        <span className="text-sm font-medium text-[#1c291e] truncate max-w-[130px]">
          {user.name || user.email}
        </span>
      </button>

      {isOpen && (
        <div className="absolute right-0 mt-2 w-56 rounded-xl border border-[#e2d7c3] bg-[#ffffff] shadow-lg ring-1 ring-black/5 z-50 overflow-hidden">
          <div className="p-3 bg-[#faf7f0] border-b border-[#e8dfcf]">
            <p className="text-sm font-semibold text-[#1c291e] truncate">{user.name || "Ayurveda Practitioner"}</p>
            <p className="text-xs text-[#627265] truncate">{user.email}</p>
          </div>
          <div className="p-1.5">
            <button
              onClick={() => {
                setIsOpen(false);
                logout();
              }}
              className="flex w-full items-center rounded-lg px-3 py-2 text-sm text-[#a33b3b] hover:bg-[#fdf2f2] transition-colors font-medium cursor-pointer"
            >
              <LogOut className="mr-2 h-4 w-4" />
              Sign out
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
