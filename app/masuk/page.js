"use client";

import { useState } from "react";
import { createClient } from "@/utils/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import Link from "next/link";
import { Toaster } from "sonner";

export default function Masuk() {
  const supabase = createClient();

  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");

  const handleLogin = async (e) => {
    e.preventDefault();
    setLoading(true);
    setErrorMsg("");

    // Cek admin
    const { data: admin } = await supabase
      .from("admin")
      .select("*")
      .eq("user_admin", username)
      .eq("pass_admin", password)
      .maybeSingle();

    if (admin) {
      const session = { ...admin, role: "admin" };

      // Simpan session di localStorage
      localStorage.setItem("session_user", JSON.stringify(session));

      // Simpan session di COOKIE agar middleware bisa baca
      document.cookie = `session_user_local=${JSON.stringify(
        session
      )}; path=/;`;

      window.location.href = "/admin/daftar_buku";
      return;
    }

    // Cek peminjam
    const { data: peminjam } = await supabase
      .from("peminjam")
      .select("*")
      .eq("user_peminjam", username)
      .eq("pass_peminjam", password)
      .maybeSingle();

    if (peminjam) {
      const session = { ...peminjam, role: "peminjam" };

      // Simpan session ke localStorage
      localStorage.setItem("session_user", JSON.stringify(session));

      // Simpan session ke cookie
      document.cookie = `session_user_local=${JSON.stringify(
        session
      )}; path=/;`;

      window.location.href = "/homepage";
      return;
    }

    // Pesan error gagal
    setErrorMsg("Username atau password salah");
    setLoading(false);
  };

  return (
    <>
      <div className="w-full h-screen bg-gradient-to-tr from-[#4000FE] to-[#B242F8] flex items-center justify-center">
        <Toaster />
        <div className="login w-[30%] h-[70%] rounded-2xl p-10 bg-white flex flex-col justify-between">
          <div className="header w-full flex flex-col text-center">
            <h1 className="font-bold text-4xl">Perpustakaan Arcadia</h1>
          </div>

          <div className="desc w-full flex flex-col text-center">
            <h1 className="font-bold text-2xl mb-2">MASUK</h1>
            <p className="font-light">
              Masuk menggunakan akun terlebih dahulu sebelum mengakses halaman
              utama
            </p>
          </div>

          <form className="flex flex-col gap-5" onSubmit={handleLogin}>
            <div className="username flex flex-col gap-2">
              <Label>Username</Label>
              <Input
                placeholder="Masukkan username anda"
                className="h-12"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                required
              />
            </div>

            <div className="password flex flex-col gap-2">
              <Label>Password</Label>
              <Input
                type="password"
                placeholder="Masukkan password anda"
                className="h-12"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
              />
            </div>

            {errorMsg && (
              <p className="text-red-500 text-sm text-center">{errorMsg}</p>
            )}

            <div className="submit flex flex-col gap-2 text-center">
              <Button
                className="font-semibold h-12 bg-[#7B00FE] transition-all duration-200 hover:bg-[#a047ff]"
                disabled={loading}
                type="submit"
              >
                {loading ? "Memproses..." : "MASUK"}
              </Button>

              <Link href="/daftar" className="text-sm font-light">
                Belum memiliki akun?{" "}
                <span className="font-semibold text-[#7B00FE] transition-all duration-200 hover:text-[#a047ff]">
                  Daftar
                </span>
              </Link>
            </div>
          </form>
        </div>
      </div>
    </>
  );
}
