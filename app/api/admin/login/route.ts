import { NextRequest, NextResponse } from 'next/server';
import {
  checkLoginRateLimit,
  createAdminToken,
  getAdminAuthStatus,
  verifyAdminPasscode,
} from '@/lib/admin-auth';

export const dynamic = 'force-dynamic';

export async function POST(req: NextRequest) {
  const clientIp =
    req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ||
    req.headers.get('x-real-ip') ||
    'local';

  const rate = checkLoginRateLimit(clientIp);
  if (!rate.allowed) {
    return NextResponse.json(
      { error: `Too many attempts. Try again in ${rate.retryAfterSec ?? 60} seconds.` },
      { status: 429 }
    );
  }

  const status = getAdminAuthStatus();
  if (!status.configured) {
    return NextResponse.json(
      { error: 'Admin password has not been configured yet.' },
      { status: 409 }
    );
  }

  let body: { password?: unknown };
  try {
    body = (await req.json()) as { password?: unknown };
  } catch {
    return NextResponse.json({ error: 'Invalid request body.' }, { status: 400 });
  }

  const password = typeof body.password === 'string' ? body.password : '';
  if (!verifyAdminPasscode(password)) {
    return NextResponse.json({ error: 'Incorrect admin password.' }, { status: 401 });
  }

  const token = createAdminToken();
  return NextResponse.json({ token }, { status: 200 });
}
