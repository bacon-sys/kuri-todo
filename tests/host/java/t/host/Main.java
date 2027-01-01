package t.host;

import android.app.Activity;
import android.appwidget.*;
import android.content.ComponentName;
import android.os.Bundle;
import android.util.SizeF;
import android.view.ViewGroup;
import android.widget.*;
import java.util.*;

public class Main extends Activity {
    private AppWidgetHost host;
    @Override protected void onCreate(Bundle b) {
        super.onCreate(b);
        LinearLayout l = new LinearLayout(this); l.setOrientation(LinearLayout.VERTICAL); l.setBackground(new android.graphics.drawable.GradientDrawable(android.graphics.drawable.GradientDrawable.Orientation.TOP_BOTTOM, new int[] {0xFF8FA3A8, 0xFF71868E, 0xFF4F6A5C})); l.setPadding(30, 30, 30, 30); setContentView(l);
        AppWidgetManager m = AppWidgetManager.getInstance(this); host = new AppWidgetHost(this, 7); host.deleteHost(); host = new AppWidgetHost(this, 7); host.startListening();
        float k = getResources().getDisplayMetrics().density;
        String[] names = {"Widget", "WidgetSmall", "WidgetLine", "WidgetBig", "WidgetBook"}; String set = String.valueOf(getIntent().getStringExtra("set")); LinearLayout line = null;
        for (int[] z : set.equals("big") ? new int[][] {{355, 440, 3}, {355, 70, 2}, {355, 62, 2}} : set.equals("book") ? new int[][] {{355, 440, 4}, {355, 330, 4}} : set.equals("mid") ? new int[][] {{355, 190, 0}, {165, 190, 1}, {165, 110, 1}, {355, 145, 0}, {165, 62, 2}} : new int[][] {{340, 190, 0}, {165, 190, 1}, {165, 120, 1}, {340, 70, 2}, {340, 145, 0}, {340, 108, 0}, {165, 62, 2}}) {
            ComponentName n = new ComponentName("tw.bacon.kuritodo", "tw.bacon.kuritodo." + names[z[2]]); if (z[0] > 200 || line == null || line.getChildCount() == 2) { line = new LinearLayout(this); l.addView(line); }
            int id = host.allocateAppWidgetId(); Bundle o = new Bundle();
            o.putInt(AppWidgetManager.OPTION_APPWIDGET_MIN_WIDTH, z[0]); o.putInt(AppWidgetManager.OPTION_APPWIDGET_MAX_WIDTH, z[0]); o.putInt(AppWidgetManager.OPTION_APPWIDGET_MIN_HEIGHT, z[1]); o.putInt(AppWidgetManager.OPTION_APPWIDGET_MAX_HEIGHT, z[1]);
            o.putParcelableArrayList(AppWidgetManager.OPTION_APPWIDGET_SIZES, new ArrayList<>(List.of(new SizeF(z[0], z[1]))));
            if (!m.bindAppWidgetIdIfAllowed(id, n, o)) { TextView t = new TextView(this); t.setText("bind failed"); l.addView(t); continue; }
            AppWidgetHostView v = host.createView(this, id, m.getAppWidgetInfo(id)); v.setPadding(0, 0, 0, 0);
            LinearLayout.LayoutParams p = new LinearLayout.LayoutParams((int) (z[0] * k), (int) (z[1] * k)); p.bottomMargin = 24; p.rightMargin = 24; line.addView(v, p); if (z[0] > 200) line = null;
        }
    }
}
