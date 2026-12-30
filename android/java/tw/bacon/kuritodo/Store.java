package tw.bacon.kuritodo;

import android.content.Context;
import android.util.AtomicFile;
import android.util.Log;
import java.io.File;
import java.io.FileOutputStream;
import java.io.IOException;
import java.nio.charset.StandardCharsets;
import org.json.JSONException;
import org.json.JSONObject;

/** 唯一的存檔。App、通知、小工具都讀寫同一份；寫到一半斷電也不會壞。 */
final class Store {
    private static final Object LOCK = new Object();
    private Store() {}

    private static AtomicFile file(Context c) { return new AtomicFile(new File(c.getFilesDir(), "state.json")); }

    static String text(Context c) {
        synchronized (LOCK) {
            AtomicFile f = file(c);
            if (!f.getBaseFile().exists()) return null;
            try { return new String(f.readFully(), StandardCharsets.UTF_8); } catch (IOException e) { Log.e("Kuri", "read", e); return null; }
        }
    }

    static boolean save(Context c, String t) {
        synchronized (LOCK) {
            AtomicFile f = file(c);
            FileOutputStream o = null;
            try { o = f.startWrite(); o.write(t.getBytes(StandardCharsets.UTF_8)); f.finishWrite(o); return true; }
            catch (IOException e) { Log.e("Kuri", "write", e); if (o != null) f.failWrite(o); return false; }
        }
    }

    static JSONObject read(Context c) { String t = text(c); try { return t == null ? new JSONObject() : new JSONObject(t); } catch (JSONException e) { return new JSONObject(); } }

    interface Change { boolean on(JSONObject s); }

    /** 讀、改、存一次做完，中間不會被別人插進來。沒改就不寫。 */
    static JSONObject edit(Context c, Change f) {
        synchronized (LOCK) { JSONObject s = read(c); return f.on(s) && save(c, s.toString()) ? s : null; }
    }
}
