# Наши фильмы

Личный дневник совместных просмотров для двоих.

## 1. Supabase (база данных)

1. Зайдите на https://supabase.com → New project (бесплатно).
2. Когда проект создан: слева **SQL Editor** → New query → вставьте содержимое файла `supabase.sql` из этого проекта → Run.
3. Слева **Project Settings → API** — скопируйте:
   - `Project URL`
   - `anon public` key

## 2. Локальный запуск (проверить перед деплоем)

```bash
npm install
cp .env.example .env.local
```
Впишите в `.env.local` значения из Supabase:
```
VITE_SUPABASE_URL=https://xxxx.supabase.co
VITE_SUPABASE_ANON_KEY=xxxxxxxx
```
```bash
npm run dev
```
Откройте адрес из терминала (обычно http://localhost:5173).

## 3. GitHub

```bash
git init
git add .
git commit -m "Наши фильмы"
```
Создайте пустой репозиторий на https://github.com/new (не добавляйте README/gitignore там), затем:
```bash
git remote add origin https://github.com/ВАШ_ЛОГИН/our-movies.git
git branch -M main
git push -u origin main
```
`.env.local` в репозиторий не попадёт — он в `.gitignore`, ключи туда не утекут.

## 4. Деплой на Vercel

1. https://vercel.com → Add New Project → Import из вашего GitHub-репозитория.
2. Vercel сам определит, что это Vite-проект.
3. В разделе **Environment Variables** добавьте те же две переменные:
   - `VITE_SUPABASE_URL`
   - `VITE_SUPABASE_ANON_KEY`
4. Deploy. Через минуту получите ссылку вида `our-movies.vercel.app`.

## Аккаунты

- Тима — логин `forevermybeuaty`, пароль `123123`
- Ася — логин `asyachinnova`, пароль `123123`

Логин можно поменять в разделе «Профиль» после входа.
