# Атлас Хайрула · Hyrule Atlas

Интерактивная карта **The Legend of Zelda: Tears of the Kingdom** для Windows и Android. Найдите святилище по координатам, откройте подсказку и одним нажатием перейдите к связанному корню в Глубинах. После загрузки данных карта и подсказки работают без интернета.

[English](#english) · [Русский](#скачать-032)

## Скачать 0.3.2

| Платформа | Установочный файл | Первый запуск |
|---|---|---|
| Windows x64 | [Скачать ZIP](https://github.com/baldingapple/Hyrule-Atlas/releases/download/v0.3.2/Hyrule-Atlas-Windows.zip) | Распакуйте архив целиком и запустите `Atlas.exe`. Нужен Microsoft Edge WebView2 Runtime. |
| Android 8.0 и новее | [Скачать APK](https://github.com/baldingapple/Hyrule-Atlas/releases/download/v0.3.2/Hyrule-Atlas-Android.apk) | Установите тестовую сборку на телефон. Компьютер для работы с картой не нужен. |

**При первом запуске откройте «Центр обновлений» и нажмите «Скачать всё».** Атлас установит HD-карту, объекты с заданиями и гайды. Полный комплект занимает около 294 МБ для загрузки. Если карта уже установлена и актуальна, скачивать её повторно не придётся.

[Что нового в 0.3.2](https://github.com/baldingapple/Hyrule-Atlas/releases/tag/v0.3.2) · [Ресурсы для установки без интернета](https://github.com/baldingapple/Hyrule-Atlas/releases/tag/resources-1) · [Все версии](https://github.com/baldingapple/Hyrule-Atlas/releases)

![Карта Центрального Хайрула в Windows с фильтрами объектов и переключателем слоёв](docs/screenshots/0.3.0/windows-map.png)

## Сверка со Switch и путь героя

- **Windows и Android.** В «Сверке» можно прочитать сохранение Tears of the Kingdom со Switch по Wi-Fi без кабеля и промежуточного ПК. Для каждого слота видны игровое время, отметки и выполненные задания. Сначала проверьте изменения, затем нажмите «Применить». Ручные отметки и заметки сохраняются.
- **Android.** Сканер распознаёт светлый QR-код DBI на синем фоне. В «Пути героя» появились воспроизведение, перемотка, скорость, цветная шкала, статистика, плавная камера и четыре режима слоёв.

### Подключение
Сохраните и закройте игру. В DBI запустите FTP-сервер в режиме «Сохранения». В Атласе выберите **Сверка → Со Switch по Wi-Fi**. Введите адрес или отсканируйте QR-код на Android. Выберите пользователя и слот. Атлас только читает файлы консоли. FTP не шифрует данные, поэтому используйте доверенную сеть и отключите сервер после импорта.

### Обновление
Откройте «Центр обновлений» и проверьте обновления. При ручной установке на Windows закройте Атлас и распакуйте ZIP, сохранив папку `Data` рядом с `Atlas.exe`. На Android установите отладочный APK поверх предыдущей версии. Актуальную карту повторно скачивать не нужно.

## Что можно найти на карте

- **Небо, поверхность и Глубины.** Переключайтесь между слоями, ищите объекты по русским и английским названиям или координатам X и Y. Скройте найденные объекты или приглушите их значки.
- **179 подсказок на русском.** В карточках всех 152 святилищ, 15 вышек и 12 слёз дракона есть краткие инструкции и ссылки на источники.
- **253 задания.** Отфильтруйте журнал по типу и статусу. Например, выберите «Основные» и «Невыполненные», чтобы увидеть оставшиеся сюжетные задания.
- **Маршруты и прогресс на ПК и Android.** Ставьте метки, записывайте заметки и сверяйте находки с сохранением игры. В «Пути героя» можно просмотреть маршрут по отдельным слоям или совместить все три на одной карте.

Попробуйте найти **Сон-Апано**. На слое «Поверхность» введите `-1921, -358` в поиске и откройте значок святилища. На ПК поиск вызывается сочетанием Ctrl+F.

## Первый запуск на Android

| 1. Выберите язык | 2. Оформите профиль | 3. Загрузите данные |
|:---:|:---:|:---:|
| ![Выбор русского или английского языка](docs/screenshots/0.3.0/android-language.png) | ![Выбор имени и одного из шести значков профиля](docs/screenshots/0.3.0/android-profile.png) | ![Центр обновлений с загрузкой карты, объектов и гайдов](docs/screenshots/0.3.0/android-updates.png) |

Имя и значок можно выбрать позже в настройках. В «Центре обновлений» откройте **GitHub** или **С ПК**, затем нажмите **Скачать всё**. Для передачи с компьютера сначала привяжите телефон. Передача карты и синхронизация прогресса запускаются отдельно.

<details>
<summary>Как установить ресурсы из файлов без интернета</summary>

Заранее скачайте [комплект 1.0.0](https://github.com/baldingapple/Hyrule-Atlas/releases/tag/resources-1) и положите `manifest.json`, `map.zip`, `objects.json` и `guides.json` в одну папку. Оставьте `map.zip` в архиве.

В Windows нажмите «Из файла» рядом с нужным компонентом. На Android откройте «Файлы» и выберите файлы компонентов по очереди. Для комплекта 1.0.0 манифест уже встроен в APK.

</details>

## Профиль и обновления на Windows

| Настройка профиля | Центр обновлений |
|:---:|:---:|
| [![Выбор значка и имени профиля на ПК](docs/screenshots/0.3.0/windows-profile.png)](docs/screenshots/0.3.0/windows-profile.png) | [![Версии установленных компонентов и кнопки восстановления на ПК](docs/screenshots/0.3.1/windows-updates.png)](docs/screenshots/0.3.1/windows-updates.png) |

При запуске атлас проверяет доступные версии. В **Настройках → Центре обновлений** можно скачать обновление, продолжить прерванную загрузку или восстановить отдельный компонент.

**Обновление с 0.3.0.** В «Центре обновлений» проверьте наличие обновлений и выберите само приложение. При ручном переносе на ПК закройте атлас и перенесите папку `Data` рядом с новым `Atlas.exe`. На Android установите APK поверх предыдущей версии без очистки данных.

Если у вас Windows 0.1.11, перед первым запуском скопируйте прежнюю папку `Profiles` рядом с новым `Atlas.exe`. При переходе со сборок старше 0.3.0 установите ресурсы один раз через «Скачать всё».

## Как перенести прогресс на телефон

1. Подключите оба устройства к одной домашней сети. ПК можно подключить к роутеру кабелем.
2. В верхней панели Windows нажмите на имя профиля, выберите **Передача на Android**, укажите профиль и нажмите **Включить обмен**.
3. На телефоне откройте **С ПК → Сканировать QR-код**. Отсканируйте код с экрана компьютера и нажмите **Синхронизировать**.

Телефон получает копию профиля для просмотра. Чтобы обновить её, включите обмен на ПК и снова нажмите «Синхронизировать» на телефоне. Пока привязка действует, повторно сканировать код не нужно.

[Руководство для Windows](PC030/ui/README.txt) · [Руководство для Android](AndroidAtlas/README.md) · [История изменений](CHANGELOG.md)

Атлас Хайрула — неофициальный фанатский проект. Он не связан с Nintendo.

## Сборка из исходного кода

<details>
<summary>Windows и Android</summary>

Обе сборки используют подписанный стартовый манифест. Сохраните [manifest.json из ресурсов 1.0.0](https://github.com/baldingapple/Hyrule-Atlas/releases/download/resources-1/manifest.json) в raw/release-0.3.0/ перед сборкой.

### Windows

Исходники приложения находятся в `PC030/`. Для сборки нужны Windows x64, Windows PowerShell, компилятор .NET Framework и пакет Microsoft.Web.WebView2 версии 1.0.2903.40. Для запуска нужен WebView2 Runtime.

Из корня проекта в Windows PowerShell выполните команды для чистой копии репозитория.

```powershell
New-Item -ItemType Directory -Force raw
Invoke-WebRequest -UseBasicParsing -Uri https://api.nuget.org/v3-flatcontainer/microsoft.web.webview2/1.0.2903.40/microsoft.web.webview2.1.0.2903.40.nupkg -OutFile raw/webview.zip
Expand-Archive raw/webview.zip -DestinationPath raw/sdk
./PC030/build.ps1
./Versions/0.3.2/Atlas.exe
```

### Android

Откройте `AndroidAtlas` в Android Studio с JDK 17 и Android SDK Platform 36. Укажите путь к SDK через Android Studio или переменную ANDROID_HOME. Для отладочной сборки в Windows выполните из корня проекта:

```powershell
Set-Location AndroidAtlas
./gradlew.bat :app:assembleDebug
```

Результат находится в `AndroidAtlas/app/build/outputs/apk/debug/`. Gradle берёт базовый интерфейс из `Atlas/`, публичный ключ из `docs/update-key.json` и стартовый манифест. Обе версии используют готовые данные карты. Для обычной сборки запускать `prepare.cjs` не требуется. Его исходные материалы в `raw/` хранятся отдельно.

</details>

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

### Build
Save the signed [seed manifest](https://github.com/baldingapple/Hyrule-Atlas/releases/download/resources-1/manifest.json) in `raw/release-0.3.0/`. On Windows use the .NET Framework compiler and WebView2 SDK 1.0.2903.40 in `raw/sdk`, then run `./PC030/build.ps1`. For Android use JDK 17, Android SDK 36 and `./gradlew.bat :app:assembleDebug` inside `AndroidAtlas`. See the commands above for setup.
