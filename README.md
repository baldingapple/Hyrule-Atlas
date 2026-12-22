# Hyrule Atlas

Интерактивная карта Хайрула для Windows и Android. На карте можно искать объекты по названию и координатам, переключать слои и отслеживать прогресс. Для 152 святилищ, 15 вышек и 12 слёз дракона есть русские подсказки со ссылками на источники.

## Windows

Исходники приложения находятся в `Host.cs`, `ProfileServer.cs` и `Versions/0.1.8/`. Для сборки нужны Windows x64, Windows PowerShell, компилятор .NET Framework и пакет Microsoft.Web.WebView2 версии 1.0.2903.40. Для запуска нужен WebView2 Runtime.

Из корня проекта в Windows PowerShell выполните команды для чистой копии репозитория.

```powershell
New-Item -ItemType Directory -Force raw
Invoke-WebRequest -UseBasicParsing -Uri https://api.nuget.org/v3-flatcontainer/microsoft.web.webview2/1.0.2903.40/microsoft.web.webview2.1.0.2903.40.nupkg -OutFile raw/webview.zip
Expand-Archive raw/webview.zip -DestinationPath raw/sdk
./build.ps1
./Versions/0.1.8/Atlas.exe
```

См. [руководство для ПК](Versions/0.1.8/README.txt).

## Android

Откройте `AndroidAtlas` в Android Studio с JDK 17 и Android SDK Platform 36. Укажите путь к SDK через Android Studio или переменную ANDROID_HOME. Для отладочной сборки в Windows выполните из корня проекта:

```powershell
Set-Location AndroidAtlas
./gradlew.bat :app:assembleDebug
```

Результат находится в `AndroidAtlas/app/build/outputs/apk/debug/`. Gradle берёт базовый интерфейс из `Atlas/`, карту из `Versions/0.1.6/tiles/` и подсказки из корневого `guides.json`. Обе версии используют готовые данные карты. Для обычной сборки запускать `prepare.cjs` не требуется. Его исходные материалы в `raw/` хранятся отдельно.

## Передача профиля

На ПК откройте «Сверка» → «Передача на Android», выберите профиль и включите обмен. В той же локальной сети откройте на телефоне «С ПК», отсканируйте QR-код и нажмите «Синхронизировать». Телефон получает копию профиля для просмотра. Для обновления повторно нажмите «Синхронизировать».

Профили, сохранения, данные привязки и ключи остаются на устройствах. Репозиторий содержит игровые материалы для личного использования. Перед публикацией проверьте права на распространение ресурсов.
