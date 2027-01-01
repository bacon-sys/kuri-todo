package tw.bacon.kuritodo;

import android.app.AlarmManager;
import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.graphics.BitmapFactory;
import android.net.Uri;
import android.os.Build;
import android.service.notification.StatusBarNotification;
import android.widget.Toast;
import java.time.ZoneId;
import java.util.ArrayList;
import java.util.List;
import org.json.JSONObject;

/** 鬧鐘、開機、通知按鈕、小工具打勾，全部進到這裡。 */
public class Events extends BroadcastReceiver {
    static final String RING = "tw.bacon.kuritodo.RING", LOOK = "tw.bacon.kuritodo.LOOK", DONE = "tw.bacon.kuritodo.DONE", LATER = "tw.bacon.kuritodo.LATER", UNDO = "tw.bacon.kuritodo.UNDO", PICK = "tw.bacon.kuritodo.PICK";
    private static final int NOTE = 1, DID = 2, DAY = 3;

    @Override public void onReceive(Context c, Intent i) {
        String a = i.getAction() == null ? "" : i.getAction(), id = i.getData() == null ? "" : i.getData().getLastPathSegment();
        long now = System.currentTimeMillis();
        ZoneId z = ZoneId.systemDefault();
        switch (a) {
            case DONE: {
                JSONObject s = Store.edit(c, q -> Logic.finish(q, id, now));
                if (s == null) break;
                if (i.getBooleanExtra("note", false)) did(c, s, id); else Toast.makeText(c, "收好一顆瓜子：" + Logic.item(s, id).optString("t"), Toast.LENGTH_SHORT).show();
                break;
            }
            case UNDO:
                Store.edit(c, q -> Logic.restore(q, id, now, z));
                manager(c).cancel(id, DID);
                break;
            case PICK:
                Skin.pick(c, id);
                refresh(c);
                return;
            case LATER:
                Store.edit(c, q -> Logic.snooze(q, id, now / 60000 * 60000 + 30 * 60000L));
                manager(c).cancel(id, NOTE);
                break;
            default:
                Sync.plan(c);
                if (Sync.HAS && digestDue(Store.read(c), now, z)) {
                    PendingResult p = goAsync();
                    new Thread(() -> {
                        try { Sync.before(c, 8000); ring(c, now, z); MainActivity.changed(); refresh(c); } finally { p.finish(); }
                    }).start();
                    return;
                }
                ring(c, now, z);
        }
        MainActivity.changed();
        refresh(c);
        Sync.soon(c);
    }

    private static boolean digestDue(JSONObject s, long now, ZoneId z) { long t = Logic.digest(s, now, z); return t > 0 && t <= now; }

    /** 到時間的都叫出來。開機後補叫關機時錯過的，也走這裡。 */
    private static void ring(Context c, long now, ZoneId z) {
        List<JSONObject> l = new ArrayList<>();
        Store.edit(c, q -> { l.addAll(Logic.due(q, now, z)); return !l.isEmpty(); });
        for (JSONObject i : l) remind(c, i, now, z);
        List<JSONObject> day = new ArrayList<>(), late = new ArrayList<>();
        Store.edit(c, q -> { if (!digestDue(q, now, z)) return false; day.addAll(Logic.days(q, now, z, false)); late.addAll(Logic.days(q, now, z, true)); Logic.said(q, now, z); return true; });
        if (!day.isEmpty()) digest(c, day, late.size());
    }

    /** 待辦或設定變了：重排下一次提醒，收掉做完的通知，更新小工具。 */
    static void refresh(Context c) {
        long now = System.currentTimeMillis();
        JSONObject s = Store.read(c);
        long t = Logic.next(s, now, ZoneId.systemDefault());
        AlarmManager m = c.getSystemService(AlarmManager.class);
        PendingIntent p = broadcast(c, new Intent(RING), 1);
        if (t == 0) m.cancel(p);
        else if (Build.VERSION.SDK_INT < 31 || m.canScheduleExactAlarms()) m.setExactAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, t, p);
        else m.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, t, p);
        for (StatusBarNotification n : manager(c).getActiveNotifications()) if (n.getId() == NOTE && n.getTag() != null) { JSONObject i = Logic.item(s, n.getTag()); if (i == null || i.optLong("done") > 0 || i.optLong("gone") > 0) manager(c).cancel(n.getTag(), NOTE); }
        if (Logic.days(s, now, ZoneId.systemDefault(), false).isEmpty()) manager(c).cancel("day", DAY);
        if (Widget.any(c)) {
            // 不叫醒手機，但亮著的時候要準時換樣子
            long k = Logic.nextLook(s, now, ZoneId.systemDefault()) + 1000;
            PendingIntent q = broadcast(c, new Intent(LOOK), 2);
            if (Build.VERSION.SDK_INT < 31 || m.canScheduleExactAlarms()) m.setExact(AlarmManager.RTC, k, q); else m.set(AlarmManager.RTC, k, q);
        }
        Widget.all(c);
    }

    static Intent of(String action, String id) { return new Intent(action).setData(new Uri.Builder().scheme("kuri").authority("item").appendPath(id).build()); }
    static PendingIntent broadcast(Context c, Intent i, int code) { return PendingIntent.getBroadcast(c, code, i.setClass(c, Events.class), PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE); }
    /** go：new 直接寫、voice 直接說、空的只打開。 */
    static PendingIntent open(Context c, String go) { return PendingIntent.getActivity(c, go.hashCode(), new Intent(c, MainActivity.class).setAction("tw.bacon.kuritodo.GO." + go).putExtra("go", go).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK), PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE); }
    private static NotificationManager manager(Context c) { return c.getSystemService(NotificationManager.class); }

    private static Notification.Builder note(Context c, String channel, String title, String text) {
        NotificationChannel a = new NotificationChannel("remind", "待辦提醒", NotificationManager.IMPORTANCE_HIGH), b = new NotificationChannel("done", "完成", NotificationManager.IMPORTANCE_LOW);
        a.setDescription("時間到了，栗子叫你");
        a.enableVibration(true);
        manager(c).createNotificationChannel(a);
        manager(c).createNotificationChannel(b);
        return new Notification.Builder(c, channel).setSmallIcon(R.drawable.note).setColor(0xFFA85B24).setContentTitle(title).setContentText(text).setContentIntent(open(c, "")).setCategory(Notification.CATEGORY_REMINDER).setLargeIcon(BitmapFactory.decodeResource(c.getResources(), R.drawable.k_head));
    }
    private static Notification.Action action(String name, PendingIntent p) { return new Notification.Action.Builder(null, name, p).build(); }

    private static void remind(Context c, JSONObject i, long now, ZoneId z) {
        String id = i.optString("id");
        boolean again = now - i.optLong("at") > 5 * 60000L;
        String text = again ? (i.optBoolean("w") ? "還沒做完嗎？我再來叫你一次" : "原本是 " + Logic.label(i.optLong("at"), now, z)) : i.optBoolean("w") ? "時間到了，我會盯到你做完" : "時間到了";
        manager(c).notify(id, NOTE, note(c, "remind", i.optString("t"), text).setStyle(new Notification.BigTextStyle().bigText(text)).setWhen(now).setShowWhen(true)
            .addAction(action("完成", broadcast(c, of(DONE, id).putExtra("note", true), 11))).addAction(action("30 分鐘後", broadcast(c, of(LATER, id), 12))).build());
    }

    /** 早上一則講完今天的 Google Tasks。 */
    private static void digest(Context c, List<JSONObject> day, int late) {
        StringBuilder a = new StringBuilder(), b = new StringBuilder();
        for (JSONObject i : day) { a.append(a.length() > 0 ? "、" : "").append(i.optString("t")); b.append(b.length() > 0 ? "\n" : "").append("・").append(i.optString("t")); }
        if (late > 0) b.append("\n另外有 ").append(late).append(" 件過了日期");
        manager(c).notify("day", DAY, note(c, "remind", "今天有 " + day.size() + " 件 Google Tasks", a.toString()).setStyle(new Notification.BigTextStyle().bigText(b)).setAutoCancel(true).build());
    }

    private static void did(Context c, JSONObject s, String id) {
        manager(c).cancel(id, NOTE);
        manager(c).notify(id, DID, note(c, "done", "收好一顆瓜子", "完成：" + Logic.item(s, id).optString("t") + "，共 " + Logic.total(s) + " 顆").setAutoCancel(true).addAction(action("復原", broadcast(c, of(UNDO, id), 13))).setTimeoutAfter(30000).build());
    }
}
