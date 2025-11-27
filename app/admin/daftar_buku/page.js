"use client";

import { createClient } from "@/utils/supabase/client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { toast, Toaster } from "sonner";

const supabase = createClient();

export default function DaftarBuku() {
  const [admin, setAdmin] = useState(null);
  const [books, setBooks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [form, setForm] = useState({
    judul_buku: "",
    tgl_terbit: "",
    nama_pengarang: "",
    nama_penerbit: "",
  });
  const [isEditing, setIsEditing] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [showModal, setShowModal] = useState(false);

  const router = useRouter();

  useEffect(() => {
    checkSession();
    fetchBooks();
  }, []);

  const checkSession = async () => {
    const stored = localStorage.getItem("session_user");
    if (stored) {
      setAdmin(JSON.parse(stored));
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
        .order("id_buku", { ascending: true });

      if (error) throw error;
      setBooks(data || []);
    } catch (error) {
      console.error("Error fetching books:", error);
      toast("Gagal memuat data buku");
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (
      !form.judul_buku ||
      !form.nama_pengarang ||
      !form.nama_penerbit ||
      !form.tgl_terbit
    ) {
      toast("Semua field harus diisi!");
      return;
    }

    try {
      if (isEditing) {
        // Update buku
        const { error } = await supabase
          .from("buku")
          .update(form)
          .eq("id_buku", editingId);

        if (error) throw error;
        toast("Buku berhasil diupdate!");
      } else {
        // Tambah buku baru
        const { error } = await supabase.from("buku").insert([form]);

        if (error) throw error;
        toast("Buku berhasil ditambahkan!");
      }

      // Refresh data dan reset form
      fetchBooks();
      resetForm();
      setShowModal(false);
    } catch (error) {
      console.error("Error saving book:", error);
      toast("Gagal menyimpan buku");
    }
  };

  // function mengatur edit buku
  const handleEdit = (book) => {
    setForm({
      judul_buku: book.judul_buku,
      tgl_terbit: book.tgl_terbit,
      nama_pengarang: book.nama_pengarang,
      nama_penerbit: book.nama_penerbit,
    });
    setEditingId(book.id_buku);
    setIsEditing(true);
    setShowModal(true);
  };
  // function mengatur hapus buku
  const handleDelete = async (id_buku) => {
    if (!confirm("Apakah Anda yakin ingin menghapus buku ini?")) {
      return;
    }

    try {
      const { error } = await supabase
        .from("buku")
        .delete()
        .eq("id_buku", id_buku);

      if (error) throw error;

      toast("Buku berhasil dihapus!");
      fetchBooks();
    } catch (error) {
      console.error("Error deleting book:", error);
      toast("Gagal menghapus buku");
    }
  };

  // function reset form
  const resetForm = () => {
    setForm({
      judul_buku: "",
      tgl_terbit: "",
      nama_pengarang: "",
      nama_penerbit: "",
    });
    setIsEditing(false);
    setEditingId(null);
  };

  // function untuk sign out
  const handleSignOut = () => {
    localStorage.removeItem("session_user");
    localStorage.removeItem("token");
    router.push("/masuk");
  };

  const handleChange = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value });
  };

  const formatDate = (dateString) => {
    return new Date(dateString).toLocaleDateString("id-ID");
  };

  return (
    <div className="w-full min-h-screen flex bg-[#F5F6FF]">
      <Toaster></Toaster>
      <div className="sidebar fixed left-0 top-0 h-screen w-[20%] p-10 bg-gradient-to-tr text-[#F5F6FF] from-[#4000FE] to-[#B242F8] flex flex-col justify-between">
        <div className="top flex flex-col gap-10">
          <h1 className="font-bold text-3xl">Perpustakaan Arcadia</h1>

          <div className="flex flex-col gap-5">
            <Link
              href="/admin/daftar_buku"
              className="w-full h-12 bg-white/30 rounded-lg flex items-center pl-3"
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
              className="w-full h-12 hover:bg-white/30 rounded-lg flex items-center pl-3 transition-colors"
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

      <div className="w-[80%] ml-[20%] p-10">
        <div className="bg-white rounded-lg shadow-lg p-6 mb-6">
          <div className="flex justify-between items-center mb-6">
            <div>
              <h1 className="text-2xl font-bold text-gray-800">Daftar Buku</h1>
              <p className="text-gray-600">Kelola data buku perpustakaan</p>
            </div>

            <button
              onClick={() => {
                resetForm();
                setShowModal(true);
              }}
              className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg font-medium"
            >
              + Tambah Buku
            </button>
          </div>

          {showModal && (
            <div className="fixed inset-0 bg-black/30 flex items-center justify-center z-50">
              <div className="bg-white rounded-lg p-6 w-full max-w-md">
                <h2 className="text-xl font-bold mb-4">
                  {isEditing ? "Edit Buku" : "Tambah Buku"}
                </h2>

                <form onSubmit={handleSubmit} className="space-y-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Judul Buku
                    </label>
                    <input
                      type="text"
                      name="judul_buku"
                      value={form.judul_buku}
                      onChange={handleChange}
                      className="w-full p-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                      required
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Nama Pengarang
                    </label>
                    <input
                      type="text"
                      name="nama_pengarang"
                      value={form.nama_pengarang}
                      onChange={handleChange}
                      className="w-full p-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                      required
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Nama Penerbit
                    </label>
                    <input
                      type="text"
                      name="nama_penerbit"
                      value={form.nama_penerbit}
                      onChange={handleChange}
                      className="w-full p-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                      required
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Tanggal Terbit
                    </label>
                    <input
                      type="date"
                      name="tgl_terbit"
                      value={form.tgl_terbit}
                      onChange={handleChange}
                      className="w-full p-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                      required
                    />
                  </div>

                  <div className="flex gap-3 justify-end pt-4">
                    <button
                      type="button"
                      onClick={() => setShowModal(false)}
                      className="px-4 py-2 text-gray-600 hover:text-gray-800 font-medium"
                    >
                      Batal
                    </button>
                    <button
                      type="submit"
                      className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg font-medium"
                    >
                      {isEditing ? "Update" : "Simpan"}
                    </button>
                  </div>
                </form>
              </div>
            </div>
          )}

          <div className="bg-white rounded-lg border border-gray-200 overflow-hidden">
            <table className="w-full">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    ID
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Judul Buku
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Pengarang
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Penerbit
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Tanggal Terbit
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
                ) : books.length === 0 ? (
                  <tr>
                    <td
                      colSpan="6"
                      className="px-6 py-4 text-center text-gray-500"
                    >
                      Tidak ada data buku
                    </td>
                  </tr>
                ) : (
                  books.map((book) => (
                    <tr key={book.id_buku} className="hover:bg-gray-50">
                      <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                        {book.id_buku}
                      </td>
                      <td className="px-6 py-4 text-sm text-gray-900">
                        {book.judul_buku}
                      </td>
                      <td className="px-6 py-4 text-sm text-gray-900">
                        {book.nama_pengarang}
                      </td>
                      <td className="px-6 py-4 text-sm text-gray-900">
                        {book.nama_penerbit}
                      </td>
                      <td className="px-6 py-4 text-sm text-gray-900">
                        {formatDate(book.tgl_terbit)}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-center">
                        <div className="flex justify-center space-x-2">
                          <button
                            onClick={() => handleEdit(book)}
                            className="text-blue-600 hover:text-blue-900 bg-blue-50 hover:bg-blue-100 px-3 py-1 rounded text-xs font-medium"
                          >
                            Edit
                          </button>
                          <button
                            onClick={() => handleDelete(book.id_buku)}
                            className="text-red-600 hover:text-red-900 bg-red-50 hover:bg-red-100 px-3 py-1 rounded text-xs font-medium"
                          >
                            Hapus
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
    </div>
  );
}
