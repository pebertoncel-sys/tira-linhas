import { iniciar } from './app.ts';

const porta = Number(process.env.PORT ?? 4210);
try {
  const a = await iniciar(porta);
  console.log(`Tira-linhas aberto em ${a.url}`);
  console.log('Só este computador tem acesso. Para parar, use Ctrl+C.');
} catch (e) {
  const uso = (e as NodeJS.ErrnoException).code === 'EADDRINUSE';
  console.error(uso ? `A porta ${porta} ou ${porta + 1} está em uso. Defina PORT com outro número.` : e);
  process.exitCode = 1;
}
