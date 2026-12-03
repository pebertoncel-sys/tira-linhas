import { useCallback, useEffect, useRef, useState } from 'preact/hooks';
import type { Projeto } from '../core/tipos.ts';
import { api, ErroApi } from './api.ts';

export const novoId = () => `p-${crypto.randomUUID()}`;
export const agora = () => new Date().toISOString();

export interface Estado {
  projeto: Projeto;
  mudar: (f: (p: Projeto) => Projeto, grupo?: string) => void;
  desfazer: () => void;
  refazer: () => void;
  podeDesfazer: boolean;
  podeRefazer: boolean;
  salvo: 'salvo' | 'salvando' | 'erro';
  erroSalvar: string;
  conflito: boolean;
  salvarCopia: () => void;
  tentarSalvar: () => void;
  salvarAgora: () => Promise<boolean>;
}

/** Guarda o projeto, o histórico de desfazer e o salvamento automático. */
export function useProjeto(inicial: Projeto): Estado {
  const [pilha, setPilha] = useState({ passado: [] as Projeto[], atual: inicial, futuro: [] as Projeto[] });
  const [salvo, setSalvo] = useState<Estado['salvo']>('salvo');
  const [erroSalvar, setErro] = useState('');
  const [conflito, setConflito] = useState(false);
  const revisao = useRef(inicial.revisao);
  const ultimo = useRef<Projeto>(inicial);
  const gravado = useRef<Projeto>(inicial);
  const emCurso = useRef<Promise<boolean> | null>(null);
  const relogio = useRef<ReturnType<typeof setTimeout>>(undefined);
  const grupoAtual = useRef({ nome: '', quando: 0 });
  ultimo.current = pilha.atual;

  const salvarAgora = useCallback(async (): Promise<boolean> => {
    clearTimeout(relogio.current);
    while (emCurso.current) await emCurso.current;
    if (gravado.current === ultimo.current) return true;
    const alvo = ultimo.current;
    setSalvo('salvando');
    const tarefa = api.gravar({ ...alvo, revisao: revisao.current }).then(
      (p) => {
        revisao.current = p.revisao;
        gravado.current = alvo;
        setErro('');
        setConflito(false);
        setSalvo(ultimo.current === alvo ? 'salvo' : 'salvando');
        if (ultimo.current !== alvo) {
          clearTimeout(relogio.current);
          relogio.current = setTimeout(() => void salvarAgora(), 300);
        }
        return true;
      },
      (e: unknown) => {
        setSalvo('erro');
        setConflito(e instanceof ErroApi && e.status === 409);
        setErro(e instanceof Error ? e.message : 'Não foi possível salvar.');
        return false;
      },
    );
    emCurso.current = tarefa;
    const ok = await tarefa;
    emCurso.current = null;
    return ok;
  }, []);

  useEffect(() => {
    if (pilha.atual === gravado.current) {
      // Voltou ao que está no disco: nada a gravar, a menos que haja gravação em curso.
      clearTimeout(relogio.current);
      if (!emCurso.current) setSalvo('salvo');
      return;
    }
    setSalvo('salvando');
    clearTimeout(relogio.current);
    relogio.current = setTimeout(() => void salvarAgora(), 700);
  }, [pilha.atual, salvarAgora]);

  useEffect(() => {
    const aviso = (e: BeforeUnloadEvent) => {
      if (gravado.current !== ultimo.current) e.preventDefault();
    };
    addEventListener('beforeunload', aviso);
    return () => removeEventListener('beforeunload', aviso);
  }, []);

  const mudar: Estado['mudar'] = (f, grupo = '') =>
    setPilha((s) => {
      const novo = f(s.atual);
      if (novo === s.atual) return s;
      const g = grupoAtual.current;
      const t = Date.now();
      const juntar = grupo !== '' && g.nome === grupo && t - g.quando < 1500 && s.passado.length > 0;
      grupoAtual.current = { nome: grupo, quando: t };
      return { passado: juntar ? s.passado : [...s.passado, s.atual].slice(-60), atual: novo, futuro: [] };
    });

  return {
    projeto: pilha.atual,
    mudar,
    desfazer: () =>
      setPilha((s) => {
        const ant = s.passado.at(-1);
        grupoAtual.current.nome = '';
        return ant ? { passado: s.passado.slice(0, -1), atual: ant, futuro: [s.atual, ...s.futuro] } : s;
      }),
    refazer: () =>
      setPilha((s) => {
        const prox = s.futuro[0];
        return prox ? { passado: [...s.passado, s.atual], atual: prox, futuro: s.futuro.slice(1) } : s;
      }),
    podeDesfazer: pilha.passado.length > 0,
    podeRefazer: pilha.futuro.length > 0,
    salvo,
    erroSalvar,
    conflito,
    salvarCopia: () => {
      revisao.current = 0;
      // Sem histórico: desfazer não pode voltar ao projeto original e gravar por cima dele.
      setPilha((s) => ({
        passado: [],
        atual: { ...s.atual, id: novoId(), nome: `${s.atual.nome} (cópia)` },
        futuro: [],
      }));
    },
    tentarSalvar: () => void salvarAgora(),
    salvarAgora,
  };
}
