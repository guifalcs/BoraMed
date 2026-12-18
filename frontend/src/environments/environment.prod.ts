export const environment = {
  production: true,
  supabaseUrl: 'https://gakvktwtdunljojghpff.supabase.co',
  supabaseAnonKey:
    'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Imdha3ZrdHd0ZHVubGpvamdocGZmIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzgxODY1NzgsImV4cCI6MjA5Mzc2MjU3OH0.yiGHqFIfDyByHBl_7zyHFsClAtXmYggYiSjBb8qo3bU',
  sentryDsn: 'https://52153d44379bda28bed8d9a2868f260b@o4511458808561664.ingest.us.sentry.io/4511458868920320',
  // Public key do Mercado Pago (frontend-safe, produção). Usada pelo SDK v2
  // para montar o Payment Brick do checkout embutido.
  mercadoPagoPublicKey: 'APP_USR-3e1aeaf2-1669-41a2-ac11-1a81c9ed9f7e',
  // Assinatura mensal no cartão pela página do Asaas (em vez do Brick do MP).
  // Só ligar em produção quando a conta real do Asaas estiver aprovada.
  assinaturaCartaoAsaas: false,
  // MCP do aluno (Conecte sua IA). Desligado: só admin vê.
  mcpAluno: false,
  // Endereço do servidor que o aluno cola na IA (Edge Function boramed-mcp-aluno).
  mcpAlunoUrl: 'https://gakvktwtdunljojghpff.supabase.co/functions/v1/boramed-mcp-aluno',
};
