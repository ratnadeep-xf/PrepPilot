"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Spinner from "@/components/Spinner";
import { createSupabaseBrowserClient } from "@/lib/supabase-client";

export default function LogoutButton() {
  const router = useRouter();
  const [loading, setLoading] = useState(false);

  async function handleLogout() {
    setLoading(true);
    try {
      const supabase = createSupabaseBrowserClient();
      await supabase.auth.signOut();
      router.replace("/login");
      router.refresh();
    } finally {
      setLoading(false);
    }
  }

  return (
    <button
      type="button"
      disabled={loading}
      onClick={handleLogout}
      className="app-btn-ghost"
    >
      {loading ? (
        <>
          <Spinner className="h-3 w-3" label="Logging out" />
          Logging out…
        </>
      ) : (
        "Log Out"
      )}
    </button>
  );
}
