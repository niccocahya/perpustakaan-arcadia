"use client";

import { useState } from "react";
import { createClient } from "@/utils/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import Link from "next/link";
import { toast, Toaster } from "sonner";

export default function Daftar() {
  const supabase = createClient();

  const [nama, setNama] = useState("");
  const [username, setUsername] = useState("");
  const [foto, setFoto] = useState(null);
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);

    try {
      // logic upload foto
      let fotoUrl = null;

      if (foto) {
        const ext = foto.name.split(".").pop();
        const fileName = `${username}.${ext}`;
        const filePath = `foto-peminjam/${fileName}`;

        const { error: uploadError } = await supabase.storage
          .from("foto-peminjam")
          .upload(filePath, foto, { upsert: true });

        if (uploadError) throw uploadError;

        fotoUrl = supabase.storage.from("foto-peminjam").getPublicUrl(filePath)
          .data.publicUrl;
      }

      // Sign up ke AUTH supabase
      const { data: authData, error: authError } = await supabase.auth.signUp({
        email: `${username}@arcadia.com`,
        password: password,
      });

      if (authError) throw authError;
      if (!authData.user) throw new Error("Gagal membuat akun.");

      // Insert data ke tabel peminjam
      const { error: insertError } = await supabase.from("peminjam").insert([
        {
          nama_peminjam: nama,
          user_peminjam: username,
          pass_peminjam: password,
          foto_peminjam: fotoUrl,
          tanggal_daftar: new Date().toISOString(),
          status_peminjam: 1,
        },
      ]);

      if (insertError) throw insertError;

      toast("Anda berhasil membuat akun! Silahkan masuk.");
      window.location.href = "/masuk";
    } catch (err) {
      toast(err.message);
    }

    setLoading(false);
  };

  return (
    <div className="w-full h-screen bg-gradient-to-tr from-[#4000FE] to-[#B242F8] flex items-center justify-center">
      <Toaster></Toaster>
      <div className="login w-[30%] h-[80%] rounded-2xl p-10 bg-white flex flex-col justify-between">
        <div className="header w-full flex flex-col text-center">
          <h1 className="font-bold text-4xl">Perpustakaan Arcadia</h1>
        </div>

        <div className="desc w-full flex flex-col text-center">
          <h1 className="font-bold text-2xl mb-2">DAFTAR</h1>
          <p className="font-light">
            Daftarkan akun anda terlebih dahulu sebelum masuk!
          </p>
        </div>

        <form className="flex flex-col gap-3" onSubmit={handleSubmit}>
          <div className="flex flex-col gap-2">
            <Label>Nama</Label>
            <Input
              placeholder="Masukkan nama anda"
              className="h-10"
              value={nama}
              onChange={(e) => setNama(e.target.value)}
              required
            />
          </div>

          <div className="flex flex-col gap-2">
            <Label>Username</Label>
            <Input
              placeholder="Masukkan username anda"
              className="h-10"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              required
            />
          </div>

          <div className="flex flex-col gap-2">
            <Label>Foto</Label>
            <Input
              type="file"
              className="h-10 text-center"
              onChange={(e) => setFoto(e.target.files?.[0] || null)}
            />
          </div>

          <div className="flex flex-col gap-2">
            <Label>Password</Label>
            <Input
              placeholder="Masukkan password anda"
              type="password"
              className="h-10"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />
          </div>

          <div className="submit flex flex-col gap-2 text-center">
            <Button
              className="font-semibold h-10 bg-[#7B00FE] hover:bg-[#a047ff]"
              type="submit"
              disabled={loading}
            >
              {loading ? "Memproses..." : "DAFTAR"}
            </Button>

            <Link href="/masuk" className="text-sm font-light">
              Sudah memiliki akun?{" "}
              <span className="font-semibold text-[#7B00FE] hover:text-[#a047ff]">
                Masuk
              </span>
            </Link>
          </div>
        </form>
      </div>
    </div>
  );
}