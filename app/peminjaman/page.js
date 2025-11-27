"use client";

import { createClient } from "@/utils/supabase/client";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { toast, Toaster } from "sonner";

const supabase = createClient();

export default function PeminjamanUser() {
  const [peminjam, setPeminjam] = useState(null);
  const [peminjaman, setPeminjaman] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedPeminjaman, setSelectedPeminjaman] = useState(null);
  const [showDetailModal, setShowDetailModal] = useState(false);
  const [bukuDipinjam, setBukuDipinjam] = useState([]);

  const router = useRouter();

  useEffect(() => {
    checkSession();
  }, []);

  // Panggil fetchPeminjaman setelah peminjam tersedia
  useEffect(() => {
    if (peminjam?.id_peminjam) {
      fetchPeminjaman();
    }
  }, [peminjam]);

  const checkSession = async () => {
    try {
      const stored = localStorage.getItem("session_user");
      if (stored) {
        const userData = JSON.parse(stored);
        setPeminjam(userData);
      } else {
        router.push("/masuk");
      }
    } catch (error) {
      console.error("Error checking session:", error);
      router.push("/masuk");
    }
  };

  const fetchPeminjaman = async () => {
    try {
      setLoading(true);

      if (!peminjam?.id_peminjam) {
        console.log("Peminjam ID belum tersedia");
        return;
      }

      console.log("Fetching peminjaman for user:", peminjam.id_peminjam);

      // Ambil data peminjaman user yang sedang login
      const { data: peminjamanData, error: peminjamanError } = await supabase
        .from("peminjaman")
        .select("*")
        .eq("id_peminjam", peminjam.id_peminjam)
        .order("tgl_pesan", { ascending: false });

      if (peminjamanError) {
        console.error("Supabase error:", peminjamanError);
        throw peminjamanError;
      }

      console.log("Peminjaman data:", peminjamanData);

      // Jika tidak ada data, set array kosong
      if (!peminjamanData || peminjamanData.length === 0) {
        setPeminjaman([]);
        return;
      }

      // Ambil detail buku untuk setiap peminjaman
      const peminjamanWithBooks = await Promise.all(
        peminjamanData.map(async (pinjam) => {
          try {
            const { data: terpinjamData, error: terpinjamError } =
              await supabase
                .from("terpinjam")
                .select("id_buku")
                .eq("kode_pinjam", pinjam.kode_pinjam);

            if (terpinjamError) {
              console.error("Error fetching terpinjam:", terpinjamError);
              return {
                ...pinjam,
                jumlah_buku: 0,
                buku: [],
              };
            }

            const bukuIds = terpinjamData?.map((item) => item.id_buku) || [];

            // Ambil detail buku jika ada
            let bukuDetails = [];
            if (bukuIds.length > 0) {
              const { data: bukuData, error: bukuError } = await supabase
                .from("buku")
                .select("*")
                .in("id_buku", bukuIds);

              if (!bukuError) {
                bukuDetails = bukuData || [];
              }
            }

            return {
              ...pinjam,
              jumlah_buku: terpinjamData?.length || 0,
              buku: bukuDetails,
            };
          } catch (error) {
            console.error("Error processing peminjaman:", error);
            return {
              ...pinjam,
              jumlah_buku: 0,
              buku: [],
            };
          }
        })
      );

      setPeminjaman(peminjamanWithBooks);
    } catch (error) {
      console.error("Error fetching peminjaman:", error);
      toast.error("Gagal memuat data peminjaman");
    } finally {
      setLoading(false);
    }
  };

  const handleShowDetail = async (peminjaman) => {
    setSelectedPeminjaman(peminjaman);

    try {
      // Ambil detail buku yang dipinjam
      const { data: terpinjamData, error } = await supabase
        .from("terpinjam")
        .select(
          `
          id_buku,
          buku (
            id_buku,
            judul_buku,
            nama_pengarang,
            nama_penerbit
          )
        `
        )
        .eq("kode_pinjam", peminjaman.kode_pinjam);

      if (error) {
        console.error("Error fetching buku:", error);
        throw error;
      }

      // Extract buku dari data
      const books =
        terpinjamData
          ?.map((item) => item.buku)
          .filter((book) => book !== null) || [];
      setBukuDipinjam(books);
      setShowDetailModal(true);
    } catch (error) {
      console.error("Error fetching buku dipinjam:", error);
      toast.error("Gagal memuat detail buku");
    }
  };

  const handleSignOut = () => {
    localStorage.removeItem("session_user");
    localStorage.removeItem("token");
    router.push("/masuk");
  };

  const formatDate = (dateString) => {
    if (!dateString) return "-";
    try {
      return new Date(dateString).toLocaleDateString("id-ID");
    } catch (error) {
      return "-";
    }
  };

  const getStatusColor = (status) => {
    switch (status) {
      case "DIPROSES":
        return "bg-yellow-100 text-yellow-800";
      case "DISETUJUI":
        return "bg-green-100 text-green-800";
      case "DITOLAK":
        return "bg-red-100 text-red-800";
      case "SELESAI":
        return "bg-blue-100 text-blue-800";
      default:
        return "bg-gray-100 text-gray-800";
    }
  };

  const getStatusText = (status) => {
    switch (status) {
      case "DIPROSES":
        return "Diproses";
      case "DISETUJUI":
        return "Disetujui";
      case "DITOLAK":
        return "Ditolak";
      case "SELESAI":
        return "Selesai";
      default:
        return status;
    }
  };

  const getStatusInfo = (status) => {
    switch (status) {
      case "DIPROSES":
        return "Peminjaman Anda sedang menunggu persetujuan admin";
      case "DISETUJUI":
        return "Peminjaman telah disetujui. Silakan ambil buku di perpustakaan dengan menunjukkan kode pinjam";
      case "DITOLAK":
        return "Peminjaman Anda ditolak oleh admin. Silakan hubungi perpustakaan untuk informasi lebih lanjut";
      case "SELESAI":
        return "Buku telah dikembalikan dan peminjaman selesai";
      default:
        return "";
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-tr text-black from-[#4000FE] to-[#B242F8]">
      <Toaster />

      {/* Header */}
      <header className="bg-[#F5F6FF] fixed w-full h-16 shadow-sm border-b z-10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            <div className="flex items-center">
              <h1 className="text-2xl font-bold text-purple-600">
                Perpustakaan Arcadia
              </h1>
            </div>

            <div className="flex items-center space-x-4">
              <div className="text-right flex items-center gap-2">
                <p className="font-medium text-gray-900">
                  Halo, {peminjam?.nama_peminjam || "User"}
                </p>
                {peminjam?.foto_peminjam ? (
                  <Image
                    alt={peminjam?.nama_peminjam}
                    src={peminjam?.foto_peminjam}
                    width={100}
                    height={100}
                    className="aspect-square rounded-full w-10 border-2 border-purple-600"
                  />
                ) : (
                  <div className="aspect-square rounded-full w-10 border-2 bg-white border-purple-600" />
                )}
              </div>

              <div className="flex items-center space-x-2">
                <Link
                  href="/homepage"
                  className="bg-purple-600 hover:bg-purple-700 text-white px-4 py-2 rounded-lg font-medium"
                >
                  Pinjam Buku
                </Link>

                <button
                  onClick={handleSignOut}
                  className="bg-red-600 hover:bg-red-700 text-white px-4 py-2 rounded-lg font-medium"
                >
                  Keluar
                </button>
              </div>
            </div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="mt-16"></div>

        <div className="bg-white rounded-lg shadow-md p-6">
          <div className="flex justify-between items-center mb-6">
            <div>
              <h1 className="text-2xl font-bold text-gray-900">
                Riwayat Peminjaman
              </h1>
              <p className="text-gray-600">
                Lihat status dan history peminjaman buku Anda
              </p>
            </div>

            <div className="text-sm text-gray-500">
              {peminjaman.length} total peminjaman
            </div>
          </div>

          {/* Tabel Peminjaman */}
          <div className="bg-white rounded-lg border border-gray-200 overflow-hidden">
            <table className="w-full">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Kode Pinjam
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Tanggal Pesan
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Jumlah Buku
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Status
                  </th>
                  <th className="px-6 py-3 text-center text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Aksi
                  </th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {loading ? (
                  <tr>
                    <td colSpan="5" className="px-6 py-4 text-center">
                      <div className="flex justify-center">
                        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-purple-600"></div>
                      </div>
                    </td>
                  </tr>
                ) : peminjaman.length === 0 ? (
                  <tr>
                    <td
                      colSpan="5"
                      className="px-6 py-8 text-center text-gray-500"
                    >
                      <div className="flex flex-col items-center">
                        <p className="text-lg mb-2">Belum ada peminjaman</p>
                        <Link
                          href="/homepage"
                          className="bg-purple-600 hover:bg-purple-700 text-white px-4 py-2 rounded-lg font-medium"
                        >
                          Pinjam Buku Sekarang
                        </Link>
                      </div>
                    </td>
                  </tr>
                ) : (
                  peminjaman.map((pinjam) => (
                    <tr key={pinjam.kode_pinjam} className="hover:bg-gray-50">
                      <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                        #{pinjam.kode_pinjam}
                      </td>
                      <td className="px-6 py-4 text-sm text-gray-900">
                        {formatDate(pinjam.tgl_pesan)}
                      </td>
                      <td className="px-6 py-4 text-sm text-gray-900">
                        {pinjam.jumlah_buku} buku
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <span
                          className={`inline-flex px-3 py-1 text-xs font-semibold rounded-full ${getStatusColor(
                            pinjam.status_pinjam
                          )}`}
                        >
                          {getStatusText(pinjam.status_pinjam)}
                        </span>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-center">
                        <div className="flex justify-center space-x-2">
                          <button
                            onClick={() => handleShowDetail(pinjam)}
                            className="bg-purple-600 hover:bg-purple-700 text-white px-3 py-1 rounded text-xs font-medium"
                          >
                            Detail
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </main>

      {/* Modal Detail Peminjaman */}
      {showDetailModal && selectedPeminjaman && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-lg p-6 w-full max-w-2xl max-h-[90vh] overflow-y-auto">
            <div className="flex justify-between items-center mb-6">
              <h2 className="text-xl font-bold">Detail Peminjaman</h2>
              <button
                onClick={() => setShowDetailModal(false)}
                className="text-gray-500 hover:text-gray-700 text-2xl"
              >
                ✕
              </button>
            </div>

            {/* Informasi Peminjaman */}
            <div className="grid grid-cols-2 gap-6 mb-6">
              <div className="space-y-3">
                <div>
                  <label className="block text-sm font-medium text-gray-700">
                    Kode Pinjam
                  </label>
                  <p className="text-lg font-semibold text-purple-600">
                    #{selectedPeminjaman.kode_pinjam}
                  </p>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700">
                    Status
                  </label>
                  <span
                    className={`inline-flex px-3 py-1 text-xs font-semibold rounded-full ${getStatusColor(
                      selectedPeminjaman.status_pinjam
                    )}`}
                  >
                    {getStatusText(selectedPeminjaman.status_pinjam)}
                  </span>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700">
                    Tanggal Pesan
                  </label>
                  <p>{formatDate(selectedPeminjaman.tgl_pesan)}</p>
                </div>
              </div>
              <div className="space-y-3">
                <div>
                  <label className="block text-sm font-medium text-gray-700">
                    Tanggal Ambil
                  </label>
                  <p>
                    {selectedPeminjaman.tgl_ambil
                      ? formatDate(selectedPeminjaman.tgl_ambil)
                      : "-"}
                  </p>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700">
                    Tanggal Wajib Kembali
                  </label>
                  <p>
                    {selectedPeminjaman.tgl_wajibkembali
                      ? formatDate(selectedPeminjaman.tgl_wajibkembali)
                      : "-"}
                  </p>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700">
                    Tanggal Kembali
                  </label>
                  <p>
                    {selectedPeminjaman.tgl_kembali
                      ? formatDate(selectedPeminjaman.tgl_kembali)
                      : "-"}
                  </p>
                </div>
              </div>
            </div>

            {/* Informasi Status */}
            <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 mb-6">
              <p className="text-sm text-blue-800 font-medium">
                {getStatusInfo(selectedPeminjaman.status_pinjam)}
              </p>
            </div>

            {/* Daftar Buku yang Dipinjam */}
            <div className="mb-6">
              <h3 className="text-lg font-semibold mb-3">Buku yang Dipinjam</h3>
              <div className="bg-gray-50 rounded-lg p-4">
                {bukuDipinjam.length === 0 ? (
                  <p className="text-gray-500 text-center">Tidak ada buku</p>
                ) : (
                  <div className="space-y-3">
                    {bukuDipinjam.map((book) => (
                      <div
                        key={book.id_buku}
                        className="bg-white p-3 rounded border"
                      >
                        <p className="font-medium text-gray-900">
                          {book.judul_buku}
                        </p>
                        <p className="text-sm text-gray-600">
                          {book.nama_pengarang} - {book.nama_penerbit}
                        </p>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>

            {/* Tombol Tutup */}
            <div className="flex justify-end pt-4 border-t">
              <button
                onClick={() => setShowDetailModal(false)}
                className="bg-purple-600 hover:bg-purple-700 text-white px-4 py-2 rounded-lg font-medium"
              >
                Tutup
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
