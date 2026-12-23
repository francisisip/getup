/** Change the app's name here. index.html and public/manifest.webmanifest hold it too. */
export const APP_NAME = 'Getup'

export { CATEGORIES, OCCASIONS, type CategoryId } from '../shared/catalog'

export const SUPABASE_URL: string | undefined = import.meta.env.VITE_SUPABASE_URL
export const SUPABASE_KEY: string | undefined = import.meta.env.VITE_SUPABASE_KEY
/** Without Supabase settings the app still runs, saving to this browser only. */
export const HAS_CLOUD = Boolean(SUPABASE_URL && SUPABASE_KEY)
/** Set only for the shareable preview, which opens with drawn sample clothes. */
export const IS_PREVIEW = import.meta.env.VITE_PREVIEW === '1'
