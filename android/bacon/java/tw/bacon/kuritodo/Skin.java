package tw.bacon.kuritodo;

import android.appwidget.AppWidgetManager;
import android.appwidget.AppWidgetProviderInfo;
import android.content.Context;
import android.content.SharedPreferences;
import android.os.Build;
import android.os.Bundle;
import android.util.SizeF;
import android.view.View;
import android.widget.RemoteViews;
import java.time.LocalDate;
import java.time.ZoneId;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import org.json.JSONArray;
import org.json.JSONObject;

/** Bacon 版的小工具：都以一週為主。拉大拉小時換成放得下的版面。 */
final class Skin {
    static final Class<?>[] KINDS = {Widget.class, WidgetSmall.class, WidgetLine.class, WidgetBig.class, WidgetBook.class};
    private static final int[] DAY = {R.id.d1, R.id.d2, R.id.d3, R.id.d4, R.id.d5, R.id.d6, R.id.d7}, WD = {R.id.n1, R.id.n2, R.id.n3, R.id.n4, R.id.n5, R.id.n6, R.id.n7}, NUM = {R.id.m1, R.id.m2, R.id.m3, R.id.m4, R.id.m5, R.id.m6, R.id.m7}, DOT = {R.id.o1, R.id.o2, R.id.o3, R.id.o4, R.id.o5, R.id.o6, R.id.o7};
    private static final int[] CELL = {R.id.c1, R.id.c2, R.id.c3, R.id.c4, R.id.c5, R.id.c6, R.id.c7}, CT = {R.id.ct1, R.id.ct2, R.id.ct3, R.id.ct4, R.id.ct5, R.id.ct6, R.id.ct7}, CB = {R.id.cb1, R.id.cb2, R.id.cb3, R.id.cb4, R.id.cb5, R.id.cb6, R.id.cb7};
    private static final String W = "一二三四五六日";
    private Skin() {}

    static Class<?> kind(String k) { return "small".equals(k) ? WidgetSmall.class : "line".equals(k) ? WidgetLine.class : "big".equals(k) ? WidgetBig.class : "book".equals(k) ? WidgetBook.class : Widget.class; }

    // ---- 每個小工具各自記得看哪一天；過了午夜就回到今天 ----
    private static SharedPreferences box(Context c) { return c.getSharedPreferences("widget", Context.MODE_PRIVATE); }
    private static LocalDate picked(Context c, int id, LocalDate today) { String[] q = box(c).getString("" + id, "").split("_"); try { return q.length == 2 && q[0].equals(today.toString()) ? LocalDate.parse(q[1]) : today; } catch (RuntimeException e) { return today; } }
    /** id 是「小工具編號_日期」。 */
    static void pick(Context c, String id) { int k = id.indexOf('_'); if (k > 0) box(c).edit().putString(id.substring(0, k), LocalDate.now() + "_" + id.substring(k + 1)).commit(); }

    static RemoteViews view(Context c, JSONObject s, AppWidgetManager m, int id) {
        AppWidgetProviderInfo p = m.getAppWidgetInfo(id);
        String cls = p == null ? "" : p.provider.getClassName();
        boolean big = cls.endsWith("WidgetBig"), book = cls.endsWith("WidgetBook");
        One o = new One(c, s, id);
        if (Build.VERSION.SDK_INT >= 31) {
            Map<SizeF, RemoteViews> v = new LinkedHashMap<>();
            for (int[] z : new int[][] {{100, 40}, {100, 104}, {100, 150}, {230, 40}, {230, 58}, {230, 106}, {230, 136}, {230, 166}, {230, 196}}) v.put(new SizeF(z[0], z[1]), o.make(z[0], z[1], false, false));
            for (int h : big || book ? new int[] {300, 340, 380, 420, 470, 530, 600} : new int[] {226, 256, 286}) v.put(new SizeF(230, h), o.make(230, h, big, book));
            return new RemoteViews(v);
        }
        Bundle b = m.getAppWidgetOptions(id);
        return o.make(b.getInt(AppWidgetManager.OPTION_APPWIDGET_MIN_WIDTH, 250), b.getInt(AppWidgetManager.OPTION_APPWIDGET_MAX_HEIGHT, 110), big, book);
    }

    /** 畫一個小工具要用到的東西。 */
    private static final class One {
        final Context c; final JSONObject s; final int id, ink, soft, main, late, on, card, today; final long now = System.currentTimeMillis(); final ZoneId z = ZoneId.systemDefault(); final LocalDate t, d, mon; final boolean night, clear;
        One(Context c, JSONObject s, int id) {
            this.c = c; this.s = s; this.id = id;
            t = Logic.today(now, z); d = picked(c, id, t); mon = Logic.monday(d); today = at(t).size();
            night = Logic.night(s, now, z); clear = Logic.clear(s);
            ink = night ? 0xFFFBEBD2 : 0xFF432A12; soft = night ? 0xFFD3C3A8 : 0xFF765330; main = night ? 0xFFE9A25C : 0xFFA85B24; late = night ? 0xFFFFAA9C : 0xFFA8322A; on = night ? 0xFF38200A : 0xFFFFFFFF;
            card = night ? R.drawable.card_night : R.drawable.card_day;
        }
        List<JSONObject> at(LocalDate q) { return Logic.onDay(s, q, now, z); }
        static String md(LocalDate q) { return q.getMonthValue() + "/" + q.getDayOfMonth(); }
        static String wd(LocalDate q) { return "星期" + W.charAt(q.getDayOfWeek().getValue() - 1); }
        RemoteViews box(int layout) { return new RemoteViews(c.getPackageName(), layout); }
        int plate() { return clear ? card : R.drawable.none; }
        void text(RemoteViews v, int i, String x, int color) { v.setTextViewText(i, x); v.setTextColor(i, color); }

        RemoteViews make(int w, int h, boolean big, boolean book) {
            boolean wide = w >= 230;
            int kind = !wide ? (h >= 150 ? R.layout.b_small : h >= 104 ? R.layout.b_low : R.layout.b_mini) : h < 58 ? R.layout.b_mini : h < 106 ? R.layout.b_line : h < 300 || !big && !book ? R.layout.b_wide : big ? R.layout.b_big : R.layout.b_book;
            RemoteViews v = box(kind);
            v.setInt(R.id.root, "setBackgroundResource", clear ? R.drawable.none : night ? R.drawable.wood_night : R.drawable.wood_day);
            v.setOnClickPendingIntent(R.id.root, Events.open(c, ""));
            v.setInt(R.id.add, "setBackgroundResource", night ? R.drawable.dot_night : R.drawable.dot_day);
            v.setImageViewResource(R.id.add, night ? R.drawable.plus_night : R.drawable.plus_day);
            v.setOnClickPendingIntent(R.id.add, Events.open(c, "new" + (d.isAfter(t) && kind != R.layout.b_line && kind != R.layout.b_mini && wide ? d : "")));
            v.setInt(R.id.plate, "setBackgroundResource", plate());
            if (kind == R.layout.b_line) { strip(v, true); return v; }
            if (kind == R.layout.b_mini) { text(v, R.id.label, today > 0 ? "今天還有" : "今天沒有待辦", soft); count(v, today); return v; }
            face(v);
            if (!wide) {
                text(v, R.id.num, "" + t.getDayOfMonth(), ink); text(v, R.id.week, wd(t), soft);
                text(v, R.id.label, "今天", ink); text(v, R.id.count, today + " 件", main); text(v, R.id.label2, "明天 " + at(t.plusDays(1)).size() + " 件", ink);
                return v;
            }
            List<JSONObject> l = at(d);
            if (kind == R.layout.b_wide) {
                text(v, R.id.label, d.equals(t) ? l.isEmpty() ? "今天" : "今天還有" : md(d) + " " + wd(d).substring(2), soft); count(v, l.size());
                strip(v, false);
                v.setInt(R.id.body, "setBackgroundResource", card);
                v.removeAllViews(R.id.body);
                int n = Math.max(1, (h - 76) / 30);
                if (l.isEmpty()) v.addView(R.id.body, none());
                for (int i = 0; i < Math.min(n, l.size()); i++) v.addView(R.id.body, row(l.get(i), false));
                return v;
            }
            text(v, R.id.label, today > 0 ? "今天還有" : "今天沒有待辦", ink); count(v, today);
            text(v, R.id.range, md(mon) + " – " + md(mon.plusDays(6)) + (mon.equals(Logic.monday(t)) ? "" : mon.equals(Logic.monday(t).plusDays(7)) ? "　下週" : ""), soft);
            int[] a = {R.id.prev, R.id.next};
            for (int i = 0; i < 2; i++) {
                LocalDate q = mon.plusDays(i == 0 ? -7 : 7);
                v.setInt(a[i], "setColorFilter", main);
                v.setOnClickPendingIntent(a[i], go(q.equals(Logic.monday(t)) ? t : q));
            }
            if (kind == R.layout.b_book) { grid(v, h); return v; }
            strip(v, false);
            v.removeAllViews(R.id.body);
            // 先讓每天都有一行，剩下的從選到的那天開始分
            int left = h - 138, days = Math.max(1, Math.min(3, left / 57)), free = Math.max(0, (left - days * 57) / 30);
            for (int i = 0; i < days; i++) {
                LocalDate q = d.plusDays(i);
                List<JSONObject> x = at(q);
                int n = Math.min(Math.max(1, x.size()), 1 + free); free -= n - 1;
                long g = java.time.temporal.ChronoUnit.DAYS.between(t, q);
                RemoteViews head = box(R.layout.b_head), list = box(R.layout.b_card);
                text(head, R.id.label, (g == 0 ? "今天 " : g == 1 ? "明天 " : g == 2 ? "後天 " : "") + md(q) + " " + wd(q) + (x.size() > n ? "　共 " + x.size() + " 件" : ""), soft);
                head.setInt(R.id.label, "setBackgroundResource", plate());
                list.setInt(R.id.list, "setBackgroundResource", card);
                list.removeAllViews(R.id.list);
                if (x.isEmpty()) list.addView(R.id.list, none());
                for (int k = 0; k < Math.min(n, x.size()); k++) list.addView(R.id.list, row(x.get(k), false));
                v.addView(R.id.body, head); v.addView(R.id.body, list);
            }
            return v;
        }

        void count(RemoteViews v, int n) { text(v, R.id.count, n + " 件", main); v.setViewVisibility(R.id.count, n > 0 ? View.VISIBLE : View.GONE); }
        void face(RemoteViews v) { long q = now - Logic.lastDone(s); v.setImageViewResource(R.id.kuri, q >= 0 && q < 60000 ? R.drawable.k_happy : Logic.asleep(now, z) ? R.drawable.k_nap : today == 0 ? R.drawable.k_wave : R.drawable.k_sit); }
        android.app.PendingIntent go(LocalDate q) { return Events.broadcast(c, Events.of(Events.PICK, id + "_" + q), 31); }

        /** 一週七天。app：點了打開 App 到那一天，否則就在小工具裡換。 */
        void strip(RemoteViews v, boolean app) {
            v.setInt(R.id.strip, "setBackgroundResource", plate());
            LocalDate sel = app ? t : d, first = app ? Logic.monday(t) : mon;
            for (int i = 0; i < 7; i++) {
                LocalDate q = first.plusDays(i);
                int n = at(q).size();
                boolean hit = q.equals(sel);
                v.setInt(DAY[i], "setBackgroundResource", hit ? night ? R.drawable.pill_night : R.drawable.pill_day : q.equals(t) ? night ? R.drawable.ring_night : R.drawable.ring_day : R.drawable.none);
                v.setTextColor(WD[i], hit ? on : soft);
                text(v, NUM[i], "" + q.getDayOfMonth(), hit ? on : ink);
                boolean done = n == 0 && Logic.didOn(s, q, z);
                v.setImageViewResource(DOT[i], n >= 3 ? R.drawable.dots3 : n == 2 ? R.drawable.dots2 : n == 1 ? R.drawable.dots1 : done ? R.drawable.seed : R.drawable.none);
                v.setInt(DOT[i], "setColorFilter", n > 0 ? hit ? on : main : done && (hit || night) ? hit ? on : soft : 0);
                v.setContentDescription(DAY[i], md(q) + " " + wd(q) + "，" + (n > 0 ? n + " 件" : done ? "都做完了" : "沒有待辦"));
                v.setOnClickPendingIntent(DAY[i], app ? Events.open(c, "day" + q) : go(q));
            }
        }

        void grid(RemoteViews v, int h) {
            int n = Math.max(1, ((h - 92) / 4 - 27) / 26);
            for (int i = 0; i < 7; i++) {
                LocalDate q = mon.plusDays(i);
                List<JSONObject> x = at(q);
                boolean is = q.equals(t);
                v.setInt(CELL[i], "setBackgroundResource", is ? night ? R.drawable.cell_night : R.drawable.cell_day : card);
                text(v, CT[i], q.getDayOfMonth() + " " + wd(q) + (is ? "・今天" : ""), is ? main : soft);
                v.setOnClickPendingIntent(CELL[i], Events.open(c, "day" + q));
                v.removeAllViews(CB[i]);
                int k = x.size() > n ? Math.max(1, n - 1) : x.size();
                for (int j = 0; j < k; j++) v.addView(CB[i], row(x.get(j), true));
                if (x.size() > k && n > 1) { RemoteViews m = box(R.layout.b_more); text(m, R.id.label, "還有 " + (x.size() - k) + " 件", soft); v.addView(CB[i], m); }
                else if (x.size() > k) v.setTextViewText(CT[i], q.getDayOfMonth() + " " + wd(q) + "・" + x.size() + " 件");
            }
            v.setInt(R.id.c8, "setBackgroundResource", clear ? card : R.drawable.none);
            text(v, R.id.ct8, "有空再做", soft); text(v, R.id.cn8, Logic.free(s) + " 件", ink);
            v.setOnClickPendingIntent(R.id.c8, Events.open(c, "day"));
        }

        RemoteViews none() { RemoteViews r = box(R.layout.b_more); text(r, R.id.label, "沒有待辦", soft); r.setViewPadding(R.id.label, px(11), 0, 0, 0); return r; }
        int px(int dp) { return Math.round(dp * c.getResources().getDisplayMetrics().density); }

        RemoteViews row(JSONObject i, boolean small) {
            RemoteViews r = box(small ? R.layout.b_cellrow : R.layout.b_row);
            String name = i.optString("t"), iid = i.optString("id");
            boolean past = Logic.past(i, now, z);
            text(r, R.id.title, name, small && past ? late : ink);
            r.setImageViewResource(R.id.box, night ? small ? R.drawable.tick_night : R.drawable.box_night : small ? R.drawable.tick_day : R.drawable.box_day);
            r.setContentDescription(R.id.box, "完成：" + name);
            r.setOnClickPendingIntent(R.id.box, Events.broadcast(c, Events.of(Events.DONE, iid), 21));
            if (small) return r;
            // 一行只放得下一個：過期 → 時間 → 清單名稱
            long at = i.optLong("at");
            LocalDate q = Logic.today(at, z);
            boolean timed = at > 0 && !i.optBoolean("day"), tag = !past && !timed && i.optJSONObject("g") != null;
            text(r, R.id.side, past ? "已過 " + (q.isBefore(t) ? md(q) : Logic.clock(at, z).split(" ")[1]) : timed ? Logic.clock(at, z) : tag ? list(i.optJSONObject("g").optString("list")) : "", past ? late : timed && i.optBoolean("w") ? main : soft);
            r.setInt(R.id.side, "setBackgroundResource", tag ? night ? R.drawable.tag_night : R.drawable.tag_day : R.drawable.none);
            return r;
        }
        String list(String k) {
            JSONArray a = s.optJSONArray("gl");
            for (int i = 0; a != null && i < a.length(); i++) { JSONObject o = a.optJSONObject(i); if (o != null && k.equals(o.optString("id"))) { String n = o.optString("name").replaceAll("(?i)\\s*Tasks$", ""); return n.isEmpty() ? "Google" : n; } }
            return "Google";
        }
    }
}
