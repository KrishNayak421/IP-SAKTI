"use client";

import { useAuth } from "@/context/AuthContext";
import { LogOut, User as UserIcon, Shield } from "lucide-react";
import { useState } from "react";

export function UserMenu() {
  const { user, logout } = useAuth();
  const [isOpen, setIsOpen] = useState(false);

  if (!user) return null;

  return (
    <div className="relative">
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="flex items-center space-x-2.5 rounded-full border border-[#163C27]/12 bg-white/85 backdrop-blur-md px-2.5 py-1.5 shadow-xs hover:bg-white hover:border-[#163C27]/25 transition-all cursor-pointer group"
      >
        {user.picture ? (
          <img
            src={user.picture}
            alt={user.name || "User"}
            className="h-7 w-7 rounded-full object-cover border border-[#163C27]/20"
          />
        ) : (
          <div className="flex h-7 w-7 items-center justify-center rounded-full bg-[#163C27] text-white">
            <UserIcon className="h-3.5 w-3.5" />
          </div>
        )}
        <span className="text-xs font-semibold text-[#14281D] truncate max-w-[130px] tracking-tight">
          {user.name || user.email}
        </span>
        <span className="w-1.5 h-1.5 rounded-full bg-[#10B981] animate-pulse" />
      </button>

      {isOpen && (
        <div className="absolute right-0 mt-2 w-60 rounded-2xl border border-[#163C27]/12 bg-white/95 backdrop-blur-xl shadow-xl z-50 overflow-hidden">
          <div className="p-3.5 bg-[#E8EFE9]/40 border-b border-[#163C27]/08">
            <div className="flex items-center space-x-2 mb-1">
              <Shield className="w-3.5 h-3.5 text-[#10B981]" />
              <span className="text-[10px] font-bold uppercase tracking-wider text-[#163C27]">Verified Practitioner</span>
            </div>
            <p className="text-xs font-bold text-[#14281D] truncate">{user.name || "Ayurveda Practitioner"}</p>
            <p className="text-[11px] text-[#637365] truncate">{user.email}</p>
          </div>
          <div className="p-1.5">
            <button
              onClick={() => {
                setIsOpen(false);
                logout();
              }}
              className="flex w-full items-center rounded-xl px-3 py-2 text-xs font-semibold text-[#E05D44] hover:bg-[#FDF2F0] transition-colors cursor-pointer"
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
