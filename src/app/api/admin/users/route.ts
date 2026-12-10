import { NextRequest, NextResponse } from 'next/server';
import { getSupabaseServiceClient } from '@/services/supabaseClient';

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as {
      action?: 'suspend' | 'unsuspend' | 'delete';
      id?: string;
      email?: string;
      role?: 'dj' | 'venue' | 'agent';
    };

    const { action, id, email, role = 'dj' } = body;
    if (!action || !id) {
      return NextResponse.json({ error: 'action and id are required' }, { status: 400 });
    }

    const supabase = getSupabaseServiceClient();
    if (!supabase) {
      return NextResponse.json({ error: 'Database service not configured' }, { status: 503 });
    }

    if (action === 'delete') {
      if (role === 'dj') {
        await supabase.from('djs').delete().eq('id', id);
      } else if (role === 'venue') {
        await supabase.from('venues').delete().eq('id', id);
      } else if (role === 'agent') {
        await supabase.from('agents').delete().eq('id', id);
      }

      if (email) {
        const { data: listData } = await supabase.auth.admin.listUsers({ page: 1, perPage: 1000 });
        const authUser = listData?.users?.find((u) => u.email?.toLowerCase() === email.toLowerCase());
        if (authUser) {
          await supabase.auth.admin.deleteUser(authUser.id);
        }
      }

      return NextResponse.json({ success: true, action: 'delete', id });
    }

    const isSuspending = action === 'suspend';
    if (role === 'dj') {
      await supabase
        .from('djs')
        .update({ is_accepting_requests: !isSuspending })
        .eq('id', id);
    }

    if (email) {
      const { data: listData } = await supabase.auth.admin.listUsers({ page: 1, perPage: 1000 });
      const authUser = listData?.users?.find((u) => u.email?.toLowerCase() === email.toLowerCase());
      if (authUser) {
        await supabase.auth.admin.updateUserById(authUser.id, {
          ban_duration: isSuspending ? '876000h' : 'none',
        });
      }
    }

    return NextResponse.json({ success: true, action, id });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'User action failed';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
