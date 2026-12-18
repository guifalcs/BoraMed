export const environment = {
  production: false,
  supabaseUrl: 'http://127.0.0.1:54321',
  supabaseAnonKey: 'sb_publishable_ACJWlzQHlZjBrEguHvfOxg_3BJgxAaH',
  sentryDsn: '',
  // Public key de TESTE do Mercado Pago (o SDK é stubado nos E2E do projeto `mocked`).
  mercadoPagoPublicKey: 'TEST-aef365d1-0442-4174-8e02-3da444226cab',
  // Assinatura mensal no cartão pela página do Asaas (em vez do Brick do MP).
  // Só ligar em produção quando a conta real do Asaas estiver aprovada.
  assinaturaCartaoAsaas: false,
  // MCP do aluno (Conecte sua IA). Desligado: só admin vê.
  mcpAluno: false,
  // Endereço do servidor que o aluno cola na IA (Edge Function boramed-mcp-aluno).
  mcpAlunoUrl: 'http://127.0.0.1:54321/functions/v1/boramed-mcp-aluno',
};
