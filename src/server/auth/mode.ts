import "server-only";

export function usesDemoAuth() {
  if (process.env.AUTH_PROVIDER === "supabase") return false;
  if (process.env.NODE_ENV === "production") return false;

  return (
    process.env.AUTH_PROVIDER === "demo" ||
    !process.env.NEXT_PUBLIC_SUPABASE_URL ||
    !process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY
  );
}
