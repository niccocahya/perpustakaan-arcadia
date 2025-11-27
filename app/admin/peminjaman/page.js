"use client";

import { createClient } from "@/utils/supabase/client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { toast, Toaster } from "sonner";

const supabase = createClient();

export default function PeminjamanAdmin() {
  const [admin, setAdmin] = useState(null);
  const [peminjaman, setPeminjaman] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedPeminjaman, setSelectedPeminjaman] = useState(null);
  const [showDetailModal, setShowDetailModal] = useState(false);
  const [bukuDipinjam, setBukuDipinjam] = useState([]);

  const router = useRouter();

  useEffect(() => {
    checkSession();
    fetchPeminjaman();
  }, []);

  const checkSession = async () => {
    const stored = localStorage.getItem("session_user");
    if (stored) {
      setAdmin(JSON.parse(stored));
    } else {
      router.push("/masuk");
    }
  };

const fetchPeminjaman = async () => {
  try {
    setLoading(true);

    // Query yang benar sesuai struktur tabel
    const { data, error } = await supabase
      .from("peminjaman")
      .select(
        `
        *,
        peminjam!inner (
          id_peminjam,
          nama_peminjam
        ),
        terpinjam (
          buku (
            id_buku,
            judul_buku,
            nama_pengarang,
            nama_penerbit
          )
        )
      `
      )
      .order("tgl_pesan", { ascending: false });

    if (error) {
      console.error("Supabase Error Details:", error);
      throw error;
    }

    console.log("Fetched peminjaman data:", data); // Debug

    // Format data dengan benar
    const formattedData =
      data?.map((item) => ({
        ...item,
        nama_peminjam: item.peminjam?.nama_peminjam || "Unknown",
        buku:
          item.terpinjam?.map((t) => t.buku).filter((b) => b !== null) || [],
      })) || [];

    setPeminjaman(formattedData);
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
     // Query untuk mengambil buku yang dipinjam
     const { data, error } = await supabase
       .from("terpinjam")
       .select(
         `
        buku (
          id_buku,
          judul_buku,
          nama_pengarang,
          nama_penerbit
        )
      `
       )
       .eq("kode_pinjam", peminjaman.kode_pinjam);

     if (error) throw error;

     // Extract buku dari data
     const books =
       data?.map((item) => item.buku).filter((book) => book !== null) || [];
     setBukuDipinjam(books);
     setShowDetailModal(true);
   } catch (error) {
     console.error("Error fetching buku dipinjam:", error);
     toast.error("Gagal memuat detail buku");
   }
 };

  const handleUpdateStatus = async (kode_pinjam, status) => {
    if (
      !confirm(
        `Apakah Anda yakin ingin ${status.toLowerCase()} peminjaman ini?`
      )
    ) {
      return;
    }

    try {
      const { error } = await supabase
        .from("peminjaman")
        .update({ status_pinjam: status })
        .eq("kode_pinjam", kode_pinjam);

      if (error) throw error;

      toast.success(`Status peminjaman berhasil diubah menjadi ${status}`);
      fetchPeminjaman();
      setShowDetailModal(false);
    } catch (error) {
      console.error("Error updating status:", error);
      toast.error("Gagal mengubah status peminjaman");
    }
  };

  const handleRemoveBook = async (kode_pinjam, id_buku) => {
    if (
      !confirm("Apakah Anda yakin ingin menghapus buku ini dari peminjaman?")
    ) {
      return;
    }

    try {
      const { error } = await supabase
        .from("terpinjam")
        .delete()
        .eq("kode_pinjam", kode_pinjam)
        .eq("id_buku", id_buku);

      if (error) throw error;

      toast.success("Buku berhasil dihapus dari peminjaman");

      // Refresh data
      if (selectedPeminjaman?.kode_pinjam === kode_pinjam) {
        const updatedBuku = bukuDipinjam.filter(
          (book) => book.id_buku !== id_buku
        );
        setBukuDipinjam(updatedBuku);

        // Jika tidak ada buku lagi, update status peminjaman
        if (updatedBuku.length === 0) {
          await supabase
            .from("peminjaman")
            .update({ status_pinjam: "DITOLAK" })
            .eq("kode_pinjam", kode_pinjam);

          fetchPeminjaman();
          setShowDetailModal(false);
        }
      }

      fetchPeminjaman();
    } catch (error) {
      console.error("Error removing book:", error);
      toast.error("Gagal menghapus buku dari peminjaman");
    }
  };

  const handleKonfirmasiPengembalian = async (kode_pinjam) => {
    if (!confirm("Apakah Anda yakin ingin mengkonfirmasi pengembalian buku?")) {
      return;
    }

    try {
      const { error } = await supabase
        .from("peminjaman")
        .update({
          status_pinjam: "SELESAI",
          tgl_kembali: new Date().toISOString().split("T")[0],
        })
        .eq("kode_pinjam", kode_pinjam);

      if (error) throw error;

      toast.success("Pengembalian buku berhasil dikonfirmasi");
      fetchPeminjaman();
      setShowDetailModal(false);
    } catch (error) {
      console.error("Error confirming return:", error);
      toast.error("Gagal mengkonfirmasi pengembalian");
    }
  };

  const handleSignOut = () => {
    localStorage.removeItem("session_user");
    localStorage.removeItem("token");
    router.push("/masuk");
  };

  const formatDate = (dateString) => {
    return new Date(dateString).toLocaleDateString("id-ID");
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

  return (
    <div className="w-full min-h-screen flex bg-[#F5F6FF]">
      <Toaster />

      {/* Sidebar */}
      <div className="sidebar fixed left-0 top-0 h-screen w-[20%] p-10 bg-gradient-to-tr text-[#F5F6FF] from-[#4000FE] to-[#B242F8] flex flex-col justify-between">
        <div className="top flex flex-col gap-10">
          <h1 className="font-bold text-3xl">Perpustakaan Arcadia</h1>

          <div className="flex flex-col gap-5">
            <Link
              href="/admin/daftar_buku"
              className="w-full h-12 hover:bg-white/30 rounded-lg flex items-center pl-3 transition-colors"
            >
              <svg
                xmlns="http://www.w3.org/2000/svg"
                width="32"
                height="32"
                fill="#ffffff"
                viewBox="0 0 256 256"
              >
                <path d="M231.65,194.55,198.46,36.75a16,16,0,0,0-19-12.39L132.65,34.42a16.08,16.08,0,0,0-12.3,19l33.19,157.8A16,16,0,0,0,169.16,224a16.25,16.25,0,0,0,3.38-.36l46.81-10.06A16.09,16.09,0,0,0,231.65,194.55ZM136,50.15c0-.06,0-.09,0-.09l46.8-10,3.33,15.87L139.33,66Zm6.62,31.47,46.82-10.05,3.34,15.9L146,97.53Zm6.64,31.57,46.82-10.06,13.3,63.24-46.82,10.06ZM216,197.94l-46.8,10-3.33-15.87L212.67,182,216,197.85C216,197.91,216,197.94,216,197.94ZM104,32H56A16,16,0,0,0,40,48V208a16,16,0,0,0,16,16h48a16,16,0,0,0,16-16V48A16,16,0,0,0,104,32ZM56,48h48V64H56Zm0,32h48v96H56Zm48,128H56V192h48v16Z"></path>
              </svg>
              <h1 className="ml-3 font-semibold">Daftar Buku</h1>
            </Link>

            <Link
              href="/admin/peminjaman"
              className="w-full h-12 bg-white/30 rounded-lg flex items-center pl-3"
            >
              <svg
                xmlns="http://www.w3.org/2000/svg"
                width="32"
                height="32"
                fill="#ffffff"
                viewBox="0 0 256 256"
              >
                <path d="M152,80a8,8,0,0,1,8-8h88a8,8,0,0,1,0,16H160A8,8,0,0,1,152,80Zm96,40H160a8,8,0,0,0,0,16h88a8,8,0,0,0,0-16Zm0,48H184a8,8,0,0,0,0,16h64a8,8,0,0,0,0-16Zm-96.25,22a8,8,0,0,1-5.76,9.74,7.55,7.55,0,0,1-2,.26,8,8,0,0,1-7.75-6c-6.16-23.94-30.34-42-56.25-42s-50.09,18.05-56.25,42a8,8,0,0,1-15.5-4c5.59-21.71,21.84-39.29,42.46-48a48,48,0,1,1,58.58,0C129.91,150.71,146.16,168.29,151.75,190ZM80,136a32,32,0,1,0-32-32A32,32,0,0,0,80,136Z"></path>
              </svg>
              <h1 className="ml-3 font-semibold">Peminjaman</h1>
            </Link>
          </div>
        </div>

        <div className="bottom">
          <div className="profile w-full h-14 rounded-lg bg-white flex justify-between pl-4 text-black items-center">
            <div className="flex flex-col">
              <h1 className="font-semibold text-md">
                {admin ? admin.nama_admin : "Admin"}
              </h1>
              <p className="text-xs opacity-70">
                @{admin?.user_admin || "user"}
              </p>
            </div>

            <button
              onClick={handleSignOut}
              className="w-20 h-full bg-[#ff4040] hover:bg-[#ff6565] rounded-lg flex flex-col justify-center items-center text-white font-medium transition-all duration-200"
            >
              <h1>Keluar</h1>
              <svg
                xmlns="http://www.w3.org/2000/svg"
                width="16"
                height="16"
                fill="#ffffff"
                viewBox="0 0 256 256"
              >
                <path d="M124,216a12,12,0,0,1-12,12H48a12,12,0,0,1-12-12V40A12,12,0,0,1,48,28h64a12,12,0,0,1,0,24H60V204h52A12,12,0,0,1,124,216Zm108.49-96.49-40-40a12,12,0,0,0-17,17L195,116H112a12,12,0,0,0,0,24h83l-19.52,19.51a12,12,0,0,0,17,17l40-40A12,12,0,0,0,232.49,119.51Z"></path>
              </svg>
            </button>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="w-[80%] ml-[20%] p-10">
        <div className="bg-white rounded-lg shadow-lg p-6 mb-6">
          <div className="flex justify-between items-center mb-6">
            <div>
              <h1 className="text-2xl font-bold text-gray-800">
                Manajemen Peminjaman
              </h1>
              <p className="text-gray-600">
                Kelola semua peminjaman buku dari peminjam
              </p>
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
                    Peminjam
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
                    <td colSpan="6" className="px-6 py-4 text-center">
                      <div className="flex justify-center">
                        <h1 className="text-gray-400">Loading...</h1>
                      </div>
                    </td>
                  </tr>
                ) : peminjaman.length === 0 ? (
                  <tr>
                    <td
                      colSpan="6"
                      className="px-6 py-4 text-center text-gray-500"
                    >
                      Tidak ada data peminjaman
                    </td>
                  </tr>
                ) : (
                  peminjaman.map((pinjam) => (
                    <tr key={pinjam.kode_pinjam} className="hover:bg-gray-50">
                      <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                        #{pinjam.kode_pinjam}
                      </td>
                      <td className="px-6 py-4 text-sm text-gray-900">
                        {pinjam.nama_peminjam} {/* Ini yang diperbaiki */}
                      </td>
                      <td className="px-6 py-4 text-sm text-gray-900">
                        {formatDate(pinjam.tgl_pesan)}
                      </td>
                      <td className="px-6 py-4 text-sm text-gray-900">
                        {pinjam.buku?.length || 0} buku
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <span
                          className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${getStatusColor(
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
                            className="text-blue-600 hover:text-blue-900 bg-blue-50 hover:bg-blue-100 px-3 py-1 rounded text-xs font-medium"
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
      </div>

      {/* Modal Detail Peminjaman */}
      {showDetailModal && selectedPeminjaman && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-lg p-6 w-full max-w-4xl max-h-[90vh] overflow-y-auto">
            <div className="flex justify-between items-center mb-6">
              <h2 className="text-xl font-bold">Detail Peminjaman</h2>
              <button
                onClick={() => setShowDetailModal(false)}
                className="text-gray-500 hover:text-gray-700"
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
                  <p className="text-lg font-semibold">
                    #{selectedPeminjaman.kode_pinjam}
                  </p>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700">
                    Status
                  </label>
                  <span
                    className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${getStatusColor(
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

            {/* Daftar Buku yang Dipinjam */}
            <div className="mb-6">
              <h3 className="text-lg font-semibold mb-3">Buku yang Dipinjam</h3>
              <div className="bg-gray-50 rounded-lg p-4">
                {bukuDipinjam.length === 0 ? (
                  <p className="text-gray-500 text-center">Tidak ada buku</p>
                ) : (
                  <div className="space-y-2">
                    {bukuDipinjam.map((book) => (
                      <div
                        key={book.id_buku}
                        className="flex justify-between items-center bg-white p-3 rounded border"
                      >
                        <div>
                          <p className="font-medium">{book.judul_buku}</p>
                          <p className="text-sm text-gray-600">
                            {book.nama_pengarang} - {book.nama_penerbit}
                          </p>
                        </div>
                        {selectedPeminjaman.status_pinjam === "DIPROSES" && (
                          <button
                            onClick={() =>
                              handleRemoveBook(
                                selectedPeminjaman.kode_pinjam,
                                book.id_buku
                              )
                            }
                            className="text-red-600 hover:text-red-800 text-sm font-medium"
                          >
                            Hapus
                          </button>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>

            {/* Aksi untuk Admin */}
            <div className="flex justify-end space-x-3 pt-4 border-t">
              {selectedPeminjaman.status_pinjam === "DIPROSES" && (
                <>
                  <button
                    onClick={() =>
                      handleUpdateStatus(
                        selectedPeminjaman.kode_pinjam,
                        "DITOLAK"
                      )
                    }
                    className="bg-red-600 hover:bg-red-700 text-white px-4 py-2 rounded-lg font-medium"
                  >
                    Tolak
                  </button>
                  <button
                    onClick={() =>
                      handleUpdateStatus(
                        selectedPeminjaman.kode_pinjam,
                        "DISETUJUI"
                      )
                    }
                    className="bg-green-600 hover:bg-green-700 text-white px-4 py-2 rounded-lg font-medium"
                  >
                    Setujui
                  </button>
                </>
              )}

              {selectedPeminjaman.status_pinjam === "DISETUJUI" && (
                <button
                  onClick={() =>
                    handleKonfirmasiPengembalian(selectedPeminjaman.kode_pinjam)
                  }
                  className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg font-medium"
                >
                  Konfirmasi Pengembalian
                </button>
              )}

              <button
                onClick={() => setShowDetailModal(false)}
                className="bg-gray-600 hover:bg-gray-700 text-white px-4 py-2 rounded-lg font-medium"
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
