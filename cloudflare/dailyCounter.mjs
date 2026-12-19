import { DurableObject } from "cloudflare:workers";

// One shared instance counts every check worldwide, so the daily limit is exact. Days change at midnight UTC.
export class DailyCounter extends DurableObject {
  /**
   * Counts one check, unless today's limit is already used up.
   * @param {number} limit
   * @returns {Promise<boolean>} whether the check may go ahead
   */
  async take(limit) {
    const day = new Date().toISOString().slice(0, 10);
    const saved = await this.ctx.storage.get("today");
    const used = saved?.day === day ? saved.used : 0;
    if (used >= limit) return false;
    await this.ctx.storage.put("today", { day, used: used + 1 });
    return true;
  }
}
