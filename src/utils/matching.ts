import { Participant } from '../types';

export interface MatchingResult {
  success: boolean;
  assignments?: Record<string, string>;
  /** True when assignments form a single unbroken Hamiltonian cycle */
  isSingleCycle?: boolean;
  error?: string;
  suggestion?: string;
}

/**
 * Fisher-Yates shuffle returning a new array.
 */
function shuffle<T>(items: T[]): T[] {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

/**
 * Computes allowed recipient IDs for each participant (no self-draw, honors exclusions).
 */
function buildAllowedMap(participants: Participant[]): Map<string, string[]> {
  const idSet = new Set(participants.map((p) => p.id));
  const map = new Map<string, string[]>();

  for (const p of participants) {
    const excluded = new Set(p.exclusions);
    const allowed = participants
      .filter((other) => other.id !== p.id && idSet.has(other.id) && !excluded.has(other.id))
      .map((other) => other.id);
    map.set(p.id, allowed);
  }

  return map;
}

/**
 * Attempts to find a single Hamiltonian cycle (p_0 -> p_1 -> ... -> p_{n-1} -> p_0)
 * using randomized backtracking with Warnsdorff / MRV ordering.
 */
function findHamiltonianCycle(
  ids: string[],
  allowedMap: Map<string, string[]>,
  maxSteps = 40000
): Record<string, string> | null {
  const n = ids.length;
  if (n < 2) return null;

  // Start from the most constrained node to prune faster
  const sortedByConstraint = [...ids].sort(
    (a, b) => (allowedMap.get(a)?.length ?? 0) - (allowedMap.get(b)?.length ?? 0)
  );
  const startId = sortedByConstraint[0];

  // Precompute incoming edges to verify startId can still be reached at the end
  const canReachStart = new Set<string>();
  for (const id of ids) {
    if (allowedMap.get(id)?.includes(startId)) {
      canReachStart.add(id);
    }
  }
  if (canReachStart.size === 0) return null;

  const visited = new Set<string>([startId]);
  const path: string[] = [startId];
  let steps = 0;

  // Shuffle neighbor lists once for randomness, then sort dynamically by MRV during search
  const shuffledAllowed = new Map<string, string[]>();
  for (const id of ids) {
    shuffledAllowed.set(id, shuffle(allowedMap.get(id) ?? []));
  }

  function backtrack(current: string): boolean {
    if (++steps > maxSteps) return false;

    if (path.length === n) {
      return canReachStart.has(current);
    }

    const candidates = (shuffledAllowed.get(current) ?? []).filter((next) => !visited.has(next));
    if (candidates.length === 0) return false;

    // Order candidates by fewest remaining unvisited exits (Warnsdorff heuristic)
    const scored = candidates.map((cand) => {
      const exits = (allowedMap.get(cand) ?? []).filter((x) => !visited.has(x) && x !== cand).length;
      return { cand, exits };
    });
    scored.sort((a, b) => a.exits - b.exits);

    for (const { cand } of scored) {
      // Quick lookahead: if this is not the last unvisited node, ensure it has at least one exit
      if (path.length + 1 < n && scored.length > 0) {
        const remainingExits = (allowedMap.get(cand) ?? []).filter(
          (x) => !visited.has(x) && x !== cand
        ).length;
        if (remainingExits === 0) continue;
      }

      visited.add(cand);
      path.push(cand);

      if (backtrack(cand)) return true;

      path.pop();
      visited.delete(cand);
    }

    return false;
  }

  if (!backtrack(startId)) return null;

  const assignments: Record<string, string> = {};
  for (let i = 0; i < n; i++) {
    assignments[path[i]] = path[(i + 1) % n];
  }
  return assignments;
}

/**
 * Fallback solver: finds any valid complete derangement (bijection without fixed points,
 * possibly consisting of multiple disjoint cycles) using randomized MRV backtracking.
 */
function findAnyValidDerangement(
  ids: string[],
  allowedMap: Map<string, string[]>,
  maxSteps = 60000
): Record<string, string> | null {
  const n = ids.length;
  const assignments: Record<string, string> = {};
  const assignedGivers = new Set<string>();
  const usedRecipients = new Set<string>();
  let steps = 0;

  const shuffledAllowed = new Map<string, string[]>();
  for (const id of ids) {
    shuffledAllowed.set(id, shuffle(allowedMap.get(id) ?? []));
  }

  function backtrack(): boolean {
    if (++steps > maxSteps) return false;
    if (assignedGivers.size === n) return true;

    // MRV: pick the unassigned giver with the fewest currently available recipients
    let bestGiver: string | null = null;
    let bestCandidates: string[] = [];
    let minCount = Infinity;

    for (const giverId of ids) {
      if (assignedGivers.has(giverId)) continue;
      const available = (shuffledAllowed.get(giverId) ?? []).filter(
        (recId) => !usedRecipients.has(recId)
      );
      if (available.length === 0) return false;
      if (available.length < minCount) {
        minCount = available.length;
        bestGiver = giverId;
        bestCandidates = available;
        if (minCount === 1) break;
      }
    }

    if (!bestGiver) return false;

    assignedGivers.add(bestGiver);
    for (const recipientId of bestCandidates) {
      assignments[bestGiver] = recipientId;
      usedRecipients.add(recipientId);

      if (backtrack()) return true;

      usedRecipients.delete(recipientId);
      delete assignments[bestGiver];
    }
    assignedGivers.delete(bestGiver);
    return false;
  }

  return backtrack() ? assignments : null;
}

/**
 * Produces human-readable Italian diagnostics when matching is impossible.
 */
function diagnoseImpossibility(
  participants: Participant[],
  allowedMap: Map<string, string[]>
): { error: string; suggestion: string } {
  const nameById = new Map(participants.map((p) => [p.id, p.name]));

  // 1. Someone has 0 allowed recipients
  const zeroOut = participants.filter((p) => (allowedMap.get(p.id)?.length ?? 0) === 0);
  if (zeroOut.length > 0) {
    const names = zeroOut.map((p) => p.name).join(', ');
    return {
      error: `Impossibile completare l'estrazione: ${names} non ha nessun destinatario disponibile.`,
      suggestion: `Rimuovi almeno un'esclusione assegnata a ${names} nella sezione Esclusioni.`,
    };
  }

  // 2. Someone cannot be drawn by anyone
  const incomingCounts = new Map<string, number>();
  for (const p of participants) incomingCounts.set(p.id, 0);
  for (const [, targets] of allowedMap) {
    for (const t of targets) {
      incomingCounts.set(t, (incomingCounts.get(t) ?? 0) + 1);
    }
  }
  const zeroIn = participants.filter((p) => (incomingCounts.get(p.id) ?? 0) === 0);
  if (zeroIn.length > 0) {
    const names = zeroIn.map((p) => p.name).join(', ');
    return {
      error: `Impossibile completare l'estrazione: nessuno può pescare ${names}.`,
      suggestion: `Rimuovi almeno un'esclusione che blocca ${names} come destinatario.`,
    };
  }

  // 3. Two or more people are forced onto the exact same single recipient
  const forcedTargetMap = new Map<string, string[]>();
  for (const p of participants) {
    const allowed = allowedMap.get(p.id) ?? [];
    if (allowed.length === 1) {
      const target = allowed[0];
      const list = forcedTargetMap.get(target) ?? [];
      list.push(p.name);
      forcedTargetMap.set(target, list);
    }
  }
  for (const [targetId, givers] of forcedTargetMap) {
    if (givers.length > 1) {
      const targetName = nameById.get(targetId) ?? 'un partecipante';
      return {
        error: `Vincoli in conflitto: sia ${givers.join(' che ')} possono pescare solo ${targetName}.`,
        suggestion: `Rimuovi alcune esclusioni per ${givers.join(' o ')} in modo da offrire più opzioni.`,
      };
    }
  }

  // 4. General Hall's theorem bottleneck
  const mostConstrained = [...participants]
    .sort((a, b) => b.exclusions.length - a.exclusions.length)
    .slice(0, 2)
    .filter((p) => p.exclusions.length > 0)
    .map((p) => p.name);

  return {
    error: `I vincoli attuali rendono l'estrazione matematicamente impossibile senza ripetizioni o auto-abbinamenti.`,
    suggestion:
      mostConstrained.length > 0
        ? `Prova a rimuovere una o due esclusioni, iniziando da ${mostConstrained.join(' e ')}.`
        : `Aggiungi un partecipante o riduci il numero di esclusioni nella sezione dedicata.`,
  };
}

/**
 * Main Secret Santa matching solver.
 * Prefers a single unbroken Hamiltonian cycle; falls back to valid multi-cycle derangement
 * if exclusions mathematically forbid a single cycle.
 */
export function generateSecretSantaAssignments(participants: Participant[]): MatchingResult {
  if (participants.length < 2) {
    return {
      success: false,
      error: 'Servono almeno 2 partecipanti per effettuare un’estrazione.',
      suggestion: 'Aggiungi altri partecipanti prima di avviare il sorteggio.',
    };
  }

  const allowedMap = buildAllowedMap(participants);
  const ids = participants.map((p) => p.id);

  // Quick pre-check for obvious impossibilities
  for (const p of participants) {
    if ((allowedMap.get(p.id)?.length ?? 0) === 0) {
      const diag = diagnoseImpossibility(participants, allowedMap);
      return { success: false, ...diag };
    }
  }

  // Try up to 4 randomized Hamiltonian cycle attempts
  for (let attempt = 0; attempt < 4; attempt++) {
    const cycle = findHamiltonianCycle(ids, allowedMap);
    if (cycle) {
      return {
        success: true,
        assignments: cycle,
        isSingleCycle: true,
      };
    }
  }

  // Fallback to general valid derangement (e.g., if exclusions partition into valid cycles)
  const derangement = findAnyValidDerangement(ids, allowedMap);
  if (derangement) {
    return {
      success: true,
      assignments: derangement,
      isSingleCycle: false,
    };
  }

  const diag = diagnoseImpossibility(participants, allowedMap);
  return { success: false, ...diag };
}

/**
 * Lightweight pre-validation for the Exclusions view to show live constraint health.
 */
export function getConstraintWarnings(participants: Participant[]): string[] {
  if (participants.length < 2) return [];
  const warnings: string[] = [];
  const allowedMap = buildAllowedMap(participants);

  for (const p of participants) {
    const outCount = allowedMap.get(p.id)?.length ?? 0;
    if (outCount === 0) {
      warnings.push(`${p.name} ha escluso tutti gli altri partecipanti e non può pescare nessuno.`);
    }
  }

  for (const p of participants) {
    let inCount = 0;
    for (const other of participants) {
      if (other.id !== p.id && allowedMap.get(other.id)?.includes(p.id)) {
        inCount++;
      }
    }
    if (inCount === 0) {
      warnings.push(`Nessuno può pescare ${p.name} con le esclusioni attuali.`);
    }
  }

  return warnings;
}
