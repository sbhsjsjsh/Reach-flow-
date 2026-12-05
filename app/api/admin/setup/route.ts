import { NextRequest, NextResponse } from 'next/server';
import { claimInitialAdminPasscode, createAdminToken } from '@/lib/admin-auth';

export const dynamic = 'force-dynamic';

export async function POST(req: NextRequest) {
  let body: { password?: unknown };
  try {
    body = (await req.json()) as { password?: unknown };
  } catch {
    return NextResponse.json({ error: 'Invalid request body.' }, { status: 400 });
  }

  const password = typeof body.password === 'string' ? body.password : '';
  const result = claimInitialAdminPasscode(password);

  if (!result.ok) {
    return NextResponse.json({ error: result.error }, { status: 403 });
  }

  const token = createAdminToken();
  return NextResponse.json({ token }, { status: 201 });
}
