package tw.bacon.kuritodo;
import java.time.*;
import org.json.*;
/** 手機和 Google 對帳的規則（Bacon 版）。 */
public class MergeTest {
    static int n, bad; static final ZoneId Z = ZoneId.of("Asia/Taipei");
    static long T(String t) { return LocalDateTime.parse(t).atZone(Z).toInstant().toEpochMilli(); }
    static void eq(Object a, Object b, String m) { n++; if (!String.valueOf(a).equals(String.valueOf(b))) { bad++; System.out.println("✗ " + m + "｜得到 " + a + "｜應該 " + b); } }
    static JSONObject far(String id, String t, String due) throws JSONException { return new JSONObject().put("id", id).put("list", "L0").put("t", t).put("due", due); }
    static JSONObject re(JSONObject... f) throws JSONException { JSONArray a = new JSONArray(); for (JSONObject x : f) a.put(x); return new JSONObject().put("items", a).put("lists", new JSONArray().put(new JSONObject().put("id", "L0").put("name", "School Tasks"))).put("did", new JSONObject()).put("lost", new JSONObject()).put("bad", new JSONObject()).put("gone", new JSONObject()); }
    static JSONObject it(JSONObject s, String id) { return Logic.item(s, id); }
    static JSONObject sync(JSONObject s, JSONObject r, long now) throws JSONException { JSONObject a = Merge.ask(s, Z, now); Merge.apply(s, a, r, now, Z); return a; }
    static JSONObject ok(String id, String g) throws JSONException { return new JSONObject().put(id, new JSONObject().put("id", g).put("list", "L0")); }
    public static void main(String[] x) throws Exception {
        long now = T("2027-01-04T07:00");
        JSONObject s = new JSONObject().put("items", new JSONArray().put(new JSONObject().put("id", "k1").put("t", "自己記的").put("c", 1).put("at", T("2027-01-04T15:00")).put("next", T("2027-01-04T15:00"))));
        sync(s, re(far("A", "亮點故事", "2027-01-04"), far("B", "觀課", "2027-01-05"), far("C", "講義", ""), far("D", "舊帳", "2027-01-02"), far("E", " ", "")), now);
        eq(Logic.items(s).size(), 6, "匯入"); eq(it(s, "g-A").optLong("at"), T("2027-01-04T00:00"), "只有日期放零點"); eq(it(s, "g-A").optBoolean("day"), true, "整天"); eq(it(s, "g-C").optLong("at"), 0, "沒日期"); eq(it(s, "g-E").optString("t"), "（沒有標題）", "空標題"); eq(it(s, "k1").has("g"), false, "自己的不動");
        eq(Merge.pending(s, Z, now), false, "剛匯入沒有要傳的"); eq(Logic.past(it(s, "g-A"), T("2027-01-04T23:00"), Z), false, "當天不算過"); eq(Logic.past(it(s, "g-D"), now, Z), true, "隔天算過"); eq(Logic.brief(it(s, "g-A"), now, Z), "今天", "小工具寫今天"); eq(Logic.brief(it(s, "g-D"), now, Z), "已過", "小工具寫已過"); eq(Logic.when(it(s, "g-B"), now, Z), "明天", "一條寫明天");
        // 早上合併
        eq(Logic.digest(s, now, Z), T("2027-01-04T08:00"), "今天八點"); eq(Logic.next(s, now, Z), T("2027-01-04T08:00"), "鬧鐘排八點"); eq(Logic.next(s), T("2027-01-04T15:00"), "單件照舊"); eq(Logic.days(s, now, Z, false).size(), 1, "今天的"); eq(Logic.days(s, now, Z, true).size(), 1, "過期的"); Logic.said(s, now, Z); eq(Logic.digest(s, now, Z), T("2027-01-05T08:00"), "說過就排明天"); eq(Logic.due(s, T("2027-01-04T14:00"), Z).size(), 0, "整天的不單獨叫");
        // 打勾
        Logic.finish(s, "g-A", now); eq(Merge.pending(s, Z, now), true, "打勾要傳"); JSONObject o = Merge.op(it(s, "g-A"), Z, now); eq(o.optString("g") + o.optInt("done") + o.has("t") + o.has("due"), "A1falsefalse", "只送打勾");
        sync(s, re(far("A", "亮點故事", "2027-01-04"), far("B", "觀課", "2027-01-05"), far("C", "講義", ""), far("D", "舊帳", "2027-01-02"), far("E", "", "")), now); eq(it(s, "g-A").optLong("done") > 0, true, "沒送成，勾還在"); eq(Merge.pending(s, Z, now), true, "下次再送");
        sync(s, re(far("A", "亮點故事", "2027-01-04"), far("B", "觀課", "2027-01-05"), far("C", "講義", ""), far("D", "舊帳", "2027-01-02"), far("E", "", "")).put("did", ok("g-A", "A")), now); eq(it(s, "g-A").optLong("done") > 0, true, "送成了，清單慢半拍也不會跳回來"); eq(Merge.pending(s, Z, now), false, "不再送");
        sync(s, re(far("A", "亮點故事", "2027-01-04"), far("B", "觀課", "2027-01-05"), far("C", "講義", ""), far("D", "舊帳", "2027-01-02"), far("E", "", "")), now); eq(it(s, "g-A").optLong("done"), 0, "電腦上放回來，手機也放回來");
        // 電腦上改
        sync(s, re(far("A", "亮點故事檢視", "2027-01-06"), far("B", "觀課", ""), far("C", "講義", "2027-01-08"), far("D", "舊帳", "2027-01-02"), far("E", "", "")), now); eq(it(s, "g-A").optString("t"), "亮點故事檢視", "改名"); eq(it(s, "g-A").optLong("at"), T("2027-01-06T00:00"), "改日期"); eq(it(s, "g-B").optLong("at") + "/" + it(s, "g-B").has("day"), "0/false", "拿掉日期"); eq(it(s, "g-C").optBoolean("day"), true, "加上日期");
        // 手機上訂時間：同一天的幾點只留在手機
        it(s, "g-A").put("at", T("2027-01-06T15:00")).put("next", T("2027-01-06T15:00")).remove("day"); eq(Merge.pending(s, Z, now), false, "只加幾點不用傳");
        sync(s, re(far("A", "亮點故事檢視", "2027-01-06"), far("B", "觀課", ""), far("C", "講義", "2027-01-08"), far("D", "舊帳", "2027-01-02"), far("E", "", "")), now); eq(it(s, "g-A").optLong("next"), T("2027-01-06T15:00"), "幾點還在");
        it(s, "g-A").put("at", T("2027-01-07T15:00")); it(s, "g-A").put("t", "手機改的"); eq(Merge.op(it(s, "g-A"), Z, now).optString("due"), "2027-01-07", "換日子要傳");
        sync(s, re(far("A", "電腦改的", "2027-01-09"), far("B", "觀課", ""), far("C", "講義", "2027-01-08"), far("D", "舊帳", "2027-01-02"), far("E", "", "")), now); eq(it(s, "g-A").optString("t") + Merge.due(it(s, "g-A"), Z), "手機改的2027-01-07", "兩邊都改，以手機為準"); eq(Merge.op(it(s, "g-A"), Z, now).optString("t"), "手機改的", "還會再送");
        // 離開清單
        sync(s, re(far("A", "手機改的", "2027-01-07"), far("C", "講義", "2027-01-08")).put("gone", new JSONObject().put("B", T("2027-01-03T20:00")).put("D", 0)), now); eq(it(s, "g-B").optLong("done"), T("2027-01-03T20:00"), "電腦上做完，手機收瓜子"); eq(it(s, "g-D"), null, "電腦上刪掉，手機也離開"); eq(it(s, "g-E") != null, true, "沒說明去向的先留著"); eq(Merge.pending(s, Z, now), false, "都對上了");
        // 從手機新增
        JSONArray l = s.getJSONArray("items"); l.put(new JSONObject().put("id", "new1").put("t", "繳電費").put("c", 9).put("at", T("2027-01-05T09:00")).put("g", new JSONObject().put("id", "").put("list", "L0").put("t", "").put("due", "").put("done", 0)));
        JSONObject a = Merge.ask(s, Z, now); JSONObject w = a.getJSONArray("ops").getJSONObject(0); eq(w.optString("t") + w.optString("due") + w.optInt("done") + w.has("g"), "繳電費2027-01-050false", "新增的樣子"); int k = Logic.items(s).size();
        sync(s, re(far("A", "手機改的", "2027-01-07"), far("C", "講義", "2027-01-08"), far("E", "", ""), far("N", "繳電費", "2027-01-05")).put("did", ok("new1", "N")), now); eq(Logic.items(s).size(), k, "不會多一件"); eq(it(s, "new1").optJSONObject("g").optString("id"), "N", "認得了"); eq(it(s, "new1").optLong("at"), T("2027-01-05T09:00"), "九點還在"); eq(Merge.pending(s, Z, now), false, "不再送");
        Logic.finish(s, "new1", now); sync(s, re(far("A", "手機改的", "2027-01-07"), far("C", "講義", "2027-01-08"), far("E", "", "")).put("lost", new JSONObject().put("new1", 1)), now); eq(it(s, "new1").has("g"), false, "那邊已刪，瓜子留著");
        // 過了八點才第一次連
        JSONObject f = new JSONObject(); sync(f, re(far("A", "a", "2027-01-04"), far("B", "b", "2027-01-05")), T("2027-01-04T14:00")); eq(Logic.digest(f, T("2027-01-04T14:00"), Z), T("2027-01-05T08:00"), "下午才連，不補叫今天的");
        Logic.finish(f, "g-A", now); Merge.leave(f); eq(Logic.items(f).size() + "/" + it(f, "g-A").has("g"), "1/false", "中斷連線：沒做的離開，做完的留著");
        // 刪除
        JSONObject e = new JSONObject(); sync(e, re(far("A", "打錯的", "2027-01-04"), far("B", "b", "")), now); it(e, "g-A").put("gone", now);
        eq(Logic.open(e).size(), 1, "刪了就看不到"); eq(Merge.pending(e, Z, now + 3000), false, "復原時間內不送"); eq(Merge.pending(e, Z, now + 8000), true, "過了才送"); sync(e, re(far("A", "打錯的", "2027-01-04"), far("B", "b", "")), now + 3000); eq(it(e, "g-A").optLong("gone"), now, "中間更新也不會跑回來"); eq(Logic.finish(e, "g-A", now), false, "刪掉的不能打勾");
        long later = now + 8000; JSONObject q = Merge.ask(e, Z, later); eq(q.getJSONArray("ops").getJSONObject(0).optString("g") + q.getJSONArray("ops").getJSONObject(0).optInt("del"), "A1", "送出刪除");
        Merge.apply(e, q, re(far("A", "打錯的", "2027-01-04"), far("B", "b", "")).put("did", ok("g-A", "A")), later, Z); eq(it(e, "g-A").has("gone"), false, "舊程式不會刪，放回來");
        it(e, "g-A").put("gone", now); q = Merge.ask(e, Z, later); Merge.apply(e, q, re(far("A", "打錯的", "2027-01-04"), far("B", "b", "")).put("v", 2).put("bad", new JSONObject().put("g-A", "指派的")), later, Z); eq(it(e, "g-A").has("gone"), false, "Google 說不能刪，放回來");
        it(e, "g-A").put("gone", now); q = Merge.ask(e, Z, later); it(e, "g-A").remove("gone"); Merge.apply(e, q, re(far("B", "b", "")).put("v", 2).put("did", ok("g-A", "A")), later, Z); eq(Merge.op(it(e, "g-A"), Z, later).optString("t"), "打錯的", "送出後才復原，重新存一件"); it(e, "g-A").getJSONObject("g").put("id", "A");
        it(e, "g-A").put("gone", now); q = Merge.ask(e, Z, later); Merge.apply(e, q, re(far("A", "打錯的", "2027-01-04"), far("B", "b", "")).put("v", 2).put("did", ok("g-A", "A")), later, Z); eq(it(e, "g-A") + "/" + Logic.items(e).size(), "null/1", "刪掉了，清單慢半拍也不會回來");
        it(e, "g-B").put("gone", now); q = Merge.ask(e, Z, later); Merge.apply(e, q, re().put("v", 2).put("lost", new JSONObject().put("g-B", 1)), later, Z); eq(Logic.items(e).size(), 0, "那邊早就沒了也算刪掉");
        System.out.println((n - bad) + "/" + n + " 對帳規則通過"); if (bad > 0) System.exit(1);
    }
}
