package tw.bacon.kuritodo;

import java.time.Instant;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.LocalTime;
import java.time.ZoneId;
import java.time.ZonedDateTime;
import java.time.temporal.ChronoUnit;
import java.util.ArrayList;
import java.util.List;
import org.json.JSONArray;
import org.json.JSONException;
import org.json.JSONObject;

/** 和 web/core.js 同一套規則，給通知和小工具用（App 沒開時也要會算）。 */
final class Logic {
    static final int KEEP = 30;
    private Logic() {}

    static ZonedDateTime at(long t, ZoneId z) { return Instant.ofEpochMilli(t).atZone(z); }
    private static JSONObject set(JSONObject s) { JSONObject r = s.optJSONObject("set"); return r == null ? new JSONObject() : r; }
    private static LocalTime time(JSONObject r, String k, String or) { try { return LocalTime.parse(r.optString(k, or)); } catch (RuntimeException e) { return LocalTime.parse(or); } }

    static List<JSONObject> items(JSONObject s) {
        List<JSONObject> l = new ArrayList<>();
        JSONArray a = s.optJSONArray("items");
        if (a != null) for (int i = 0; i < a.length(); i++) { JSONObject o = a.optJSONObject(i); if (o != null && !o.optString("t").isEmpty()) l.add(o); }
        return l;
    }

    static JSONObject item(JSONObject s, String id) { for (JSONObject i : items(s)) if (i.optString("id").equals(id)) return i; return null; }

    /** 還沒做的：有時間的照時間，沒時間的放後面、先記的在前。 */
    static List<JSONObject> open(JSONObject s) {
        List<JSONObject> l = new ArrayList<>();
        for (JSONObject i : items(s)) if (i.optLong("done") == 0 && i.optLong("gone") == 0) l.add(i);
        l.sort((a, b) -> { long x = a.optLong("at"), y = b.optLong("at"); return x == y ? Long.compare(a.optLong("c"), b.optLong("c")) : x == 0 ? 1 : y == 0 ? -1 : Long.compare(x, y); });
        return l;
    }

    static int total(JSONObject s) { int n = s.optInt("old"); for (JSONObject i : items(s)) if (i.optLong("done") > 0) n++; return n; }
    static long lastDone(JSONObject s) { long t = 0; for (JSONObject i : items(s)) t = Math.max(t, i.optLong("done")); return t; }

    static boolean finish(JSONObject s, String id, long now) {
        JSONObject i = item(s, id);
        if (i == null || i.optLong("done") > 0 || i.optLong("gone") > 0) return false;
        put(i, "done", now); put(i, "next", 0);
        return true;
    }

    static boolean restore(JSONObject s, String id, long now, ZoneId z) {
        JSONObject i = item(s, id);
        if (i == null || i.optLong("done") == 0) return false;
        long t = i.optLong("at");
        put(i, "done", 0); put(i, "next", i.optBoolean("day") ? 0 : t > now ? t : t > 0 && i.optBoolean("w") ? follow(s, now, z) : 0);
        return true;
    }

    static boolean snooze(JSONObject s, String id, long t) { JSONObject i = item(s, id); if (i == null || i.optLong("done") > 0 || i.optLong("gone") > 0) return false; put(i, "next", t); return true; }

    private static void put(JSONObject o, String k, long v) { try { o.put(k, v); } catch (JSONException e) { throw new IllegalStateException(e); } }

    /** 盯著我：下一次再叫的時刻，晚上不吵就排到早上。 */
    static long follow(JSONObject s, long now, ZoneId z) {
        JSONObject r = set(s);
        long t = now / 60000 * 60000 + Math.max(15, r.optInt("every", 30)) * 60000L;
        LocalTime a = time(r, "from", "22:00"), b = time(r, "to", "07:00");
        LocalDateTime d = at(t, z).toLocalDateTime();
        LocalTime m = d.toLocalTime();
        boolean quiet = !a.equals(b) && (a.isBefore(b) ? !m.isBefore(a) && m.isBefore(b) : !m.isBefore(a) || m.isBefore(b));
        if (!quiet) return t;
        LocalDateTime e = d.toLocalDate().atTime(b);
        return (e.isAfter(d) ? e : e.plusDays(1)).atZone(z).toInstant().toEpochMilli();
    }

    /** 時間到了的那幾件；叫過就排下一次（或不再叫）。 */
    static List<JSONObject> due(JSONObject s, long now, ZoneId z) {
        List<JSONObject> l = new ArrayList<>();
        for (JSONObject i : open(s)) { long t = i.optLong("next"); if (t > 0 && t <= now) { l.add(i); put(i, "next", i.optBoolean("w") ? follow(s, now, z) : 0); } }
        return l;
    }

    /** 最近一次要叫的時刻，沒有就回 0。 */
    static long next(JSONObject s) { long t = 0; for (JSONObject i : open(s)) { long q = i.optLong("next"); if (q > 0 && (t == 0 || q < t)) t = q; } return t; }
    /** 連同早上的合併提醒一起算。 */
    static long next(JSONObject s, long now, ZoneId z) { long a = next(s), b = digest(s, now, z); return a == 0 ? b : b == 0 ? a : Math.min(a, b); }

    // ---- 只有日期的事（Google Tasks）：早上合併成一則 ----
    static LocalTime digestTime(JSONObject s) { return time(set(s), "dig", "08:00"); }
    /** 下一次合併提醒的時刻；今天該叫而還沒叫，就是現在或稍早。 */
    static long digest(JSONObject s, long now, ZoneId z) {
        LocalDate today = at(now, z).toLocalDate(), d = null;
        boolean said = today.toString().equals(s.optString("dig"));
        for (JSONObject i : open(s)) if (i.optBoolean("day")) { LocalDate q = at(i.optLong("at"), z).toLocalDate(); if (!q.isBefore(today) && !(said && q.equals(today)) && (d == null || q.isBefore(d))) d = q; }
        return d == null ? 0 : d.atTime(digestTime(s)).atZone(z).toInstant().toEpochMilli();
    }
    static List<JSONObject> days(JSONObject s, long now, ZoneId z, boolean late) { List<JSONObject> l = new ArrayList<>(); for (JSONObject i : open(s)) if (i.optBoolean("day")) { long g = gap(i.optLong("at"), now, z); if (late ? g < 0 : g == 0) l.add(i); } return l; }
    static void said(JSONObject s, long now, ZoneId z) { try { s.put("dig", at(now, z).toLocalDate().toString()); } catch (JSONException e) { throw new IllegalStateException(e); } }

    /** 過了沒：只有日期的事，當天都不算過。 */
    static boolean past(JSONObject i, long now, ZoneId z) { long t = i.optLong("at"); return t > 0 && (i.optBoolean("day") ? gap(t, now, z) < 0 : t <= now); }

    // ---- 一週（從星期一開始） ----
    static LocalDate today(long now, ZoneId z) { return at(now, z).toLocalDate(); }
    static LocalDate monday(LocalDate d) { return d.minusDays(d.getDayOfWeek().getValue() - 1); }
    /** 這一天還沒做的。過了日期還沒做的，全部跟著今天走。 */
    static List<JSONObject> onDay(JSONObject s, LocalDate d, long now, ZoneId z) {
        List<JSONObject> l = new ArrayList<>();
        LocalDate t = today(now, z);
        for (JSONObject i : open(s)) if (i.optLong("at") > 0) { LocalDate q = today(i.optLong("at"), z); if ((q.isBefore(t) ? t : q).equals(d)) l.add(i); }
        return l;
    }
    static boolean didOn(JSONObject s, LocalDate d, ZoneId z) { for (JSONObject i : items(s)) if (i.optLong("done") > 0 && today(i.optLong("done"), z).equals(d)) return true; return false; }
    static int free(JSONObject s) { int n = 0; for (JSONObject i : open(s)) if (i.optLong("at") == 0) n++; return n; }

    static boolean night(JSONObject s, long now, ZoneId z) {
        String k = set(s).optString("theme", "auto");
        if (!"auto".equals(k)) return "night".equals(k);
        int m = at(now, z).toLocalTime().toSecondOfDay() / 60;
        return m < 330 || m >= 1110;
    }
    static boolean clear(JSONObject s) { return "clear".equals(set(s).optString("widget")); }
    static boolean asleep(long now, ZoneId z) { LocalTime t = at(now, z).toLocalTime(); return t.getHour() < 6 || !t.isBefore(LocalTime.of(22, 30)); }

    /** 小工具該換樣子的下一刻：有事情過時、換光線、起床、睡覺、午夜。 */
    static long nextLook(JSONObject s, long now, ZoneId z) {
        LocalDate d = at(now, z).toLocalDate();
        long t = d.plusDays(1).atStartOfDay(z).toInstant().toEpochMilli();
        for (LocalTime q : new LocalTime[] {LocalTime.of(5, 30), LocalTime.of(6, 0), LocalTime.of(18, 30), LocalTime.of(22, 30)}) { long m = d.atTime(q).atZone(z).toInstant().toEpochMilli(); if (m > now) t = Math.min(t, m); }
        for (JSONObject i : open(s)) { long m = i.optLong("at"); if (m > now) t = Math.min(t, m); }
        long e = lastDone(s) + 60000;
        return e > now && e <= now + 60000 ? Math.min(t, e) : t;
    }

    static String clock(long t, ZoneId z) {
        LocalTime q = at(t, z).toLocalTime();
        int h = q.getHour(), k = h % 12 == 0 ? 12 : h % 12;
        return (h < 5 ? "凌晨" : h < 11 ? "早上" : h < 13 ? "中午" : h < 17 ? "下午" : h < 19 ? "傍晚" : "晚上") + " " + k + ":" + (q.getMinute() < 10 ? "0" : "") + q.getMinute();
    }

    private static long gap(long t, long now, ZoneId z) { return ChronoUnit.DAYS.between(at(now, z).toLocalDate(), at(t, z).toLocalDate()); }
    private static String day(long t, long now, ZoneId z) { long g = gap(t, now, z); LocalDate d = at(t, z).toLocalDate(); return g == 0 ? "今天" : g == 1 ? "明天" : g == 2 ? "後天" : g == -1 ? "昨天" : d.getMonthValue() + "/" + d.getDayOfMonth(); }
    static String when(JSONObject i, long now, ZoneId z) { long t = i.optLong("at"); return i.optBoolean("day") ? day(t, now, z) : label(t, now, z); }
    static String label(long t, long now, ZoneId z) { return day(t, now, z) + " " + clock(t, z); }

    /** 清單右邊的短時間。 */
    static String brief(JSONObject i, long now, ZoneId z) { long t = i.optLong("at"); return t == 0 ? "" : past(i, now, z) ? "已過" : gap(t, now, z) == 0 && !i.optBoolean("day") ? clock(t, z).replace(" ", "") : day(t, now, z); }

    /** 今天要做的（含已過時的）有幾件。 */
    static int today(JSONObject s, long now, ZoneId z) { int n = 0; for (JSONObject i : open(s)) if (i.optLong("at") > 0 && gap(i.optLong("at"), now, z) <= 0) n++; return n; }
}
