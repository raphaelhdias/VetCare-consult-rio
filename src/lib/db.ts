import postgres from "postgres";
import { SCHEMA_SQL } from "./schema";
import { seedDatabase } from "./seed";

/**
 * Acesso ao banco Postgres (Supabase).
 *
 * As rotas escrevem SQL com "?" como marcador de parâmetro (herança da versão
 * SQLite). Esta camada converte para $1, $2... e expõe a mesma interface de
 * antes, agora assíncrona:
 *
 *   const db = await getDb();
 *   const row  = await db.prepare("SELECT * FROM pets WHERE id = ?").get(id);
 *   const rows = await db.prepare("SELECT * FROM pets").all();
 *   const res  = await db.prepare("INSERT INTO pets (...) VALUES (?, ?)").run(a, b);
 *   res.lastInsertRowid // id do registro criado
 *
 * Para operações que precisam ser atômicas, use db.transaction(async (tx) => { ... }).
 */

export type Row = Record<string, unknown>;

export interface Statement {
  get(...params: unknown[]): Promise<Row | undefined>;
  all(...params: unknown[]): Promise<Row[]>;
  run(...params: unknown[]): Promise<{ changes: number; lastInsertRowid: number }>;
}

export interface Db {
  prepare(sql: string): Statement;
  transaction<T>(fn: (tx: Db) => Promise<T>): Promise<T>;
}

type Sql = postgres.Sql | postgres.TransactionSql;

/** Troca os "?" (fora de textos entre aspas) por $1, $2, ... */
export function toPgPlaceholders(sql: string): string {
  let out = "";
  let n = 0;
  let quote: string | null = null;
  for (const ch of sql) {
    if (quote) {
      if (ch === quote) quote = null;
      out += ch;
    } else if (ch === "'" || ch === '"') {
      quote = ch;
      out += ch;
    } else if (ch === "?") {
      out += `$${++n}`;
    } else {
      out += ch;
    }
  }
  return out;
}

function normalizeParam(p: unknown): postgres.ParameterOrJSON<never> {
  if (p === undefined) return null;
  if (typeof p === "boolean") return p ? 1 : 0;
  if (typeof p === "bigint") return Number(p);
  return p as postgres.ParameterOrJSON<never>;
}

function makeDb(sql: Sql): Db {
  return {
    prepare(query: string): Statement {
      const text = toPgPlaceholders(query);
      const exec = (params: unknown[]) =>
        sql.unsafe(text, params.map(normalizeParam)) as unknown as Promise<Row[]>;
      return {
        async get(...params) {
          const rows = await exec(params);
          return rows[0];
        },
        async all(...params) {
          const rows = await exec(params);
          return [...rows];
        },
        async run(...params) {
          // Em INSERT, devolve o id criado (equivalente ao lastInsertRowid do SQLite).
          const isInsert = /^\s*INSERT\b/i.test(text) && !/\bRETURNING\b/i.test(text);
          const finalText = isInsert ? `${text.trimEnd()} RETURNING id` : text;
          const result = (await sql.unsafe(finalText, params.map(normalizeParam))) as unknown as postgres.RowList<Row[]>;
          const first = result[0] as { id?: unknown } | undefined;
          return {
            changes: result.count ?? 0,
            lastInsertRowid: first?.id !== undefined ? Number(first.id) : 0,
          };
        },
      };
    },
    async transaction<T>(fn: (tx: Db) => Promise<T>): Promise<T> {
      if (!("begin" in sql)) {
        // Já estamos dentro de uma transação.
        return fn(makeDb(sql));
      }
      return (await sql.begin((tx) => fn(makeDb(tx)))) as T;
    },
  };
}

const globalForDb = globalThis as unknown as {
  __vetcareSql?: postgres.Sql;
  __vetcareReady?: Promise<Db>;
};

function createClient(): postgres.Sql {
  const url = process.env.DATABASE_URL;
  if (!url) {
    throw new Error(
      "DATABASE_URL não configurada. Copie .env.example para .env.local e preencha com a connection string do Supabase."
    );
  }
  const isLocal = /@(localhost|127\.0\.0\.1)[:/]/.test(url) || url.includes("host=/");
  return postgres(url, {
    // Recomendações do Supabase para funções serverless (pooler em modo transação):
    max: 1,
    prepare: false,
    ssl: isLocal ? false : "require",
    idle_timeout: 20,
    onnotice: () => {},
    types: {
      // COUNT(*) e SUM de inteiros voltam como bigint; converte para number.
      bigint: {
        to: 20,
        from: [20, 1700],
        serialize: (x: number) => String(x),
        parse: (x: string) => Number(x),
      },
    },
  });
}

async function initialize(): Promise<Db> {
  const sql = globalForDb.__vetcareSql ?? (globalForDb.__vetcareSql = createClient());
  const db = makeDb(sql);
  await db.transaction(async (tx) => {
    // Evita que duas funções iniciando ao mesmo tempo criem/populem o banco em dobro.
    await tx.prepare("SELECT pg_advisory_xact_lock(724001)").get();
    for (const statement of splitSql(SCHEMA_SQL)) {
      await tx.prepare(statement).run();
    }
    await seedDatabase(tx);
  });
  return db;
}

/** Divide o script do esquema em comandos, respeitando blocos $$ ... $$. */
function splitSql(script: string): string[] {
  const parts: string[] = [];
  let current = "";
  let inDollar = false;
  for (let i = 0; i < script.length; i++) {
    if (script.startsWith("$$", i)) {
      inDollar = !inDollar;
      current += "$$";
      i++;
      continue;
    }
    const ch = script[i];
    if (ch === ";" && !inDollar) {
      if (current.trim()) parts.push(current.trim());
      current = "";
    } else {
      current += ch;
    }
  }
  if (current.trim()) parts.push(current.trim());
  return parts.filter((p) => !/^(--[^\n]*\n?\s*)*$/.test(p));
}

/** Retorna a conexão com o banco, criando as tabelas e os dados de exemplo na primeira vez. */
export function getDb(): Promise<Db> {
  if (!globalForDb.__vetcareReady) {
    globalForDb.__vetcareReady = initialize().catch((err) => {
      globalForDb.__vetcareReady = undefined;
      throw err;
    });
  }
  return globalForDb.__vetcareReady;
}
