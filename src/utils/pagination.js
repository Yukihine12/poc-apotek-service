class Pagination {
  /**
   * 1. Ambil parameter halaman & limit, lalu hitung skip (offset)
   * Dipakai di Controller: const { page, limit, skip } = Pagination.getParams(req.query);
   */
  static getParams(query = {}) {
    // Pastikan page minimal 1
    const page = Math.max(1, parseInt(query.page) || 1);
    // Default limit 10 jika tidak ada
    const limit = parseInt(query.limit) || 10;
    // Hitung berapa data yang harus dilewati
    const skip = (page - 1) * limit;

    return { page, limit, skip };
  }

  /**
   * 2. Ambil parameter sorting (urutan)
   * Dipakai di Controller: orderBy: Pagination.getSortParams(filters)
   */
  static getSortParams(query = {}, defaultSort = { createdAt: 'desc' }) {
    if (query.sortBy) {
      // Cek apakah order 'asc' atau 'desc' (default desc)
      const order = query.order === 'asc' ? 'asc' : 'desc';
      // Return object format Prisma: { namaKolom: 'asc' }
      return { [query.sortBy]: order };
    }
    return defaultSort;
  }

  /**
   * 3. Generate metadata pagination untuk response JSON
   * Dipakai di Controller: const pagination = Pagination.getMetadata(total, page, limit);
   */
  static getMetadata(total, page, limit) {
    const totalPages = Math.ceil(total / limit);
    return {
      total,          // Total semua data
      page,           // Halaman saat ini
      limit,          // Batas per halaman
      totalPages,     // Total halaman
      hasNextPage: page < totalPages, // Apakah ada halaman selanjutnya?
      hasPrevPage: page > 1,          // Apakah ada halaman sebelumnya?
    };
  }
}

export default Pagination;