#!/usr/bin/env python3
"""產生小工具的版面檔。改大小、字級都改這裡，再執行一次：python3 android/layouts.py"""
import os
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'res/layout')
NS = 'xmlns:android="http://schemas.android.com/apk/res/android"'
W, M = 'wrap_content', 'match_parent'
def at(**k): return ' '.join(f'android:{a}="{v}"' for a, v in k.items())
def size(w, h, **k): return at(layout_width=w, layout_height=h, **k)
def text(id, t, sp, color, w=W, h=W, **k): return f'<TextView android:id="@+id/{id}" {size(w, h)} {at(text=t, textColor=color, textSize=f"{sp}sp", includeFontPadding="false", maxLines=1, ellipsize="end", **k)}/>'
def kuri(w, h, pic='k_sit', fit='fitEnd', **k): return f'<ImageView android:id="@+id/kuri" {size(w, h)} {at(scaleType=fit, src="@drawable/" + pic, contentDescription="栗子", **k)}/>'
def button(id, s, icon, bg, desc, **k): return f'<ImageView android:id="@+id/{id}" {size(f"{s}dp", f"{s}dp", background="@drawable/" + bg, src="@drawable/" + icon, scaleType="center", contentDescription=desc, **k)}/>'
def box(tag, inner, w, h, **k): return f'<{tag} {size(w, h, **k)}>{inner}</{tag}>'
def root(tag, inner, **k): return f'<{tag} {NS} android:id="@+id/root" {size(M, M, background="@drawable/wood_day", clipToOutline="true", **k)}>{inner}</{tag}>'
INK, SOFT, MAIN = '#432A12', '#765330', '#A85B24'
PAD = dict(paddingStart='12dp', paddingEnd='12dp', paddingTop='5dp', paddingBottom='5dp')
def head(a, b, o='horizontal', **k): return f'<LinearLayout android:id="@+id/plate" {size(k.pop("w", W), W, orientation=o, gravity="center_vertical", **PAD, **k)}>{text("label", "今天還有", a, SOFT, layout_marginEnd="6dp")}{text("count", "3 件", b, MAIN)}</LinearLayout>'
DEMO = [('回書商電話', '下午 3:00'), ('買栗子的木屑', '傍晚 5:30'), ('把雨傘帶回家', '明天'), ('', ''), ('', '')]
def row(i): t, w = DEMO[i - 1]; return f'<LinearLayout android:id="@+id/r{i}" {size(M, "40dp", orientation="horizontal", gravity="center_vertical", visibility="visible" if t else "gone")}><ImageView android:id="@+id/b{i}" {size("40dp", "40dp", src="@drawable/box_day", scaleType="center", contentDescription="完成")}/>{text(f"t{i}", t, 16, INK, w="0dp", layout_weight=1)}{text(f"w{i}", w, 14, SOFT, paddingStart="5dp", paddingEnd="11dp")}</LinearLayout>'
LAYOUTS = {
    'small': root('FrameLayout', kuri('100dp', '114dp', layout_gravity='bottom|start', layout_marginStart='4dp', fit='fitEnd') + head(16, 25, layout_marginTop='7dp', layout_marginStart='4dp') + button('add', 48, 'plus_day', 'dot_day', '新增一件', layout_gravity='bottom|end', layout_margin='10dp')),
    'low': root('FrameLayout', kuri('72dp', '72dp', layout_gravity='bottom|start', layout_marginStart='6dp') + head(14, 19, layout_marginTop='2dp') + button('add', 44, 'plus_day', 'dot_day', '新增一件', layout_gravity='bottom|end', layout_margin='8dp')),
    'mini': root('LinearLayout', head(13, 18, w='0dp', layout_weight=1) + button('add', 38, 'plus_day', 'dot_day', '新增一件', layout_marginEnd='6dp'), orientation='horizontal', gravity='center_vertical'),
    'line': root('LinearLayout', kuri('54dp', '54dp', 'k_head', 'fitCenter', layout_marginStart='8dp') + f'<LinearLayout android:id="@+id/plate" {size("0dp", W, layout_weight=1, orientation="vertical", layout_marginStart="4dp", layout_marginEnd="6dp", **{**PAD, "paddingStart": "8dp"})}>{text("label", "今天 下午 3:00", 14, SOFT)}{text("title", "回書商電話", 19, INK, layout_marginTop="1dp")}</LinearLayout>'
        + button('mic', 44, 'mic_day', 'card_day', '用說的') + button('add', 44, 'plus_day', 'dot_day', '新增一件', layout_marginStart='6dp', layout_marginEnd='8dp'), orientation='horizontal', gravity='center_vertical'),
    'wide': root('LinearLayout', box('LinearLayout', head(14, 22, 'vertical', layout_gravity='center_horizontal') + box('FrameLayout', kuri(M, W, fit='fitCenter', adjustViewBounds='true', layout_gravity='bottom'), M, '0dp', layout_weight=1), '96dp', M, orientation='vertical', paddingTop='6dp')
        + f'<LinearLayout android:id="@+id/list" {size("0dp", M, layout_weight=1, orientation="vertical", gravity="center_vertical", background="@drawable/card_day", layout_margin="9dp")}>{"".join(row(i) for i in range(1, 6))}{text("add", "＋ 新增一件", 16, MAIN, w=M, h="40dp", gravity="center_vertical", paddingStart="13dp", contentDescription="新增一件")}</LinearLayout>', orientation='horizontal'),
}
for f in os.listdir(OUT): os.remove(os.path.join(OUT, f))
for n, s in LAYOUTS.items(): open(os.path.join(OUT, f'w_{n}.xml'), 'w', encoding='utf8').write('<?xml version="1.0" encoding="utf-8"?>\n' + s.replace('><', '>\n<') + '\n')

# 小圖
D = os.path.join(OUT, '../drawable')
def draw(n, s): open(os.path.join(D, n + '.xml'), 'w', encoding='utf8').write(s + '\n')
def shape(n, color, r, grad=None): draw(n, f'<shape {NS}>' + (f'<gradient android:startColor="{color}" android:endColor="{grad}" android:angle="270"/>' if grad else f'<solid android:color="{color}"/>') + f'<corners android:radius="{r}dp"/></shape>')
def press(n, color): draw(n, f'<ripple {NS} android:color="#40FFFFFF"><item><shape android:shape="oval"><solid android:color="{color}"/></shape></item></ripple>')
def vec(n, color, *paths, w=2.2, s=24): draw(n, f'<vector {NS} android:width="{s}dp" android:height="{s}dp" android:viewportWidth="24" android:viewportHeight="24">' + ''.join(f'<path android:strokeColor="{color}" android:strokeWidth="{w}" android:strokeLineCap="round" android:strokeLineJoin="round" android:pathData="{p}"/>' for p in paths) + '</vector>')
shape('wood_day', '#F9EBCD', 26, '#F0DAB0'); shape('wood_night', '#1F2A47', 26, '#2F3A5C'); shape('card_day', '#FFF8EA', 18); shape('card_night', '#3A4260', 18); shape('none', '#00000000', 0); press('dot_day', '#A85B24'); press('dot_night', '#E9A25C')
PLUS, MIC = 'M12,5v14M5,12h14', 'M12,3a3,3 0,0 0,-3 3v6a3,3 0,0 0,6 0V6a3,3 0,0 0,-3 -3zM5.5,11.5a6.500,6.500 0,0 0,13 0M12,18v3'
for t, on, main, soft in [('day', '#FFFFFF', '#A85B24', '#765330'), ('night', '#38200A', '#E9A25C', '#D3C3A8')]: vec('plus_' + t, on, PLUS, w=2.6); vec('mic_' + t, main, MIC); vec('box_' + t, soft, 'M6.5,3h11a3.500,3.500 0,0 1,3.500 3.500v11a3.500,3.500 0,0 1,-3.500 3.500h-11a3.500,3.500 0,0 1,-3.500 -3.500v-11a3.500,3.500 0,0 1,3.500 -3.500z', w=2)
vec('note', '#FFFFFF', 'M6.5,3h11a3.500,3.500 0,0 1,3.500 3.500v11a3.500,3.500 0,0 1,-3.500 3.500h-11a3.500,3.500 0,0 1,-3.500 -3.500v-11a3.500,3.500 0,0 1,3.500 -3.500z', 'M7.5,12.500l3,3l6,-6.500')
