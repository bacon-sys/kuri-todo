#!/usr/bin/env python3
"""Bacon 版小工具的版面。改大小、字級都改這裡，再執行：python3 android/bacon/layouts.py"""
import os, sys
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, os.path.dirname(HERE)); sys.dont_write_bytecode = True
import layouts as L
from layouts import *
OUT = os.path.join(HERE, 'res/layout'); L.D = os.path.join(HERE, 'res/drawable')
V, H = dict(orientation='vertical'), dict(orientation='horizontal')
def lin(inner, w, h, id=None, **k): return f'<LinearLayout {at(id="@+id/" + id) if id else ""} {size(w, h, **k)}>{inner}</LinearLayout>'
WD = '一二三四五六日'
def day(i, a, b): return lin(text(f'n{i}', WD[i - 1], a, SOFT, gravity='center') + text(f'm{i}', str(3 + i), b, '#FFFFFF' if i == 1 else INK, gravity='center') + f'<ImageView android:id="@+id/o{i}" {size("26dp", "9dp", scaleType="center", src="@drawable/dots" + str(min(3, 4 - i) if i < 4 else 1), layout_marginTop="2dp", importantForAccessibility="no")}/>', '0dp', M, f'd{i}', layout_weight=1, gravity='center', background='@drawable/' + ('pill_day' if i == 1 else 'none'), **V)
def strip(h, a=12, b=17, w=M, **k): return lin(''.join(day(i, a, b) for i in range(1, 8)), w, h, 'strip', **H, **k)
def row(t='', s='', id=True): return lin(f'<ImageView {at(id="@+id/box")} {size("34dp", M, src="@drawable/box_day", scaleType="center", contentDescription="完成")}/>' + text('title', t, 15, INK, w='0dp', layout_weight=1) + text('side', s, 13, SOFT, paddingStart='7dp', paddingEnd='7dp', paddingTop='2dp', paddingBottom='2dp', layout_marginStart='5dp', layout_marginEnd='6dp'), M, '30dp', gravity='center_vertical', **H)
ROWS = row('回書商電話', '下午 3:00') + row('買栗子的木屑', '傍晚 5:30')
ADD = lambda s, **k: button('add', s, 'plus_day', 'dot_day', '新增一件', **k)
def arrow(i, d): return f'<ImageView android:id="@+id/{i}" {size("38dp", "48dp", scaleType="center", src="@drawable/go_" + i, contentDescription=d)}/>'
HEAD = lin(kuri('50dp', '52dp') + lin(lin(text('label', '今天還有', 16, INK) + text('count', '3 件', 16, MAIN, layout_marginStart='5dp'), W, W, **H) + text('range', '1/4 – 1/10', 13, SOFT, layout_marginTop='2dp'), '0dp', W, 'plate', layout_weight=1, layout_marginStart='4dp', paddingStart='8dp', paddingEnd='8dp', paddingTop='4dp', paddingBottom='4dp', **V) + arrow('prev', '前一週') + arrow('next', '後一週') + ADD(40, layout_marginStart='4dp'), M, '56dp', gravity='center_vertical', **H)
def cell(i): return lin(text(f'ct{i}', f'{3 + i} 星期{WD[i - 1]}', 13, SOFT, w=M, h='20dp', gravity='center_vertical') + lin('', M, W, f'cb{i}', **V), '0dp', M, f'c{i}', layout_weight=1, layout_margin='3dp', background='@drawable/card_day', paddingStart='8dp', paddingEnd='6dp', paddingTop='3dp', **V)
CELL8 = lin(text('ct8', '有空再做', 13, SOFT) + text('cn8', '2 件', 17, INK, layout_marginTop='4dp'), '0dp', M, 'c8', layout_weight=1, layout_margin='3dp', paddingStart='10dp', paddingTop='7dp', **V)
def small(k, a, b, big): return root('FrameLayout', kuri(f'{k}dp', f'{k}dp', layout_gravity='bottom|start', layout_marginStart='4dp') + lin(lin(text('num', '4', a, INK) + text('week', '星期一', b, SOFT, layout_marginStart='6dp'), W, W, gravity='bottom', **H) + lin(text('label', '今天', b, INK) + text('count', '3 件', b, MAIN, layout_marginStart='5dp'), W, W, layout_marginTop='4dp', **H) + text('label2', '明天 2 件', b, INK, layout_marginTop='2dp', **({} if big else {'visibility': 'gone'})), W, W, 'plate', layout_margin='4dp', paddingStart='9dp', paddingEnd='9dp', paddingTop='5dp', paddingBottom='5dp', **V) + ADD(44 if big else 40, layout_gravity='bottom|end', layout_margin='9dp'))
LAY = {
    'big': root('LinearLayout', HEAD + strip('56dp') + lin(lin(text('label', '今天 1/4 星期一', 13, SOFT), M, W) + lin(ROWS, M, W, background='@drawable/card_day'), M, '0dp', 'body', layout_weight=1, layout_marginTop='3dp', **V), paddingStart='11dp', paddingEnd='11dp', paddingTop='5dp', paddingBottom='8dp', **V),
    'book': root('LinearLayout', HEAD + ''.join(lin(cell(i) + (cell(i + 1) if i < 7 else CELL8), M, '0dp', layout_weight=1, baselineAligned='false', **H) for i in (1, 3, 5, 7)), paddingStart='8dp', paddingEnd='8dp', paddingTop='5dp', paddingBottom='8dp', **V),
    'wide': root('LinearLayout', lin(lin(text('label', '今天還有', 13, SOFT) + text('count', '3 件', 20, MAIN), W, W, 'plate', layout_marginStart='5dp', paddingStart='7dp', paddingEnd='5dp', paddingTop='4dp', paddingBottom='3dp', **V) + box('FrameLayout', kuri(M, W, fit='fitCenter', adjustViewBounds='true', layout_gravity='bottom'), M, '0dp', layout_weight=1), '84dp', M, paddingTop='5dp', **V)
        + lin(lin(strip('52dp', 12, 16, '0dp', layout_weight=1) + ADD(36, layout_marginStart='5dp'), M, W, gravity='center_vertical', **H) + lin(ROWS, M, W, 'body', layout_marginTop='5dp', background='@drawable/card_day', **V), '0dp', M, layout_weight=1, layout_marginEnd='9dp', paddingTop='8dp', **V), **H),
    'line': root('LinearLayout', kuri('44dp', '44dp', 'k_head', 'fitCenter', layout_marginStart='7dp') + lin('', '0dp', '0dp', 'plate') + strip('54dp', 12, 17, '0dp', layout_weight=1, layout_marginStart='4dp', layout_marginEnd='5dp') + ADD(40, layout_marginEnd='8dp'), gravity='center_vertical', **H),
    'mini': root('LinearLayout', head(13, 17, w='0dp', layout_weight=1) + ADD(38, layout_marginEnd='6dp'), gravity='center_vertical', **H),
    'small': small(84, 30, 15, True), 'low': small(46, 22, 14, False),
}
PART = {'row': row(), 'head': lin(text('label', '', 13, SOFT, paddingStart='7dp', paddingEnd='7dp', paddingTop='1dp', paddingBottom='1dp'), M, '24dp', gravity='bottom', paddingBottom='2dp'), 'card': lin('', M, W, 'list', background='@drawable/card_day', paddingTop='2dp', paddingBottom='2dp', **V),
    'cellrow': lin(f'<ImageView {at(id="@+id/box")} {size("25dp", M, src="@drawable/tick_day", scaleType="fitStart", paddingTop="4dp", contentDescription="完成")}/>' + text('title', '', 14, INK, w='0dp', layout_weight=1), M, '26dp', gravity='center_vertical', **H),
    'more': lin(text('label', '', 13, SOFT, paddingStart='25dp'), M, '26dp', gravity='center_vertical')}
for f in os.listdir(OUT): os.remove(os.path.join(OUT, f))
for n, s in {**LAY, **{k: v.replace('<LinearLayout ', f'<LinearLayout {NS} ', 1) for k, v in PART.items()}}.items(): open(os.path.join(OUT, f'b_{n}.xml'), 'w', encoding='utf8').write('<?xml version="1.0" encoding="utf-8"?>\n' + s.replace('><', '>\n<') + '\n')

# 小圖
for t, main, line, card, chip, soft in [('day', '#A85B24', '#A85B24', '#FFF8EA', '#F7E9CC', '#765330'), ('night', '#E9A25C', '#E9A25C', '#3A4260', '#4A5270', '#D3C3A8')]:
    shape('pill_' + t, main, 13); shape('tag_' + t, chip, 7)
    for n, fill in (('ring_', '#00000000'), ('cell_', card)): draw(n + t, f'<shape {NS}><solid android:color="{fill}"/><stroke android:width="2dp" android:color="{line}"/><corners android:radius="{13 if n == "ring_" else 18}dp"/></shape>')
    vec('tick_' + t, soft, 'M6.5,3h11a3.500,3.500 0,0 1,3.500 3.500v11a3.500,3.500 0,0 1,-3.500 3.500h-11a3.500,3.500 0,0 1,-3.500 -3.500v-11a3.500,3.500 0,0 1,3.500 -3.500z', w=2.4, s=19)
vec('go_prev', '#A85B24', 'M15,5l-7,7 7,7'); vec('go_next', '#A85B24', 'M9,5l7,7 -7,7')
def dots(n): w = n * 9 - 3; return f'<vector {NS} android:width="{w}dp" android:height="6dp" android:viewportWidth="{w}" android:viewportHeight="6">' + ''.join(f'<path android:fillColor="#FFFFFF" android:pathData="M{i * 9},3a3,3 0,1 1,6 0a3,3 0,1 1,-6 0z"/>' for i in range(n)) + '</vector>'
for n in (1, 2, 3): draw(f'dots{n}', dots(n).replace('#FFFFFF', '#A85B24'))
draw('seed', f'<vector {NS} android:width="6dp" android:height="9dp" android:viewportWidth="12" android:viewportHeight="18"><path android:fillColor="#3B332E" android:pathData="M6,0C10,5 12,9 10.500,14 9,18.500 3,18.500 1.500,14 0,9 2,5 6,0z"/></vector>')
