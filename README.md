# 栗子待辦

倉鼠栗子當你的小祕書：想到什麼就交給牠，時間到了提醒你，做完收一顆瓜子。

**Android**：到 [Releases](https://github.com/bacon-sys/kuri-todo/releases/latest) 下載 `kuri-todo.apk`，點開安裝。
**iPhone**：用 Safari 打開 <https://bacon-sys.github.io/kuri-todo/>，按「分享 → 加入主畫面」。

待辦只存在自己的手機裡，不會上傳。Android 版沒有網路權限。

**Bacon 版**（自己用）：同一份程式，多了和自己的 Google Tasks 同步。在 Releases 裡標「Pre-release」的就是。要先把 `google/Code.gs` 放進自己的 Apps Script，再把網址和密碼填進 App 的設定；兩樣都只存在手機，不在這裡。推送時訊息寫 `[bacon]` 只發布這一版，`[test]` 都不發布。

- `web/`：App 畫面，也是 iPhone 用的網頁版。`core.js` 是所有規則（句子裡的時間、提醒、瓜子）。
- `android/`：外殼、通知、小工具。`Logic.java` 的規則要和 `core.js` 一致；`layouts.py`、`images.py` 產生小工具的版面和圖。
- `android/bacon/`、`android/plain/`：兩版不同的地方。連網路的程式只在前者。
- `android/bacon/layouts.py`：Bacon 版小工具的版面，改完要再執行一次。Bacon 版首頁是一週（日期條或手帳格子），小工具有五種。
- `google/Code.gs`：Google 那端的窗口，只讀、打勾、改、新增，和刪除在手機上按了刪除的那一件（別人指派的、有子工作的不刪）。改了這個檔，要請使用者在 Apps Script 更新部署。
- `tests/`：規則、畫面、模擬手機的測試。

推到 `main` 會自動測試並發布。簽章金鑰放在 Secrets 的 `KURI_TODO_KEY`。字型是 [Huninn](https://github.com/justfont/Huninn)（SIL OFL 1.1）。
