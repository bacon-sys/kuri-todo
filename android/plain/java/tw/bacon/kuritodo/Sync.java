package tw.bacon.kuritodo;

import android.content.Context;
import java.util.function.Consumer;

/** 分享版不連網路，這裡全是空的。Bacon 版的在 android/bacon。 */
final class Sync {
    static final boolean HAS = false;
    private Sync() {}
    static String status(Context c) { return ""; }
    static void link(Context c, String url, String key, Consumer<String> then) { }
    static void off(Context c, Runnable then) { }
    static void now(Context c, Consumer<String> then) { }
    static void plan(Context c) { }
    static void soon(Context c) { }
    static void changed(Context c) { }
    static void opened(Context c) { }
    static void before(Context c, long ms) { }
}
