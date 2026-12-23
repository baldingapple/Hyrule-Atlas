# Hyrule Atlas 0.3.0 • общие данные и обновления

Клиенты получают https://github.com/baldingapple/Hyrule-Atlas/releases/latest/download/manifest.json после выхода 0.3.0. Отсутствие сети или манифеста не мешает использовать установленные данные.

Формат UTF-8 без BOM. Внешний объект содержит поля v (число 1), payload (стандартный Base64 байтов внутреннего JSON), signature (стандартный Base64 подписи этих байтов RSA PKCS#1 v1.5 SHA-256). Проверять до разбора payload. Публичный ключ в docs/update-key.json, поля modulus и exponent в Base64 без знака, big-endian. Встроить при сборке, не загружать с сервера.

Пример внутреннего JSON (значения размера и хеша условные, ключи components показаны частично).

```json
{"v":1,"components":{"map":{"version":"1.0.0","file":"map.zip","size":289000000,"sha256":"...","url":"https://github.com/baldingapple/Hyrule-Atlas/releases/download/resources-1/map.zip"}}}
```

Ключи map, objects, guides обязательны. windows и android добавляются при наличии готовых сборок. Имена файлов соответственно map.zip, objects.json, guides.json, Hyrule-Atlas-Windows.zip, Hyrule-Atlas-Android.apk. Версии компонентов независимы, три числа через точку. Размер в байтах, SHA-256 в нижнем регистре hex. В приложении показывать только свою платформу. Версия формата 1 совместима с 0.3.x. Не устанавливать более старые обновления автоматически.

Карта содержит только 16383 JPG по путям tiles/{sky,surface,depths}/уровень/x_y.jpg с разделителем /. Не допускать выхода из каталога, повторных имён, ссылок или произвольных файлов. Хранить исходный архив на ПК для передачи. objects.json содержит tracks, quests, zones, records — массивы из Atlas/data.js. guides.json содержит объект по ID с text и url. Файлы данных не исполнять как код.

Импорт без интернета использует тот же подписанный manifest.json рядом с выбранными компонентами или ранее проверенный манифест. Сверять размер и хеш файла перед активацией. Для передачи через привязанный ПК использовать HTTPS с проверкой отпечатка и Bearer как для /v1/profile. GET /v1/resources/manifest.json возвращает подписанный документ без изменений. GET /v1/resources/map.zip, /v1/resources/objects.json, /v1/resources/guides.json возвращают только соответствующие проверенные файлы. Поддержать Range: bytes=N- с 206 и Content-Range, при 200 начать заново. Для запроса за пределами файла 416. Не передавать токен GitHub. Загрузка карты не запускает синхронизацию профиля.
