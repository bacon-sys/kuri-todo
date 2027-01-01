package tw.bacon.kuritodo;

import android.appwidget.AppWidgetManager;
import android.content.Context;
import android.widget.RemoteViews;
import org.json.JSONObject;

/** 分享版用原本的小工具。Bacon 版的一週樣式在 android/bacon。 */
final class Skin {
    static final Class<?>[] KINDS = {Widget.class, WidgetSmall.class, WidgetLine.class};
    private Skin() {}
    static Class<?> kind(String k) { return "small".equals(k) ? WidgetSmall.class : "line".equals(k) ? WidgetLine.class : Widget.class; }
    static RemoteViews view(Context c, JSONObject s, AppWidgetManager m, int id) { return null; }
    static void pick(Context c, String id) { }
}
