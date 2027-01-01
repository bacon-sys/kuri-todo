package tw.bacon.kuritodo;

import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneId;
import java.util.HashMap;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;
import org.json.JSONArray;
import org.json.JSONException;
import org.json.JSONObject;

/** 手機和 Google 的待辦怎麼對在一起。只算資料，不連線。手機上改過而還沒傳的，以手機為準。 */
final class Merge {
    private Merge() {}

    static String due(JSONObject i, ZoneId z) { long t = i.optLong("at"); return t == 0 ? "" : Instant.ofEpochMilli(t).atZone(z).toLocalDate().toString(); }
    private static int done(JSONObject i) { return i.optLong("done") > 0 ? 1 : 0; }

    /** 按了刪除，過這麼久才真的送去刪，留時間給「復原」。 */
    static final long UNDO = 7000;

    /** 和 Google 那邊最後的樣子比，有變才要傳；沒變回 null。 */
    static JSONObject op(JSONObject i, ZoneId z, long now) throws JSONException {
        JSONObject g = i.optJSONObject("g");
        if (g == null) return null;
        if (i.optLong("gone") > 0) {
            if (now - i.optLong("gone") < UNDO) return null;
            JSONObject o = new JSONObject().put("id", i.optString("id")).put("list", g.optString("list")).put("del", 1);
            return g.optString("id").isEmpty() ? o : o.put("g", g.optString("id"));
        }
        String t = i.optString("t"), d = due(i, z), gid = g.optString("id");
        JSONObject o = new JSONObject().put("id", i.optString("id")).put("list", g.optString("list"));
        if (gid.isEmpty()) return o.put("t", t).put("due", d).put("done", done(i));
        boolean any = false;
        if (!t.equals(g.optString("t"))) { o.put("t", t); any = true; }
        if (!d.equals(g.optString("due"))) { o.put("due", d); any = true; }
        if (done(i) != g.optInt("done")) { o.put("done", done(i)); any = true; }
        return any ? o.put("g", gid) : null;
    }

    static boolean pending(JSONObject s, ZoneId z, long now) { try { for (JSONObject i : Logic.items(s)) if (op(i, z, now) != null) return true; } catch (JSONException e) { throw new IllegalStateException(e); } return false; }

    /** 要送出去的：改了什麼、目前認得哪些。 */
    static JSONObject ask(JSONObject s, ZoneId z, long now) throws JSONException {
        JSONArray ops = new JSONArray(), known = new JSONArray();
        for (JSONObject i : Logic.items(s)) {
            JSONObject o = op(i, z, now), g = i.optJSONObject("g");
            if (o != null) ops.put(o);
            if (g != null && !g.optString("id").isEmpty() && done(i) == 0) known.put(new JSONArray().put(g.optString("list")).put(g.optString("id")));
        }
        return new JSONObject().put("ops", ops).put("known", known);
    }

    static void apply(JSONObject s, JSONObject ask, JSONObject r, long now, ZoneId z) throws JSONException {
        boolean had = !Logic.days(s, now, z, false).isEmpty();
        JSONObject did = r.getJSONObject("did"), lost = r.getJSONObject("lost"), gone = r.getJSONObject("gone");
        JSONArray items = r.getJSONArray("items"), ops = ask.getJSONArray("ops");
        Map<String, JSONObject> far = new HashMap<>();
        for (int k = 0; k < items.length(); k++) far.put(items.getJSONObject(k).getString("id"), items.getJSONObject(k));
        // 剛送出去的，記成 Google 現在的樣子；送的途中手機又改了，下次會再比出來
        Set<String> sent = new HashSet<>(), drop = new HashSet<>(), mine = new HashSet<>();
        JSONObject bad = r.optJSONObject("bad");
        for (int k = 0; k < ops.length(); k++) {
            JSONObject o = ops.getJSONObject(k), i = Logic.item(s, o.getString("id")), g = i == null ? null : i.optJSONObject("g");
            if (o.has("del") && o.has("g") && r.optInt("v") >= 2 && (bad == null || !bad.has(o.getString("id")))) mine.add(o.getString("g")); // 清單慢半拍也不會再匯入
            if (g == null) continue;
            if (o.has("del")) {
                // 舊的程式不會刪，或 Google 那邊說不能刪：放回清單
                if (r.optInt("v") < 2 || bad != null && bad.has(o.getString("id"))) i.remove("gone");
                else if (i.optLong("gone") > 0) drop.add(o.getString("id"));
                else g.put("id", ""); // 送出後才按復原：那邊已經刪了，重新存一件
                continue;
            }
            sent.add(o.getString("id"));
            if (lost.has(o.getString("id"))) { if (done(i) == 1) i.remove("g"); else drop.add(o.getString("id")); continue; }
            JSONObject d = did.optJSONObject(o.getString("id"));
            if (d == null) continue;
            g.put("id", d.getString("id")).put("list", d.getString("list"));
            for (String f : new String[] {"t", "due", "done"}) if (o.has(f)) g.put(f, o.get(f));
        }
        for (JSONObject i : Logic.items(s)) {
            JSONObject g = i.optJSONObject("g");
            String id = g == null ? "" : g.optString("id");
            if (id.isEmpty()) continue;
            mine.add(id);
            JSONObject f = far.get(id);
            if (f != null) {
                String t = title(f), d = f.optString("due");
                if (i.optString("t").equals(g.optString("t"))) i.put("t", t);
                g.put("t", t).put("list", f.getString("list"));
                if (due(i, z).equals(g.optString("due")) && !d.equals(g.optString("due"))) day(i, d, z);
                g.put("due", d);
                // 在電腦上把做完的又放回來
                if (done(i) == 1 && g.optInt("done") == 1 && !sent.contains(i.optString("id"))) { i.put("done", 0).put("next", 0); g.put("done", 0); }
            } else if (gone.has(id)) {
                long t = gone.getLong(id);
                if (t > 0) { if (done(i) == 0) i.put("done", t).put("next", 0); g.put("done", 1); }
                else if (done(i) == 1) i.remove("g"); else drop.add(i.optString("id"));
            }
        }
        JSONArray l = new JSONArray();
        for (JSONObject i : Logic.items(s)) if (!drop.contains(i.optString("id"))) l.put(i);
        for (int k = 0; k < items.length(); k++) {
            JSONObject f = items.getJSONObject(k);
            if (mine.contains(f.getString("id"))) continue;
            JSONObject i = new JSONObject().put("id", "g-" + f.getString("id").replaceAll("[^\\w-]", "")).put("t", title(f)).put("c", now + k).put("w", false).put("done", 0);
            day(i, f.optString("due"), z);
            l.put(i.put("g", new JSONObject().put("id", f.getString("id")).put("list", f.getString("list")).put("t", title(f)).put("due", f.optString("due")).put("done", 0)));
        }
        s.put("items", l).put("gl", r.getJSONArray("lists"));
        // 過了早上才第一次出現的，不補叫
        if (!had && Logic.at(now, z).toLocalTime().isAfter(Logic.digestTime(s))) Logic.said(s, now, z);
    }

    private static String title(JSONObject f) { String t = f.optString("t").trim(); return t.isEmpty() ? "（沒有標題）" : t; }
    private static void day(JSONObject i, String d, ZoneId z) throws JSONException {
        i.put("next", 0).put("w", false);
        if (d.isEmpty()) { i.put("at", 0); i.remove("day"); } else i.put("at", LocalDate.parse(d).atStartOfDay(z).toInstant().toEpochMilli()).put("day", true);
    }

    /** 中斷連線：從 Google 來而還沒做的離開手機，其餘留著，不再同步。 */
    static void leave(JSONObject s) throws JSONException {
        JSONArray l = new JSONArray();
        for (JSONObject i : Logic.items(s)) { if (i.optLong("gone") > 0 || i.optString("id").startsWith("g-") && done(i) == 0) continue; i.remove("g"); l.put(i); }
        s.put("items", l).remove("gl"); s.remove("glast"); s.remove("dig");
    }
}
