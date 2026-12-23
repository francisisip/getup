# Putting Getup online

Everything here fits in free plans. Don't add a payment card anywhere, and you can't be charged.
Keep the keys out of chats and out of GitHub. They only go into Vercel.

## 1. GitHub

Create an empty **private** repository and put this folder in it.

## 2. Supabase (login, database, photos)

1. Make a project at supabase.com. Pick the region closest to you.
2. Open **SQL Editor**, paste all of `supabase/schema.sql`, and press **Run**. Then do the same with `supabase/outfits.sql`, `supabase/stylist.sql`, `supabase/mannequin.sql` and `supabase/hardening.sql`, in that order.
3. Under **Authentication > Sign In / Providers**, turn **off** "Allow new users to sign up".
   This matters: with it on, strangers could make accounts and use up your storage.
4. Under **Authentication > Users**, choose **Add user > Create new user**. Enter your email and a password, and keep "Auto Confirm User" ticked. Add friends the same way. They can change their password inside the app.
5. From **Settings > API Keys** copy the **publishable** key (`sb_publishable_...`). The project URL (`https://xxxx.supabase.co`) is under **Connect** at the top. Never use the secret key here.

## 3. Vercel (the website)

1. At vercel.com, import the GitHub repository. It is recognized as a Vite project.
2. Add these under **Environment Variables**, then deploy:

| Name                | Value                                             |
| ------------------- | ------------------------------------------------- |
| `VITE_SUPABASE_URL` | project URL from step 2                           |
| `VITE_SUPABASE_KEY` | publishable key from step 2                       |
| `CRON_SECRET`       | any long random text you make up (16+ characters) |

The closet works now, without AI. After adding or changing a variable, redeploy for it to take effect.

## 4. Cloudflare (ironing and mannequin)

1. Sign up at cloudflare.com and stay on the free Workers plan.
2. Open **Workers AI > Use REST API**. Create a token there and copy the account ID.
3. Add `CLOUDFLARE_ACCOUNT_ID` and `CLOUDFLARE_API_TOKEN` in Vercel, then redeploy.

The free daily allowance is shared by everyone in the app. Each person is limited to 30 ironings (`DAILY_IRON_LIMIT`) and 15 mannequin pictures (`DAILY_MANNEQUIN_LIMIT`) a day.

## 5. Google AI Studio (names, tags and the stylist)

1. At aistudio.google.com, create an API key. Leave billing off.
2. Add `GEMINI_API_KEY` in Vercel, then redeploy.

On the free tier Google may use what you send to improve its products. Photos of clothes are sent for naming. The stylist gets only written descriptions of your clothes, and what you type to it. Keep faces and anything private out of the frame.

## 6. On your iPhone

Open the Vercel address in Safari and sign in. To get an icon, tap **Share > Add to Home Screen**. That's optional.

## If something goes wrong

- **The page reloads when you add a photo:** the phone ran out of memory. The app switches to simple background removal by itself. You can switch back under Account.
- **Rough edges:** use a plain background in a different color. Or, in the iPhone Photos app, press and hold the clothing and save the cut-out, then add that picture.
- **"Ironing did not work":** Vercel > your project > **Logs** shows Cloudflare's reason.
- **"Outfits aren't ready yet":** run `supabase/outfits.sql` in Supabase's SQL Editor, then reload.
- **"The database needs an update":** run the file it names in Supabase's SQL Editor.
- **The project was paused:** open Supabase and press restore. The daily check-in in `vercel.json` should prevent it.

## For later changes

- App name: `src/config.ts`, `index.html` and `public/manifest.webmanifest`. Colors: `src/styles/tokens.css`.
- Types and occasions: `shared/catalog.ts`. A new type also has to be added to `supabase/schema.sql`.
- Other AI models: set `IRON_MODEL`, `TAG_MODEL`, `STYLE_MODEL` or `MANNEQUIN_MODEL` in Vercel.
- Run it locally with `npm install` and `npm run dev`. The `/api` functions need `npx vercel dev`. Run tests with `npm test`.
- The background remover (`@imgly/background-removal`) is under the AGPL license: anyone who uses your site may ask for its source code, so share the repository with friends if they want it.
