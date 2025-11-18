class DateHelper {
  /**
   * Format date to YYYY-MM-DD
   */
  static formatDate(date) {
    if (!date) return null;
    const d = new Date(date);
    return d.toISOString().split('T')[0];
  }

  /**
   * Format date to DD/MM/YYYY
   */
  static formatDateDMY(date) {
    if (!date) return null;
    const d = new Date(date);
    const day = String(d.getDate()).padStart(2, '0');
    const month = String(d.getMonth() + 1).padStart(2, '0');
    const year = d.getFullYear();
    return `${day}/${month}/${year}`;
  }

  /**
   * Format datetime to YYYY-MM-DD HH:mm:ss
   */
  static formatDateTime(date) {
    if (!date) return null;
    const d = new Date(date);
    return d.toISOString().replace('T', ' ').substring(0, 19);
  }

  /**
   * Get start of day
   */
  static startOfDay(date) {
    const d = new Date(date);
    d.setHours(0, 0, 0, 0);
    return d;
  }

  /**
   * Get end of day
   */
  static endOfDay(date) {
    const d = new Date(date);
    d.setHours(23, 59, 59, 999);
    return d;
  }

  /**
   * Add days to date
   */
  static addDays(date, days) {
    const d = new Date(date);
    d.setDate(d.getDate() + days);
    return d;
  }

  /**
   * Get date range for reports
   */
  static getDateRange(period) {
    const today = new Date();
    let startDate, endDate;

    switch (period) {
      case 'today':
        startDate = this.startOfDay(today);
        endDate = this.endOfDay(today);
        break;

      case 'yesterday':
        const yesterday = this.addDays(today, -1);
        startDate = this.startOfDay(yesterday);
        endDate = this.endOfDay(yesterday);
        break;

      case 'this_week':
        const firstDayOfWeek = today.getDate() - today.getDay();
        startDate = this.startOfDay(new Date(today.setDate(firstDayOfWeek)));
        endDate = this.endOfDay(new Date());
        break;

      case 'this_month':
        startDate = new Date(today.getFullYear(), today.getMonth(), 1);
        endDate = this.endOfDay(today);
        break;

      case 'last_month':
        startDate = new Date(today.getFullYear(), today.getMonth() - 1, 1);
        endDate = new Date(today.getFullYear(), today.getMonth(), 0);
        break;

      case 'this_year':
        startDate = new Date(today.getFullYear(), 0, 1);
        endDate = this.endOfDay(today);
        break;

      default:
        startDate = this.startOfDay(today);
        endDate = this.endOfDay(today);
    }

    return { startDate, endDate };
  }
}

export default DateHelper;