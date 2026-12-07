import { useState } from 'preact/hooks';
import { avisosDaImagem, imagemPronta, lugaresDeImagem, MAX_IMAGEM, MAX_IMAGENS } from '../../core/imagens.ts';
import type { Imagem } from '../../core/tipos.ts';
import { api } from '../api.ts';
import { Aviso, Campo, Escolha, Marcar } from '../comum.tsx';
import { type Estado, novoId } from '../estado.ts';
import { anunciar } from '../foco.ts';

const lerBase64 = (f: File) =>
  new Promise<string>((ok, falha) => {
    const r = new FileReader();
    r.onload = () => ok(String(r.result).replace(/^data:[^,]*,/, ''));
    r.onerror = () => falha(new Error('Não foi possível ler o arquivo.'));
    r.readAsDataURL(f);
  });

/** Imagens da própria pessoa: licença, texto alternativo e onde entram no protótipo. */
export function Imagens({ e }: { e: Estado }) {
  const p = e.projeto;
  const imagens = p.imagens ?? [];
  const [erro, setErro] = useState('');
  const [enviando, setEnviando] = useState(false);
  const ofertas = p.site?.secoes.find((s) => s.tipo === 'ofertas')?.itens.length ?? 0;
  const lugares: [string, string][] = [...lugaresDeImagem(ofertas), ['nenhum', 'Fora do site, por enquanto']];

  const enviar = async (f: File | undefined) => {
    if (!f) return;
    setErro('');
    if (f.size > MAX_IMAGEM) return setErro('A imagem passa de 4 MB. Reduza e tente de novo.');
    if (imagens.length >= MAX_IMAGENS) return setErro(`O limite é de ${MAX_IMAGENS} imagens por projeto.`);
    setEnviando(true);
    try {
      const r = await api.enviarImagem(f.name, await lerBase64(f));
      // O arquivo é guardado pelo conteúdo: o mesmo arquivo duas vezes no projeto só confundiria.
      if (imagens.some((i) => i.arquivo === r.arquivo)) {
        setErro(`Esta imagem já está no projeto (${imagens.find((i) => i.arquivo === r.arquivo)?.nome}).`);
        return;
      }
      const livre = lugares.find(([l]) => l !== 'nenhum' && !imagens.some((i) => i.lugar === l))?.[0] ?? 'nenhum';
      const nova: Imagem = {
        id: novoId().replace(/^p-/, 'i-'),
        arquivo: r.arquivo,
        tipo: r.tipo,
        nome: f.name.slice(0, 120),
        alt: '',
        decorativa: false,
        licenca: '',
        lugar: livre,
      };
      // O limite vale também se dois envios terminarem juntos.
      e.mudar((x) => {
        const atuais = x.imagens ?? [];
        if (atuais.length >= MAX_IMAGENS || atuais.some((i) => i.arquivo === nova.arquivo)) return x;
        return { ...x, imagens: [...atuais, nova] };
      });
      anunciar(`Imagem “${nova.nome}” enviada. Escreva o texto alternativo e a licença.`);
    } catch (x) {
      setErro((x as Error).message);
    } finally {
      setEnviando(false);
    }
  };

  const mudar = (id: string, m: Partial<Imagem>, grupo?: string) =>
    e.mudar(
      (x) => ({ ...x, imagens: (x.imagens ?? []).map((i) => (i.id === id ? { ...i, ...m } : i)) }),
      grupo ? `${id}-${grupo}` : '',
    );

  return (
    <div class="imagens">
      <p class="ajuda">
        JPG, PNG ou WebP, até 4 MB. SVG não é aceito, por segurança. A imagem fica só neste computador. Ela substitui o
        desenho no lugar escolhido; nem toda composição mostra imagem na abertura.
      </p>
      <label class={enviando ? 'botao-arquivo ocupado' : 'botao-arquivo'}>
        {enviando ? 'Enviando…' : 'Enviar imagem'}
        <input
          type="file"
          accept=".jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp"
          disabled={enviando}
          onChange={(x) => {
            const f = x.currentTarget.files?.[0];
            x.currentTarget.value = '';
            void enviar(f);
          }}
        />
      </label>
      {erro && (
        <Aviso tipo="erro">
          <strong>A imagem não foi aceita.</strong> {erro}
        </Aviso>
      )}
      {!imagens.length && <p>Nenhuma imagem ainda. Sem imagem, o protótipo usa desenhos.</p>}
      {imagens.map((i, k) => {
        const avisos = avisosDaImagem(i);
        return (
          <fieldset key={i.id} class="imagem-item">
            <legend>
              Imagem {k + 1}: {i.nome}
            </legend>
            <Marcar
              rotulo="Só enfeite (imagem decorativa, sem descrição)"
              valor={i.decorativa}
              mudar={(v) => mudar(i.id, { decorativa: v })}
            />
            {!i.decorativa && (
              <Campo
                rotulo="Texto alternativo (obrigatório)"
                valor={i.alt}
                linhas={2}
                ajuda="Diga o que a imagem mostra para quem não a vê."
                erro={imagemPronta(i) ? undefined : 'Sem texto alternativo, a imagem não entra no site.'}
                mudar={(v) => mudar(i.id, { alt: v }, 'alt')}
              />
            )}
            <Campo
              rotulo="Licença ou origem"
              valor={i.licenca}
              ajuda="Ex.: foto própria, CC BY 4.0 de Fulana, comprada no banco X."
              mudar={(v) => mudar(i.id, { licenca: v }, 'licenca')}
            />
            <Escolha rotulo="Onde entra" valor={i.lugar} opcoes={lugares} mudar={(v) => mudar(i.id, { lugar: v })} />
            {avisos.length > 0 && (
              <Aviso tipo="atencao">
                <ul>
                  {avisos.map((a) => (
                    <li key={a}>{a}</li>
                  ))}
                </ul>
              </Aviso>
            )}
            <button
              type="button"
              class="leve"
              aria-label={`Remover imagem ${k + 1}: ${i.nome}`}
              onClick={() => {
                e.mudar((x) => ({ ...x, imagens: (x.imagens ?? []).filter((y) => y.id !== i.id) }));
                anunciar('Imagem removida do projeto. Desfazer está disponível.');
              }}
            >
              Remover imagem
            </button>
          </fieldset>
        );
      })}
    </div>
  );
}
