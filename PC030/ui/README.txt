Атлас Хайрула 0.3.2 · Windows 11 x64 · Wi-Fi
Для сверки по Wi-Fi закройте игру и запустите в DBI FTP-сервер в режиме «Сохранения». В доверенной локальной сети выберите «Сверка» → «Со Switch по Wi-Fi», введите адрес консоли, укажите пользователя и слот. Проверьте результат и нажмите «Применить». Передача не шифруется. После сверки выключите FTP-сервер.
Распакуйте в отдельную папку с правами записи. Откройте Atlas.exe. Нужен WebView2 Runtime.
Карта, объекты и гайды устанавливаются независимо. В настройках откройте «Центр обновлений». Для установки без сети выберите «Из файла» у нужного компонента. Положите подписанный manifest.json рядом с map.zip, objects.json и guides.json. Проверка при запуске загружает только список версий. После обрыва снова нажмите кнопку загрузки.
В папке Data хранятся профили, привязка телефона и установленные ресурсы. Сохраняйте её при переносе и не передавайте другим пользователям. При первом запуске рядом с прежней папкой Profiles приложение копирует atlas.json и данные привязки в Data. Можно импортировать профиль из JSON.
Для передачи на Android откройте «Профили», включите передачу и выполните привязку. Передача ресурсов использует ту же авторизацию. Приложение не отправляет профиль при запросе карты.

«Скачать всё» устанавливает только недостающие и устаревшие ресурсы. Обновление Windows запускается отдельно. После отмены или ошибки повторите загрузку той же кнопкой.

## English

**Hyrule Atlas** is an unofficial offline map for *The Legend of Zelda: Tears of the Kingdom*. It is not affiliated with Nintendo.

[Windows x64 ZIP](https://github.com/baldingapple/Hyrule-Atlas/releases/download/v0.3.2/Hyrule-Atlas-Windows.zip) · [Android 8+ APK](https://github.com/baldingapple/Hyrule-Atlas/releases/download/v0.3.2/Hyrule-Atlas-Android.apk) · [Release notes](https://github.com/baldingapple/Hyrule-Atlas/releases/tag/v0.3.2) · [Offline resources](https://github.com/baldingapple/Hyrule-Atlas/releases/tag/resources-1)

Extract the Windows archive and run `Atlas.exe` with WebView2 Runtime installed, or install the Android debug APK. Choose a language and profile, then select **Download all** in the Update Center. The initial download is about 294 MB. The map, objects and guides work offline afterwards.

### Explore Hyrule
Search the Sky, Surface and Depths by English or Russian name or X/Y coordinates. Try Sonapan Shrine at `-1921, -358`. Filter 253 quests by type and status, hide or dim found objects, and track your own notes. The 179 short guides for shrines, towers and Dragon’s Tears are currently in Russian.

![Windows map](docs/screenshots/0.3.0/windows-map.png)

### Switch and Hero’s Path
- **Windows and Android.** Import a Tears of the Kingdom save directly from your Switch over Wi-Fi. Each slot shows play time, map markers and completed quests. Review changes before selecting **Apply**. Manual markers and notes are preserved.
- **Android.** The scanner now reads DBI’s light QR codes on a blue background. Hero’s Path adds playback, seeking, speed controls, a color-coded timeline, statistics, smooth camera tracking and four layer modes.

### Connect
Save and close the game. Start DBI’s FTP server in Saves mode. In the atlas, choose **Sync → From Switch over Wi-Fi**. Enter the address or scan the QR code on Android. Choose a user and a save slot. The atlas only reads files on the console. FTP is unencrypted, so use a trusted network and stop the server when finished.

### Update
Check for updates in the Update Center. For a manual Windows update, close the atlas and extract the ZIP, keeping `Data` next to `Atlas.exe`. On Android, install the debug APK over the previous version. An up-to-date map does not need to be downloaded again.

### Transfer a profile from Windows
Connect both devices to the same Wi-Fi network. In Windows open the profile menu, choose the Android transfer option and enable sharing. On Android scan the PC pairing code and sync. The phone receives a copy. Sync again to refresh it. Map downloads and profile transfers are separate.
