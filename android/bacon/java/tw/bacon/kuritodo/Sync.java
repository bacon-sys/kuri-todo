package tw.bacon.kuritodo;

import android.app.job.JobInfo;
import android.app.job.JobScheduler;
import android.content.ComponentName;
import android.content.Context;
import android.content.SharedPreferences;
import android.os.Handler;
import android.os.Looper;
import android.util.Log;
import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.io.OutputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.nio.charset.StandardCharsets;
import java.time.ZoneId;
import java.util.concurrent.CountDownLatch;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.TimeUnit;
import java.util.concurrent.atomic.AtomicBoolean;
import java.util.function.Consumer;
import org.json.JSONException;
import org.json.JSONObject;

/** 和 Google Tasks 的窗口往來。網址和密碼只放在這支手機，不會進備份檔。 */
final class Sync {
    static final boolean HAS = true;
    private static final int HOURLY = 1, SOON = 2;
    private static final ExecutorService LINE = Executors.newSingleThreadExecutor();
    private static final AtomicBoolean WAITING = new AtomicBoolean();
    private Sync() {}

    private static SharedPreferences box(Context c) { return c.getSharedPreferences("google", Context.MODE_PRIVATE); }
    static boolean on(Context c) { return box(c).contains("url"); }
    static String status(Context c) { SharedPreferences b = box(c); try { return new JSONObject().put("on", on(c)).put("last", b.getLong("last", 0)).put("err", b.getString("err", "")).put("v", b.getInt("v", 1)).toString(); } catch (JSONException e) { return ""; } }

    /** 先試連一次，成功才記住。 */
    static void link(Context c, String url, String key, Consumer<String> then) {
        String gate = c.getString(R.string.gate), u = url.trim(), k = key.trim();
        if (!u.startsWith(gate) || !u.matches("https?://[^\\s?#]+/exec")) { then.accept("網址不對，要整段貼上，最後是 /exec"); return; }
        if (k.isEmpty()) { then.accept("還沒填密碼"); return; }
        LINE.execute(() -> {
            box(c).edit().putString("url", u).putString("key", k).commit();
            String e = run(c);
            if (e.isEmpty()) plan(c); else box(c).edit().clear().commit();
            then.accept(e);
        });
    }

    static void off(Context c, Runnable then) {
        LINE.execute(() -> {
            box(c).edit().clear().commit();
            JobScheduler j = c.getSystemService(JobScheduler.class); j.cancel(HOURLY); j.cancel(SOON);
            Store.edit(c, s -> { try { Merge.leave(s); } catch (JSONException e) { throw new IllegalStateException(e); } return true; });
            show(c); then.run();
        });
    }

    /** 每小時一次。系統會挑省電的時候，不一定準點。 */
    static void plan(Context c) {
        JobScheduler j = c.getSystemService(JobScheduler.class);
        if (on(c) && j.getPendingJob(HOURLY) == null) j.schedule(new JobInfo.Builder(HOURLY, new ComponentName(c, SyncJob.class)).setPeriodic(3600000).setRequiredNetworkType(JobInfo.NETWORK_TYPE_ANY).setPersisted(true).build());
    }
    /** App 沒開時的打勾：有網路就送，沒網路等有了再送。 */
    static void soon(Context c) {
        if (!on(c)) return;
        JSONObject s = Store.read(c);
        long now = System.currentTimeMillis();
        ZoneId z = ZoneId.systemDefault();
        // 剛按刪除就離開 App：等過了復原的時間再送
        if (Merge.pending(s, z, now + Merge.UNDO)) c.getSystemService(JobScheduler.class).schedule(new JobInfo.Builder(SOON, new ComponentName(c, SyncJob.class)).setMinimumLatency(Merge.pending(s, z, now) ? 500 : Merge.UNDO + 1000).setRequiredNetworkType(JobInfo.NETWORK_TYPE_ANY).setPersisted(true).build());
    }

    /** App 開著時：存了東西有變就送。 */
    static void changed(Context c) { if (on(c) && Merge.pending(Store.read(c), ZoneId.systemDefault(), System.currentTimeMillis())) now(c, e -> { if (!e.isEmpty()) soon(c); }); }
    /** 打開 App：剛更新過就不用再問。 */
    static void opened(Context c) { plan(c); if (on(c) && Math.abs(System.currentTimeMillis() - box(c).getLong("last", 0)) > 60000) now(c, e -> { }); }

    static void now(Context c, Consumer<String> then) {
        if (!on(c)) { then.accept("off"); return; }
        if (!WAITING.compareAndSet(false, true)) { LINE.execute(() -> then.accept(box(c).getString("err", ""))); return; }
        LINE.execute(() -> { WAITING.set(false); then.accept(run(c)); });
    }
    /** 早上合併提醒前先問一次，昨晚在電腦上做完的就不會再念。等不到就照手機上的。 */
    static void before(Context c, long ms) { if (!on(c)) return; CountDownLatch l = new CountDownLatch(1); now(c, e -> l.countDown()); try { l.await(ms, TimeUnit.MILLISECONDS); } catch (InterruptedException ignored) { } }

    private static final class Shut extends IOException { Shut(String m) { super(m); } }

    /** 回空字串是成功，其他是要給人看的原因。 */
    private static String run(Context c) {
        String url = box(c).getString("url", null), key = box(c).getString("key", ""), err = "";
        if (url == null) return "";
        ZoneId z = ZoneId.systemDefault();
        try {
            JSONObject ask = Merge.ask(Store.read(c), z, System.currentTimeMillis());
            JSONObject r = new JSONObject(post(c, url, ask.put("k", key).toString()));
            if (!r.optBoolean("ok")) err = "key".equals(r.optString("error")) ? "密碼不對，請再核對一次" : "Google 說：" + r.optString("error");
            else {
                JSONObject done = Store.edit(c, s -> { if (!url.equals(box(c).getString("url", null))) return false; try { Merge.apply(s, ask, r, System.currentTimeMillis(), z); } catch (JSONException e) { throw new IllegalStateException(e); } return true; });
                if (done == null) return "沒有存成功，這支手機可能沒有空間了";
                box(c).edit().putInt("v", r.optInt("v", 1)).commit();
                JSONObject bad = r.optJSONObject("bad");
                if (bad != null && bad.length() > 0) err = "有 " + bad.length() + " 件沒有傳成功：" + bad.optString(bad.keys().next());
            }
        } catch (Shut e) { err = e.getMessage(); }
        catch (IOException e) { err = "現在連不上網路，等一下會再試"; }
        catch (JSONException | IllegalStateException | java.time.DateTimeException e) { Log.w("KuriSync", e); err = "Google 回的內容看不懂，請確認貼的是最新的程式"; }
        if (!url.equals(box(c).getString("url", null))) return "";
        SharedPreferences.Editor b = box(c).edit().putString("err", err);
        if (err.isEmpty()) b.putLong("last", System.currentTimeMillis());
        b.commit();
        show(c);
        return err;
    }
    private static void show(Context c) { new Handler(Looper.getMainLooper()).post(() -> { Events.refresh(c); MainActivity.changed(); }); }

    private static HttpURLConnection open(Context c, String u) throws IOException {
        URL x = new URL(u);
        boolean ok = u.startsWith(c.getString(R.string.gate)) || "https".equals(x.getProtocol()) && ("script.google.com".equals(x.getHost()) || x.getHost().endsWith(".googleusercontent.com"));
        if (!ok) throw new Shut("Google 要求登入。請確認部署時「誰可以存取」選的是所有人");
        HttpURLConnection h = (HttpURLConnection) x.openConnection();
        h.setInstanceFollowRedirects(false); h.setConnectTimeout(10000); h.setReadTimeout(40000); h.setUseCaches(false);
        return h;
    }
    /** Apps Script 會先收下，再叫我們去另一個網址拿結果。 */
    private static String post(Context c, String url, String body) throws IOException {
        HttpURLConnection h = open(c, url);
        try {
            h.setRequestMethod("POST"); h.setDoOutput(true); h.setRequestProperty("Content-Type", "application/json; charset=utf-8");
            byte[] b = body.getBytes(StandardCharsets.UTF_8); h.setFixedLengthStreamingMode(b.length);
            try (OutputStream o = h.getOutputStream()) { o.write(b); }
            for (int n = 0; n < 6; n++) {
                int code = h.getResponseCode();
                if (code >= 300 && code < 400 && h.getHeaderField("Location") != null) { String to = new URL(h.getURL(), h.getHeaderField("Location")).toString(); h.disconnect(); h = open(c, to); continue; }
                if (code >= 500) throw new Shut("Google 暫時沒有回應，等一下會再試");
                if (code != 200) throw new Shut("找不到 Google 的窗口（" + code + "），請確認網址和「誰可以存取」");
                ByteArrayOutputStream o = new ByteArrayOutputStream(); byte[] buf = new byte[16384];
                try (InputStream in = h.getInputStream()) { for (int k; (k = in.read(buf)) > 0 && o.size() < 8 << 20; ) o.write(buf, 0, k); }
                String t = o.toString("UTF-8");
                if (!t.trim().startsWith("{")) throw new Shut("網址開得到，但不是栗子的窗口。請確認貼的是最新的程式");
                return t;
            }
            throw new Shut("Google 轉來轉去，沒有結果");
        } finally { h.disconnect(); }
    }
}
