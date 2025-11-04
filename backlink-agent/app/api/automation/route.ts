import { NextResponse } from 'next/server';
import {
  parseAutomationInput,
  runAutomation,
} from '@/lib/backlinkServices';

export async function POST(request: Request) {
  try {
    const payload = await request.json();
    const input = parseAutomationInput(payload);
    const result = await runAutomation(input);

    return NextResponse.json(result);
  } catch (error) {
    const message =
      error instanceof Error ? error.message : 'Unexpected automation failure';
    return NextResponse.json(
      { error: message },
      {
        status: 400,
      },
    );
  }
}

