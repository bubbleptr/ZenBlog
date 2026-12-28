import instructions from '@/features/agents/instructions.md?raw';

export function GET() {
  return new Response(instructions, {
    headers: { 'Content-Type': 'text/markdown; charset=utf-8' },
  });
}
