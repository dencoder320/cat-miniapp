# Маленький мир для Карины — Telegram Mini App

Это статическое веб-приложение. Сервер и база данных для текущего сюрприза не нужны.

## Файлы проекта

Положите исходный HTML в корень репозитория и назовите его `index.html`.
Исходный файл из переписки: `karina_cat_telegram.html`.

## Публикация через GitHub Pages

1. Откройте **Settings → Pages**.
2. В разделе **Build and deployment** выберите **Deploy from a branch**.
3. Выберите ветку `main` и папку `/(root)`, затем нажмите **Save**.
4. После публикации приложение будет доступно по адресу:
   https://dencoder320.github.io/cat-miniapp/

## Создание Telegram-бота

1. В Telegram откройте официального **@BotFather**.
2. Отправьте `/newbot`, задайте имя и username (username должен оканчиваться на `bot`).
3. Сохраните токен у себя. Не отправляйте его в чат и не добавляйте в репозиторий.
4. В BotFather выполните `/setmenubutton`, выберите бота, задайте подпись кнопки, например «Открыть сюрприз», и укажите HTTPS-адрес GitHub Pages.
5. Откройте бота и нажмите кнопку меню.

## Telegram Web Apps

Для работы как Mini App страница должна открываться по HTTPS. Если Telegram Web Apps SDK ещё не подключён, добавьте в `<head>`:

```html
<script src="https://telegram.org/js/telegram-web-app.js"></script>
```

Инициализация (после загрузки SDK):

```html
if (window.Telegram?.WebApp) {
  window.Telegram.WebApp.ready();
  window.Telegram.WebApp.expand();
}
```

Для текущего сюрприза не требуется помещать bot token в HTML. Никогда не публикуйте токены, пароли или личные ключи.
