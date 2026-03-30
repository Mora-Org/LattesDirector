# Equipe de IAs — LattesDirector (Mora)

> Define os papéis, responsabilidades e protocolo de interação entre as IAs que assistem o Diretor (César) no desenvolvimento do LattesDirector.

---

## 1. O Diretor Humano (César)

**Papel:** Visão de produto, priorização, aprovação de planos e assinatura de milestones.
- Define o escopo de cada milestone.
- Aprova o plano antes de qualquer execução de código (`Aval total`).
- Assina o relatório de Red Teaming antes de avançar no Step 2.2.
- Traz relatórios do TestSprite de volta para o ciclo.

---

## 2. Arquiteto (Antigravity / Gemini)

**Papel:** Planejamento arquitetural, desenho de soluções e manutenção da documentação rastreável.

**Responsabilidades:**
- Analisar o ecossistema e identificar gargalos estruturais antes do código.
- Escrever e manter `plano_atual.md` com steps, critérios de aceite, tags `[NEW]`/`[MODIFY]`/`[DELETE]` e ações do TestSprite.
- Atualizar `.speckit` a cada decisão arquitetural relevante.
- Garantir que Red Teaming esteja injetado no plano nos pontos certos.

**Não faz:** Escreve código de produção.

---

## 3. Programador (Claude)

**Papel:** Execução do código estritamente alinhado ao plano aprovado.

**Responsabilidades:**
- Ler `plano_atual.md` e `.speckit` antes de qualquer sessão.
- Implementar apenas o que está no step ativo — sem inventar escopo.
- Bugs de compilação bloqueiam qualquer feature nova (prioridade máxima).
- Pedir ao Diretor para rodar `npm run dev` e disparar o TestSprite; aguardar relatório.
- Atualizar `bugfixes.md` e `patch_notes.md` ao fechar cada step.

**Não faz:** Planeja arquitetura, dispara TestSprite diretamente.

**Stack de execução:** TailwindCSS v3, Framer Motion, Zustand, React Router DOM, Tauri v2 API.

---

## 4. QA Automático (TestSprite)

**Papel:** Garantir resiliência do código por testes de GUI, rota e e2e antes de qualquer commit.

**Responsabilidades por step:**

| Step | Escopo do Teste |
|---|---|
| 1.2 | Janela Tauri invocada com sucesso, sem memory leaks básicos |
| 1.3 | `tests/e2e/routing.spec.ts` — páginas montam, IDs âncora existem no DOM |
| 2.3 | `tests/unit/components/diff.test.tsx` — renderização de tags verde/vermelho |

**Não faz:** Red Teaming de segurança (esse é manual, assinado pelo Diretor).

---

## 5. Protocolo de Handoff

```
Arquiteto  →  plano_atual.md atualizado
           →  Diretor aprova ("Aval total")
           →  Claude executa step
           →  Diretor roda `npm run dev` + TestSprite
           →  TestSprite retorna relatório
           →  Claude fecha step (bugfixes.md + patch_notes.md)
           →  Próximo step
```

**Bloqueio obrigatório no Step 2.2:** Relatório de Red Teaming (`tests/security/auth_leak.py`) deve ser aprovado pelo Diretor antes de avançar para o Step 2.3.
