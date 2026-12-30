package tw.bacon.kuritodo;
import java.time.*;
import org.json.*;
public class LogicTest {
    static int n, bad; static final ZoneId Z = ZoneId.of("Asia/Taipei");
    static long T(String t) { return LocalDateTime.parse(t).atZone(Z).toInstant().toEpochMilli(); }
    static void eq(Object a, Object b, String m) { n++; if (!String.valueOf(a).equals(String.valueOf(b))) { bad++; System.out.println("✗ " + m + "｜得到 " + a + "｜應該 " + b); } }
    static JSONObject it(String id, String at, boolean w) throws JSONException { long t = at == null ? 0 : T(at); return new JSONObject().put("id", id).put("t", "事" + id).put("c", 1).put("at", t).put("next", t).put("w", w).put("done", 0); }
    public static void main(String[] x) throws Exception {
        long now = T("2026-12-30T10:00");
        JSONObject s = new JSONObject().put("items", new JSONArray().put(it("free", null, false)).put(it("b", "2026-12-30T15:00", true)).put(it("a", "2026-12-30T11:00", false)).put(it("m", "2026-12-31T08:00", false)));
        eq(Logic.open(s).get(0).optString("id"), "a", "照時間排"); eq(Logic.open(s).get(3).optString("id"), "free", "沒時間的在後"); eq(Logic.next(s), T("2026-12-30T11:00"), "下一次");
        eq(Logic.due(s, now, Z).size(), 0, "還沒到"); eq(Logic.due(s, T("2026-12-30T11:00"), Z).size(), 1, "到了"); eq(Logic.next(s), T("2026-12-30T15:00"), "叫過換下一件"); eq(Logic.due(s, T("2026-12-30T11:01"), Z).size(), 0, "只叫一次");
        Logic.due(s, T("2026-12-30T15:00"), Z); eq(Logic.next(s), T("2026-12-30T15:30"), "盯著我"); eq(Logic.follow(s, T("2026-12-30T21:45"), Z), T("2026-12-31T07:00"), "晚上不吵"); eq(Logic.follow(s, T("2026-12-31T02:00"), Z), T("2026-12-31T07:00"), "半夜不吵");
        eq(Logic.snooze(s, "b", T("2026-12-30T16:10")), true, "晚點"); eq(Logic.next(s), T("2026-12-30T16:10"), "晚點的時間"); eq(Logic.finish(s, "b", now), true, "完成"); eq(Logic.finish(s, "b", now), false, "不重複"); eq(Logic.total(s), 1, "一顆"); eq(Logic.snooze(s, "b", 5), false, "做完不能再叫");
        eq(Logic.restore(s, "b", now, Z), true, "放回"); eq(Logic.item(s, "b").optLong("next"), T("2026-12-30T15:00"), "放回再提醒"); eq(Logic.today(s, now, Z), 2, "今天幾件");
        eq(Logic.clock(T("2026-12-30T15:05"), Z), "下午 3:05", "時間"); eq(Logic.label(T("2026-12-31T00:00"), now, Z), "明天 凌晨 12:00", "午夜"); eq(Logic.brief(Logic.item(s, "a"), T("2026-12-30T12:00"), Z), "已過", "已過"); eq(Logic.brief(Logic.item(s, "m"), now, Z), "明天", "明天");
        eq(Logic.night(s, T("2026-12-30T18:30"), Z), true, "夜燈"); eq(Logic.night(s, now, Z), false, "白天"); eq(Logic.nextLook(new JSONObject(), now, Z), T("2026-12-30T18:30"), "換光線"); eq(Logic.next(new JSONObject()), 0, "空的");
        System.out.println((n - bad) + "/" + n + " 手機端規則通過"); if (bad > 0) System.exit(1);
    }
}
