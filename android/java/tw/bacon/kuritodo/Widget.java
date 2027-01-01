package tw.bacon.kuritodo;

import android.app.PendingIntent;
import android.appwidget.AppWidgetManager;
import android.appwidget.AppWidgetProvider;
import android.content.ComponentName;
import android.content.Context;
import android.os.Build;
import android.os.Bundle;
import android.util.SizeF;
import android.view.View;
import android.widget.RemoteViews;
import java.time.ZoneId;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import org.json.JSONObject;

/** 主畫面小工具。三種起始大小，拉大拉小時會自己換成合適的版面。這一個是 4×2 清單。 */
public class Widget extends AppWidgetProvider {
    @Override public void onUpdate(Context c, AppWidgetManager m, int[] ids) { Events.refresh(c); }
    @Override public void onAppWidgetOptionsChanged(Context c, AppWidgetManager m, int id, Bundle o) { m.updateAppWidget(id, view(c, m, id)); }

    private static final Class<?>[] KINDS = Skin.KINDS;
    private static int[] ids(Context c, Class<?> k) { return AppWidgetManager.getInstance(c).getAppWidgetIds(new ComponentName(c, k)); }
    static boolean any(Context c) { for (Class<?> k : KINDS) if (ids(c, k).length > 0) return true; return false; }
    static void all(Context c) { AppWidgetManager m = AppWidgetManager.getInstance(c); for (Class<?> k : KINDS) for (int id : ids(c, k)) m.updateAppWidget(id, view(c, m, id)); }

    private static final int[] ROW = {R.id.r1, R.id.r2, R.id.r3, R.id.r4, R.id.r5}, BOX = {R.id.b1, R.id.b2, R.id.b3, R.id.b4, R.id.b5}, TXT = {R.id.t1, R.id.t2, R.id.t3, R.id.t4, R.id.t5}, WHEN = {R.id.w1, R.id.w2, R.id.w3, R.id.w4, R.id.w5};

    private static RemoteViews view(Context c, AppWidgetManager m, int id) {
        JSONObject s = Store.read(c);
        RemoteViews own = Skin.view(c, s, m, id);
        if (own != null) return own;
        if (Build.VERSION.SDK_INT >= 31) {
            Map<SizeF, RemoteViews> v = new LinkedHashMap<>();
            v.put(new SizeF(100, 40), fill(c, s, R.layout.w_mini, 0));
            v.put(new SizeF(230, 40), fill(c, s, R.layout.w_line, 0));
            v.put(new SizeF(100, 104), fill(c, s, R.layout.w_low, 0));
            v.put(new SizeF(100, 150), fill(c, s, R.layout.w_small, 0));
            for (int n = 2; n < 7; n++) v.put(new SizeF(230, 22 + n * 40), fill(c, s, R.layout.w_wide, n));
            return new RemoteViews(v);
        }
        Bundle o = m.getAppWidgetOptions(id);
        int w = o.getInt(AppWidgetManager.OPTION_APPWIDGET_MIN_WIDTH, 250), h = o.getInt(AppWidgetManager.OPTION_APPWIDGET_MAX_HEIGHT, 110);
        if (w < 230) return fill(c, s, h >= 150 ? R.layout.w_small : h >= 104 ? R.layout.w_low : R.layout.w_mini, 0);
        return h < 102 ? fill(c, s, R.layout.w_line, 0) : fill(c, s, R.layout.w_wide, Math.min(6, (h - 22) / 40));
    }

    /** lines：清單放得下幾行。三行以上時，最後一行是「新增一件」。 */
    private static RemoteViews fill(Context c, JSONObject s, int layout, int lines) {
        long now = System.currentTimeMillis();
        ZoneId z = ZoneId.systemDefault();
        boolean night = Logic.night(s, now, z), clear = Logic.clear(s);
        int ink = night ? 0xFFFBEBD2 : 0xFF432A12, soft = night ? 0xFFD3C3A8 : 0xFF765330, main = night ? 0xFFE9A25C : 0xFFA85B24, late = night ? 0xFFFFAA9C : 0xFFA8322A;
        int card = night ? R.drawable.card_night : R.drawable.card_day;
        List<JSONObject> l = Logic.open(s);
        int today = Logic.today(s, now, z), n = today > 0 ? today : l.size();
        PendingIntent add = Events.open(c, "new");
        RemoteViews v = new RemoteViews(c.getPackageName(), layout);
        // 每次都把顏色寫滿：桌面會重複使用同一塊畫面，換樣式時舊顏色才不會留下來
        v.setInt(R.id.root, "setBackgroundResource", clear ? R.drawable.none : night ? R.drawable.wood_night : R.drawable.wood_day);
        v.setOnClickPendingIntent(R.id.root, Events.open(c, ""));

        if (layout == R.layout.w_wide) {
            head(v, today, n, ink, soft, main); face(v, s, now, z, n);
            v.setInt(R.id.plate, "setBackgroundResource", clear ? card : R.drawable.none);
            v.setInt(R.id.list, "setBackgroundResource", card);
            boolean room = lines >= 3;
            v.setViewVisibility(R.id.label, room || n == 0 ? View.VISIBLE : View.GONE);
            int max = room ? lines - 1 : lines;
            for (int i = 0; i < ROW.length; i++) {
                boolean has = i < max && i < l.size(), hint = i == 0 && l.isEmpty();
                v.setViewVisibility(ROW[i], has || hint ? View.VISIBLE : View.GONE);
                v.setViewVisibility(BOX[i], hint ? View.GONE : View.VISIBLE);
                v.setTextColor(TXT[i], hint ? soft : ink);
                if (hint) { v.setTextViewText(TXT[i], "　有事就交給栗子"); v.setTextViewText(WHEN[i], ""); v.setOnClickPendingIntent(ROW[i], add); }
                if (!has) continue;
                JSONObject q = l.get(i);
                String when = Logic.brief(q, now, z);
                v.setTextViewText(TXT[i], q.optString("t"));
                v.setTextViewText(WHEN[i], when);
                v.setTextColor(WHEN[i], "已過".equals(when) ? late : q.optBoolean("w") ? main : soft);
                v.setImageViewResource(BOX[i], night ? R.drawable.box_night : R.drawable.box_day);
                v.setContentDescription(BOX[i], "完成：" + q.optString("t"));
                v.setOnClickPendingIntent(BOX[i], Events.broadcast(c, Events.of(Events.DONE, q.optString("id")), 21));
                v.setOnClickPendingIntent(ROW[i], Events.open(c, ""));
            }
            v.setViewVisibility(R.id.add, room ? View.VISIBLE : View.GONE);
            v.setTextColor(R.id.add, main);
            v.setOnClickPendingIntent(R.id.add, add);
            return v;
        }

        v.setOnClickPendingIntent(R.id.add, add);
        v.setInt(R.id.add, "setBackgroundResource", night ? R.drawable.dot_night : R.drawable.dot_day);
        v.setImageViewResource(R.id.add, night ? R.drawable.plus_night : R.drawable.plus_day);
        if (layout == R.layout.w_line) {
            JSONObject q = l.isEmpty() ? null : l.get(0);
            boolean past = q != null && Logic.past(q, now, z);
            v.setInt(R.id.plate, "setBackgroundResource", clear ? card : R.drawable.none);
            v.setTextViewText(R.id.label, q == null ? "桌上沒有待辦" : q.optLong("at") == 0 ? "有空再做" : past ? "時間過了" : Logic.when(q, now, z));
            v.setTextColor(R.id.label, past ? late : soft);
            v.setTextViewText(R.id.title, q == null ? "有事就交給我" : q.optString("t"));
            v.setTextColor(R.id.title, ink);
            v.setInt(R.id.mic, "setBackgroundResource", card);
            v.setImageViewResource(R.id.mic, night ? R.drawable.mic_night : R.drawable.mic_day);
            v.setOnClickPendingIntent(R.id.mic, Events.open(c, "voice"));
        } else {
            head(v, today, n, ink, soft, main);
            v.setInt(R.id.plate, "setBackgroundResource", clear ? card : R.drawable.none);
            if (layout != R.layout.w_mini) face(v, s, now, z, n);
        }
        return v;
    }

    private static void head(RemoteViews v, int today, int n, int ink, int soft, int main) {
        v.setTextViewText(R.id.label, today > 0 ? "今天還有" : n > 0 ? "待辦還有" : "都做完了");
        v.setTextColor(R.id.label, n > 0 ? soft : ink);
        v.setViewVisibility(R.id.count, n > 0 ? View.VISIBLE : View.GONE);
        v.setTextViewText(R.id.count, n + " 件");
        v.setTextColor(R.id.count, main);
    }

    private static boolean fresh(JSONObject s, long now) { long t = now - Logic.lastDone(s); return t >= 0 && t < 60000; }
    private static void face(RemoteViews v, JSONObject s, long now, ZoneId z, int n) { v.setImageViewResource(R.id.kuri, fresh(s, now) ? R.drawable.k_happy : Logic.asleep(now, z) ? R.drawable.k_nap : n == 0 ? R.drawable.k_wave : R.drawable.k_sit); }
}
