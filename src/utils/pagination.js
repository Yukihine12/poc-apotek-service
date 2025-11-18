// Kita buat class agar mudah dipakai ulang
class Pagination {
    constructor(page, limit) {
        // Ambil 'page' dari query, ubah jadi angka. 
        // Jika tidak ada, pakai default halaman 1
        this.page = Math.max(1, parseInt(page) || 1);

        // Ambil 'limit' dari query. 
        // Jika tidak ada, pakai default 10 item per halaman
        this.limit = parseInt(limit) || 10;
    }

    /**
     * Menghitung offset (data yang harus dilewati)
     * Rumus: (halaman - 1) * batas data
     * Contoh (page=2, limit=10): (2-1) * 10 = 10 (lewati 10 data pertama)
     */
    getOffset() {
        return (this.page - 1) * this.limit;
    }
}

// Ekspor class ini agar bisa di-import
export default Pagination;