"use client";

import { createClient } from "@/utils/supabase/client";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { toast, Toaster } from "sonner";

const supabase = createClient();

export default function HomepagePeminjam() {
  const [peminjam, setPeminjam] = useState(null);
  const [books, setBooks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedBooks, setSelectedBooks] = useState([]);
  const [showPeminjamanModal, setShowPeminjamanModal] = useState(false);
  const [peminjamanForm, setPeminjamanForm] = useState({
    tgl_ambil: "",
    tgl_wajibkembali: "",
  });

  const router = useRouter();

  useEffect(() => {
    checkSession();
    fetchBooks();
  }, []);

  const checkSession = async () => {
    const stored = localStorage.getItem("session_user");
    if (stored) {
      setPeminjam(JSON.parse(stored));
    } else {
      router.push("/masuk");
    }
  };

  const fetchBooks = async () => {
    try {
      setLoading(true);
      const { data, error } = await supabase
        .from("buku")
        .select("*")
        .order("judul_buku", { ascending: true });

      if (error) throw error;
      setBooks(data || []);
    } catch (error) {
      console.error("Error fetching books:", error);
      toast.error("Gagal memuat data buku");
    } finally {
      setLoading(false);
    }
  };

  const handleAddToCart = (book) => {
    if (selectedBooks.find((b) => b.id_buku === book.id_buku)) {
      toast.info("Buku sudah dipilih");
      return;
    }
    setSelectedBooks([...selectedBooks, book]);
    toast.success(`"${book.judul_buku}" ditambahkan ke peminjaman`);
  };

  const handleRemoveFromCart = (id_buku) => {
    setSelectedBooks(selectedBooks.filter((book) => book.id_buku !== id_buku));
  };

  const handlePeminjamanSubmit = async (e) => {
    e.preventDefault();

    if (selectedBooks.length === 0) {
      toast.error("Pilih minimal 1 buku untuk dipinjam");
      return;
    }

    if (!peminjamanForm.tgl_ambil || !peminjamanForm.tgl_wajibkembali) {
      toast.error("Tanggal ambil dan tanggal wajib kembali harus diisi");
      return;
    }

    try {
      // 1. Buat data peminjaman
      const { data: peminjamanData, error: peminjamanError } = await supabase
        .from("peminjaman")
        .insert([
          {
            id_peminjam: peminjam.id_peminjam,
            tgl_pesan: new Date().toISOString().split("T")[0],
            tgl_ambil: peminjamanForm.tgl_ambil,
            tgl_wajibkembali: peminjamanForm.tgl_wajibkembali,
            status_pinjam: "DIPROSES",
          },
        ])
        .select();

      if (peminjamanError) throw peminjamanError;

      const kode_pinjam = peminjamanData[0].kode_pinjam;

      const terpinjamData = selectedBooks.map((book) => ({
        kode_pinjam: kode_pinjam,
        id_buku: book.id_buku,
      }));

      const { error: terpinjamError } = await supabase
        .from("terpinjam")
        .insert(terpinjamData);

      if (terpinjamError) throw terpinjamError;

      toast.success(`Peminjaman berhasil! Kode Pinjam: ${kode_pinjam}`);

      // Reset form dan modal
      setSelectedBooks([]);
      setPeminjamanForm({ tgl_ambil: "", tgl_wajibkembali: "" });
      setShowPeminjamanModal(false);

      // Redirect ke halaman pemesanan peminjam
      router.push("/peminjaman");
    } catch (error) {
      console.error("Error creating peminjaman:", error);
      toast.error("Gagal membuat peminjaman");
    }
  };

  const handleSignOut = () => {
    localStorage.removeItem("session_peminjam");
    localStorage.removeItem("token_peminjam");
    router.push("/masuk");
  };

  const formatDate = (dateString) => {
    return new Date(dateString).toLocaleDateString("id-ID");
  };

  const calculateDaysUntilReturn = (tgl_wajibkembali) => {
    const today = new Date();
    const returnDate = new Date(tgl_wajibkembali);
    const diffTime = returnDate - today;
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    return diffDays;
  };

  return (
    <div className="min-h-screen bg-gradient-to-tr text-[#F5F6FF] from-[#4000FE] to-[#B242F8]">
      <Toaster />

      <header className="bg-[#F5F6FF] fixed w-full h-16 shadow-sm border-b">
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
                  Halo, {peminjam?.nama_peminjam}
                </p>
                {peminjam?.foto_peminjam ? (
                  <Image
                    alt={peminjam?.nama_peminjam}
                    src={peminjam?.foto_peminjam}
                    width={100}
                    height={100}
                    className="aspect-square rounded-full w-10 border-2 border-purple-600"
                  ></Image>
                ) : (
                  <div
                    className="aspect-square rounded-full w-10 border-2 bg-white border-purple-600"
                  ></div>
                )}
              </div>

              <div className="flex items-center space-x-2">
                <Link
                  href="/peminjaman"
                  className="bg-purple-600 hover:bg-purple-700 text-white px-4 py-2 rounded-lg font-medium"
                >
                  Lihat Pemesanan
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
        {/* Cart Summary */}
        <div className="mt-16"></div>
        {selectedBooks.length > 0 && (
          <div className="bg-white rounded-lg shadow-md p-6 mb-6">
            <div className="flex justify-between items-center">
              <div>
                <h2 className="text-lg font-semibold text-gray-900">
                  Buku yang akan dipinjam ({selectedBooks.length})
                </h2>
                <p className="text-sm text-gray-600">
                  {selectedBooks.map((book) => book.judul_buku).join(", ")}
                </p>
              </div>
              <div className="flex space-x-3">
                <button
                  onClick={() => setSelectedBooks([])}
                  className="bg-red-600 hover:bg-red-700 text-white px-4 py-2 rounded-lg font-medium"
                >
                  Kosongkan
                </button>
                <button
                  onClick={() => setShowPeminjamanModal(true)}
                  className="bg-green-600 hover:bg-green-700 text-white px-4 py-2 rounded-lg font-medium"
                >
                  Lanjutkan Peminjaman
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Books Grid */}
        <div className="bg-white rounded-lg shadow-md p-6">
          <div className="flex justify-between items-center mb-6">
            <div>
              <h1 className="text-2xl font-bold text-gray-900">Koleksi Buku</h1>
              <p className="text-gray-600">Pilih buku yang ingin dipinjam</p>
            </div>

            <div className="text-sm text-gray-500">
              {books.length} buku tersedia
            </div>
          </div>

          {loading ? (
            <div className="flex justify-center py-12">
              <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-purple-600"></div>
            </div>
          ) : books.length === 0 ? (
            <div className="text-center py-12">
              <p className="text-gray-500 text-lg">Tidak ada buku tersedia</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
              {books.map((book) => (
                <div
                  key={book.id_buku}
                  className="bg-[#F5F6FF] rounded-lg border border-gray-200 p-4 hover:shadow-md transition-shadow"
                >
                  <h3 className="font-semibold text-gray-900 mb-2 line-clamp-2">
                    {book.judul_buku}
                  </h3>

                  <div className="space-y-1 text-sm text-gray-600 mb-4">
                    <p>
                      <span className="font-medium">Pengarang:</span>{" "}
                      {book.nama_pengarang}
                    </p>
                    <p>
                      <span className="font-medium">Penerbit:</span>{" "}
                      {book.nama_penerbit}
                    </p>
                    <p>
                      <span className="font-medium">Terbit:</span>{" "}
                      {formatDate(book.tgl_terbit)}
                    </p>
                  </div>

                  <button
                    onClick={() => handleAddToCart(book)}
                    disabled={selectedBooks.find(
                      (b) => b.id_buku === book.id_buku
                    )}
                    className={`w-full py-2 px-4 rounded-lg font-medium transition-colors ${
                      selectedBooks.find((b) => b.id_buku === book.id_buku)
                        ? "bg-gray-400 cursor-not-allowed text-white"
                        : "bg-purple-600 hover:bg-purple-700 text-white"
                    }`}
                  >
                    {selectedBooks.find((b) => b.id_buku === book.id_buku)
                      ? "Sudah Dipilih"
                      : "Pilih Buku"}
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      </main>

      {/* Modal Peminjaman */}
      {showPeminjamanModal && (
        <div className="fixed inset-0 bg-black/30 text-black flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-lg p-6 w-full max-w-md">
            <h2 className="text-xl font-bold mb-4">Form Peminjaman Buku</h2>

            <form onSubmit={handlePeminjamanSubmit} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Tanggal Ambil
                </label>
                <input
                  type="date"
                  value={peminjamanForm.tgl_ambil}
                  onChange={(e) =>
                    setPeminjamanForm({
                      ...peminjamanForm,
                      tgl_ambil: e.target.value,
                    })
                  }
                  min={new Date().toISOString().split("T")[0]}
                  className="w-full p-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-purple-500"
                  required
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Tanggal Wajib Kembali
                </label>
                <input
                  type="date"
                  value={peminjamanForm.tgl_wajibkembali}
                  onChange={(e) =>
                    setPeminjamanForm({
                      ...peminjamanForm,
                      tgl_wajibkembali: e.target.value,
                    })
                  }
                  min={
                    peminjamanForm.tgl_ambil ||
                    new Date().toISOString().split("T")[0]
                  }
                  className="w-full p-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-purple-500"
                  required
                />
              </div>

              {peminjamanForm.tgl_wajibkembali && (
                <div className="bg-blue-50 border border-blue-200 rounded-lg p-3">
                  <p className="text-sm text-blue-800">
                    Maksimal peminjaman:{" "}
                    {calculateDaysUntilReturn(peminjamanForm.tgl_wajibkembali)}{" "}
                    hari
                  </p>
                </div>
              )}

              <div className="bg-[#F5F6FF] rounded-lg p-3">
                <h3 className="font-medium text-gray-900 mb-2">
                  Buku yang dipinjam:
                </h3>
                <ul className="space-y-1 max-h-32 overflow-y-auto">
                  {selectedBooks.map((book) => (
                    <li
                      key={book.id_buku}
                      className="flex justify-between items-center text-sm"
                    >
                      <span className="flex-1">{book.judul_buku}</span>
                      <button
                        type="button"
                        onClick={() => handleRemoveFromCart(book.id_buku)}
                        className="bg-red-600 p-3 py-1 rounded-md text-white font-semibold hover:bg-red-700 ml-2"
                      >
                        Hapus
                      </button>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="flex gap-3 justify-end pt-4">
                <button
                  type="button"
                  onClick={() => setShowPeminjamanModal(false)}
                  className="px-4 py-2 text-gray-600 hover:text-gray-800 font-medium"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="bg-purple-600 hover:bg-purple-700 text-white px-4 py-2 rounded-lg font-medium"
                >
                  Ajukan Peminjaman
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
