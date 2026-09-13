"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";

// The login page now lives at /
// This redirect handles any old /login links
export default function LoginPage() {
  const router = useRouter();

  useEffect(() => {
    router.replace("/");
  }, [router]);

  return null;
}
