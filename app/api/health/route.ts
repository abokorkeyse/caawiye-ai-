export function GET() {
  return Response.json({
    ok: true,
    timestamp: new Date().toISOString(),
    services: {
      openrouter: Boolean(process.env.OPENROUTER_API_KEY),
      database: Boolean(process.env.DATABASE_URL),
      supabase: Boolean(process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.SUPABASE_SERVICE_ROLE_KEY),
      stripe: Boolean(process.env.STRIPE_SECRET_KEY),
      email: Boolean(process.env.RESEND_API_KEY),
    },
  });
}
